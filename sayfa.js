// Ekranlar: giriş, bugün, vardiyalar, giriş çıkışlar, hesap ve asılı karekodla kayıt (#y=).
'use strict';
const KAREKOD = /^#y=([A-Za-z0-9]{10,60})\.([0-9a-z]{1,32})$/;
const EN_KESIN = 100, EN_KABA = 300, BEKLE = 20000, CIFT = 2; // CIFT: programdaki gibi, bu kadar dakika içinde ikinci okutma yeni kayıt sayılmaz
const EKRAN = ['izinver', 'giris', 'yeni', 'islem', 'bugun', 'vardiya', 'kayit', 'izin', 'hesap', 'bolge', 'bliste', 'bizin', 'bpuan'], TAMEKRAN = ['izinver', 'giris', 'yeni', 'islem'], el = (t, m, k) => { const x = document.createElement(t); if (m != null) x.textContent = m; if (k) x.className = k; return x; }, ekle = (x, ...c) => { x.append(...c.filter(Boolean)); return x; };
let ekran = '', nesil = 0, ayKaydi = 0, haftaKaydi = 0, sayacS = null;
function goster(e) { ekran = e; for (const x of EKRAN) $('e-' + x).hidden = x !== e; const us = !!oturum()?.m; $('menu').hidden = us || TAMEKRAN.includes(e); $('bmenu').hidden = !us || TAMEKRAN.includes(e); $('hgit').hidden = $('izinkart').hidden = us; for (const b of document.querySelectorAll('nav button')) { const a = b.dataset.e ?? b.dataset.b; b.toggleAttribute('aria-current', !!a && a === (e === 'bliste' ? 'bolge' : e)); } scrollTo(0, 0); }
const ust = (s, b, a) => { if (ekran !== 'islem') goster('islem'); $('ust').className = s; $('b').textContent = b; $('a').textContent = a ?? ''; dugmeler([]); $('not').hidden = true; };
function dugmeler(l) { const k = $('dugme'); k.replaceChildren(...l.map(([m, sinif, f]) => { const b = el('button', m, sinif); b.onclick = () => { for (const x of k.children) x.disabled = true; f(); }; return b; })); k.hidden = !l.length; }

// özet ekranları
const tarih = (t, o) => new Date(t + 'T12:00').toLocaleDateString('tr-TR', o ?? { day: 'numeric', month: 'long', weekday: 'long' }), gunOnce = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10), haftaGunu = t => (new Date(t + 'T12:00').getDay() + 6) % 7, pazartesi = t => gunOnce(t, -haftaGunu(t));
const dk = z => Math.floor(Date.parse(z + 'Z') / 6e4), uzun = d => d < 60 ? `${d} dk` : `${Math.floor(d / 60)} sa ${iki(d % 60)} dk`, gunSay = n => String(n).replace('.', ',') + ' gün';
/** Plandaki saatli vardiyalar, dakika olarak. Gece vardiyası ertesi güne uzar. */
const vardiyalar = plan => (plan ?? []).flatMap(([t, x, renk, yemek]) => { const m = /^(\d\d:\d\d)-(\d\d:\d\d)/.exec(x); if (!m) return []; const bas = dk(`${t}T${m[1]}`), bit = dk(`${t}T${m[2]}`); return [{ t, bas, bit: bit <= bas ? bit + 1440 : bit, yazi: `${m[1]} - ${m[2]}`, renk: renk ?? 0, yemek: yemek?.replace('-', ' - '), tatil: /tatil/.test(x) }]; });
const sonKayit = o => [sakla.al('son'), o.son].filter(Boolean).sort((a, c) => a.z < c.z ? 1 : -1)[0];
/** Karekod okutulunca kaydın giriş mi çıkış mı olacağı: açık giriş varsa çıkış. Çıkışı unutulmuş eski girişler sayılmaz. */
function yonBul(o, son, simdi) {
  if (son?.n !== 'G') return 'G'; const s = dk(son.z), f = simdi - s; if (f > 960) return 'G';
  const l = vardiyalar(o.plan), e = l.find(v => s >= v.bas - 180 && s < v.bit), y = e && l.find(v => v.bas >= e.bit && simdi >= v.bas - 120 && simdi < v.bit); return y && simdi > e.bit + 60 ? 'G' : 'C';
}
const kutular = (k, l) => k.replaceChildren(...l.map(([b, a, oran]) => { const d = ekle(el('div', null, 'kart'), el('b', b), el('span', a)); if (oran != null) { const c = el('i', null, 'cubuk'), x = el('i'); x.style.width = Math.max(0, Math.min(100, oran * 100)) + '%'; c.append(x); d.append(c); } return d; }));
const bosYazi = (b, a) => ekle(el('div', null, 'kart bos'), el('b', b), el('p', a));
const gunKutu = (t, sinif) => ekle(el('div', null, 'gk ' + (sinif ?? '')), el('b', String(Number(t.slice(8)))), el('span', tarih(t, { weekday: 'short' })));
/** Vardiya satırı: gün, saatler, süre. */
function vardiyaSatir([t, x, renk, yemek], b) { const v = vardiyalar([[t, x, renk, yemek]])[0], s = el('div', null, 's' + (t === b ? ' bugun' : t < b ? ' gecti' : '')); s.append(gunKutu(t, v && !v.tatil ? 'r' + v.renk : ''), ekle(el('div', null, 'sg'), el('b', v ? v.yazi : x), el('small', v ? v.tatil ? 'Resmi tatil' : `${uzun(v.bit - v.bas).replace(' 00 dk', '')}${v.bit - v.bas > 1440 - v.bas % 1440 ? ', ertesi gün biter' : ''}${v.yemek ? `, yemek ${v.yemek}` : ''}` : tarih(t, { day: 'numeric', month: 'long' })))); if (t === b) s.append(el('span', 'Bugün', 'cip iyi')); return s; }
function canliCiz(o) {
  const b = bugunAl(), simdi = dk(yerel(new Date().toISOString())), son = sonKayit(o), icerde = yonBul(o, son, simdi) === 'C', vl = vardiyalar(o.plan).filter(v => !v.tatil), bu = vl.find(v => simdi >= v.bas - 180 && simdi < v.bit) ?? vl.find(v => v.t === b), n = $('nokta');
  n.textContent = icerde ? 'İçeridesin' : 'Dışarıdasın'; n.className = 'cip ' + (icerde ? 'iyi' : ''); const izinli = (o.plan ?? []).find(([t]) => t === b)?.[1]; $('bvardiya').textContent = bu ? bu.yazi : izinli && !/^\d/.test(izinli) ? izinli : ''; $('byemek').textContent = bu?.yemek ? `Yemek ${bu.yemek}` : ''; $('byemek').hidden = !bu?.yemek; let oran = 0, buyuk, alt;
  if (icerde) { const g = dk(son.z), f = Math.max(0, simdi - g); buyuk = uzun(f); const kalan = bu ? bu.bit - simdi : 0; alt = `${son.z.slice(11, 16)}’${ek(son.z.slice(11, 16))} beri${bu ? kalan > 0 ? `, ${uzun(kalan)} kaldı` : ', vardiyan bitti' : ''}`; oran = bu ? (simdi - bu.bas) / (bu.bit - bu.bas) : f / 480; }
  else if (bu && simdi < bu.bas) { buyuk = uzun(bu.bas - simdi); alt = 'sonra vardiyan başlıyor'; }
  else if (bu && !(son && dk(son.z) >= bu.bas - 180)) { buyuk = uzun(simdi - bu.bas); alt = 'önce vardiyan başladı'; }
  else { const y = vl.find(v => v.bas > simdi); buyuk = son && son.z.slice(0, 10) === b ? son.z.slice(11, 16) : y ? y.yazi.slice(0, 5) : '-'; alt = son && son.z.slice(0, 10) === b ? 'son çıkışın' : y ? `${y.t === gunOnce(b, 1) ? 'yarın' : tarih(y.t, { weekday: 'long' })} başlıyorsun` : 'yakında vardiyan yok'; if (son && son.z.slice(0, 10) === b) oran = 1; }
  $('sayac').textContent = buyuk; $('sayacalt').textContent = alt; $('dolu').setAttribute('stroke-dasharray', `${Math.max(0, Math.min(1, oran)) * 100} 100`); $('canli').classList.toggle('icerde', icerde); $('yonyaz').textContent = icerde ? 'Çıkışın kaydedilir' : 'Girişin kaydedilir';
}
/** 08:30'dan, 09:00'dan, 17:45'ten: saatin okunuşuna göre ayrılma eki. */
function ek(s) { const d = Number(s.slice(3)), n = d ? (d % 10 || d) : Number(s.slice(0, 2)) % 10 || Number(s.slice(0, 2)); return { 0: 'dan', 1: 'den', 2: 'den', 3: 'ten', 4: 'ten', 5: 'ten', 6: 'dan', 7: 'den', 8: 'den', 9: 'dan', 10: 'dan', 20: 'den', 30: 'dan', 40: 'tan', 50: 'den' }[n]; }
const TUR = { yillik: 'Yıllık izin', mazeret: 'Ücretli izin', ucretsiz: 'Ücretsiz izin', rapor: 'Rapor' }, DURUM = { bekliyor: ['Bekliyor', 'uyar'], onay: ['Onaylandı', 'iyi'], red: ['Reddedildi', 'kotu'], iptal: ['Geri alındı', ''] };
const aralik = (b, e) => b === e ? tarih(b, { day: 'numeric', month: 'long' }) : `${tarih(b, b.slice(0, 7) === e.slice(0, 7) ? { day: 'numeric' } : { day: 'numeric', month: 'long' })} - ${tarih(e, { day: 'numeric', month: 'long' })}`;
function izinCiz(o) {
  const h = o.hak, k = $('ihak'), v2 = o.v >= 2, kalan = h?.kalan ?? o.izin; k.replaceChildren(ekle(el('div', null, 'buyuk'), el('b', gunSay(kalan)), el('span', 'kalan yıllık iznin')), ...(h ? [(() => { const c = el('i', null, 'cubuk'), x = el('i'); x.style.width = (h.toplam ? Math.max(0, Math.min(100, h.kullanilan / h.toplam * 100)) : 0) + '%'; c.append(x); return c; })(), ekle(el('div', null, 'iki'), el('span', `Kullandığın: ${gunSay(h.kullanilan)}`), el('span', `Toplam: ${gunSay(h.toplam)}`))] : []));
  $('iiste').hidden = !v2; $('inot').hidden = v2; $('inot').textContent = 'İzin istemek için yöneticinin bilgisayarındaki MarsPDKS’nin güncellenmesi gerekiyor.';
  const sunucu = new Map((o.talepler ?? []).map(t => [t.id, t])), yerelde = (sakla.al('talep') ?? []).filter(t => !sunucu.has(t.id) || t.iptal && sunucu.get(t.id).durum === 'bekliyor'); sakla.koy('talep', yerelde); const l = [...yerelde.filter(t => !sunucu.has(t.id)), ...sunucu.values()].sort((a, c) => a.bas < c.bas ? 1 : -1);
  $('iliste').replaceChildren(...(l.length ? [el('h2', 'İsteklerin'), ekle(el('div', null, 'liste'), ...l.map(t => { const durum = yerelde.some(y => y.id === t.id && y.iptal) ? 'iptal' : t.durum ?? 'bekliyor', [ad, c] = DURUM[durum], s = el('div', null, 's'); s.append(ekle(el('div', null, 'sg'), el('b', aralik(t.bas, t.bit)), el('small', [TUR[t.tur], t.yanit].filter(Boolean).join('. '))), el('span', ad, 'cip ' + c)); if (durum === 'bekliyor') { const g = el('button', 'Geri al', 'kucuk'); g.onclick = () => talepIptal(t, g); s.append(g); } return s; }))] : v2 ? [bosYazi('Henüz izin istemedin', 'Gönderdiğin istekler ve yanıtları burada görünür.')] : []));
}
async function talepIptal(t, g) { g.disabled = true; try { await talepGonder({ tur: 'iptal', bas: t.bas, bit: t.bit, m: t.id }); const l = (sakla.al('talep') ?? []).filter(x => x.id !== t.id); sakla.koy('talep', [...l, { ...t, iptal: true }]); izinCiz(sakla.al('ozet')); } catch (x) { if (x instanceof OturumBitti) return girisEkrani(x.message); g.disabled = false; g.textContent = 'Yeniden dene'; } }
function ciz(o) {
  const b = bugunAl(), plan = o.plan ?? [], ad = o.ad ?? '', hr = o.kisa ?? ad.slice(0, 1).toLocaleUpperCase('tr'), saat = Number(yerel(new Date().toISOString()).slice(11, 13));
  $('selam').textContent = saat < 5 || saat >= 22 ? 'İyi geceler' : saat < 12 ? 'Günaydın' : saat < 18 ? 'İyi günler' : 'İyi akşamlar'; $('adim').textContent = ad; for (const a of document.querySelectorAll('.avatar')) a.textContent = hr; canliCiz(o);
  const eksik = (o.gunler ?? []).filter(x => /eksik kayıt/.test(x[3]) && x[0] >= gunOnce(b, -31)); $('uyari').hidden = !eksik.length; $('uyari').textContent = eksik.length === 1 ? `${tarih(eksik[0][0], { day: 'numeric', month: 'long' })} günü girişin ya da çıkışın eksik` : `${eksik.length} günde girişin ya da çıkışın eksik`; 
  kutular($('sayilar'), [o.hafta ? [sure(o.hafta.net), o.hafta.hedef ? `Bu hafta / ${sure(o.hafta.hedef)}` : 'Bu hafta çalışma', o.hafta.hedef ? o.hafta.net / o.hafta.hedef : null] : null, [sure(o.net), 'Bu ay çalışma'], [gunSay(o.izin), 'Kalan izin']].filter(Boolean));
  const y = plan.filter(([t]) => t > b).slice(0, 3); $('yakin').replaceChildren(...(y.length ? [el('h2', 'Sıradaki günler'), ekle(el('div', null, 'liste'), ...y.map(x => vardiyaSatir(x, b)))] : []));
  // vardiyalar: haftalık şerit
  const sonG = plan.at(-1)?.[0] ?? b, hf = Math.max(0, Math.floor((Date.parse(sonG) - Date.parse(pazartesi(b))) / 6048e5)); haftaKaydi = Math.max(0, Math.min(haftaKaydi, hf)); const pz = gunOnce(pazartesi(b), haftaKaydi * 7), hl = plan.filter(([t]) => t >= pz && t <= gunOnce(pz, 6)), hv = vardiyalar(hl).filter(v => !v.tatil);
  $('hafta').textContent = haftaKaydi === 0 ? 'Bu hafta' : haftaKaydi === 1 ? 'Gelecek hafta' : aralik(pz, gunOnce(pz, 6)); $('hgeri').disabled = haftaKaydi === 0; $('hileri').disabled = haftaKaydi >= hf;
  $('gunler').replaceChildren(...Array.from({ length: 7 }, (_, i) => { const t = gunOnce(pz, i), v = hv.find(x => x.t === t), d = ekle(el('div', null, 'gun' + (t === b ? ' bugun' : '')), el('span', tarih(t, { weekday: 'narrow' })), el('b', String(Number(t.slice(8)))), el('i', null, v ? 'r' + v.renk : '')); d.setAttribute('aria-label', `${tarih(t)}${v ? ', ' + v.yazi : ''}`); return d; }));
  $('htoplam').textContent = hv.length ? `${hv.length} vardiya, toplam ${uzun(hv.reduce((t, v) => t + v.bit - v.bas, 0)).replace(' 00 dk', '')}` : ''; $('vliste').replaceChildren(...(hl.length ? hl.map(x => vardiyaSatir(x, b)) : [bosYazi(haftaKaydi ? 'Bu haftaya vardiya yazılmamış' : 'Vardiya programın henüz yok', 'Yöneticin programı yapınca burada görünür.')]));
  // giriş çıkışlar: bu ay ve geçen ay
  const aylar = [b.slice(0, 7), gunOnce(b.slice(0, 8) + '01', -1).slice(0, 7)], ay = aylar[ayKaydi], g = (o.gunler ?? []).filter(([t]) => t.startsWith(ay));
  $('aylar').replaceChildren(...aylar.map((a, i) => { const d = el('button', tarih(a + '-15', { month: 'long' })); d.toggleAttribute('aria-current', i === ayKaydi); d.onclick = () => { ayKaydi = i; ciz(o); }; return d; }));
  kutular($('ktoplam'), [[sure(g.reduce((t, x) => t + (x[2] ?? 0), 0)), 'Toplam çalışma'], [String(g.filter(x => x[1].length).length), 'Geldiğin gün'], [String(g.filter(x => /geç/.test(x[3])).length), 'Geç kaldığın gün']]);
  $('kliste').replaceChildren(...(g.length ? g.map(([t, l, net, not]) => { const s = el('div', null, 's' + (t === b ? ' bugun' : '')), c = not.split(', ').filter(Boolean); s.append(gunKutu(t, l.length ? 'dolu' : ''), ekle(el('div', null, 'sg'), el('b', l.length ? l.map(([a, z]) => `${a ?? '?'} - ${z ?? (/içeride/.test(not) ? '' : '?')}`.trim()).join(', ') : c[0] ?? ''), l.length && net ? el('small', uzun(net) + ' çalıştın') : null)); if (l.length) for (const x of c) s.append(el('span', x[0].toLocaleUpperCase('tr') + x.slice(1), 'cip ' + (/eksik/.test(x) ? 'kotu' : /geç/.test(x) ? 'uyar' : 'iyi'))); return s; }) : [bosYazi('Bu ay için kayıt yok', 'Karekodu okutunca giriş ve çıkışların burada listelenir.')]));
  izinCiz(o); $('hkim').textContent = ad; $('hyer').textContent = [o.sinema, oturum()?.ad].filter(Boolean).join(', '); for (const f of ['fyeni', 'fdegis']) $(f).ad.value = oturum()?.ad ?? '';
  clearInterval(sayacS); sayacS = setInterval(() => { if (ekran === 'bugun') canliCiz(o); }, 20000);
}
/** Önce telefonda kalan bilgiyi gösterir, sonra yenisini alır. */
async function yenile() {
  const n = nesil, e = sakla.al('ozet'); if (e) ciz(e); $('eski').hidden = true;
  try { const o = await kisiAl(); if (n === nesil) ciz(o); } catch (x) { if (n !== nesil) return; if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); if (!e) return tekrar('Bilgilerin alınamadı', x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu.'); $('eski').textContent = (x.ag ? 'İnternet yok. ' : '') + 'Son alınan bilgiler gösteriliyor.'; $('eski').hidden = false; }
}
/** Uygulama açık dururken programdaki değişiklikler kendiliğinden gelsin. */
async function tazele() {
  if (document.hidden || $('menu').hidden || !oturum()) return; const n = nesil, hal = () => JSON.stringify([sakla.al('ozet'), sakla.al('son')]), e = hal();
  try { const o = await kisiAl(); if (n !== nesil) return; $('eski').hidden = true; if (hal() !== e) ciz(o); } catch (x) { if (x instanceof OturumBitti && n === nesil) girisEkrani(x.message); }
}
setInterval(tazele, 20000);
function girisEkrani(m) { nesil++; const ad = oturum()?.ad ?? ''; cikisYap(); $('fgiris').reset(); $('fgiris').ad.value = ad; $('gnot').textContent = m ?? (KAREKOD.test(location.hash) ? 'Önce giriş yap, sonra giriş çıkış kaydını yaparız.' : 'Giriş çıkışların ve vardiyaların'); goster('giris'); }
const form = (id, f) => { const k = $(id), h = k.querySelector('.hatam'), d = k.querySelector('button:not([type])'); k.onsubmit = async e => { e.preventDefault(); h.hidden = true; d.disabled = true; try { await f(k); } catch (x) { if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); h.textContent = x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu. Yeniden dene.'; h.hidden = false; } finally { d.disabled = false; } }; };
const yeniSifre = (k, eski) => { const a = k.y1.value; if (a.length < 8) throw new Bilinen('Şifre en az 8 karakter olmalı.'); if (a !== k.y2.value) throw new Bilinen('İki şifre aynı değil.'); if (a === eski) throw new Bilinen('Yeni şifre öncekinden farklı olmalı.'); return a; };
let ilkSifre = null;
form('fgiris', async k => { await girisYap(k.ad.value, k.sifre.value); ilkSifre = k.sifre.value; k.sifre.value = ''; basla(); });
form('fyeni', async k => { await sifreKoy(yeniSifre(k, ilkSifre)); ilkSifre = null; k.reset(); basla(); });
form('fdegis', async k => { await sifreKoy(yeniSifre(k, k.eski.value), k.eski.value); k.reset(); const h = k.querySelector('.hatam'); h.textContent = 'Şifren değişti.'; h.hidden = false; });
for (const b of document.querySelectorAll('[data-e]')) b.onclick = () => { if (b.dataset.e === 'bugun' && history.state?.i) return history.back(); if (b.dataset.e !== 'bugun') izKoy(); goster(b.dataset.e); if (b.dataset.e !== 'hesap') yenile(); };
$('hgeri').onclick = () => { haftaKaydi--; ciz(sakla.al('ozet')); }; $('hileri').onclick = () => { haftaKaydi++; ciz(sakla.al('ozet')); }; $('hgit').onclick = () => history.state?.i ? history.back() : basla();
$('iiste').onclick = () => { const k = $('fizin'), b = bugunAl(); k.reset(); k.querySelector('.hatam').hidden = true; k.bas.value = k.bit.value = gunOnce(b, 1); k.bas.min = gunOnce(b, -30); k.bit.min = k.bas.value; $('izinform').showModal(); };
$('fizin').bas.onchange = e => { const k = $('fizin'); k.bit.min = e.target.value; if (k.bit.value < e.target.value) k.bit.value = e.target.value; }; $('izinvazgec').onclick = () => $('izinform').close();
form('fizin', async k => { const v = { tur: k.tur.value, bas: k.bas.value, bit: k.bit.value, m: k.m.value.trim() }; if (v.bit < v.bas) throw new Bilinen('Son gün ilk günden önce olamaz.'); const id = await talepGonder(v); sakla.koy('talep', [...(sakla.al('talep') ?? []), { id, tur: v.tur, bas: v.bas, bit: v.bit }]); $('izinform').close(); izinCiz(sakla.al('ozet')); });
$('cikis').onclick = () => girisEkrani(); $('geri').onclick = () => { if (history.state?.i) return history.back(); history.replaceState(null, '', location.pathname); basla(); };

// Telefon izinleri: bildirim, konum ve kamera ilk açılışta tek düğmeyle, sırayla istenir. Bildirim başta, çünkü iPhone onu yalnızca dokunuşun hemen ardından sorar.
class IzinYok extends Bilinen {}
const IZIN = { ...(window.Notification ? { bildirim: 'notifications' } : {}), konum: 'geolocation', kamera: 'camera' }, izinler = {}, IZAD = { bildirim: 'Bildirim', konum: 'Konum', kamera: 'Kamera' }; let izinSoruldu = !!sakla.al('izinler'); // iPhone'da bildirim yalnızca ana ekrana kurulunca var
const izinOku = async () => { for (const [a, name] of Object.entries(IZIN)) try { const s = a === 'bildirim' ? Notification.permission.replace('default', 'prompt') : (await navigator.permissions.query({ name })).state; izinler[a] = s === 'prompt' && izinler[a] === 'kapandi' ? 'kapandi' : s; } catch { izinler[a] ??= 'prompt'; /* tarayıcı durumunu söylemiyor, sorulunca anlaşılır */ } };
const izinTamam = () => Object.keys(IZIN).every(a => izinler[a] === 'granted');
const bildirimSor = () => Promise.race([new Promise(r => setTimeout(r, 30000, 'kapandi')), Promise.resolve(Notification.requestPermission()).then(s => s === 'default' ? 'kapandi' : s, () => 'kapandi')]);
/** Konum sorusu yanıtlanınca döner; konumun bulunması beklenmez ve alınan konum kullanılmaz. */
const konumSor = () => new Promise(async ok => {
  if (!navigator.geolocation) return ok('denied');
  try { const s = await navigator.permissions.query({ name: 'geolocation' }); s.onchange = () => s.state !== 'prompt' && ok(s.state); } catch { /* yanıt aşağıdan gelir */ }
  navigator.geolocation.getCurrentPosition(() => ok('granted'), h => ok(h.code === 1 ? 'kapandi' : 'granted'), { enableHighAccuracy: true, maximumAge: 6e5, timeout: 15000 });
});
const kameraSor = async () => { try { (await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })).getTracks().forEach(t => t.stop()); return 'granted'; } catch (x) { return !navigator.mediaDevices ? 'denied' : x?.name === 'NotAllowedError' ? 'kapandi' : 'granted'; /* izin var, kamera meşgul ya da yok */ } };
function izinlerCiz() {
  for (const a of Object.keys(IZIN)) { const d = izinler[a], c = $('iz-' + a); c.textContent = { granted: 'Verildi', soruluyor: 'Soruluyor', denied: 'Kapalı', kapandi: 'Verilmedi' }[d] ?? 'Gerekli'; c.className = 'cip ' + ({ granted: 'iyi', denied: 'kotu', kapandi: 'kotu' }[d] ?? 'uyar'); }
  const eksik = Object.keys(IZIN).filter(a => ['denied', 'kapandi'].includes(izinler[a])), kapali = eksik.some(a => izinler[a] === 'denied'), sor = Object.values(izinler).includes('soruluyor'), t = izinTamam();
  $('izb').textContent = t ? 'İzinler tamam' : eksik.length === 1 ? `${IZAD[eksik[0]]} izni eksik` : eksik.length ? 'İzinler eksik' : 'İzinleri aç';
  $('iznot').textContent = t ? 'Karekodu okutunca giriş ve çıkışın sorulmadan kaydedilir.' : kapali ? IOS ? 'iPhone’da Ayarlar’ı aç, Uygulamalar içinden Safari’de Konum ve Kamera’ya, Bildirimler içinden MarsPDKS’ye izin ver. Sonra buraya dönüp yeniden dene.' : 'Chrome’da marspdks.github.io sayfasını aç, adresin solundaki simgeye dokun, İzinler’den kapalı olanı aç. Sonra buraya dönüp yeniden dene.' : eksik.length ? 'Soruyu kapattıysan yeniden dene ve izin veren seçeneği seç.' : 'Telefonun sırayla soracak. Hepsine izin ver. “Yalnızca bu defa”yı seçersen sonra yeniden sorar.';
  $('izver').textContent = t ? 'Devam et' : eksik.length ? 'Yeniden dene' : 'İzin ver'; $('izver').disabled = sor; $('izgec').hidden = t || !eksik.length && !oturum() || sor; $('izgecnot').hidden = $('izgec').hidden || !eksik.length; $('izgecnot').textContent = eksik.includes('konum') ? 'Konum izni olmadan girişin ve çıkışın kaydedilmez.' : eksik.includes('kamera') ? 'Kamera izni olmadan karekodu telefonunun kendi kamerasıyla okutursun.' : 'Bildirim izni olmadan kaydının alındığı telefonuna bildirilmez.';
}
async function izinEkrani() { await izinOku(); nesil++; izinlerCiz(); goster('izinver'); }
const izinBitti = () => { izinSoruldu = true; sakla.koy('izinler', izinler); basla(); };
$('izver').onclick = async () => {
  if (izinTamam()) return izinBitti(); const n = nesil;
  for (const [a, sor] of [['bildirim', bildirimSor], ['konum', konumSor], ['kamera', kameraSor]]) { if (!IZIN[a] || izinler[a] === 'granted') continue; izinler[a] = 'soruluyor'; izinlerCiz(); izinler[a] = await sor(); await izinOku(); if (n !== nesil) return; }
  izinlerCiz(); if (izinTamam()) setTimeout(() => n === nesil && izinBitti(), 700);
};
$('izgec').onclick = izinBitti; $('izinyok').onclick = izinEkrani; $('izinkart').onclick = () => { izKoy(); izinEkrani(); };
$('iz-bildirim').parentElement.hidden = !IZIN.bildirim;
/** Kayıt alınınca telefonun bildirim alanına da yazar. */
const bildir = async (b, a) => { try { if (window.Notification?.permission === 'granted') await (await navigator.serviceWorker.getRegistration())?.showNotification(b, { body: a, icon: 'simge-192.png', lang: 'tr', tag: 'kayit' }); } catch (x) { console.warn('bildirim', x.message); } };
/** Bugün ekranındaki uyarı ve Hesabım'daki durum. */
async function izinDurumu() { await izinOku(); const k = izinler.konum === 'denied'; $('izinyok').hidden = !k; const c = $('izindurum'), t = izinTamam(); c.textContent = t ? 'Verildi' : 'Eksik'; c.className = 'cip ' + (t ? 'iyi' : 'uyar'); }

// asılı karekodla kayıt
const uzaklik = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
/** Birkaç saniye boyunca en kesin konumu arar; alanda olduğu kesinleşince beklemeden döner. */
const konumAl = yer => new Promise((ok, red) => {
  if (!navigator.geolocation) return red(new Bilinen('Bu tarayıcı konum veremiyor. Uygulamayı Chrome ya da Safari ile aç.'));
  let en = null, no; const t = setTimeout(() => bit(), BEKLE), bit = h => { clearTimeout(t); navigator.geolocation.clearWatch(no); if (h) red(h); else if (en) ok(en); else red(new Bilinen('Konumun bulunamadı. Telefonunun konumunu aç, kapıya ya da pencereye yaklaşıp yeniden dene.')); };
  no = navigator.geolocation.watchPosition(p => {
    const c = p.coords, k = { m: Math.round(uzaklik(c.latitude, c.longitude, yer.en, yer.boy)), d: Math.round(c.accuracy) }; if (!en || k.d < en.d) en = k; if (k.d <= EN_KESIN && icinde(k, yer)) { en = k; bit(); }
  }, h => { if (h.code === 1) bit(new IzinYok('Konum izni verilmedi. Girişinin ve çıkışının kaydedilmesi için konum izni gerekli.')); else if (h.code === 2 && !en) bit(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: BEKLE });
});
const icinde = (k, yer) => k.d <= EN_KABA && k.m - Math.min(k.d, EN_KESIN) <= yer.r;
async function okut(u, y) {
  const b = oturum(), n = nesil; if (b.u !== u) return ust('hata', 'Bu karekod başka bir iş yerinin', 'Yeni işe başladıysan yöneticinin verdiği yeni hesapla giriş yap.');
  ust('', 'Konumun kontrol ediliyor', 'Konum izni sorulursa izin ver.'); const notu = $('not'); notu.textContent = 'Konumun yalnızca karekodu okuttuğunda, iş yerinde olduğunu doğrulamak için alınır. Nerede olduğun gönderilmez, yalnızca iş yerine kaç metre uzakta olduğun gönderilir.'; notu.hidden = false;
  const [yer, o] = await Promise.all([yerAl(u, y), kisiAl()]); if (!yer) throw new Bilinen('Bu karekod artık kullanılmıyor. Yöneticine haber ver.');
  const k = await konumAl(yer); if (n !== nesil) return; if (!icinde(k, yer)) return tekrar(k.d > EN_KABA ? 'Konumun yeterince kesin değil' : 'İşletme alanının dışındasın', k.d > EN_KABA ? 'Telefonunun konum ayarında kesin konumu aç, kapıya ya da pencereye yaklaşıp yeniden dene.' : `${yer.ad} konumuna yaklaşık ${k.m < 1000 ? k.m + ' metre' : (k.m / 1000).toFixed(1).replace('.', ',') + ' km'} uzakta görünüyorsun. Kayıt yalnızca iş yerinde alınır.`);
  const son = sonKayit(o), simdi = dk(yerel(new Date().toISOString())), v = { u, y, n: yonBul(o, son, simdi), k: b.k, c: sakla.al('cihaz'), ...k, acik: son?.n === 'G' ? son.z : null }; nesil++;
  if (son && simdi - dk(son.z) < CIFT) { const g = son.n === 'G'; ust(son.n, `${g ? 'Girişin' : 'Çıkışın'} alınmıştı`, `Saat ${son.z.slice(11, 16)}. ${yer.ad}`); history.replaceState(history.state, '', location.pathname); return dugmeler([[`Yanlış oldu, ${g ? 'çıkış' : 'giriş'} olacaktı`, '', () => kaydet({ ...v, n: g ? 'C' : 'G', duz: true }, yer, o)]]); }
  ust('', v.n === 'G' ? 'Girişin kaydediliyor' : 'Çıkışın kaydediliyor'); return kaydet(v, yer, o);
}
async function kaydet(v, yer, o, id = rastgele()) {
  try {
    const s = x => ({ stringValue: x }), t = x => ({ integerValue: String(x) }); let r;
    try { r = await gonder(`${API}${TABAN}:commit?key=${ANAHTAR}`, { writes: [{ update: { name: `${TABAN}/i/${v.u}/g/${id}`, fields: { k: s(v.k), c: s(v.c), y: s(v.y), n: s(v.n), m: t(v.m), d: t(v.d) } }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }] }] }, { Authorization: 'Bearer ' + await jetonAl() }); }
    catch (x) { if (!x.ag) throw x; ust('hata', 'Kaydın henüz alınmadı', AG); return dugmeler([['Yeniden dene', 'ana', () => kaydet(v, yer, o, id)]]); }
    if (!r.ok && r.kod !== 409) throw new Bilinen(r.kod === 403 ? 'Kayıt kabul edilmedi. Yöneticine haber ver.' : 'Şu anda kayıt alınamadı. Karekodu yeniden okut.'); // 409: önceki denemede yazılmış
    const z = yerel(r.ok ? r.j.commitTime : new Date().toISOString()), g = v.n === 'G'; sakla.koy('son', { n: v.n, z, t: Date.parse(r.ok ? r.j.commitTime : new Date()) }); navigator.vibrate?.(60); history.replaceState(history.state, '', location.pathname); bildir(g ? 'Girişin kaydedildi' : 'Çıkışın kaydedildi', `Saat ${z.slice(11)}. ${yer.ad}`);
    ust(v.n, g ? `Hoş geldin, ${o.ad}` : `İyi günler, ${o.ad}`, `${g ? 'Giriş' : 'Çıkış'} saatin ${z.slice(11)}${!g && v.acik ? `. ${uzun(Math.max(0, dk(z) - dk(v.acik)))} içerideydin` : ''}. ${yer.ad}`); const d = [[`Yanlış oldu, ${g ? 'çıkış' : 'giriş'} olacaktı`, '', () => kaydet({ ...v, n: g ? 'C' : 'G' }, yer, o)]]; if (!v.duz) { v.duz = true; dugmeler(d); const n = nesil; setTimeout(() => { if (n === nesil) dugmeler([]); }, 60000); }
  } catch (x) { hata(x); }
}
const tekrar = (b, a) => { ust('hata', b, a); dugmeler([['Yeniden dene', 'ana', basla]]); };
const hata = x => { if (x instanceof OturumBitti) return girisEkrani(x.message); if (x instanceof IzinYok) { ust('hata', 'Kayıt alınmadı', x.message); return dugmeler([['İzin ver', 'ana', izinEkrani]]); } if (!(x instanceof Bilinen)) console.error(x); tekrar('Kayıt alınmadı', x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu. Karekodu yeniden okut.'); };
async function basla() {
  const n = ++nesil, us = oturum()?.m; if (!izinSoruldu && !us) { await izinOku(); if (n !== nesil) return; if (!izinTamam()) return izinEkrani(); izinSoruldu = true; sakla.koy('izinler', izinler); }
  const s = oturum(), m = location.hash.match(KAREKOD); if (!s) return girisEkrani(); if (s.ilk) return us && !ukHam ? girisEkrani() : goster('yeni'); if (us) { if (!m) return bolgeBasla(); history.replaceState(null, '', location.pathname); return ust('hata', 'Bu karekod personel için', 'Bu hesapla giriş çıkış kaydedilmez. Okutmak için oturumu kapatıp personel hesabınla gir.'); }
  if (m) { ust('', 'Açılıyor'); try { return await okut(m[1], m[2]); } catch (x) { return hata(x); } }
  goster('bugun'); yenile(); izinDurumu();
}
// Telefonun geri tuşu önce kamerayı kapatır, sonra Bugün ekranına döner, oradan uygulamadan çıkar.
function izKoy() { if (!history.state?.i) history.pushState({ i: 1 }, '', location.pathname); }
addEventListener('popstate', () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); if (!$('kamera').hidden) kameraKapat(); if (!location.hash && oturum() && ['vardiya', 'kayit', 'izin', 'hesap', 'islem', 'izinver', 'bliste', 'bizin', 'bpuan'].includes(ekran)) basla(); });
for (const g of document.querySelectorAll('input[type=password]')) { const k = el('span', null, 'sifre'), b = el('button', 'Göster'); b.type = 'button'; b.onclick = () => { const a = g.type === 'password'; g.type = a ? 'text' : 'password'; b.textContent = a ? 'Gizle' : 'Göster'; g.focus(); }; g.replaceWith(k); k.append(g, b); }
addEventListener('hashchange', () => { if (location.hash) basla(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('menu').hidden) yenile(); }); basla();
