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

test('captures OAuth boot state before Supabase client initialization and declares mobile viewport bounds', async () => {
  const supabase = await readFile(new URL('src/lib/supabase.ts', root), 'utf8');
  const html = await readFile(new URL('index.html', root), 'utf8');
  const css = await readFile(new URL('index.css', root), 'utf8');
  const captureIndex = supabase.indexOf('export const BOOTED_FROM_OAUTH = /[?&#](code|access_token|refresh_token)=/.test(window.location.href)');
  const clientIndex = supabase.indexOf('client = createClient(');
  assert.ok(captureIndex >= 0 && captureIndex < clientIndex);
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1\.0, minimum-scale=1\.0, viewport-fit=cover"/);
  assert.match(css, /html, body\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*100%;[^}]*overflow-x:\s*clip;/s);
  assert.match(css, /#root\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*100%;[^}]*overflow-x:\s*clip;/s);
});

test('service worker precaches no legacy artwork or avatars (v19-drawer-admin-density)', async () => {
  const worker = await readFile(new URL('sw.js', root), 'utf8');
  assert.doesNotMatch(worker, /\/art\//);
  assert.doesNotMatch(worker, /\/avatars\//);
  assert.doesNotMatch(worker, /doctor-in-making/);
  assert.doesNotMatch(worker, /\/icon-(192|512|maskable)/);
  // Cache name must match the release; activation purges every older shell.
  assert.match(worker, /const CACHE_NAME = 'rankvolt-v19-drawer-admin-density'/);
  assert.match(worker, /RUNTIME_CACHE_MAX_ITEMS/);
  assert.match(worker, /trimCache/);
  assert.match(worker, /'\/manifest\.json'/);
  assert.match(worker, /req\.mode === 'navigate'/);
  assert.match(worker, /oauthQueryKeys\.some/);
});
