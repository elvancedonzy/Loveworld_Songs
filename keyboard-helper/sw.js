// Offline support. Bump VERSION when the page files change so old caches are cleaned up.
const VERSION = 'kh-v4';
const STATIC = ['./', 'index.html', 'learn.html', 'chords.html', 'engine.js', 'chords-engine.js', 'tutorials-data.js', 'songs-data.js', 'manifest.json', 'icon.svg'];
// Data files: ask the network first so song updates arrive, fall back to the cached copy offline.
const FRESH = /./; // every file: network first, so a changed page always shows up when you are online

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(STATIC)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (FRESH.test(url.pathname)) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  // Everything else: cached copy first, refreshed in the background for next time.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
