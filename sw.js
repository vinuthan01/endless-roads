// Endless Roads service worker: network-first, falls back to cache when offline
const C = 'endless-roads-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('endless-roads-') && k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === self.location.origin;
  e.respondWith(
    fetch(e.request, own ? { cache: 'no-cache' } : undefined).then(r => {
      if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
