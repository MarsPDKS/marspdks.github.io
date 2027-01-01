// Uygulama gibi davranması için: içinden karekod okutma, ana ekrana kurma, internetsiz açılma.
'use strict';
const ADRES = [location.origin, 'https://selogic-pdks.web.app']; // ikincisi ilk basılan karekodların adresi
let akis = null, tarama = 0;
function kameraKapat() { tarama++; akis?.getTracks().forEach(t => t.stop()); akis = null; $('v').srcObject = null; $('kamera').hidden = true; }
/** Okunan yazı asılı karekodsa adresin # sonrasını verir. */
function bizimki(s) { try { const u = new URL(s); return ADRES.includes(u.origin) && KAREKOD.test(u.hash) ? u.hash : null; } catch { return null; } }
const jsqrAl = () => new Promise((ok, red) => { if (window.jsQR) return ok(); const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = ok; s.onerror = red; document.head.append(s); });
async function okuyucu() {
  try { if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return async v => (await d.detect(v))[0]?.rawValue; } } catch { /* tarayıcıda yok, jsQR kullanılır */ }
  await jsqrAl(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  return async v => { const o = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * o; c.height = v.videoHeight * o; x.drawImage(v, 0, 0, c.width, c.height); return window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data; };
}
async function kameraAc() {
  const n = ++tarama, v = $('v'); $('kyazi').textContent = 'İş yerinde asılı karekodu çerçevenin içine al'; izKoy(); $('kamera').hidden = false;
  try {
    const a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); if (n !== tarama) return a.getTracks().forEach(t => t.stop());
    akis = a; v.srcObject = a; await v.play(); const oku = await okuyucu();
    while (n === tarama) {
      let s; if (v.videoWidth) try { s = await oku(v); } catch { await new Promise(r => setTimeout(r, 300)); }
      if (n !== tarama) return; const h = s && bizimki(s); if (h) { kameraKapat(); history.replaceState(history.state, '', location.pathname + h); return basla(); }
      if (s) $('kyazi').textContent = 'Bu, iş yerinde asılı MarsPDKS karekodu değil'; await new Promise(r => setTimeout(r, 120));
    }
  } catch (x) { if (n !== tarama) return; kameraKapat(); ust('hata', 'Kamera açılamadı', (x?.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Tarayıcının site ayarlarından Kamera’yı aç' : 'Kameraya ulaşılamadı. Yeniden dene') + ' ya da karekodu telefonunun kendi kamerasıyla okut.'); }
}
for (const b of document.querySelectorAll('.okut')) b.onclick = kameraAc; $('kapat').onclick = () => { kameraKapat(); if (ekran === 'bugun' && history.state?.i) history.back(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) kameraKapat(); });
// Ana ekrana kurma: tarayıcı kendi penceresini açabiliyorsa o, açamıyorsa adımlar gösterilir.
const kurulu = matchMedia('(display-mode: standalone)').matches || navigator.standalone, IOS = /iPhone|iPad/.test(navigator.userAgent), TEL = IOS || /Android/.test(navigator.userAgent); let istem = null;
const kurDugme = ac => { for (const b of document.querySelectorAll('.kur')) b.hidden = !ac; };
// Uzun basınca tarayıcının menüsü ve Google araması açılmasın; yazı kutularında yapıştırma açık kalır
addEventListener('contextmenu', e => { if (!e.target.closest?.('input, textarea')) e.preventDefault(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; kurDugme(true); }); addEventListener('appinstalled', () => kurDugme(false));
for (const b of document.querySelectorAll('.kur')) b.onclick = async () => {
  if (istem) { const i = istem; istem = null; i.prompt(); const { outcome } = await i.userChoice; if (outcome === 'accepted') kurDugme(false); return; }
  $('kurnasil').querySelector('ol').replaceChildren(...(IOS ? ['Safari’de alttaki Paylaş düğmesine dokun.', 'Ana Ekrana Ekle’yi seç.', 'Uygulamayı ana ekranından açıp oturum aç.'] : ['Chrome’da sağ üstteki üç noktaya dokun.', 'Uygulamayı yükle ya da Ana ekrana ekle’yi seç.', 'Uygulamayı ana ekranından aç.']).map(m => el('li', m)));
  $('kurek').textContent = `Bu düğmeleri görmüyorsan ${location.host} adresini ${IOS ? 'Safari' : 'Chrome'} ile aç.`; $('kurnasil').showModal();
};
$('kurtamam').onclick = () => $('kurnasil').close(); if (TEL && !kurulu) kurDugme(true);
if (location.hash === '#okut') { history.replaceState(null, '', location.pathname); if (oturum() && !oturum().ilk) kameraAc(); } // simgeye basılı tutunca çıkan kısayol
navigator.serviceWorker?.register('sw.js').catch(() => {});
