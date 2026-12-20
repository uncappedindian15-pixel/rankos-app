import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const clientFirebase = await readFile(new URL('../src/services/firebase.js', import.meta.url), 'utf8');

test('raw legacy paper collections are not client-readable', () => {
  for (const collection of ['tests', 'test_questions']) {
    const start = rules.indexOf(`match /${collection}/`);
    assert.notEqual(start, -1, `${collection} rules block exists`);
    const next = rules.indexOf('\n    match ', start + 1);
    const block = rules.slice(start, next === -1 ? rules.length : next);
    assert.match(block, /allow read, write: if isAdmin\(\);/);
  }
  assert.doesNotMatch(clientFirebase, /getDocs\(collection\(firestoreDb, ['"]tests['"]\)\)/);
  assert.doesNotMatch(clientFirebase, /getDoc\(doc\(firestoreDb, ['"](?:test_questions|tests)['"]/);
});
