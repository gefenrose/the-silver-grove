const scope = self.registration.scope;
const prefix = `silver-grove-${scope}-`;
const cacheName = `${prefix}v4`;
const shell = new URL('./', scope).href;
const appFiles = [
  './', './index.html', './style.css', './app.js', './calendar.js', './copy.js', './journal.js',
  './manifest.webmanifest', './Silver-Grove-Celtic-Calendar.ics', './Silver-Grove-Celtic-Calendar-Extension.ics',
  './assets/silver-grove-night.webp', './assets/silver-grove-night-mobile.webp',
  './assets/heebo-hebrew.woff2', './assets/heebo-latin.woff2', './assets/cormorant-latin.woff2',
  './assets/grove-silver-48.png', './assets/grove-silver-180.png', './assets/grove-silver-192.png',
  './assets/grove-silver-512.png', './assets/grove-silver-maskable-512.png',
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(appFiles.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return;
  const target = request.mode === 'navigate' && (url.pathname === new URL(shell).pathname || url.pathname === new URL('index.html', scope).pathname) ? shell : url.href;
  if (!appFiles.includes(target)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(target)) ?? fetch(request)));
});
