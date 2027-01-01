// Ekranlar: giriş, bugün, vardiyalar, giriş çıkışlar, hesap ve asılı karekodla kayıt (#y=).
'use strict';
const KAREKOD = /^#y=([A-Za-z0-9]{10,60})\.([0-9a-z]{1,32})$/;
const EN_KESIN = 100, EN_KABA = 300, BEKLE = 20000, GECERLI = 180000;
const EKRAN = ['giris', 'yeni', 'islem', 'bugun', 'vardiya', 'kayit', 'hesap'], el = (t, m, k) => { const x = document.createElement(t); if (m != null) x.textContent = m; if (k) x.className = k; return x; };
let ekran = '', nesil = 0, ayKaydi = 0;
function goster(e) { ekran = e; for (const x of EKRAN) $('e-' + x).hidden = x !== e; $('menu').hidden = ['giris', 'yeni', 'islem'].includes(e); for (const b of $('menu').children) b.toggleAttribute('aria-current', !!b.dataset.e && b.dataset.e === e); scrollTo(0, 0); }
const ust = (s, b, a) => { if (ekran !== 'islem') goster('islem'); $('ust').className = s; $('b').textContent = b; $('a').textContent = a ?? ''; dugmeler([]); $('not').hidden = true; };
function dugmeler(l) { const k = $('dugme'); k.replaceChildren(...l.map(([m, sinif, f]) => { const b = el('button', m, sinif); b.onclick = () => { for (const x of k.children) x.disabled = true; f(); }; return b; })); k.hidden = !l.length; }

// özet ekranları
const gunAdi = (t, o) => new Date(t + 'T12:00').toLocaleDateString('tr-TR', o ?? { day: 'numeric', month: 'long', weekday: 'long' }), gunOnce = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
const satir = (a, b, alt, sinif) => { const s = el('div', null, 's' + (sinif ? ' ' + sinif : '')), g = el('div', null, 'sg'); s.append(el('span', a)); g.append(el('span', b)); if (alt) g.append(el('small', alt)); s.append(g); return s; };
const sayi = (k, l) => k.replaceChildren(...l.map(([b, a]) => { const d = el('div'); d.append(el('b', b), el('span', a)); return d; }));
const sonKayit = o => [sakla.al('son'), o.son].filter(Boolean).sort((a, c) => a.z < c.z ? 1 : -1)[0];
const saatler = l => l.map(([a, b]) => `${a ?? '?'} - ${b ?? (a ? '' : '?')}`.trim()).join(', ');
function ciz(o) {
  const b = bugunAl(), plan = o.plan ?? [], v = plan.find(([t]) => t === b), son = sonKayit(o), bu = son?.z.slice(0, 10) === b;
  $('selam').textContent = `Merhaba, ${o.ad}`; $('durum').textContent = son ? `Son kaydın: ${bu ? 'bugün' : gunAdi(son.z.slice(0, 10), { day: 'numeric', month: 'long' })} ${son.z.slice(11, 16)} ${son.n === 'G' ? 'giriş' : 'çıkış'}` : 'Henüz kaydın yok'; $('bvardiya').textContent = v ? `Bugünkü vardiyan: ${v[1]}` : '';
  sayi($('sayilar'), [[sure(o.net), 'Bu ay çalışma'], [String(o.izin).replace('.', ',') + ' gün', 'Kalan yıllık izin']]);
  const y = plan.filter(([t]) => t > b).slice(0, 3); $('yakin').replaceChildren(...(y.length ? [el('h2', 'Sıradaki günler')] : []), ...y.map(([t, x]) => satir(gunAdi(t), x)));
  // vardiyalar: haftalara ayrılır, pazartesi başlar
  const vl = [], pzt = t => gunOnce(t, -((new Date(t + 'T12:00').getDay() + 6) % 7)); let h = ''; for (const [t, x] of plan) { const p = pzt(t); if (p !== h) { h = p; vl.push(el('h2', p === pzt(b) ? 'Bu hafta' : p === pzt(gunOnce(b, 7)) ? 'Gelecek hafta' : `${gunAdi(p, { day: 'numeric', month: 'long' })} haftası`)); } vl.push(satir(t === b ? 'Bugün' : gunAdi(t, { day: 'numeric', month: 'long', weekday: 'short' }), x, '', t === b ? 'bugun' : t < b ? 'gecti' : '')); } $('vliste').replaceChildren(...(vl.length ? vl : [el('p', 'Vardiya programın henüz yok.', 'soluk')]));
  // giriş çıkışlar: bu ay ve geçen ay
  const aylar = [b.slice(0, 7), gunOnce(b.slice(0, 8) + '01', -1).slice(0, 7)], ay = aylar[ayKaydi], g = (o.gunler ?? []).filter(([t]) => t.startsWith(ay));
  $('aylar').replaceChildren(...aylar.map((a, i) => { const d = el('button', gunAdi(a + '-15', { month: 'long' })); d.toggleAttribute('aria-current', i === ayKaydi); d.onclick = () => { ayKaydi = i; ciz(o); }; return d; }));
  sayi($('ktoplam'), [[sure(g.reduce((t, x) => t + (x[2] ?? 0), 0)), 'Toplam çalışma'], [String(g.filter(x => x[1].length).length), 'Geldiğin gün']]);
  $('kliste').replaceChildren(...(g.length ? g.map(([t, l, net, not]) => satir(gunAdi(t, { day: 'numeric', month: 'long', weekday: 'short' }), l.length ? saatler(l) : not, [l.length && net ? `${sure(net)} çalışma` : '', l.length ? not : ''].filter(Boolean).join(', '), t === b ? 'bugun' : '')) : [el('p', 'Bu ay için kayıt yok.', 'soluk')]));
  $('hkim').textContent = `${o.ad}${o.sinema ? ', ' + o.sinema : ''}. Kullanıcı adın: ${oturum()?.ad ?? ''}`; for (const f of ['fyeni', 'fdegis']) $(f).ad.value = oturum()?.ad ?? '';
}
/** Önce telefonda kalan bilgiyi gösterir, sonra yenisini alır. */
async function yenile() {
  const n = nesil, e = sakla.al('ozet'); if (e) ciz(e); $('eski').hidden = true;
  try { const o = await kisiAl(); if (n === nesil) ciz(o); } catch (x) { if (n !== nesil) return; if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); if (!e) return tekrar('Bilgilerin alınamadı', x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu.'); $('eski').textContent = (x.ag ? 'İnternet yok. ' : '') + 'Son alınan bilgiler gösteriliyor.'; $('eski').hidden = false; }
}
function girisEkrani(m) { nesil++; const ad = oturum()?.ad ?? ''; cikisYap(); $('fgiris').reset(); $('fgiris').ad.value = ad; $('gnot').textContent = m ?? (KAREKOD.test(location.hash) ? 'Önce giriş yap, sonra giriş çıkış kaydını yaparız.' : 'Giriş çıkışların ve vardiyaların'); goster('giris'); }
const form = (id, f) => { const k = $(id), h = k.querySelector('.hatam'), d = k.querySelector('button:not([type])'); k.onsubmit = async e => { e.preventDefault(); h.hidden = true; d.disabled = true; try { await f(k); } catch (x) { if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); h.textContent = x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu. Yeniden dene.'; h.hidden = false; } finally { d.disabled = false; } }; };
const yeniSifre = (k, eski) => { const a = k.y1.value; if (a.length < 8) throw new Bilinen('Şifre en az 8 karakter olmalı.'); if (a !== k.y2.value) throw new Bilinen('İki şifre aynı değil.'); if (a === eski) throw new Bilinen('Yeni şifre öncekinden farklı olmalı.'); return a; };
let ilkSifre = null;
form('fgiris', async k => { await girisYap(k.ad.value, k.sifre.value); ilkSifre = k.sifre.value; k.sifre.value = ''; basla(); });
form('fyeni', async k => { await sifreKoy(yeniSifre(k, ilkSifre)); ilkSifre = null; k.reset(); basla(); });
form('fdegis', async k => { await sifreKoy(yeniSifre(k, k.eski.value), k.eski.value); k.reset(); const h = k.querySelector('.hatam'); h.textContent = 'Şifren değişti.'; h.hidden = false; });
for (const b of document.querySelectorAll('#menu [data-e]')) b.onclick = () => { if (b.dataset.e === 'bugun' && history.state?.i) return history.back(); if (b.dataset.e !== 'bugun') izKoy(); goster(b.dataset.e); if (b.dataset.e !== 'hesap') yenile(); };
$('cikis').onclick = () => girisEkrani(); $('geri').onclick = () => { if (history.state?.i) return history.back(); history.replaceState(null, '', location.pathname); basla(); };

// asılı karekodla kayıt
const uzaklik = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
/** Birkaç saniye boyunca en kesin konumu arar; alanda olduğu kesinleşince beklemeden döner. */
const konumAl = yer => new Promise((ok, red) => {
  if (!navigator.geolocation) return red(new Bilinen('Bu tarayıcı konum veremiyor. Uygulamayı Chrome ya da Safari ile aç.'));
  let en = null, no; const t = setTimeout(() => bit(), BEKLE), bit = h => { clearTimeout(t); navigator.geolocation.clearWatch(no); if (h) red(h); else if (en) ok(en); else red(new Bilinen('Konumun bulunamadı. Telefonunun konumunu aç, kapıya ya da pencereye yaklaşıp yeniden dene.')); };
  no = navigator.geolocation.watchPosition(p => {
    const c = p.coords, k = { m: Math.round(uzaklik(c.latitude, c.longitude, yer.en, yer.boy)), d: Math.round(c.accuracy) }; if (!en || k.d < en.d) en = k; if (k.d <= EN_KESIN && icinde(k, yer)) { en = k; bit(); }
  }, h => { if (h.code === 1) bit(new Bilinen('Konum izni verilmedi. Kayıt için konum izni vermelisin: tarayıcının site ayarlarından Konum’u aç ve karekodu yeniden okut.')); else if (h.code === 2 && !en) bit(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: BEKLE });
});
const icinde = (k, yer) => k.d <= EN_KABA && k.m - Math.min(k.d, EN_KESIN) <= yer.r;
async function okut(u, y) {
  const b = oturum(), n = nesil; if (b.u !== u) return ust('hata', 'Bu karekod başka bir iş yerinin', 'Yeni işe başladıysan yöneticinin verdiği yeni hesapla giriş yap.');
  ust('', 'Konumun kontrol ediliyor', 'Konum izni sorulursa izin ver.'); const notu = $('not'); notu.textContent = 'Konumun yalnızca karekodu okuttuğunda, iş yerinde olduğunu doğrulamak için alınır. Nerede olduğun gönderilmez, yalnızca iş yerine kaç metre uzakta olduğun gönderilir.'; notu.hidden = false;
  const [yer, o] = await Promise.all([yerAl(u, y), kisiAl()]); if (!yer) throw new Bilinen('Bu karekod artık kullanılmıyor. Yöneticine haber ver.');
  const k = await konumAl(yer); if (n !== nesil) return; if (!icinde(k, yer)) return tekrar(k.d > EN_KABA ? 'Konumun yeterince kesin değil' : 'İşletme alanının dışındasın', k.d > EN_KABA ? 'Telefonunun konum ayarında kesin konumu aç, kapıya ya da pencereye yaklaşıp yeniden dene.' : `${yer.ad} konumuna yaklaşık ${k.m < 1000 ? k.m + ' metre' : (k.m / 1000).toFixed(1).replace('.', ',') + ' km'} uzakta görünüyorsun. Kayıt yalnızca iş yerinde alınır.`);
  const son = sonKayit(o), simdi = yerel(new Date().toISOString()), oner = son?.n === 'G' && (Date.parse(simdi) - Date.parse(son.z)) < 16 * 36e5 ? 'C' : 'G', ad = { G: 'Giriş yap', C: 'Çıkış yap' }, an = Date.now();
  nesil++; const bas = n => () => Date.now() - an > GECERLI ? basla() : kaydet({ u, y, n, k: b.k, c: sakla.al('cihaz'), ...k }, yer, o); ust('', `Merhaba, ${o.ad}`, `${yer.ad}${son ? `. Son kaydın: ${son.z.slice(11, 16)} ${son.n === 'G' ? 'giriş' : 'çıkış'}` : ''}`); dugmeler([[ad[oner], 'ana ' + oner, bas(oner)], [ad[oner === 'G' ? 'C' : 'G'], '', bas(oner === 'G' ? 'C' : 'G')]]);
}
async function kaydet(v, yer, o, id = rastgele()) {
  try {
    const s = x => ({ stringValue: x }), t = x => ({ integerValue: String(x) }); let r;
    try { r = await gonder(`${API}${TABAN}:commit?key=${ANAHTAR}`, { writes: [{ update: { name: `${TABAN}/i/${v.u}/g/${id}`, fields: { k: s(v.k), c: s(v.c), y: s(v.y), n: s(v.n), m: t(v.m), d: t(v.d) } }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }] }] }, { Authorization: 'Bearer ' + await jetonAl() }); }
    catch (x) { if (!x.ag) throw x; ust('hata', 'Kaydın henüz alınmadı', AG); return dugmeler([['Yeniden dene', 'ana', () => kaydet(v, yer, o, id)]]); }
    if (!r.ok && r.kod !== 409) throw new Bilinen(r.kod === 403 ? 'Kayıt kabul edilmedi. Yöneticine haber ver.' : 'Şu anda kayıt alınamadı. Karekodu yeniden okut.'); // 409: önceki denemede yazılmış
    const z = yerel(r.ok ? r.j.commitTime : new Date().toISOString()), g = v.n === 'G'; sakla.koy('son', { n: v.n, z }); navigator.vibrate?.(60); history.replaceState(history.state, '', location.pathname);
    ust(v.n, g ? `Hoş geldin, ${o.ad}` : `İyi günler, ${o.ad}`, `${g ? 'Giriş' : 'Çıkış'} saatin ${z.slice(11)}. ${yer.ad}`); const d = [[`Yanlış oldu, ${g ? 'çıkış' : 'giriş'} olacaktı`, '', () => kaydet({ ...v, n: g ? 'C' : 'G' }, yer, o)]]; if (!v.duz) { v.duz = true; dugmeler(d); const n = nesil; setTimeout(() => { if (n === nesil) dugmeler([]); }, 60000); }
  } catch (x) { hata(x); }
}
const tekrar = (b, a) => { ust('hata', b, a); dugmeler([['Yeniden dene', 'ana', basla]]); };
const hata = x => { if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); tekrar('Kayıt alınmadı', x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu. Karekodu yeniden okut.'); };
async function basla() {
  nesil++; const s = oturum(), m = location.hash.match(KAREKOD); if (!s) return girisEkrani(); if (s.ilk) return goster('yeni');
  if (m) { ust('', 'Açılıyor'); try { return await okut(m[1], m[2]); } catch (x) { return hata(x); } }
  goster('bugun'); yenile();
}
// Telefonun geri tuşu önce kamerayı kapatır, sonra Bugün ekranına döner, oradan uygulamadan çıkar.
function izKoy() { if (!history.state?.i) history.pushState({ i: 1 }, '', location.pathname); }
addEventListener('popstate', () => { if (!$('kamera').hidden) kameraKapat(); if (!location.hash && oturum() && ['vardiya', 'kayit', 'hesap', 'islem'].includes(ekran)) basla(); });
for (const g of document.querySelectorAll('input[type=password]')) { const k = el('span', null, 'sifre'), b = el('button', 'Göster'); b.type = 'button'; b.onclick = () => { const a = g.type === 'password'; g.type = a ? 'text' : 'password'; b.textContent = a ? 'Gizle' : 'Göster'; g.focus(); }; g.replaceWith(k); k.append(g, b); }
addEventListener('hashchange', () => { if (location.hash) basla(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('menu').hidden) yenile(); }); basla();
