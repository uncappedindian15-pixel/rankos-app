import test from 'node:test';
import assert from 'node:assert/strict';
import { methodGuard, parseInput } from '../api/_lib/http.js';
import { z } from 'zod';

function responseMock() {
  return {
    headers: {}, statusCode: null, payload: null, ended: false,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; },
    end() { this.ended = true; return this; }
  };
}

test('API rejects an unlisted browser origin without granting CORS access', () => {
  const previous = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = 'https://rankos.example';
  const res = responseMock();
  const accepted = methodGuard({ method: 'POST', headers: { origin: 'https://attacker.example' } }, res);
  assert.equal(accepted, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.payload.error, 'ORIGIN_NOT_ALLOWED');
  assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
  if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
  else process.env.ALLOWED_ORIGINS = previous;
});

test('API preflight only grants CORS to an explicitly allowed origin', () => {
  const previous = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = 'https://rankos.example';
  const res = responseMock();
  const accepted = methodGuard({ method: 'OPTIONS', headers: { origin: 'https://rankos.example' } }, res);
  assert.equal(accepted, false);
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['Access-Control-Allow-Origin'], 'https://rankos.example');
  if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
  else process.env.ALLOWED_ORIGINS = previous;
});

test('zod request parsing returns a generic client-safe validation error', () => {
  const schema = z.object({ testId: z.string().min(1).max(180) });
  assert.throws(() => parseInput(schema, { testId: '' }), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.code, 'INVALID_REQUEST');
    assert.equal(error.message, 'Request input is invalid.');
    return true;
  });
});
