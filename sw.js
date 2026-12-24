/* Pebble service worker. The app opens at once from the copy on the device and never waits for the network.
   A new version is downloaded whole in the background and is used from the next opening (js/ui.js shows it sooner if nobody is in the middle of something).
   V is a fingerprint of the files below: node tests/stamp.mjs writes it. If it does not change, devices keep the old version. */
const V = 'pebble-16d00c8117';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/apple-touch-icon.png',
  'js/ui.js', 'js/motion.js', 'js/art.js', 'js/state.js', 'js/sync.js', 'js/py.js', 'js/py-worker.js', 'js/errors.js', 'js/check.js', 'js/editor.js', 'js/steps.js', 'js/views.js', 'data/lessons.js', 'data/more.js',
  'fonts/rubik-latin.woff2', 'fonts/rubik-cyrillic.woff2',
  'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-cyrillic-400-normal.woff2', 'fonts/jetbrains-mono-latin-600-normal.woff2', 'fonts/jetbrains-mono-cyrillic-600-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(f => fetch(f + '?' + V, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); })))).then(() => self.skipWaiting())); });
// the other apps on this site keep their files in the same storage: delete only our own old versions
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pebble-') && k !== V && k !== 'pebble-py').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.startsWith('/pyodide/')) {
    e.respondWith(caches.open('pebble-py').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  const own = f => caches.match(f, { cacheName: V, ignoreSearch: true, ignoreVary: true });
  e.respondWith(own(e.request).then(r => r || fetch(e.request).catch(() => own('index.html'))));
});
