// Versienaam van de cache: hoog dit getal op (bijv. v40) na elke update
const CACHE_NAME = 'plop-mol-v40';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

const OPTIONAL_ASSETS = [
  './bg-start.jpg',
  './hero-mol.mp4',
  './mol-los.png',
  './molshoop-los.png',
  './mol-hoop.jpg',
  './tuin1.jpg',
  './tuin2.jpg',
  './tuin3.jpg',
  './tuin4.jpg',
  './tuin5.jpg',
  './dier-ko.jpg',
  './dier-hynder.jpg',
  './dier-hun.jpg',
  './dier-baarch.jpg',
  './dier-skiep.jpg',
  './dier-hin.jpg',
  './dier-knyn.jpg',
  './dier-woartel.jpg',
  './kleur-mol.jpg',
  './kleur-hun.jpg',
  './kleur-ko.jpg',
  './kleur-baarch.jpg',
  './kleur-skiep.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Sla de kernbestanden op
      await cache.addAll(CORE_ASSETS).catch(() => {});
      // Sla optionele plaatjes één voor één op zodat één ontbrekend bestand de installatie niet blokkeert
      await Promise.allSettled(
        OPTIONAL_ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Voor HTML: eerst netwerk proberen zodat updates snel binnenkomen, anders cache
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Voor plaatjes & overige bestanden: eerst cache, anders netwerk
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});