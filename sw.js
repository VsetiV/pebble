/* Pebble service worker: app shell cache-first, Pyodide files from jsDelivr cached on first use */
const V = 'pebble-v8';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/apple-touch-icon.png',
  'js/ui.js', 'js/state.js', 'js/sync.js', 'js/py.js', 'js/py-worker.js', 'js/errors.js', 'js/check.js', 'js/editor.js', 'js/steps.js', 'js/views.js', 'data/lessons.js', 'data/more.js',
  'fonts/galka-code-regular.woff2', 'fonts/galka-code-bold.woff2', 'fonts/nunito-latin-400-normal.woff2', 'fonts/nunito-cyrillic-400-normal.woff2', 'fonts/nunito-latin-700-normal.woff2', 'fonts/nunito-cyrillic-700-normal.woff2',
  'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-cyrillic-400-normal.woff2', 'fonts/jetbrains-mono-latin-600-normal.woff2', 'fonts/jetbrains-mono-cyrillic-600-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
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
  // shell: network first for freshness when online, cache when offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
