const CACHE_NAME = 'pelchey-v3.4';
const ASSETS = [
  './',
  './index.html',
  './utilities.css?v=3.4', './courtyard.js?v=3.4', './about.html', './pages.css?v=3.4', './pelchey.css?v=3.4',
  './html2canvas.min.js',
  './manifest.json',
  './favicon.svg',
  './Animated_favicon.svg',
  './banner.svg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS.map(path => new Request(path, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('pelchey-v') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Prefer current game files online. Keep only known assets for offline play.
const files = new Set(ASSETS.map(path => new URL(path, self.location.href).href));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') url.search = '';
  if (!files.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let response;
    try {
      response = await fetch(request, {cache: 'no-cache'});
    } catch {
      return (await cache.match(url.href)) || Response.error();
    }
    if (response.ok) {
      event.waitUntil(cache.put(url.href, response.clone()));
    } else if (response.status >= 500) {
      return (await cache.match(url.href)) || response;
    }
    return response;
  })());
});
