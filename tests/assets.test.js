import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

// Phase 1 (owner decision D4): all legacy art/avatars were deleted and the
// service worker must NOT precache any of them — instant first paint wins.
test('service worker precaches no legacy artwork or avatars (v3)', async () => {
  const worker = await readFile(new URL('sw.js', root), 'utf8');
  assert.doesNotMatch(worker, /\/art\//);
  assert.doesNotMatch(worker, /\/avatars\//);
  assert.doesNotMatch(worker, /doctor-in-making/);
  assert.match(worker, /rankvolt-v3-prod/);
});
