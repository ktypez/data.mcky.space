/* DATA Ledger shell worker.
   - Network-first for the document: the app never lives off a stale shell.
   - Cache-first for /assets/* (content-hashed, so never stale).
   - Cache is a fallback for offline only; every navigation revalidates.
   - Bump CACHE when the shell changes; activate() deletes every other cache
     (including old workbox caches from the previous app). */
const CACHE = 'data-ledger-shell-v7';
const NETWORK_FALLBACK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  // Do NOT skipWaiting here: the UI shows an update modal first, then asks us.
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(['/', '/index.html', '/favicon.ico', '/favicon-32.png', '/favicon.svg', '/apple-touch-icon.png', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-512.webp', '/icon-maskable-192.png', '/icon-maskable-512.png']))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts / map tiles / R2 / API
  if (url.pathname.startsWith('/api/')) return;     // dev proxy — never cache data here
  // Vite assets are content-hashed: a cached copy is always correct.
  if (url.pathname.startsWith('/assets/')) { event.respondWith(cacheFirst(req)); return; }
  event.respondWith(networkFirst(req, req.mode === 'navigate'));
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
  return res;
}

async function networkFirst(req, isNav) {
  const cache = await caches.open(CACHE);
  // Every SPA route (/, /trash, /?c=id …) is the same document: store it once.
  const key = isNav ? '/index.html' : req;
  const hit = await cache.match(key);
  const controller = hit ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), NETWORK_FALLBACK_TIMEOUT_MS) : null;
  try {
    const res = await fetch(req, { cache: 'no-store', signal: controller?.signal });
    if (res && res.ok && res.type === 'basic') cache.put(key, res.clone());
    return res;
  } catch (err) {
    if (hit) return hit;
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
