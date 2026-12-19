// Lanternline offline support: always try the network first, keep a copy for when there is none.
const CACHE = 'lanternline-v2';
const FILES = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png', '/privacy.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const kept = () => caches.match(url.pathname).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('/') : undefined));
  const fresh = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url.pathname, copy)); }
    return r;
  });
  /* a weak signal can hang for a minute: after a few seconds, open the saved copy instead */
  const slow = new Promise(res => setTimeout(res, 4000)).then(kept).then(hit => hit || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(() => kept().then(hit => hit || Response.error())));
});
