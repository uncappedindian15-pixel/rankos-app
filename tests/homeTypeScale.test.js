import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

/**
 * The owner's complaint was "irregular sizes everywhere, big text everywhere".
 * Home is now on one audited ramp, and this test keeps it that way: adding a
 * 14px / 16px / text-lg one-off to the dashboard fails CI instead of quietly
 * re-introducing visual noise.
 *
 *   11  micro labels (.rk-micro / meta)     15  section heading
 *   12  row titles, buttons                 17  screen greeting
 *   13  card titles, tile titles, values    18/20  readiness ring hero (sm)
 */
const ALLOWED_SIZES = new Set([
  'text-[11px]',
  'text-[12px]',
  'text-[13px]',
  'text-[15px]',
  'text-[17px]',
  'text-[18px]',
  'text-[20px]',
  'text-[var(--rk-type-xs)]',
  'text-[var(--rk-type-sm)]',
]);

// 10 = chips/icon wells, 12 = rows, 14 = cards/tiles/CTA, pill = rounded-full.
const ALLOWED_RADII = new Set(['rounded-[10px]', 'rounded-[12px]', 'rounded-[14px]', 'rounded-full']);

const TYPE_CLASS = /text-\[[\d.]+px\]|text-\[var\(--rk-type-[a-z]+\)\]|text-(?:xs|sm|base|lg|xl|2xl|3xl|4xl|5xl)\b/g;
const RADIUS_CLASS = /rounded-\[[\d.]+px\]/g;

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');
const unique = (matches) => [...new Set(matches || [])];

test('home dashboard uses only the audited type scale', async () => {
  const source = await read('src/features/home/MissionCockpit.jsx');
  const offenders = unique(source.match(TYPE_CLASS)).filter((c) => !ALLOWED_SIZES.has(c));
  assert.deepEqual(offenders, [], 'Home has off-scale type sizes');
});

test('home dashboard uses only the audited radius scale', async () => {
  const source = await read('src/features/home/MissionCockpit.jsx');
  const offenders = unique(source.match(RADIUS_CLASS)).filter((c) => !ALLOWED_RADII.has(c));
  assert.deepEqual(offenders, [], 'Home has off-scale corner radii');
});

test('home eyebrows all go through the one micro-label class', async () => {
  const source = await read('src/features/home/MissionCockpit.jsx');
  assert.doesNotMatch(source, /rk-kicker/, 'Home must use .rk-micro, not .rk-kicker');
  assert.doesNotMatch(source, /uppercase tracking-\[0\.(?:0[89]|1[0-9]|2[0-9])em\]/, 'no wide-tracked uppercase labels');
});

test('app shell (drawer + top bar) has no wide-tracked uppercase labels left', async () => {
  const source = await read('src/app/App.jsx');
  assert.doesNotMatch(source, /uppercase tracking-\[0\.(?:1[2-9]|2[0-9])em\]/, 'use .rk-micro for labels');
});

test('mobile text scaling cannot inflate the audited ramp', async () => {
  const css = await read('index.css');
  assert.match(css, /-webkit-text-size-adjust:\s*100%/);
  // The 16px iOS focus-zoom floor must stay scoped to iOS; on Android it forced
  // inputs/selects to 16px inside 11-13px rows.
  const guard = css.match(/@supports \(-webkit-touch-callout: none\) \{[\s\S]{0,400}?font-size: max\(16px, 1em\)/);
  assert.ok(guard, 'iOS-only focus-zoom guard expected');
});
