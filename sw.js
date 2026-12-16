const CACHE = 'bseb-ultimate-v2';
const indexUrl = new URL('index.html', self.registration.scope);

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(indexUrl)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter(name => name.startsWith('bseb-ultimate-') && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        try {
          await cache.put(event.request, response.clone());
        } catch (error) {
          console.error('Offline cache update failed:', error);
        }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') return (await cache.match(indexUrl)) || Response.error();
      console.error('Network request failed without an offline copy:', error);
      return Response.error();
    }
  })());
});
