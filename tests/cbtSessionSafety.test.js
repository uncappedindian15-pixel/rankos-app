import test from 'node:test';
import assert from 'node:assert/strict';
import { createAttemptId } from '../src/features/cbt-engine/sessionSafety.js';

test('new attempt ids are unique and namespaced by sitting kind', () => {
  const real = createAttemptId({ id: 'test-uuid', is_published: true });
  const synthetic = createAttemptId({ id: 'weak-drill-1', isSynthetic: true });
  assert.match(real, /^att_real_/);
  assert.match(synthetic, /^att_synthetic_/);
  assert.notEqual(real, synthetic);
  assert.notEqual(createAttemptId({ id: 'test-uuid' }), createAttemptId({ id: 'test-uuid' }));
  assert.ok(real.length <= 200);
});

test('attempt id generation tolerates missing browser crypto', () => {
  const originalCrypto = globalThis.crypto;
  try {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    const id = createAttemptId({ id: 'custom-test' });
    assert.match(id, /^att_synthetic_/);
    assert.ok(id.length > 20);
  } finally {
    Object.defineProperty(globalThis, 'crypto', { value: originalCrypto, configurable: true });
  }
});
