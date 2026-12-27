import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = new URL('../', import.meta.url);
const exempt = new Set(['src/features/home', 'src/features/admin']);

async function jsxSources(directory = 'src') {
  const entries = await readdir(new URL(`${directory}/`, root), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await jsxSources(relative));
    else if (/\.[jt]sx?$/.test(entry.name)) files.push(relative);
  }
  return files;
}

test('shared UI keeps arbitrary text sizes at the 12px floor', async () => {
  const offenders = [];
  for (const file of await jsxSources()) {
    if ([...exempt].some((directory) => file.startsWith(`${directory}/`))) continue;
    const source = await readFile(new URL(file, root), 'utf8');
    const matches = source.matchAll(/text-\[((?:[0-9]|1[01])(?:\.\d+)?)px\]|fontSize:\s*((?:[0-9]|1[01])(?:\.\d+)?)\b/g);
    for (const match of matches) offenders.push(`${file}: ${match[1] || match[2]}px`);
  }
  assert.deepEqual(offenders, [], 'Shared screens must not reintroduce sub-12px type');
});

test('legacy kickers use the canonical mono-label ramp without shrinking Hindi text', async () => {
  const css = await readFile(new URL('index.css', root), 'utf8');
  const kicker = css.match(/\.rk-kicker\s*\{([^}]+)\}/);
  assert.ok(kicker, 'rk-kicker must remain available to existing screens');
  assert.match(kicker[1], /font-size:\s*12px/);
  assert.match(kicker[1], /line-height:\s*1;/);
  assert.match(kicker[1], /font-weight:\s*700/);
  assert.match(kicker[1], /letter-spacing:\s*0\.16em/);
  assert.match(css, /\[data-lang="hi"\] \.rk-kicker/);
  assert.match(css, /\.rk-micro\s*\{[^}]*font-size:\s*11px/s);
});
