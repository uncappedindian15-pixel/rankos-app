// RankVolt shell cache — bump on release; activation purges every other
// cache so installed PWAs take the latest shell after an update.
// v11-launch: canonical unhashed /manifest.json and single public/ icon set.
const CACHE_NAME = 'rankvolt-v11-launch';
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
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)).catch(() => {});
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
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(url.pathname)))
  );
});
