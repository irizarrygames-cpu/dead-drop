'use strict';
/* so the game can be installed like an app. It always asks the site first (updates arrive at once) and only falls back
   on what it kept when there is no internet */
const KEEP = 'deep-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(KEEP).then(c => c.put(req, copy)).catch(() => {}); } return res; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || Response.error())));
});
