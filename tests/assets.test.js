import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('all artwork cached by the service worker exists as WebP', async () => {
  const worker = await readFile(new URL('sw.js', root), 'utf8');
  const paths = [...worker.matchAll(/'\/(art\/[^']+\.webp)'/g)].map((match) => match[1]);
  assert.ok(paths.length > 0);
  for (const path of paths) {
    const info = await stat(new URL(`public/${path}`, root));
    assert.ok(info.size > 0, `${path} should not be empty`);
  }
});
