import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/services/firebase.js', import.meta.url), 'utf8');

test('Firestore catalog fallback reads have explicit document caps', () => {
  for (const [collectionName, cap] of [['test_meta', '1000'], ['notes', '1000'], ['exam_config', '200'], ['exam_votes', '2000']]) {
    const query = new RegExp(`getDocs\\(query\\(collection\\(firestoreDb, ['"]${collectionName}['"]\\), limit\\(${cap}\\)\\)\\)`);
    assert.match(source, query, `${collectionName} fallback query should cap document reads`);
  }
});
