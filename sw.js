// Cada versão é baixada inteira e trocada de uma vez, para nunca misturar arquivos novos e velhos.
// VERSION é escrito por `npm run release`: sem mudar este arquivo, os celulares não percebem a novidade.
const VERSION = '11-d204eea53e';
const CACHE = `general-r${VERSION}`;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'watch.js', 'vendor/qrcode.js', 'monsters.js', 'version.js', 'manifest.webmanifest',
  'fonts/fredoka.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // O ?v= evita receber uma cópia antiga guardada no caminho.
    await Promise.all(FILES.map(async (f) => {
      const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
      if (!r.ok) throw new Error(f);
      await cache.put(f, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Só mexe nos caches deste app: outros sites do mesmo github.io dividem a mesma origem.
    const old = (await caches.keys()).filter((k) => k.startsWith('general-') && k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // As primeiras versões não sabiam se recarregar sozinhas.
    if (old.some((k) => /^general-v\d+$/.test(k))) {
      const pages = await self.clients.matchAll({ type: 'window' });
      pages.forEach((p) => { p.navigate(p.url).catch(() => {}); });
    }
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
