import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

function selectorBlock(source, selector) {
  const selectorStart = source.indexOf(selector);
  assert.notEqual(selectorStart, -1, `Missing CSS selector: ${selector}`);
  const open = source.indexOf('{', selectorStart + selector.length);
  const close = source.indexOf('\n}', open);
  assert.ok(open >= 0 && close > open, `Missing CSS block: ${selector}`);
  return source.slice(open + 1, close);
}

function token(block, name) {
  const match = block.match(new RegExp(`--${name}\s*:\s*([^;]+)`));
  assert.ok(match, `Missing token: --${name}`);
  return match[1].trim();
}

function resolveToken(block, name, seen = new Set()) {
  const value = token(block, name);
  const reference = value.match(/^var\((--[\w-]+)\)$/);
  if (!reference) return value;
  assert.ok(!seen.has(reference[1]), `Circular token reference: ${reference[1]}`);
  seen.add(reference[1]);
  return resolveToken(block, reference[1].slice(2), seen);
}

function color(value) {
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
    return {
      r: parseInt(value.slice(1, 3), 16),
      g: parseInt(value.slice(3, 5), 16),
      b: parseInt(value.slice(5, 7), 16),
      a: 1,
    };
  }
  const match = value.match(/^rgba?\(([^)]+)\)$/);
  assert.ok(match, `Unsupported color: ${value}`);
  const [r, g, b, a = 1] = match[1].split(',').map((part) => Number(part.trim()));
  return { r, g, b, a };
}

function over(foreground, background) {
  const alpha = foreground.a;
  return {
    r: Math.round(foreground.r * alpha + background.r * (1 - alpha)),
    g: Math.round(foreground.g * alpha + background.g * (1 - alpha)),
    b: Math.round(foreground.b * alpha + background.b * (1 - alpha)),
    a: 1,
  };
}

function luminance({ r, g, b }) {
  const channels = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function assertAA(label, foreground, background) {
  const ratio = contrast(foreground, background);
  assert.ok(ratio >= 4.5, `${label} must clear 4.5:1; measured ${ratio.toFixed(2)}:1`);
}

async function themeBlocks() {
  const [index, soft] = await Promise.all([read('index.css'), read('src/design-system/soft-ui.css')]);
  return {
    baseLight: selectorBlock(index, ':root,\n[data-theme="light"]'),
    baseDark: selectorBlock(index, '[data-theme="dark"]'),
    softLight: selectorBlock(soft, '.rankvolt-root[data-accent="soft"]'),
    softDark: selectorBlock(soft, '.rankvolt-root[data-accent="soft"][data-theme="dark"]'),
    index,
    soft,
  };
}

test('base and soft themes define readable accent text and accent ink', async () => {
  const { baseLight, baseDark, softLight, softDark } = await themeBlocks();
  for (const block of [baseLight, baseDark, softLight, softDark]) {
    assert.match(block, /--rk-accent-text\s*:/);
    assert.match(block, /--rk-accent-ink\s*:/);
  }
});

test('soft themes keep complete semantic chips and one action ink per scope', async () => {
  const { softLight, softDark, soft } = await themeBlocks();
  for (const [name, block] of [['light', softLight], ['dark', softDark]]) {
    for (const tokenName of [
      'action-ink', 'success-ink', 'success-soft', 'success-border',
      'danger-ink', 'danger-soft', 'danger-border',
    ]) {
      assert.match(block, new RegExp(`--rk-${tokenName}\s*:`), `${name}: --rk-${tokenName}`);
    }
    assert.equal((block.match(/--rk-action-ink\s*:/g) || []).length, 1, `${name} action ink is duplicated`);
  }
  assert.equal((soft.match(/--rk-action-ink\s*:/g) || []).length, 2);
});

test('resolved accent, action, gold, and semantic pairs clear WCAG AA', async () => {
  const { baseLight, baseDark, softLight, softDark } = await themeBlocks();
  for (const [name, block] of [
    ['base light', baseLight], ['base dark', baseDark],
    ['soft light', softLight], ['soft dark', softDark],
  ]) {
    const canvas = color(resolveToken(block, 'rk-bg-0'));
    const surface = color(resolveToken(block, 'rk-surface-1'));
    const accentFill = color(resolveToken(block, 'rk-accent'));
    const accentText = color(resolveToken(block, 'rk-accent-text'));
    const accentInk = color(resolveToken(block, 'rk-accent-ink'));
    const accentSoft = color(resolveToken(block, 'rk-accent-soft'));
    const actionInk = color(resolveToken(block, 'rk-action-ink'));
    const actionSoft = color(resolveToken(block, 'rk-action-soft'));
    const goldFill = color(resolveToken(block, 'rk-gold'));
    const goldInk = color(resolveToken(block, 'rk-gold-cta-ink'));

    assertAA(`${name} accent text`, accentText, accentFill);
    assertAA(`${name} accent ink on accent tint`, accentInk, accentSoft.a < 1 ? over(accentSoft, canvas) : accentSoft);
    assertAA(`${name} action ink on action tint`, actionInk, actionSoft.a < 1 ? over(actionSoft, canvas) : actionSoft);
    assertAA(`${name} gold CTA`, goldInk, goldFill);

    if (name.startsWith('soft')) {
      for (const semantic of ['success', 'danger']) {
        const ink = color(resolveToken(block, `rk-${semantic}-ink`));
        const softFill = color(resolveToken(block, `rk-${semantic}-soft`));
        assertAA(`${name} ${semantic} chip`, ink, softFill.a < 1 ? over(softFill, surface) : softFill);
      }
    }
  }
});

test('soft foundation does not overwrite base elevation or shrink exam-chip targets', async () => {
  const { soft } = await themeBlocks();
  const foundation = selectorBlock(soft, ':root');
  assert.doesNotMatch(foundation, /--rk-elev-[12]\s*:/);
  assert.match(foundation, /--rk-tap-min:\s*44px/);
  const examChip = selectorBlock(soft, '.rk-exam-chip');
  assert.match(examChip, /min-height:\s*var\(--rk-tap-min\)/);
  assert.match(examChip, /min-width:\s*var\(--rk-tap-min\)/);
});

test('admin tabs retain the shared 44px touch floor without a 40px override', async () => {
  const { index } = await themeBlocks();
  const tabs = selectorBlock(index, '.rv-admin-tabs button');
  assert.match(tabs, /min-height:\s*var\(--rk-tap-min\)/);
  assert.doesNotMatch(tabs, /min-height:\s*40px/);
});

test('custom commission badge uses the 12px type token instead of the micro class', async () => {
  const source = await read('src/features/growth/PartnerStudioScreen.jsx');
  const badge = source.match(/<span className="[^"]*rk-pill-gold[^"]*">Custom<\/span>/);
  assert.ok(badge, 'Custom commission badge must remain present');
  assert.doesNotMatch(badge[0], /rk-micro/);
  assert.match(badge[0], /text-\[var\(--rk-type-xs\)\]/);
});

test('small partner, referral, and ultra actions keep explicit 44px targets', async () => {
  const cases = [
    ['src/features/admin/PartnersAdminPanel.jsx', 'Channel <ExternalLink'],
    ['src/features/growth/ReferEarnScreen.jsx', 'View Pass →'],
    ['src/ultra/ArcadeAndFocus.jsx', 'Chase →'],
    ['src/ultra/motion.jsx', '<span>Leaderboard</span>'],
  ];
  for (const [file, label] of cases) {
    const source = await read(file);
    assert.ok(source.includes(label), `${file} must contain ${label}`);
    const start = source.lastIndexOf('className=', source.indexOf(label));
    const end = source.indexOf('>', source.indexOf(label));
    const control = source.slice(start, end);
    assert.match(control, /min-h-\[44px\]/, file);
    assert.match(control, /min-w-\[44px\]/, file);
  }
});

test('Mission actionable labels use the Home 12/13px ramp and the header cannot shrink below 44px', async () => {
  const source = await read('src/features/home/MissionCockpit.jsx');
  const cases = [
    ['>{tool.label}</span>', /text-\[13px\]/],
    ['aria-label="Add target"', /text-\[var\(--rk-type-xs\)\]/],
    ['+ {preset}', /text-\[var\(--rk-type-xs\)\]/],
    ['Unlock all 5 exams', /text-\[var\(--rk-type-xs\)\]/],
    ['Refer &amp; Earn', /text-\[var\(--rk-type-xs\)\]/],
    ['Practice more →', /text-\[var\(--rk-type-xs\)\]/],
  ];
  for (const [label, expected] of cases) {
    const index = source.indexOf(label);
    assert.ok(index >= 0, `Missing Mission control: ${label}`);
    const start = source.lastIndexOf('<', index);
    const end = source.indexOf('>', index);
    const control = source.slice(start, end + 1);
    assert.doesNotMatch(control, /text-\[11px\]/, label);
    assert.match(control, expected, label);
  }
  const shell = await read('src/app/Shell.jsx');
  assert.match(shell, /min-h-\[44px\] min-w-\[44px\] max-w-\[112px\] sm:max-w-none/);
});
