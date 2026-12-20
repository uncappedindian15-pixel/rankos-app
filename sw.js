const CACHE_NAME = 'rankos-shell-v16';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/rankos-icon.svg',
  '/art/nova-hero-eclipse.jpg',
  '/art/nova-streak-ember.jpg',
  '/art/platinum-pass-horizon.jpg',
  '/art/nova-warrior-stage.jpg',
  '/art/nova-avatar-halo.jpg',
  '/art/platinum-summit-diorama.jpg',
  '/art/nova-quote-horizon.jpg',
  '/avatars/chai_panda.jpg',
  '/avatars/sky_fox.jpg',
  '/avatars/cyber_ronin.jpg',
  '/avatars/cosmo_cat.jpg',
  '/avatars/scholar_owl.jpg',
  '/avatars/volt_mech.jpg',
  '/avatars/blaze_falcon.jpg',
  '/avatars/zen_shiba.jpg',
  '/avatars/alpha_wolf.jpg',
  '/avatars/royal_knight.jpg'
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
  // Never intercept Firebase / Google APIs
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('google.com')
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
