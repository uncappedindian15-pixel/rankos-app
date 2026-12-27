// RankVolt shell cache — bump on release; activation purges every other
// cache so installed PWAs take the latest shell after an update.
// v11-launch: canonical unhashed /manifest.json and single public/ icon set.
// v12-wave2: runtime cache capped + trimmed; no-store and oversized
// responses are never stored (Wave 2 performance pass).
// v13-razorpay-csp: purge any pre-fix shell so the corrected CSP
// headers (Razorpay frame-src) apply on next launch for installed PWAs.
// v14-landing-cbt: purge old shell so the redesigned CBT landing screen
// and Razorpay checkout updates load immediately for returning visitors.
// v15-boot-handoff: single pre-paint boot surface outside #root (index.html)
// cross-faded after first paint; purge shells that still ship the old HTML so
// returning PWAs get the flicker-free boot immediately.
// v16-home-density: Home typography/density + one Pass surface; purge shells so
// an installed app cannot keep rendering the taller pre-polish Home.
// v17-compact-type: dense `.rk-micro` labels (11px/600) + tighter tiles; purge
// again so a phone that grabbed v16 cannot keep the heavy uppercase eyebrows.
// v18-type-audit: whole Home on one audited size/radius ramp (no 14/16px
// one-offs, no 9/11/13px mixed radii); purge so no phone keeps the old mix.
// v19-drawer-admin-density: drawer + admin on the same ramp, iOS-only 16px field
// floor, text-size-adjust locked; purge so no phone keeps 16px inputs.
// v20-chip-admin-compact: full exam name in the top chip + admin studio one
// notch down; purge so no phone keeps the truncated chip.
// v21-landing-polish: cleaner logged-out landing, theme-aware artwork and
// compact mobile hierarchy; purge the previous public shell immediately.
// v22-home-install-cta: persistent Home Download App entry; purge shells so
// installed PWAs can use the new mobile-safe install option immediately.
// v23-scroll-safety: allow long Pass/flashcard sheets to scroll instead of
// being clipped by the foil-slab overflow rule; purge older shells immediately.
const CACHE_NAME = 'rankvolt-v23-scroll-safety';
const RUNTIME_CACHE_MAX_ITEMS = 250;
const RUNTIME_CACHE_MAX_BYTES = 5 * 1024 * 1024;

/** Evict oldest entries until the runtime cache is within its item cap. */
function trimCache(cache) {
  cache.keys().then((keys) => {
    if (keys.length <= RUNTIME_CACHE_MAX_ITEMS) return;
    const excess = keys.slice(0, keys.length - RUNTIME_CACHE_MAX_ITEMS);
    return Promise.all(excess.map((k) => cache.delete(k)));
  }).catch(() => {});
}

/** True when a response is safe/allowed to enter the runtime cache. */
function isCacheableResponse(res) {
  if (!res || res.status !== 200) return false;
  const cc = res.headers.get('cache-control') || '';
  if (cc.includes('no-store')) return false;
  const len = Number(res.headers.get('content-length') || 0);
  if (len > RUNTIME_CACHE_MAX_BYTES) return false;
  return true;
}
const SHELL_URLS = [
  '/',
  '/index.html',
  '/preboot.js',
  '/manifest.json',
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/rankvolt-icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API and authenticated responses must never enter the offline cache.
  if (url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/') || req.headers.has('Authorization')) return;
  // Never rewrite query OAuth callback navigations. Fragments are omitted from
  // FetchEvent.request.url, so root navigations use network-first and return the
  // same HTML without altering the browser's fragment before Supabase boots.
  const oauthQueryKeys = ['code', 'state', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'sb_flow_id'];
  if (req.mode === 'navigate' && oauthQueryKeys.some((key) => url.searchParams.has(key))) return;
  // Never intercept auth/provider or Supabase API traffic — API and
  // authenticated responses must never enter the offline cache.
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('google.com') ||
    url.hostname.includes('supabase.co')
  ) {
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // An error page must not replace the offline shell.
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone).then(() => trimCache(cache))).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && url.origin === self.location.origin && isCacheableResponse(res)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone).then(() => trimCache(cache))).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(url.pathname)))
  );
});
