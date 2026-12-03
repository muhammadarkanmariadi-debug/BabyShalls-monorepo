/**
 * Generate and manage scoped idempotency keys for mutating API requests.
 */
export function generateIdempotencyKey(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortObjectDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectDeep);
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    const sorted: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      sorted[k] = sortObjectDeep(v);
    }
    return sorted;
  }
  return value;
}

export function canonicalFingerprint(value: unknown): string {
  return JSON.stringify(sortObjectDeep(value));
}

interface StoredIdempotencyEntry {
  fingerprint: string;
  key: string;
  createdAt: number;
}

export const CHECKOUT_IDEM_STORAGE_KEY = 'babyshalls_checkout_idem_v1';

export function getOrCreateScopedIdempotencyKey(
  storageKey: string,
  prefix: string,
  fingerprint: string,
  ttlMs = 30 * 60 * 1000
): string {
  const now = Date.now();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredIdempotencyEntry>;
        if (
          parsed.key &&
          parsed.fingerprint === fingerprint &&
          typeof parsed.createdAt === 'number' &&
          now - parsed.createdAt < ttlMs
        ) {
          return parsed.key;
        }
      }
    } catch {
      // Ignore storage access failures
    }
  }

  const nextKey = generateIdempotencyKey(prefix);
  if (typeof window !== 'undefined') {
    try {
      const entry: StoredIdempotencyEntry = {
        fingerprint,
        key: nextKey,
        createdAt: now,
      };
      window.sessionStorage.setItem(storageKey, JSON.stringify(entry));
    } catch {
      // Ignore storage access failures
    }
  }
  return nextKey;
}

export function rotateScopedIdempotencyKey(
  storageKey: string,
  prefix: string,
  fingerprint: string
): string {
  const nextKey = generateIdempotencyKey(prefix);
  if (typeof window !== 'undefined') {
    try {
      const entry: StoredIdempotencyEntry = {
        fingerprint,
        key: nextKey,
        createdAt: Date.now(),
      };
      window.sessionStorage.setItem(storageKey, JSON.stringify(entry));
    } catch {
      // Ignore storage access failures
    }
  }
  return nextKey;
}

export function clearScopedIdempotencyKey(storageKey: string): void {
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Ignore storage access failures
    }
  }
}
