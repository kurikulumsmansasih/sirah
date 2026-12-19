const CACHE_NAME = 'sirah-shell-v4';
const STATIC_ASSETS = [
  '/manifest.json',
  '/logo-sirah.png',
  '/bg-login.webp',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableStaticRequest(request) {
  if (request.method !== 'GET') return false;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;

  // DILARANG cache endpoint autentikasi, API, atau halaman dinamis
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/login') ||
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/walikelas') ||
    url.pathname.startsWith('/siswa')
  ) {
    return false;
  }

  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/logo-sirah.png' ||
    url.pathname === '/bg-login.webp' ||
    url.pathname === '/bg-started-laptop.webp' ||
    url.pathname === '/bg-started-mobile.webp' ||
    url.pathname === '/manifest.json'
  );
}

self.addEventListener('fetch', (event) => {
  if (!isCacheableStaticRequest(event.request)) {
    return;
  }

  const url = new URL(event.request.url);
  const isImmutableNextAsset = url.pathname.startsWith('/_next/static/');

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });

      if (cached) {
        if (!isImmutableNextAsset) {
          event.waitUntil(networkFetch.catch(() => undefined));
        }
        return cached;
      }

      return networkFetch;
    })
  );
});
