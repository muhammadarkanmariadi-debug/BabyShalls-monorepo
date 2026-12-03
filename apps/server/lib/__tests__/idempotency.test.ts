import test from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import type Redis from 'ioredis';
import { createIdempotencyStore } from '../idempotency-store';
import { canonicalizeJson, runWithIdempotency } from '../../middleware/idempotency';

test('IdempotencyStore (in-memory): acquire, in-flight conflict, complete, and release', async () => {
  const store = createIdempotencyStore({ useRedis: () => false, redisClient: null });
  const key = 'idem:test:order:1';

  const first = await store.acquire(key, 'hash-abc', 60);
  assert.equal(first.acquired, true);

  const second = await store.acquire(key, 'hash-abc', 60);
  assert.equal(second.acquired, false);
  if (!second.acquired) {
    assert.equal(second.record.status, 'IN_PROGRESS');
    assert.equal(second.record.requestHash, 'hash-abc');
  }

  await store.complete(key, 'hash-abc', 201, { success: true, orderId: 'ORD-1' }, 60);

  const third = await store.acquire(key, 'hash-abc', 60);
  assert.equal(third.acquired, false);
  if (!third.acquired) {
    assert.equal(third.record.status, 'COMPLETED');
    assert.equal(third.record.requestHash, 'hash-abc');
    assert.equal(third.record.statusCode, 201);
    assert.deepEqual(third.record.body, { success: true, orderId: 'ORD-1' });
  }

  await store.release(key);
  const afterRelease = await store.acquire(key, 'hash-abc', 60);
  assert.equal(afterRelease.acquired, true);
});

test('IdempotencyStore (Redis): uses Redis SET NX EX and falls back to memory when Redis throws', async () => {
  const kv = new Map<string, string>();
  let shouldThrow = false;

  const mockRedis = {
    async set(key: string, value: string, ...args: unknown[]) {
      if (shouldThrow) throw new Error('ECONNREFUSED');
      const isNx = args.includes('NX');
      if (isNx && kv.has(key)) return null;
      kv.set(key, value);
      return 'OK';
    },
    async get(key: string) {
      if (shouldThrow) throw new Error('ECONNREFUSED');
      return kv.get(key) ?? null;
    },
    async del(key: string) {
      if (shouldThrow) throw new Error('ECONNREFUSED');
      return kv.delete(key) ? 1 : 0;
    },
  } as unknown as Redis;

  const store = createIdempotencyStore({
    useRedis: () => true,
    redisClient: mockRedis,
  });

  const acq1 = await store.acquire('idem:redis:1', 'h1', 60);
  assert.equal(acq1.acquired, true);
  assert.equal(kv.has('idem:redis:1'), true);

  await store.complete('idem:redis:1', 'h1', 200, { ok: true }, 60);
  const acq2 = await store.acquire('idem:redis:1', 'h1', 60);
  assert.equal(acq2.acquired, false);
  if (!acq2.acquired) {
    assert.equal(acq2.record.status, 'COMPLETED');
    assert.equal(acq2.record.requestHash, 'h1');
    assert.deepEqual(acq2.record.body, { ok: true });
  }

  shouldThrow = true;
  const fallbackAcq = await store.acquire('idem:redis:2', 'h2', 60);
  assert.equal(fallbackAcq.acquired, true);
  await store.complete('idem:redis:2', 'h2', 201, { fallback: true }, 60);

  const fallbackReplay = await store.acquire('idem:redis:2', 'h2', 60);
  assert.equal(fallbackReplay.acquired, false);
  if (!fallbackReplay.acquired) {
    assert.equal(fallbackReplay.record.status, 'COMPLETED');
    assert.equal(fallbackReplay.record.requestHash, 'h2');
    assert.deepEqual(fallbackReplay.record.body, { fallback: true });
  }
});

test('runWithIdempotency: canonical JSON replay, payload conflict (422), in-flight (409), and key validation', async () => {
  const store = createIdempotencyStore({ useRedis: () => false, redisClient: null });
  const app = new Hono();
  let executionCount = 0;

  app.post('/api/test-mutation', async (c) => {
    const rawBody = await c.req.text();
    return runWithIdempotency(
      c,
      rawBody,
      async () => {
        executionCount += 1;
        return {
          status: 201,
          body: { success: true, count: executionCount, payload: JSON.parse(rawBody) },
        };
      },
      { required: true, store }
    );
  });

  // Missing key when required -> 400 IDEMPOTENCY_KEY_REQUIRED
  const resMissing = await app.request('/api/test-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item: 'book-1' }),
  });
  assert.equal(resMissing.status, 400);
  assert.equal(((await resMissing.json()) as { code: string }).code, 'IDEMPOTENCY_KEY_REQUIRED');

  // Invalid key format -> 400 INVALID_IDEMPOTENCY_KEY
  const resInvalid = await app.request('/api/test-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'bad' },
    body: JSON.stringify({ item: 'book-1' }),
  });
  assert.equal(resInvalid.status, 400);
  assert.equal(((await resInvalid.json()) as { code: string }).code, 'INVALID_IDEMPOTENCY_KEY');

  const key = `order-test-key-${Date.now()}`;
  const res1 = await app.request('/api/test-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ item: 'book-1', qty: 1, meta: { b: 2, a: 1 } }),
  });
  assert.equal(res1.status, 201);
  assert.equal(res1.headers.get('Idempotency-Replayed'), null);

  // Equivalent canonical JSON (different key ordering & whitespace) replays 201
  const res2 = await app.request('/api/test-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: '{  "meta": { "a": 1, "b": 2 }, "qty": 1, "item": "book-1" }',
  });
  assert.equal(res2.status, 201);
  assert.equal(res2.headers.get('Idempotency-Replayed'), 'true');
  assert.equal(executionCount, 1);

  // Different payload -> 422 IDEMPOTENCY_CONFLICT
  const resConflict = await app.request('/api/test-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ item: 'book-2', qty: 2 }),
  });
  assert.equal(resConflict.status, 422);
  assert.equal(((await resConflict.json()) as { code: string }).code, 'IDEMPOTENCY_CONFLICT');
});

test('runWithIdempotency: isolates identical keys across different users (prevents IDOR)', async () => {
  const store = createIdempotencyStore({ useRedis: () => false, redisClient: null });
  const app = new Hono<{ Variables: { user: { id: string } } }>();

  app.use('/api/orders', async (c, next) => {
    const uid = c.req.header('x-test-user') || 'user-a';
    c.set('user', { id: uid });
    await next();
  });

  app.post('/api/orders', async (c) => {
    const rawBody = await c.req.text();
    return runWithIdempotency(
      c,
      rawBody,
      async () => ({
        status: 201,
        body: { owner: c.get('user').id },
      }),
      { required: true, store }
    );
  });

  const sharedKey = `shared-idem-key-${Date.now()}`;
  const resA = await app.request('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-test-user': 'user-a',
      'Idempotency-Key': sharedKey,
    },
    body: JSON.stringify({ qty: 1 }),
  });
  assert.equal(resA.status, 201);
  assert.deepEqual(await resA.json(), { owner: 'user-a' });

  const resB = await app.request('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-test-user': 'user-b',
      'Idempotency-Key': sharedKey,
    },
    body: JSON.stringify({ qty: 1 }),
  });
  assert.equal(resB.status, 201);
  assert.equal(resB.headers.get('Idempotency-Replayed'), null);
  assert.deepEqual(await resB.json(), { owner: 'user-b' });
});

test('runWithIdempotency: releases lock on 4xx/5xx so caller can fix and retry with same key', async () => {
  const store = createIdempotencyStore({ useRedis: () => false, redisClient: null });
  const app = new Hono();
  let failOnce = true;

  app.post('/api/retryable', async (c) => {
    const rawBody = await c.req.text();
    return runWithIdempotency(
      c,
      rawBody,
      async () => {
        if (failOnce) {
          failOnce = false;
          return { status: 409, body: { success: false, code: 'INSUFFICIENT_STOCK' } };
        }
        return { status: 201, body: { success: true } };
      },
      { required: true, store }
    );
  });

  const key = `retry-key-${Date.now()}`;
  const body = JSON.stringify({ item: 'book-1' });

  const first = await app.request('/api/retryable', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body,
  });
  assert.equal(first.status, 409);

  const second = await app.request('/api/retryable', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body,
  });
  assert.equal(second.status, 201);
});

test('runWithIdempotency: concurrent in-flight request returns 409 IDEMPOTENCY_IN_PROGRESS', async () => {
  const store = createIdempotencyStore({ useRedis: () => false, redisClient: null });
  const app = new Hono();
  let releaseHandler!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseHandler = resolve;
  });

  app.post('/api/slow-mutation', async (c) => {
    const rawBody = await c.req.text();
    return runWithIdempotency(
      c,
      rawBody,
      async () => {
        await gate;
        return { status: 201, body: { success: true } };
      },
      { store }
    );
  });

  const key = `inflight-key-${Date.now()}`;
  const req1Promise = app.request('/api/slow-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ a: 1 }),
  });

  await new Promise((r) => setTimeout(r, 15));

  const res2 = await app.request('/api/slow-mutation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ a: 1 }),
  });
  assert.equal(res2.status, 409);
  const json2 = (await res2.json()) as { code: string };
  assert.equal(json2.code, 'IDEMPOTENCY_IN_PROGRESS');

  releaseHandler();
  const res1 = await req1Promise;
  assert.equal(res1.status, 201);
});

test('canonicalizeJson normalizes nested object key order', () => {
  const a = canonicalizeJson('{"z":1,"a":{"d":4,"c":3}}');
  const b = canonicalizeJson('{\n "a": { "c": 3, "d": 4 },\n "z": 1\n}');
  assert.equal(a, b);
});
