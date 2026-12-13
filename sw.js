// Offline cache for Study. Precaches every built file on first visit so the
// app keeps working with no network (e.g. on a school Wi-Fi that blocks it).
const VERSION = '233a895649d6';
const CACHE = 'char-study-' + VERSION;
const BASE = self.registration.scope;
const PRECACHE = [
  "./",
  "assets/index-BM9vZQ-O.css",
  "assets/index-ClyCGLPv.js",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "icon.svg",
  "index.html",
  "manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((p) => new Request(new URL(p, BASE).href, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('char-study-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(BASE)) return;

  // Page loads: serve the cached shell when offline, refresh the cache when online.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(new URL('index.html', BASE).href, copy)); }
          return res;
        })
        .catch(() => caches.match(new URL('index.html', BASE).href).then((r) => r || caches.match(new URL('./', BASE).href))),
    );
    return;
  }

  // Assets: cache first, fall back to network.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
