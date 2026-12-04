// Deadshot service worker: makes the game installable and keeps a copy so it opens fast and works offline (solo).
// Game files: try the network first (so updates show up straight away), fall back to the saved copy after a few
// seconds or when offline. Libraries from CDNs have fixed versions, so the saved copy is used first.
const CACHE = 'deadshot-v13';
const SHELL = ['./', 'index.html', 'style.css', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['util', 'audio', 'weapons', 'arsenal', 'classes', 'maps', 'world', 'fx', 'player', 'heroes', 'heroart', 'bot', 'game', 'render', 'input', 'hud', 'account', 'net', 'armory', 'main'].map(n => `js/${n}.js`)];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com)\//;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const url = new URL(q.url);
  if (CDN.test(q.url)) { e.respondWith(caches.match(q).then(hit => hit || fetch(q).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(q, copy)); } return r; }))); return; }
  if (url.origin !== location.origin || url.pathname === '/ws' || url.pathname === '/healthz' || url.pathname.startsWith('/api/')) return;
  e.respondWith(networkFirst(q));
});
async function networkFirst(q) {
  const cache = await caches.open(CACHE);
  const net = fetch(q).then(r => { if (r.ok) cache.put(q, r.clone()); return r; });
  // a sleeping free server can take a minute to wake: after 4 s use the saved copy, the network copy still refreshes it
  const late = new Promise(res => setTimeout(res, 4000)).then(() => cache.match(q, { ignoreSearch: true }));
  try { const r = await Promise.race([net, late.then(c => c || net)]); return r || await net; }
  catch { const c = await cache.match(q, { ignoreSearch: true }) || await cache.match('index.html'); if (c) return c; throw new Error('offline'); }
}
