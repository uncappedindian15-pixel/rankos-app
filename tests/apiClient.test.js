import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequestWithAuth, ApiClientError } from '../src/services/apiClientCore.js';

function response(status, payload) {
  return { status, ok: status >= 200 && status < 300, json: async () => payload };
}

test('expired Firebase token is refreshed once and request is retried', async () => {
  const tokenCalls = [];
  const requests = [];
  const payload = await apiRequestWithAuth('/api/example', { ok: true }, {
    getIdToken: async (force = false) => {
      tokenCalls.push(force);
      return force ? 'fresh-token' : 'old-token';
    },
    fetchImpl: async (url, init) => {
      requests.push({ url, authorization: init.headers.Authorization });
      return requests.length === 1
        ? response(401, { ok: false, error: 'TOKEN_EXPIRED' })
        : response(200, { ok: true, result: 'retried' });
    }
  });
  assert.deepEqual(tokenCalls, [false, true]);
  assert.deepEqual(requests.map((item) => item.authorization), ['Bearer old-token', 'Bearer fresh-token']);
  assert.equal(payload.result, 'retried');
});

test('token refresh is attempted at most once', async () => {
  let calls = 0;
  await assert.rejects(apiRequestWithAuth('/api/example', {}, {
    getIdToken: async () => (++calls === 1 ? 'old-token' : 'fresh-token'),
    fetchImpl: async () => response(401, { ok: false, error: 'TOKEN_EXPIRED', message: 'expired' })
  }), (error) => error instanceof ApiClientError && error.code === 'TOKEN_EXPIRED');
  assert.equal(calls, 2);
});
