// RankVolt shell cache — bump on release; activation purges every other
// cache including legacy `rankos-*` entries from the old brand.
const CACHE_NAME = 'rankvolt-v2';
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
  '/art/nova-hero-eclipse.webp',
  '/art/nova-streak-ember.webp',
  '/art/platinum-pass-horizon.webp',
  '/art/nova-warrior-stage.webp',
  '/art/nova-avatar-halo.webp',
  '/art/platinum-summit-diorama.webp',
  // Anime avatar portraits (precached so profile/picker avatars work offline).
  '/avatars/focus.webp',
  '/avatars/night-owl.webp',
  '/avatars/topper.webp',
  '/avatars/explorer.webp',
  '/avatars/bookworm.webp',
  '/avatars/sprinter.webp',
  '/avatars/analyst.webp',
  '/avatars/mentor.webp',
  '/avatars/calm.webp',
  '/avatars/strategist.webp',
  '/avatars/coder.webp',
  '/avatars/doctor-in-making.webp',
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
