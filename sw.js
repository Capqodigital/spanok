// Offline cache. Pri zmene súborov zvýš verziu, nech sa telefón aktualizuje.
const CACHE = 'spanok-v9';
const FILES = ['./', 'index.html', 'logic.js?v=9', 'manifest.webmanifest', 'icon-192.png', 'icon-512.webp', 'img/rano.webp', 'img/den.webp', 'img/noc.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Najprv sieť (nová verzia), bez siete z cache.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request)
    .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request)));
});
