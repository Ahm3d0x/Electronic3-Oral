const CACHE_NAME = 'e3-lab-figures-v1';

// Strictly cache only the 20 lab figure images referenced by MCQs
const FIGURE_URLS = [
  '/assets/figures/fig-31-1.png',
  '/assets/figures/fig-31-2.png',
  '/assets/figures/fig-31-3.png',
  '/assets/figures/fig-31-4.png',
  '/assets/figures/fig-31-7.png',
  '/assets/figures/fig-33-1.png',
  '/assets/figures/fig-33-2.png',
  '/assets/figures/fig-33-3.png',
  '/assets/figures/fig-33-4.png',
  '/assets/figures/fig-33-5.png',
  '/assets/figures/fig-33-6.png',
  '/assets/figures/fig-33-7.png',
  '/assets/figures/fig-34-1.png',
  '/assets/figures/fig-34-2.png',
  '/assets/figures/fig-34-3.png',
  '/assets/figures/fig-34-4.png',
  '/assets/figures/fig-34-5.png',
  '/assets/figures/fig-34-6.png',
  '/assets/figures/fig-34-7.png',
  '/assets/figures/fig-34-8.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.all(
          FIGURE_URLS.map(async (url) => {
            try {
              const existing = await cache.match(url);
              if (!existing) {
                await cache.add(url);
              }
            } catch {
              // Ignore individual preload failures so SW installation still succeeds
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('e3-lab-figures-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/assets/figures/')) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = (await cache.match(event.request)) || (await cache.match(url.pathname));
      if (cached) {
        return cached;
      }

      const networkResponse = await fetch(event.request);
      if (networkResponse && networkResponse.ok) {
        await cache.put(url.pathname, networkResponse.clone());
      }
      return networkResponse;
    })
  );
});
