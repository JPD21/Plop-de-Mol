// Versienaam van de cache: hoog dit getal op (bijv. v33) na elke update
const CACHE_NAME = 'plop-mol-v36';

// Alle bestanden die direct offline bewaard worden
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './tuin1.jpg',
  './tuin2.jpg',
  './tuin3.jpg',
  './tuin4.jpg',
  './tuin5.jpg'
];

// Installatie: zet alle benodigde bestanden in de nieuwe cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {
        // Fallback: voeg bestanden één voor één toe zodat één ontbrekend plaatje niet alles blokkeert
        return Promise.allSettled(
          ASSETS_TO_CACHE.map((url) => cache.add(url))
        );
      });
    })
  );
});

// Activatie: verwijder oude cache-versies en neem direct de controle over
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Luister naar de knop "Ferfarskje" uit de automatische update-melding in index.html
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch-afhandeling: eerst netwerk proberen voor HTML, anders cache; overige eerst uit cache
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const isHtml =
    req.mode === 'navigate' ||
    (req.headers.get('accept') && req.headers.get('accept').includes('text/html'));

  if (isHtml) {
    event.respondWith(
      fetch(req)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => new Response('', { status: 404 }));
    })
  );
});
