const CACHE = 'templo-shell-v2';
const CORE = ['./', './index.html', './app.js', './styles.css', './manifest.webmanifest', './icons/icon.svg'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    if (request.mode === 'navigate') {
      try { return await fetch(request); }
      catch { return (await caches.match('./index.html')) || Response.error(); }
    }
    return (await caches.match(request)) || fetch(request);
  })());
});