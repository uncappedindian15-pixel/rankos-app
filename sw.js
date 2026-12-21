// RankVolt shell cache — bump on release; activation purges every other
// cache so installed PWAs take the latest shell after an update.
// v5-prod: includes post-OAuth viewport recovery; callback navigations bypass the worker.
const CACHE_NAME = 'rankvolt-v5-prod';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/preboot.js',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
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
  // Fragments are intentionally absent from FetchEvent.request.url. Since
  // redirectTo is the origin root, never intercept root navigations (including
  // #access_token callbacks); also bypass query-based OAuth callbacks anywhere.
  const oauthQueryKeys = ['code', 'state', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'sb_flow_id'];
  if (req.mode === 'navigate' && (url.pathname === '/' || oauthQueryKeys.some((key) => url.searchParams.has(key)))) return;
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
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)).catch(() => {});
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
      .catch(() => caches.match(req))
  );
});
