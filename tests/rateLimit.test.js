import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enforceRateLimit } from '../api/_lib/rateLimit.js';

function responseMock() {
  return {
    headers: {}, statusCode: null, payload: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; }
  };
}

test('per-instance rate limiter rejects requests after the configured budget', async () => {
  const req = { url: '/api/test-rate-limit-test', headers: { 'x-forwarded-for': '198.51.100.41' } };
  const first = responseMock();
  const second = responseMock();
  assert.equal(await enforceRateLimit(req, first, { limit: 1, windowSeconds: 60 }), true);
  assert.equal(await enforceRateLimit(req, second, { limit: 1, windowSeconds: 60 }), false);
  assert.equal(second.statusCode, 429);
  assert.equal(second.payload.error, 'RATE_LIMITED');
  assert.equal(second.headers['Retry-After'], '60');
});

test('shared Upstash limiter uses its atomic counter response', async () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevFetch = globalThis.fetch;
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example/';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
  let request;
  globalThis.fetch = async (url, init) => {
    request = { url, init };
    return { ok: true, json: async () => ({ result: [2, 41] }) };
  };
  try {
    const res = responseMock();
    assert.equal(await enforceRateLimit({ url: '/api/shared-test', headers: { 'x-forwarded-for': '198.51.100.42' } }, res, { limit: 3, windowSeconds: 60 }), true);
    assert.equal(request.url, 'https://redis.example');
    assert.match(request.init.headers.Authorization, /^Bearer /);
    assert.equal(res.headers['X-RateLimit-Remaining'], '1');
  } finally {
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
  }
});

test('each deployed API handler invokes the shared limiter', async () => {
  for (const file of ['admin-publish-test.js', 'create-order.js', 'razorpay-webhook.js', 'start-test.js', 'submit-test.js']) {
    const source = await readFile(new URL(`../api/${file}`, import.meta.url), 'utf8');
    assert.match(source, /enforceRateLimit\(req, res/, `${file} should enforce a request limit`);
  }
});
