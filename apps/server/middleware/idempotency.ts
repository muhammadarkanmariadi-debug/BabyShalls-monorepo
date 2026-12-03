import type { Context } from 'hono';
import { defaultIdempotencyStore, type IdempotencyStore } from '../lib/idempotency-store';

const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9._:-]{8,128}$/;

export interface IdempotencyOptions {
  required?: boolean;
  ttlSeconds?: number;
  inFlightTtlSeconds?: number;
  scope?: string;
  store?: IdempotencyStore;
}

export interface IdempotencyHandlerResult {
  status: number;
  body: unknown;
  replayed?: boolean;
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    const sorted: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      sorted[k] = sortJsonValue(v);
    }
    return sorted;
  }
  return value;
}

/**
 * Produces a deterministic JSON representation so key ordering and whitespace do not cause false conflicts.
 */
export function canonicalizeJson(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    return JSON.stringify(sortJsonValue(parsed));
  } catch {
    return raw;
  }
}

async function hashPayload(raw: string): Promise<string> {
  const canonical = canonicalizeJson(raw);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function runWithIdempotency(
  c: Context,
  rawBody: string,
  handler: (context: { idempotencyKey: string | null }) => Promise<IdempotencyHandlerResult>,
  options?: number | IdempotencyOptions
) {
  const opts: IdempotencyOptions =
    typeof options === 'number' ? { ttlSeconds: options } : options || {};
  const required = opts.required ?? false;
  const ttlSeconds = opts.ttlSeconds ?? 86400;
  const inFlightTtlSeconds = opts.inFlightTtlSeconds ?? 60;
  const store = opts.store ?? defaultIdempotencyStore;

  const idempotencyKey = c.req.header('idempotency-key')?.trim() || null;

  if (!idempotencyKey) {
    if (required) {
      return c.json(
        {
          success: false,
          error: 'Idempotency-Key header is required.',
          code: 'IDEMPOTENCY_KEY_REQUIRED',
        },
        400
      );
    }
    const res = await handler({ idempotencyKey: null });
    return c.json(res.body, res.status as 200);
  }

  if (!IDEMPOTENCY_KEY_REGEX.test(idempotencyKey)) {
    return c.json(
      {
        success: false,
        error: 'Invalid Idempotency-Key format. Use 8-128 alphanumeric or . _ : - characters.',
        code: 'INVALID_IDEMPOTENCY_KEY',
      },
      400
    );
  }

  const userVar = (c.var as { user?: { id?: string } } | undefined)?.user;
  const actorScope = opts.scope || (userVar?.id ? `u:${userVar.id}` : 'anon');
  const scopedKey = `idem:v2:${actorScope}:${c.req.method}:${c.req.path}:${idempotencyKey}`;
  const requestHash = await hashPayload(rawBody);

  const acquired = await store.acquire(scopedKey, requestHash, inFlightTtlSeconds);

  if (!acquired.acquired) {
    const record = acquired.record;
    if (record.requestHash && record.requestHash !== requestHash) {
      return c.json(
        {
          success: false,
          error: 'Idempotency-Key was already used with a different request payload.',
          code: 'IDEMPOTENCY_CONFLICT',
        },
        422
      );
    }
    if (record.status === 'IN_PROGRESS') {
      return c.json(
        {
          success: false,
          error: 'A request with this Idempotency-Key is currently being processed. Please wait and retry.',
          code: 'IDEMPOTENCY_IN_PROGRESS',
        },
        409
      );
    }
    c.header('Idempotency-Replayed', 'true');
    return c.json(record.body, (record.statusCode || 200) as 200);
  }

  try {
    const result = await handler({ idempotencyKey });
    if (result.status >= 200 && result.status < 300) {
      await store.complete(scopedKey, requestHash, result.status, result.body, ttlSeconds);
      if (result.replayed) {
        c.header('Idempotency-Replayed', 'true');
      }
    } else {
      await store.release(scopedKey);
    }
    return c.json(result.body, result.status as 200);
  } catch (err) {
    await store.release(scopedKey);
    throw err;
  }
}
