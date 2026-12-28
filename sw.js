const CACHE = 'nossa-estante-v1';
const APP = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const CDN = ['cdn.tailwindcss.com', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'image.tmdb.org'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('nossa-estante-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  const local = url.origin === location.origin;
  if (!local && !CDN.includes(url.hostname)) return; // Firebase e TMDB: sempre direto na rede

  const network = () => fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
    }
    return res;
  });
  // arquivos do app: rede primeiro (atualiza sozinho). CDNs: cache primeiro.
  e.respondWith(local
    ? network().catch(() => caches.match(req, { ignoreSearch: true }))
    : caches.match(req).then(hit => hit || network()));
});
