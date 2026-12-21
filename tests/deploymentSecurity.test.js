import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));

test('deployment CSP blocks inline JavaScript and framing', () => {
  const headers = config.headers.find((entry) => entry.source === '/(.*)').headers;
  const csp = headers.find((header) => header.key === 'Content-Security-Policy').value;
  assert.match(csp, /script-src 'self'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  assert.match(csp, /frame-ancestors 'none'/);
  // Phase 1 (owner decision D3): OneSignal stripped — no push origins in CSP.
  assert.doesNotMatch(csp, /onesignal/i);
  assert.equal(headers.find((header) => header.key === 'Strict-Transport-Security').value.includes('max-age='), true);
});

test('theme preboot script is external and included in offline assets', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  const script = await readFile(new URL('../public/preboot.js', import.meta.url), 'utf8');
  assert.match(html, /<script src="\/preboot\.js"><\/script>/);
  assert.match(worker, /'\/preboot\.js'/);
  assert.match(script, /rankvolt_prod_state_v1/);
  assert.match(script, /rankos_prod_state_v4/); // legacy devices keep their key
  const rewrite = config.rewrites.find((entry) => entry.destination === '/index.html');
  assert.ok(rewrite.source.includes('preboot'));
});
