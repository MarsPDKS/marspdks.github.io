// İnternet yokken uygulama yine açılsın. Her zaman önce internetteki sürüm denenir; giriş çıkış kayıtları buradan geçmez.
const AD = 'marspdks-2', DOSYA = ['./', 'stil.css', 'veri.js', 'sayfa.js', 'uygulama.js', 'jsqr.js', 'gizlilik.html', 'manifest.webmanifest', 'simge-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(a => a.startsWith('marspdks-') && a !== AD).map(a => caches.delete(a)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(AD).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error())); });
