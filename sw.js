// Service worker: keeps a downloaded copy for offline use,
// but always prefers the newest version when online.
const CACHE = 'calendar-v4'; // bump if cached files change shape
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/calendar-192.png',
  'icons/calendar-512.png',
  'icons/calendar-180.png',
  'health.js',
  'style.css',
  'fonts/manrope.woff2',
  'fonts/fredoka.woff2',
  'apps.js',
  'paydays.js',
  'calendar.js',
  'download.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

// Your other apps share this web address, so only this app's own old copies are cleared.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('calendar-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (fresh updates), fall back to the downloaded copy when offline.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes('version.json')) return; // always live
  e.respondWith(
    // 'no-cache' makes the browser check GitHub for the newest file every time.
    fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
  );
});
