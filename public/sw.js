/* Seulement des ressources publiques : aucune page authentifiée ni réponse API en cache. */
const VERSION = 'vme-public-v2'
const ASSETS = ['/offline.html', '/offline.css', '/icons/vme-192.png', '/icons/vme-512.png']
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ASSETS)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('vme-public-') && key !== VERSION)
            .map((key) => caches.delete(key)),
        ),
      ),
  )
})
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (
    url.origin !== self.location.origin ||
    event.request.method !== 'GET' ||
    url.pathname.startsWith('/api/')
  )
    return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html')))
    return
  }
  if (ASSETS.includes(url.pathname) && !url.search)
    event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)))
})
