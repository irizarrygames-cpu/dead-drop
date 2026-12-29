/* keeps a copy so the installed game opens without internet; the newest version always wins when there is a connection */
const CACHE = 'silverback-v1';
const FILES = ['./', 'index.html', 'pixel.css', 'i18n.js', 'settings.js', 'chatfilter.js', 'voice.js', 'core.js', 'season.js', 'items.js', 'features.js', 'modes.js', 'obstacles.js', 'heist.js', 'cosmetics.js', 'rewards.js', 'daily.js', 'party.js', 'net.js', 'social.js', 'menu.js', 'builder.js', 'music.js', 'drawn.js', 'ambient.js', 'heist-ui.js', 'app.js', 'privacy.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'cover.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('silverback-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
