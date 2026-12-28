// Builds promo/logo/*: vector (outlined) SVGs + PNGs + a one-page brand sheet.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from 'opentype.js';
import { C, BOLT_D, BOLT_BOX, ICON_SVG, HERE, OUT, launch, render } from './lib.mjs';

const LOGO = join(OUT, 'logo');
const font = (pkg, file) => {
  const b = readFileSync(join(HERE, 'node_modules/@fontsource', pkg, 'files', file));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const display = font('space-grotesk', 'space-grotesk-latin-700-normal.woff');
const mono = font('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff');

/** Outline text with the baseline at y=0; returns per-glyph paths and the ink box. */
function outline(f, text, size, tracking) {
  const paths = f.getPaths(text, 0, 0, size, { kerning: true, letterSpacing: tracking });
  const boxes = paths.map((p) => p.getBoundingBox()).filter((b) => b.x2 > b.x1);
  return {
    paths,
    x1: Math.min(...boxes.map((b) => b.x1)),
    x2: Math.max(...boxes.map((b) => b.x2)),
    capH: size * (f.tables.os2.sCapHeight / f.unitsPerEm),
  };
}
const d = (paths) => paths.map((p) => p.toPathData(2)).join('');

function wordmark(size, x, baseline, theme) {
  const t = outline(display, 'RankVolt', size, -0.022);
  const dx = x - t.x1;
  const [rank, volt] =
    theme === 'light' ? [C.navyInk, 'url(#vg-light)'] : theme === 'white' ? ['#FFFFFF', '#FFFFFF'] : [C.ink, 'url(#vg-dark)'];
  const grad = (id, top, bottom) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${-t.capH}" x2="0" y2="${size * 0.02}">` +
    `<stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  return {
    width: t.x2 - t.x1,
    capH: t.capH,
    defs: theme === 'light' ? grad('vg-light', '#C08A12', C.goldOnLight) : grad('vg-dark', C.boltTop, C.gold),
    body:
      `<g transform="translate(${dx.toFixed(2)} ${baseline.toFixed(2)})">` +
      `<path fill="${rank}" d="${d(t.paths.slice(0, 4))}"/>` +
      `<path fill="${volt}" d="${d(t.paths.slice(4))}"/></g>`,
  };
}

// The app tile, inlined with unique gradient ids so it can sit beside other defs.
const tileInner = ICON_SVG.replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/id="bg"/, 'id="tile-bg"')
  .replace(/url\(#bg\)/g, 'url(#tile-bg)')
  .replace(/id="bolt"/, 'id="tile-bolt"')
  .replace(/url\(#bolt\)/g, 'url(#tile-bolt)');
const tileAt = (x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 512 512">${tileInner}</svg>`;

const svgDoc = (w, h, defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}">` +
  `<defs>${defs}</defs>${body}</svg>\n`;

function horizontal(theme) {
  const P = 64, T = 512, GAP = 108;
  const probe = wordmark(384, 0, 0, theme);
  const x = P + T + GAP;
  const wm = wordmark(384, x, P + T / 2 + probe.capH / 2, theme);
  return { w: x + wm.width + P, h: T + P * 2, svg: svgDoc(x + wm.width + P, T + P * 2, wm.defs, tileAt(P, P, T) + wm.body) };
}

function stacked(theme) {
  const P = 72, T = 512, SIZE = 236;
  const probe = wordmark(SIZE, 0, 0, theme);
  const tag = outline(mono, 'DEFENCE & AVIATION OFFICER EXAMS', 36, 0.2);
  const tagW = tag.x2 - tag.x1;
  const W = Math.max(probe.width, tagW, T) + P * 2;
  const base = P + T + 88 + probe.capH;
  const wm = wordmark(SIZE, (W - probe.width) / 2, base, theme);
  const tagBase = base + 118;
  const tagColor = theme === 'light' ? '#5B6275' : C.muted;
  const tagPath = `<path fill="${tagColor}" transform="translate(${((W - tagW) / 2 - tag.x1).toFixed(2)} ${tagBase.toFixed(2)})" d="${d(tag.paths)}"/>`;
  const H = tagBase + P;
  return { w: W, h: H, svg: svgDoc(W, H, wm.defs, tileAt((W - T) / 2, P, T) + wm.body + tagPath) };
}

// Transparent bolt on its own (tight box + small clear space).
function bolt(kind) {
  const m = 24;
  const vb = `${(BOLT_BOX.x - m).toFixed(1)} ${(BOLT_BOX.y - m).toFixed(1)} ${(BOLT_BOX.w + 2 * m).toFixed(1)} ${(BOLT_BOX.h + 2 * m).toFixed(1)}`;
  const fill = kind === 'gold' ? 'url(#b)' : kind === 'white' ? '#FFFFFF' : C.theme;
  const defs =
    kind === 'gold'
      ? `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.boltTop}"/><stop offset="1" stop-color="${C.gold}"/></linearGradient></defs>`
      : '';
  const w = Math.round(BOLT_BOX.w + 2 * m), h = Math.round(BOLT_BOX.h + 2 * m);
  return {
    w,
    h,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${defs}` +
      `<path d="${BOLT_D}" fill="${fill}" stroke="${fill}" stroke-width="12" stroke-linejoin="round"/></svg>\n`,
  };
}

// Profile photo: full-bleed (Instagram/Telegram crop to a circle), bolt well inside the circle.
function avatar(S) {
  const bh = S * 0.6;
  const k = bh / BOLT_BOX.h;
  const tx = S / 2 - (BOLT_BOX.x + BOLT_BOX.w / 2) * k;
  const ty = S / 2 - (BOLT_BOX.y + BOLT_BOX.h / 2) * k;
  return svgDoc(
    S,
    S,
    `<linearGradient id="abg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.tileTop}"/><stop offset="1" stop-color="${C.theme}"/></linearGradient>` +
      `<radialGradient id="glow"><stop offset="0" stop-color="${C.gold}" stop-opacity=".22"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.boltTop}"/><stop offset="1" stop-color="${C.gold}"/></linearGradient>`,
    `<rect width="${S}" height="${S}" fill="url(#abg)"/><circle cx="${S / 2}" cy="${S / 2}" r="${S * 0.46}" fill="url(#glow)"/>` +
      `<path transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})" d="${BOLT_D}" fill="url(#ab)" stroke="url(#ab)" stroke-width="12" stroke-linejoin="round"/>`,
  );
}

const browser = await launch();
const png = (svg, w, h, name, transparent = true) =>
  render(browser, {
    body: svg.replace(/<svg([^>]*?) width="\d+" height="\d+"/, `<svg$1 width="${w}" height="${h}"`),
    width: w,
    height: h,
    out: join(LOGO, name),
    transparent,
    css: 'svg{display:block}',
  });
const save = (name, svg) => writeFileSync(join(LOGO, name), svg);

// 1. App icon (exact copy of the shipped vector)
save('rankvolt-icon.svg', ICON_SVG);
for (const s of [1024, 512]) await png(ICON_SVG.replace('<svg ', '<svg width="512" height="512" '), s, s, `rankvolt-icon-${s}.png`);

// 2. Bolt only
for (const k of ['gold', 'white', 'navy']) {
  const b = bolt(k);
  save(`rankvolt-bolt-${k}.svg`, b.svg);
  await png(b.svg, Math.round((1024 * b.w) / b.h), 1024, `rankvolt-bolt-${k}.png`);
}

// 3. Lockups
for (const [theme, suffix] of [['dark', 'on-dark'], ['light', 'on-light']]) {
  const h = horizontal(theme);
  save(`rankvolt-horizontal-${suffix}.svg`, h.svg);
  await png(h.svg, 2400, Math.round((2400 * h.h) / h.w), `rankvolt-horizontal-${suffix}.png`);
  const s = stacked(theme);
  save(`rankvolt-stacked-${suffix}.svg`, s.svg);
  await png(s.svg, 1600, Math.round((1600 * s.h) / s.w), `rankvolt-stacked-${suffix}.png`);
}

// 4. Profile pictures
await png(avatar(1080), 1080, 1080, 'instagram-profile-1080.png', false);
await png(avatar(512), 512, 512, 'telegram-profile-512.png', false);

// 5. One-page brand sheet
const data = (name) => `data:image/png;base64,${readFileSync(join(LOGO, name)).toString('base64')}`;
const sw = (hex, label) =>
  `<div class="sw"><div class="chip" style="background:${hex}"></div><div class="hex">${hex}</div><div class="lbl">${label}</div></div>`;
const sheet = `
<div class="pg">
  <div class="kick">RANKVOLT · LOGO PACK</div>
  <h1>Brand sheet</h1>
  <div class="row">
    <div class="card dark"><img src="${data('rankvolt-horizontal-on-dark.png')}" style="width:88%"><span>horizontal · on dark</span></div>
    <div class="card light"><img src="${data('rankvolt-horizontal-on-light.png')}" style="width:88%"><span>horizontal · on light</span></div>
  </div>
  <div class="row">
    <div class="card dark tall"><img src="${data('rankvolt-stacked-on-dark.png')}" style="height:360px"><span>stacked · on dark</span></div>
    <div class="card light tall"><img src="${data('rankvolt-stacked-on-light.png')}" style="height:360px"><span>stacked · on light</span></div>
  </div>
  <div class="row four">
    <div class="card dark sq"><img src="${data('rankvolt-icon-512.png')}" style="width:190px"><span>app icon</span></div>
    <div class="card mid sq"><img src="${data('rankvolt-bolt-gold.png')}" style="height:200px"><span>bolt · gold</span></div>
    <div class="card gold sq"><img src="${data('rankvolt-bolt-navy.png')}" style="height:200px"><span style="color:#07090F">bolt · navy</span></div>
    <div class="card dark sq"><img src="${data('instagram-profile-1080.png')}" style="width:200px;border-radius:50%"><span>profile photo (circle)</span></div>
  </div>
  <div class="kick sm">COLOURS</div>
  <div class="row sws">${sw('#07090F', 'Midnight')}${sw('#16233F', 'Navy')}${sw('#E6BE73', 'Volt gold')}${sw('#FFF2C6', 'Gold light')}${sw('#F5F3EE', 'Ivory')}${sw('#9198A8', 'Muted')}${sw('#22C58B', 'Success')}</div>
  <div class="kick sm">TYPE</div>
  <div class="row type">
    <div><p style="font:700 40px 'Space Grotesk'">Space Grotesk</p><small>Headlines · 700</small></div>
    <div><p style="font:600 36px 'Plus Jakarta Sans'">Plus Jakarta Sans</p><small>Body · 400–800</small></div>
    <div><p style="font:700 28px 'JetBrains Mono';letter-spacing:.18em">JETBRAINS MONO</p><small>Kickers · caps</small></div>
    <div><p style="font:600 36px 'Noto Sans Devanagari'">हिन्दी टाइप</p><small>Noto Sans Devanagari</small></div>
  </div>
</div>`;
await render(browser, {
  body: sheet,
  width: 1600,
  height: 1740,
  out: join(LOGO, 'brand-sheet.png'),
  css: `
  .pg{width:1600px;height:1740px;padding:72px 80px;background:linear-gradient(150deg,#090E1C,#101D3A 54%,#070A12);color:${C.ink}}
  .kick{font:700 18px 'JetBrains Mono';letter-spacing:.22em;color:${C.gold}}
  .kick.sm{margin:40px 0 18px;font-size:15px}
  h1{font:700 56px 'Space Grotesk';letter-spacing:-.02em;margin:8px 0 32px}
  .row{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px}
  .row.four{grid-template-columns:repeat(4,1fr);margin-bottom:0}
  .card{position:relative;border-radius:28px;height:250px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(230,190,115,.22)}
  .card.tall{height:440px}.card.sq{height:300px}
  .card img{margin-bottom:14px}
  .card span{position:absolute;left:24px;bottom:16px;font:500 14px 'JetBrains Mono';letter-spacing:.08em;color:${C.muted};text-transform:uppercase}
  .dark{background:#07090F}.mid{background:#121722}.light{background:#F6F4EE}.gold{background:linear-gradient(135deg,#FFF0C2,#E6BE73)}
  .light span{color:#5B6275}
  .row.sws{grid-template-columns:repeat(7,1fr);gap:16px;margin-bottom:0}
  .chip{height:92px;border-radius:18px;border:1px solid rgba(255,255,255,.14)}
  .hex{font:700 16px 'JetBrains Mono';margin-top:10px}.lbl{color:${C.muted};font-size:15px}
  .row.type{grid-template-columns:repeat(4,auto);justify-content:space-between;align-items:end;margin-bottom:0}
  small{color:${C.muted};font-size:15px}`,
});

await browser.close();
console.log('logo pack done');
