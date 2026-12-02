/* LINKLIFE service worker — generated at build time from src/sw-template.js.
 * Precaches the whole app so it works offline. It never touches the URL
 * fragment (#life=…) and makes no requests to third parties. */
const VERSION = '__VERSION__';
const CACHE = `linklife-${VERSION}`;
const ASSETS = __ASSETS__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((a) => new URL(a, self.registration.scope).toString())))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('linklife-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Network first for the page so updates arrive; fall back to the cached shell offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(new URL('./', self.registration.scope).toString(), copy));
          }
          return response;
        })
        .catch(() => caches.match(new URL('./', self.registration.scope).toString(), { ignoreVary: true }).then((r) => r || Response.error())),
    );
    return;
  }

  // ignoreVary: precached entries were stored without the Origin header module scripts send.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((cached) => cached || fetch(request)));
});
