/* Keeps a complete copy of the site so it opens without a connection.
   Run tools/stamp.py before publishing: it changes V whenever a file changed. */
const V = '22f735a4a2', NAME = 'ph-ferry-' + V;
const FILES = ['index.html', 'data.js', 'geo.js', 'sprites.js', 'map.js', 'app.js', 'fonts/fredoka.woff2', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const at = f => new URL(f, registration.scope).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(FILES.map(async f => { const r = await fetch(at(f) + '?v=' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(at(f), r); }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ph-ferry-') && k !== NAME) await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  const key = e.request.mode === 'navigate' && [at(''), at('index.html')].includes(u.origin + u.pathname) ? at('index.html') : u.origin + u.pathname;
  e.respondWith(caches.open(NAME).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
