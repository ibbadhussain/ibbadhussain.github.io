// Keeps the app working without internet after the first visit.
const CACHE = 'hazri-v7';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const FB = 'https://www.gstatic.com/firebasejs/';
const READER = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    await c.add(READER).catch(() => {});
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hazri-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const own = new URL(req.url).origin === self.location.origin;
  if (!own && req.url !== READER && !req.url.startsWith(FB)) return;
  const fromNet = () => fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  // cached copy first so weak internet never blocks; own files refresh in the background
  e.respondWith(caches.match(req, { ignoreSearch: own }).then(cached => {
    if (!cached) return fromNet().catch(err => req.mode === 'navigate' ? caches.match('./index.html') : Promise.reject(err));
    if (own) e.waitUntil(fromNet().catch(() => {}));
    return cached;
  }));
});
