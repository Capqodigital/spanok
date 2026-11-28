// Offline cache. Pri zmene súborov zvýš verziu, nech sa telefón aktualizuje.
const CACHE = 'spanok-v12';
const FILES = ['./', 'index.html', 'logic.js?v=12', 'manifest.webmanifest', 'icon-192.png', 'icon-512.webp', 'img/rano.webp', 'img/den.webp', 'img/noc.webp'];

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
    .catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })));
});

// Ťuknutie na nočnú notifikáciu (alebo jej tlačidlo) zapíše budenie v aplikácii.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list[0];
    if (c) { c.postMessage('budenie'); return c.focus(); }
    return self.clients.openWindow('./?akcia=budenie');
  }));
});
