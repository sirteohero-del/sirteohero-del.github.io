// Offline-tuki: peli tallennetaan puhelimeen ensimmäisellä avauskerralla, ja se toimii sen jälkeen ilman nettiä.
// KUN PÄIVITÄT PELIÄ: vaihda VERSION-numero, niin pelaajat saavat uuden version.
const VERSION = 'skk-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './privacy.html'];
const NET_WAIT = 4000; // näin kauan (ms) odotetaan nettiä avatessa, sitten käytetään tallennettua peliä

self.addEventListener('install', e => {
  // cache: 'reload' = suoraan netistä, ei selaimen vanhasta välimuistista
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const cached = () => caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }));
  const net = fetch(url.href, { cache: 'no-cache' }).then(async r => {
    if (r.ok) { const c = await caches.open(VERSION); await c.put(url.origin + url.pathname, r.clone()); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  if (e.request.mode === 'navigate') {
    // Pelin avaus: uusin versio netistä. Jos nettiä ei ole tai se on hidas, tallennettu peli.
    const slow = new Promise(ok => setTimeout(ok, NET_WAIT)).then(cached);
    e.respondWith(Promise.race([net.catch(cached), slow]).then(r => r || net));
  } else e.respondWith(cached().then(hit => hit || net)); // kuvat ym.: tallenteesta, päivitys taustalla
});
