const SCOPE = self.registration.scope;
const CACHE_PREFIX = `silver-grove-neocities:${SCOPE}:`;
const CACHE_NAME = `${CACHE_PREFIX}v20`;
const INDEX = new URL("index.html", SCOPE).href;
const CORE = [
  "index.html",
  "style.css?v=5",
  "seed-data.js",
  "translations-he.js?v=1",
  "translations-he-tarot.js?v=2",
  "translations-he-cultural.js?v=1",
  "translations-he-research.js?v=1",
  "translations-he-nature.js?v=1",
  "translations-he-runes.js?v=1",
  "app.js?v=6",
  "i18n.js?v=16",
  "site.webmanifest",
  "assets/emblem.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable.png",
  "assets/apple-touch-icon.png"
].map(path => new URL(path, SCOPE).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE.map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter(key =>
      key === "silver-grove-neocities-v2" ||
      (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    );
    await Promise.all(oldCaches.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const page = url.origin + url.pathname;
  const isHome = request.mode === "navigate" && (page === SCOPE || page === INDEX);
  if (!isHome && !CORE.includes(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(isHome ? INDEX : request)) || fetch(request);
  })());
});
