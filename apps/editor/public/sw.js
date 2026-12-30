// OpenTempl service worker: keeps the editor, the library and the fonts it has
// used available offline. Pages come from the network first, so an update shows
// on the next visit; everything else is served from the cache and refreshed in
// the background. Google Fonts are cached as they are fetched.
const CACHE = 'tavla-v1'; // legacy name kept on purpose, renaming it would drop users' offline cache

const SLOW = 3000; // after this long the saved page is shown and the new one waits for next time

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;
  const sameOrigin = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !fonts) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      let hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
      // A stylesheet loaded by <link> is cached opaque. Handing that to fetch() (which exports
      // use to embed fonts) fails, so CORS requests skip it and replace it with a readable copy.
      if (hit && hit.type === 'opaque' && req.mode === 'cors') hit = undefined;
      const fresh = fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      });
      if (!hit) return fresh;
      const either = fresh.catch(() => hit);
      if (req.mode !== 'navigate') return hit;
      return Promise.race([either, new Promise((done) => setTimeout(done, SLOW, hit))]);
    }),
  );
});
