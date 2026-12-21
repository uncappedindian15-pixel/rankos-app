import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

// Phase 1 (owner decision D4): all legacy art/avatars were deleted and the
// service worker must NOT precache any of them — instant first paint wins.
test('Android viewport rescue does not replace OAuth callback URLs', async () => {
  const main = await readFile(new URL('main.jsx', root), 'utf8');
  assert.match(main, /!hasOAuthCallbackParams\(window\.location\)/);
  assert.match(main, /window\.location\.replace\(window\.location\.href\)/);
});

test('service worker precaches no legacy artwork or avatars (v4)', async () => {
  const worker = await readFile(new URL('sw.js', root), 'utf8');
  assert.doesNotMatch(worker, /\/art\//);
  assert.doesNotMatch(worker, /\/avatars\//);
  assert.doesNotMatch(worker, /doctor-in-making/);
  assert.match(worker, /rankvolt-v4-prod/);
  assert.match(worker, /url\.pathname === '\/'/);
  assert.match(worker, /oauthQueryKeys\.some/);
});
