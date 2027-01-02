// Her değişiklikte buradaki sayıyı ve index.html içindeki ?v= sayılarını birlikte artır.
// İnternet yokken uygulama yine açılsın. Her zaman önce internetteki sürüm denenir; giriş çıkış kayıtları buradan geçmez.
const AD = 'marspdks-12', DOSYA = ['./', 'stil.css', 'figtree.woff2', 'figtree-ek.woff2', 'cihaz.js', 'veri.js', 'bolge.js', 'sayfa.js', 'uygulama.js', 'jsqr.js', 'gizlilik.html', 'manifest.webmanifest', 'simge-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(a => a.startsWith('marspdks-') && a !== AD).map(a => caches.delete(a)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(AD).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error())); });
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : clients.openWindow('./'))); });
