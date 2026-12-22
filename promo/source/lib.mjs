// Shared brand tokens + headless-Chromium renderer. Values mirror the app (index.css, public/rankvolt-icon.svg).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import chromium, { inflate, setupLambdaEnvironment } from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

export const HERE = fileURLToPath(new URL('.', import.meta.url));
export const OUT = join(HERE, '..');
export const REPO = join(HERE, '..', '..');
const NM = join(HERE, 'node_modules');

export const C = {
  bg: '#040508', bg2: '#080A10', theme: '#07090F', s1: '#0B0E15', s2: '#121722', s3: '#1A2130',
  ink: '#F5F3EE', ink2: '#D8D4CA', muted: '#9198A8',
  gold: '#E6BE73', goldBright: '#FAEAAC', goldInk: '#F8E2A8', goldDeep: '#C49742',
  ctaTop: '#FFF0C2', boltTop: '#FFF2C6', tileTop: '#16233F',
  green: '#22C58B', red: '#F25570', cobalt: '#2557F5', ice: '#93C5FD',
  navyInk: '#0B1221', goldOnLight: '#A96B00', goldOnLightTop: '#E0A628',
};

export const BOLT_D = 'M293.3 42.7 L106.7 288 h117.3 L197.3 469.3 L405.3 213.3 H282.7 Z';
export const BOLT_BOX = { x: 106.7, y: 42.7, w: 298.6, h: 426.6 };
export const ICON_SVG = readFileSync(join(REPO, 'public/rankvolt-icon.svg'), 'utf8');

const b64 = (p) => readFileSync(join(NM, p)).toString('base64');
const face = (family, pkg, file, weight, range) =>
  `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;font-display:block;` +
  `src:url(data:font/woff2;base64,${b64(`@fontsource/${pkg}/files/${file}`)}) format('woff2');unicode-range:${range};}`;

const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const DEVA = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+25CC,U+A830-A839,U+A8E0-A8FF';

export function fontCSS() {
  const fams = [
    ['Space Grotesk', 'space-grotesk', [500, 700]],
    ['Plus Jakarta Sans', 'plus-jakarta-sans', [400, 500, 600, 700, 800]],
    ['JetBrains Mono', 'jetbrains-mono', [500, 700]],
  ];
  let css = '';
  for (const [family, pkg, weights] of fams) {
    for (const w of weights) {
      css += face(family, pkg, `${pkg}-latin-${w}-normal.woff2`, w, LATIN);
      css += face(family, pkg, `${pkg}-latin-ext-${w}-normal.woff2`, w, LATIN_EXT);
    }
  }
  for (const w of [400, 500, 600, 700]) {
    css += face('Noto Sans Devanagari', 'noto-sans-devanagari', `noto-sans-devanagari-devanagari-${w}-normal.woff2`, w, DEVA);
  }
  return css;
}

export async function launch() {
  const bin = join(NM, '@sparticuz/chromium/bin');
  await inflate(join(bin, 'al2023.tar.br')); // ships NSS/NSPR libs the base image lacks
  setupLambdaEnvironment(join(tmpdir(), 'al2023', 'lib'));
  return puppeteer.launch({
    executablePath: await chromium.executablePath(),
    headless: 'shell',
    args: [...chromium.args, '--font-render-hinting=none', '--force-color-profile=srgb', '--hide-scrollbars'],
  });
}

/** Render body HTML to a PNG of exactly width x height. Fails loudly if any @font-face didn't load. */
export async function render(browser, { body, width, height, out, transparent = false, css = '' }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>${fontCSS()}
     *{margin:0;padding:0;box-sizing:border-box}
     html,body{width:${width}px;height:${height}px;overflow:hidden;background:transparent}
     body{font-family:'Plus Jakarta Sans','Noto Sans Devanagari',sans-serif;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
     ${css}</style></head><body>${body}</body></html>`,
    { waitUntil: 'load' },
  );
  await page.evaluate(() => document.fonts.ready);
  const bad = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'error').map((f) => `${f.family} ${f.weight}`));
  if (bad.length) throw new Error(`Font load failed: ${bad.join(', ')}`);
  await page.screenshot({ path: out, omitBackground: transparent, clip: { x: 0, y: 0, width, height } });
  await page.close();
  return out;
}
