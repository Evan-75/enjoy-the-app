const CACHE_NAME = 'enjoy-the-app-shell-v8';
const scopeUrl = self.registration.scope;
const shellFiles = ['index.html', 'site.webmanifest', 'enjoy-2027-v2.jpg', 'enjoy-icon-192-v1.png', 'enjoy-icon-512-v1.png', 'enjoy-icon-180-v1.png', 'js/catalog.js', 'js/data.js', 'js/spotify.js', 'js/app.js', 'js/songs.js', 'js/collection-ui.js', 'js/gigs.js', 'js/setlists.js', 'js/storage.js', 'js/start.js', 'js/splash.js', 'css/app.css'];
const shellUrls = shellFiles.map(path => new URL(path, scopeUrl).href);
const indexUrl = new URL('index.html', scopeUrl).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(shellUrls.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('enjoy-the-app-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request, { cache: 'no-cache' }).then(response => {
      if (!response.ok) return response;
      return caches.open(CACHE_NAME).then(cache => cache.put(indexUrl, response.clone())).then(() => response);
    }).catch(async () => (await caches.match(indexUrl)) || new Response('Enjoy The App er ikke lagret offline ennå.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});
