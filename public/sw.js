/* Basic offline service worker for the Habit Tracker.
 * Same-origin GET requests are cached on first use and served from the
 * cache when the network is gone, so the app opens offline. Nothing
 * leaves the device — the cache holds only this app's own files. */

const CACHE = 'habit-tracker-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (request.mode === 'navigate') {
        // Pages: try the network first, fall back to the cached shell.
        try {
          const fresh = await fetch(request);
          cache.put(request, fresh.clone());
          return fresh;
        } catch {
          return cached ?? cache.match('./index.html');
        }
      }
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        cache.put(request, fresh.clone());
        return fresh;
      } catch {
        return cached;
      }
    }),
  );
});
