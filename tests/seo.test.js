import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolveRouteSeo, applyDocumentSeo, DEFAULT_SEO_TITLE } from '../src/utils/seoMeta.js';

const root = new URL('../', import.meta.url);

test('index.html ships complete SEO metadata, Open Graph, Twitter Card, valid JSON-LD, and synced RankVolt icons', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');

  assert.match(html, /<title>RankVolt — AAI JE ATC, AFCAT, ICG AC, CDS &amp; NDA Mock Tests &amp; PYQs<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/rankvolt\.vercel\.app\/"\s*\/>/);
  assert.match(html, /<meta name="keywords" content="[^"]*AAI JE ATC mock test[^"]*RankVolt"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/rankvolt\.vercel\.app\/og-image\.png"\s*\/>/);
  assert.match(html, /<meta property="og:image:width" content="1200"\s*\/>/);
  assert.match(html, /<meta property="og:image:height" content="630"\s*\/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image"\s*\/>/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/rankvolt\.vercel\.app\/og-image\.png"\s*\/>/);
  assert.match(html, /<link rel="manifest" href="\/manifest\.json"\s*\/>/);
  assert.match(html, /href="\/favicon\.ico\?v=4"/);
  assert.match(html, /href="\/apple-touch-icon\.png\?v=4"/);
  assert.match(html, /href="\/rankvolt-icon\.svg\?v=4"/);
  assert.match(html, /<noscript>/);

  // Verify JSON-LD parses cleanly and matches Organization + WebApplication + ₹99/₹249 INR offers
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, 'JSON-LD script tag must exist in index.html');
  const jsonLd = JSON.parse(ldMatch[1]);
  const graph = jsonLd['@graph'];
  assert.ok(Array.isArray(graph) && graph.length >= 2);
  const org = graph.find((node) => node['@type'] === 'Organization');
  const app = graph.find((node) => node['@type'] === 'WebApplication');
  assert.equal(org.name, 'RankVolt');
  assert.equal(app.applicationCategory, 'EducationalApplication');
  const offerPrices = app.offers.map((o) => o.price);
  assert.ok(offerPrices.includes('99'));
  assert.ok(offerPrices.includes('249'));
});

test('public/robots.txt, public/sitemap.xml, public/manifest.json, and vercel.json rewrites align cleanly', async () => {
  const robots = await readFile(new URL('public/robots.txt', root), 'utf8');
  assert.match(robots, /Allow:\s*\//);
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Disallow:\s*\/partner/);
  assert.match(robots, /Sitemap:\s*https:\/\/rankvolt\.vercel\.app\/sitemap\.xml/);

  const sitemap = await readFile(new URL('public/sitemap.xml', root), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/rankvolt\.vercel\.app\/<\/loc>/);

  const manifest = JSON.parse(await readFile(new URL('public/manifest.json', root), 'utf8'));
  assert.equal(manifest.name, 'RankVolt — Exam Prep & CBT Mocks');
  assert.equal(manifest.short_name, 'RankVolt');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i) => i.src.startsWith('/pwa-192x192.png')));
  assert.ok(manifest.icons.some((i) => i.src.startsWith('/pwa-512x512.png')));
  assert.ok(manifest.icons.some((i) => i.src.startsWith('/pwa-maskable-512x512.png') && i.purpose === 'maskable'));

  // Every canonical PWA/icon asset must exist under public/
  for (const publicFile of [
    'public/manifest.json',
    'public/favicon.ico',
    'public/favicon-16x16.png',
    'public/favicon-32x32.png',
    'public/apple-touch-icon.png',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/rankvolt-icon.svg',
    'public/og-image.png',
  ]) {
    await access(new URL(publicFile, root));
  }

  // Confirm vercel.json SPA rewrite does NOT intercept static SEO/icon/TWA files
  const vercelConfig = JSON.parse(await readFile(new URL('vercel.json', root), 'utf8'));
  const rewrite = vercelConfig.rewrites.find((r) => r.destination === '/index.html');
  const regex = new RegExp(`^${rewrite.source}$`);
  for (const staticPath of [
    '/robots.txt',
    '/sitemap.xml',
    '/og-image.png',
    '/manifest.json',
    '/sw.js',
    '/preboot.js',
    '/favicon.ico',
    '/favicon-32x32.png',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
    '/rankvolt-icon.svg',
    '/.well-known/assetlinks.json',
  ]) {
    assert.equal(regex.test(staticPath), false, `SPA rewrite must not intercept ${staticPath}`);
  }
  for (const spaPath of ['/refer', '/partner', '/exams/afcat', '/admin']) {
    assert.equal(regex.test(spaPath), true, `SPA rewrite must route ${spaPath} to /index.html`);
  }
});

test('resolveRouteSeo & applyDocumentSeo set per-route titles and enforce noindex on Admin & Partner Studio', () => {
  assert.deepEqual(resolveRouteSeo({ loggedIn: false }), { title: DEFAULT_SEO_TITLE, noindex: false });
  assert.deepEqual(resolveRouteSeo({ loggedIn: true, specialView: 'refer' }), { title: 'Refer & Earn | RankVolt', noindex: false });
  assert.deepEqual(resolveRouteSeo({ loggedIn: true, specialView: 'partner' }), { title: 'Partner Studio | RankVolt', noindex: true });
  assert.deepEqual(resolveRouteSeo({ loggedIn: true, isAdminMode: true }), { title: 'Admin Studio | RankVolt', noindex: true });
  assert.deepEqual(resolveRouteSeo({ loggedIn: true, selectedExamName: 'AFCAT' }), { title: 'AFCAT Mocks, PYQs & Notes | RankVolt', noindex: false });

  // Verify DOM mutation helper cleanly updates title and robots meta
  let robotsContent = 'index, follow';
  const mockDoc = {
    title: '',
    head: { appendChild: () => {} },
    querySelector: () => ({
      setAttribute: (_k, val) => { robotsContent = val; },
    }),
  };
  applyDocumentSeo({ title: 'Partner Studio | RankVolt', noindex: true }, mockDoc);
  assert.equal(mockDoc.title, 'Partner Studio | RankVolt');
  assert.equal(robotsContent, 'noindex, nofollow');

  applyDocumentSeo({ title: 'Refer & Earn | RankVolt', noindex: false }, mockDoc);
  assert.equal(mockDoc.title, 'Refer & Earn | RankVolt');
  assert.equal(robotsContent, 'index, follow');
});
