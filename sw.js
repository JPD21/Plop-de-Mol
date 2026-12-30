// Versienaam van de cache: hoog dit getal op (bijv. v29) na elke update
const CACHE_NAME = 'plop-mol-v28';

// De bestanden die offline beschikbaar moeten zijn
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Installeren: sla alle kernbestanden direct op in de cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  // Activeer de nieuwe service worker meteen zonder te wachten
  self.skipWaiting();
});

// Activeren: ruim oude cache-versies automatisch op
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  // Neem direct de controle over alle open tabbladen/apps
  self.clients.claim();
});

// Fetch: eerst netwerk proberen voor de nieuwste versie, anders terugvallen op cache (offline)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Sla een geldige reactie ook meteen op in de cache
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Geen internet? Gebruik het opgeslagen bestand uit de cache
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});