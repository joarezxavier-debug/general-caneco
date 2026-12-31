// Rede primeiro (para receber atualizações), cache se a rede falhar ou demorar.
const CACHE = 'general-v3';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'watch.js', 'vendor/qrcode.js', 'monsters.js', 'manifest.webmanifest',
  'fonts/fredoka.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  // Só apaga caches deste app: outros sites do mesmo github.io dividem a mesma origem.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('general-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then((r) => {
      if (r.ok) e.waitUntil(cache.put(e.request, r.clone()));
      return r;
    });
    if (!cached) return network;
    const slow = new Promise((ok) => setTimeout(ok, 1500, cached));
    return Promise.race([network.then((r) => (r.ok ? r : cached), () => cached), slow]);
  })());
});
