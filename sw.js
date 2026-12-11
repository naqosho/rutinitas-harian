const CACHE = 'rutinitas-v19';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Halaman utama: coba jaringan dulu agar pembaruan langsung terpakai, jika offline pakai cache.
// File lain (ikon, font): cache dulu.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return; // permintaan ke situs lain (mis. data masjid) tidak dicegat
  if (req.headers.has('range') || /\.mp3(\?|$)/.test(req.url)) return; // audio murottal tidak disimpan
  const isPage = req.mode === 'navigate' || req.url.endsWith('/index.html');
  const save = res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); return res; };
  if (isPage) {
    e.respondWith(fetch(req).then(save).catch(() => caches.match(req).then(h => h || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(save).catch(() => caches.match('./index.html'))));
  }
});
