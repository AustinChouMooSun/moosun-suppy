const cachePrefix = 'moosun-suppy-';
const cacheName = cachePrefix + 'v4';
const scope = self.registration.scope;
const home = new URL('index.html', scope).href;
const assets = [
  'index.html',
  'app.js',
  'orders.js',
  'manifest.webmanifest',
  'hero-motion/index.html',
  'hero-motion/gsap.min.js',
  'assets/app/apple-touch-icon.png',
  'assets/app/icon-192.png',
  'assets/app/icon-512.png',
  'assets/collection-intro.webp',
  'assets/hero.webp',
  'assets/products-01.webp',
  'assets/products-02.webp',
  'assets/products-03.webp',
  'assets/products-04.webp',
  'assets/products-05.webp',
  'assets/products-06.webp',
  'assets/products-07.webp',
  'assets/products-08.webp',
  'assets/star-calm.webp',
  'assets/star-grove.webp',
  'assets/star-leaf.webp',
  'assets/star-oak.webp',
  'assets/star-pencils.webp',
  'assets/star-rise.webp',
  'assets/star-signature.webp',
].map((path) => new URL(path, scope).href);
const cachedAssets = new Set(assets);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(assets.map((url) => new Request(url, { cache: 'reload' }))),
  ));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(cachePrefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  url.search = '';
  const cacheKey = url.href === scope ? home : url.href;
  if (!cachedAssets.has(cacheKey)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request);
      if (response.ok || response.status < 500) return response;
    } catch {
      // Use the copy saved during installation if the network is unavailable.
    }
    return (await cache.match(cacheKey)) || Response.error();
  })());
});
