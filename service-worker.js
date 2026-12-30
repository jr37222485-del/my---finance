const CACHE_NAME = 'wealthnote-shell-v6';
const SHELL = ['./', './index.html', './style.css', './app.js', './finance-core.js', './firebase-config.js', './manifest.webmanifest', './icon.svg', './data/market-prices.json'];
const CDN_HOSTS = new Set(['www.gstatic.com', 'cdn.jsdelivr.net']);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.origin !== self.location.origin && !CDN_HOSTS.has(url.hostname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (url.origin === self.location.origin && request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});

