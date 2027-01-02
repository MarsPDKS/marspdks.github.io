// Bölge müdürü, yardımcısı ve sinema yöneticisi: bölgedeki sinemaların ya da kendi sinemasının durumu, izin istekleri, puantaj toplamları. Hesaplar ve şifreleme bilgisayardaki programla aynıdır.
// Google'da yalnız şifreli veri durur. Anahtar kişinin şifresinden açılır, telefonda dışarı verilemeyen biçimde (IndexedDB, CryptoKey) saklanır.
'use strict';
const HANE = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, BAYT = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), YAZ = s => new TextEncoder().encode(s);
const sik = async (b, T) => { if (!window[T]) throw new Bilinen('Telefonunun tarayıcısı eski. Chrome’u ya da iPhone’unu güncelleyip yeniden dene.'); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new window[T]('gzip'))).arrayBuffer()); };
const anahtarAc = ham => crypto.subtle.importKey('raw', BAYT(ham), 'AES-GCM', false, ['encrypt', 'decrypt']);
/** Kutu: 12 bayt başlangıç, 16 bayt etiket, sonra sıkıştırılmış JSON'un şifrelisi. */
async function kutuAc(k, yer, s) { const b = BAYT(s), g = new Uint8Array(b.length - 12); g.set(b.subarray(28)); g.set(b.subarray(12, 28), b.length - 28); return JSON.parse(new TextDecoder().decode(await sik(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: YAZ(yer) }, k, g), 'DecompressionStream'))); }
async function kutuYap(k, yer, v) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: YAZ(yer) }, k, await sik(YAZ(JSON.stringify(v)), 'CompressionStream'))), b = new Uint8Array(c.length + 12), n = c.length - 16; b.set(iv); b.set(c.subarray(n), 12); b.set(c.subarray(0, n), 28); return HANE(b); }
const sifreAnahtar = async (sifre, tuz) => HANE(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: YAZ('MarsPDKS ust 1 ' + tuz), iterations: 3e5 }, await crypto.subtle.importKey('raw', YAZ(sifre), 'PBKDF2', false, ['deriveBits']), 256)));
// kişinin anahtarı telefonda
let ukHam = null, ukAcik = null;
const kasa = is => new Promise((ok, red) => { const a = indexedDB.open('marspdks', 1); a.onupgradeneeded = () => a.result.createObjectStore('k'); a.onerror = () => red(a.error); a.onsuccess = () => { const d = a.result, t = d.transaction('k', 'readwrite'), r = is(t.objectStore('k')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); red(t.error); }; }; });
const ukKoy = async ham => { ukHam = ham; ukAcik = await anahtarAc(ham); await kasa(s => s.put(ukAcik, 'uk')).catch(x => console.warn('kasa', x?.message)); };
const ukAl = async () => ukAcik ??= await kasa(s => s.get('uk')).catch(() => null);
function bolgeUnut() { ukHam = ukAcik = null; BV = null; sakla.sil('bolge', 'yanitlar'); kasa(s => s.clear()).catch(() => {}); }

// Google
const ustYol = s => `m/${s.m}/u/${s.uid}`, MV = s => ({ stringValue: s }), yetkili = async () => ({ Authorization: 'Bearer ' + await jetonAl() }), yaziAl = (f, k) => f?.[k]?.stringValue ?? '';
const kisiselYaz = async (s, f, zaman) => gonder(`${API}${TABAN}:commit?key=${ANAHTAR}`, { writes: [{ update: { name: `${TABAN}/${ustYol(s)}`, fields: f }, updateMask: { fieldPaths: Object.keys(f) }, currentDocument: { exists: true }, ...(zaman ? { updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }] } : {}) }] }, await yetkili());
/** Şifreyle kişinin anahtarını açar. Şifre değişirken yarıda kalındıysa yeni kilit t2, v2 alanlarındadır. */
async function kilitAc(u, sifre) { for (const [t, v] of [['t', 'v'], ['t2', 'v2']]) if (u[v]) try { return { uk: (await kutuAc(await anahtarAc(await sifreAnahtar(sifre, yaziAl(u, t))), 'u', u[v].bytesValue)).uk, yeni: v === 'v2' }; } catch (x) { if (x instanceof Bilinen) throw x; /* öbür kilit denenir */ } return null; }
async function bolgeGir(ad, h, r, sifre) {
  const s = { m: h.m.stringValue, uid: r.localId, e: h.e.stringValue, r: r.refreshToken, ad, ilk: r.displayName === 'ilk' }, eski = oturum(); sakla.koy('oturum', s);
  try {
    const u = await getir(ustYol(s)); if (!u) throw new Bilinen(YANLIS); if (yaziAl(u, 'rol') === 'it') throw new Bilinen('IT ekranları bilgisayardaki programda. Orada “Kullanıcı adıyla gir” yazısına bas.');
    if (yaziAl(u, 's').length === 64) throw new Bilinen('Sineman henüz bağlanmadı. Önce sinemanın bilgisayarında MarsPDKS’yi açıp bu hesapla bir kez gir.'); // s: sinema kodunun adı
    const k = await kilitAc(u, sifre); if (!k) throw new Bilinen('Hesabın açılamadı. IT’den yeni şifre iste.'); await ukKoy(k.uk); kisiselYaz(s, k.yeni ? { t: u.t2, v: u.v2 } : {}, true).catch(() => {});
  } catch (x) { jeton = null; if (eski) sakla.koy('oturum', eski); else sakla.sil('oturum'); throw x; }
  sakla.sil('son', 'ozet', 'talep', 'kim', 'bolge', 'yanitlar');
}
/** Önce yeni şifrenin kilidi yazılır, sonra şifre değişir: yarıda kalırsa iki şifreden geçerli olanla girilir. */
async function bolgeSifre(yeni, eski) {
  const s = oturum(); if (eski != null) { const r = await sifreyleGir(s.e, eski).catch(x => { throw x.message === YANLIS ? new Bilinen('Şimdiki şifren yanlış.') : x; }); jetonKoy(r.idToken, r.expiresIn); const u = await getir(ustYol(s)), k = u && await kilitAc(u, eski); if (!k) throw new OturumBitti(); ukHam = k.uk; }
  if (!ukHam) throw new OturumBitti(); const t = rastgele(), v = { bytesValue: await kutuYap(await anahtarAc(await sifreAnahtar(yeni, t)), 'u', { uk: ukHam }) }, y = await kisiselYaz(s, { t2: MV(t), v2: v }); if (!y.ok) throw new Bilinen('Şifre değiştirilemedi. Birazdan yeniden dene.');
  await sifreGuncelle(s, yeni); ukHam = null; await kisiselYaz(oturum(), { t: MV(t), v }).catch(() => {});
}
/** Bölgenin güncel durumu. Ham (şifreli) hâli telefonda kalır ki internetsizken de açılsın. */
async function bolgeAl() {
  const s = oturum(), u = await getir(ustYol(s)); if (!u) throw new OturumBitti(); const b = yaziAl(u, 'b'), sn = yaziAl(u, 's'), q = async c => { const r = await gonder(`${API}${TABAN}/m/${s.m}:runQuery?key=${ANAHTAR}`, { structuredQuery: { from: [{ collectionId: c }], where: { fieldFilter: { field: { fieldPath: 'b' }, op: 'EQUAL', value: MV(b) } } } }, await yetkili()); if (!r.ok) throw new Bilinen(r.kod === 403 ? 'Yetkin kalkmış. Oturumu kapatıp yeniden gir ya da IT’ye sor.' : 'Şu anda yanıt alınamadı. Birazdan yeniden dene.'); return r.j.map(x => x.document).filter(Boolean).map(d => [d.name.split('/').pop(), d.fields]); }, bir = async c => { const f = await getir(`m/${s.m}/${c}/${sn}`); return f ? [[sn, f]] : []; }; // sinema yöneticisi yalnız kendi sinemasını okur
  const [sl, ol] = await Promise.all(['s', 'o'].map(sn ? bir : q)), ham = { a: u.a.bytesValue, rol: yaziAl(u, 'rol'), an: Date.now(), s: sl.map(([uid, f]) => ({ uid, n: f.n.bytesValue, v: f.v?.bytesValue, acik: !!f.a?.booleanValue, z: Date.parse(f.z?.timestampValue) || 0 })), o: ol.map(([uid, f]) => [uid, f.v.bytesValue]) }; const c = await bolgeCoz(ham); sakla.koy('bolge', ham); return c;
}
async function bolgeCoz(h) {
  const s = oturum(), uk = await ukAl(); if (!uk) throw new OturumBitti(); const a = await kutuAc(uk, `a/${s.m}`, h.a).catch(x => { throw x instanceof Bilinen ? x : new OturumBitti(); }), rk = await anahtarAc(a.rk), o = new Map(await Promise.all(h.o.map(async ([uid, v]) => [uid, await kutuAc(rk, `o/${uid}`, v).catch(() => null)])));
  return { ad: a.ad, kurum: a.kurum, bolge: a.sinema ?? a.bolge, tek: h.rol === 'sm', rol: h.rol, an: h.an, sl: (await Promise.all(h.s.map(async x => { try { const n = await kutuAc(rk, `n/${x.uid}`, x.n); return sinemaDurum({ uid: x.uid, ad: n.ad, k: n.k, acik: x.acik, an: x.z, ozet: o.get(x.uid) }); } catch { return null; } }))).filter(Boolean).sort((p, q) => p.ad.localeCompare(q.ad, 'tr', { numeric: true })) };
}
/** Bilgisayar 40 dakikadır ses vermediyse kapalı sayılır. Bugüne ait olmayan özetin sayıları gösterilmez. */
function sinemaDurum(s) { const o = s.ozet, bu = o?.gun === bugunAl(), son = Math.max(s.an, o?.zaman ? new Date(o.zaman).getTime() : 0); return { ...s, kapali: !s.acik || Date.now() - s.an > 24e5, n: bu ? o.sayi : null, kisiler: bu ? o.kisiler : [], son }; }
async function izinYanitla(s, t, onay, yanit) {
  const n = rastgele(), v = { bytesValue: await kutuYap(await anahtarAc(s.k), `c/${n}`, { id: String(t.id), onay, yanit, kim: `${ROL[BV.rol]} ${BV.ad}` }) }, r = await gonder(`${API}${TABAN}:commit?key=${ANAHTAR}`, { writes: [{ update: { name: `${TABAN}/i/${s.uid}/c/${n}`, fields: { v } }, updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }] }] }, await yetkili());
  if (!r.ok) throw new Bilinen(r.kod === 403 ? 'Yanıt kabul edilmedi. Bu sinemada yetkin kalkmış olabilir.' : 'Yanıt gönderilemedi. Birazdan yeniden dene.'); sakla.koy('yanitlar', { ...sakla.al('yanitlar'), [t.id]: onay ? 1 : 0 });
}

// ekranlar
const ROL = { sm: 'Sinema yöneticisi', bm: 'Bölge müdürü', bmy: 'Bölge müdür yardımcısı' }, DURUMLAR = [['gelmedi', 'Gelmedi', 'kotu'], ['eksik', 'Saati eksik', 'uyar'], ['icerde', 'İçeride', 'iyi'], ['gelecek', 'Gelecek', ''], ['cikti', 'Çıktı', ''], ['izinli', 'İzinli, tatil', '']], KISA = { day: 'numeric', month: 'long' };
let BV = null, BG = null, bAy = '', bSin = '', bSon = 0; // BV: çözülmüş bölge, BG: açık liste ({ u } sinema, { k } durum)
const cipY = (m, c) => el('span', m, 'cip ' + (c ?? '')), kisaAd = a => a.split(/\s+/).filter(Boolean).map(x => x[0]).filter((_, i, l) => !i || i === l.length - 1).join('').toLocaleUpperCase('tr'), onda = n => String(n).replace('.', ',');
const anYaz = ms => { if (!ms) return ''; const z = yerel(new Date(ms).toISOString()), b = bugunAl(), t = z.slice(0, 10); return t === b ? z.slice(11) : t === gunOnce(b, -1) ? 'dün ' + z.slice(11) : tarih(t, KISA); }, bekleyen = s => { const y = sakla.al('yanitlar') ?? {}; return (s.ozet?.talepler ?? []).filter(t => !(t.id in y)); };
const satir = (b, a, sag, ...alt) => { const s = ekle(el('div', null, 's'), ekle(el('div', null, 'sg'), el('b', b), a ? el('small', a) : null)); if (sag) s.append(typeof sag === 'string' ? el('span', sag, 'sag') : sag); if (alt.length) s.append(ekle(el('div', null, 'cips'), ...alt)); return s; };
const bolum = (b, n, l) => [ekle(el('h2', b), n != null ? el('small', String(n)) : null), ekle(el('div', null, 'liste'), ...l)];
function bolgeCiz() {
  if (!BV) return; const t = k => BV.sl.reduce((a, s) => a + (s.n?.[k] ?? 0), 0), is = BV.sl.flatMap(s => bekleyen(s).map(x => [x, s])).sort((p, q) => p[0].bas < q[0].bas ? -1 : 1);
  const y = sakla.al('yanitlar'), acik = new Set(BV.sl.flatMap(s => (s.ozet?.talepler ?? []).map(x => x.id))); if (y) sakla.koy('yanitlar', Object.fromEntries(Object.entries(y).filter(([id]) => acik.has(id))));
  for (const a of document.querySelectorAll('.avatar')) a.textContent = kisaAd(BV.ad); $('btarih').textContent = tarih(bugunAl()); $('bad').textContent = BV.bolge; $('hkim').textContent = BV.ad; $('hyer').textContent = [ROL[BV.rol], BV.bolge, oturum()?.ad].filter(Boolean).join(', '); for (const f of ['fyeni', 'fdegis']) $(f).ad.value = oturum()?.ad ?? '';
  for (const b of document.querySelectorAll('[data-tek]')) b.textContent = BV.tek ? b.dataset.tek : b.dataset.cok; $('boz').replaceChildren(...[['icerde', t('iceride'), 'İçeride', ''], ['gelmedi', t('gelmedi'), 'Gelmedi', 'kotu'], ['gec', t('gec'), 'Geç kaldı', 'uyar'], ['izinli', t('izinli'), 'İzinli', '']].map(([k, n, m, c]) => { const b = ekle(el('button'), el('b', String(n), n ? c : ''), el('span', m)); b.onclick = () => bListeAc({ k }); return b; }));
  $('bistek').hidden = !is.length; $('bistek').textContent = is.length === 1 ? '1 izin isteği yanıtını bekliyor' : `${is.length} izin isteği yanıtını bekliyor`; $('brozet').hidden = !is.length; $('brozet').textContent = is.length;
  if (BV.tek && BV.sl[0]) { const s = BV.sl[0], l = sinemaListe(s); $('bsin').className = ''; $('bsin').replaceChildren(el('p', sinemaNot(s), 'soluk'), ...(l.length ? l : [bosYazi('Bugün bilgi yok', 'Sinemanın bilgisayarı açılınca burada görünür.')])); } else $('bsin').className = 'liste', $('bsin').replaceChildren(...(BV.sl.length ? BV.sl.map(s => { const n = s.n, b = el('button', null, 's sn'), c = [n?.gelmedi && cipY(`${n.gelmedi} gelmedi`, 'kotu'), n?.gec && cipY(`${n.gec} geç`, 'uyar'), n?.eksik && cipY(`${n.eksik} eksik okutma`), s.kapali && cipY(s.son ? `Bilgisayar kapalı, son bilgi ${anYaz(s.son)}` : 'Bilgisayar kapalı', 'uyar')].filter(Boolean); ekle(b, el('b', s.ad), n ? ekle(el('span', null, 'sag'), el('b', String(n.iceride)), ` / ${n.iceride + n.gelmedi}`) : el('span', 'Bugün bilgi yok', 'sag'), c.length ? ekle(el('span', null, 'cips'), ...c) : null); b.onclick = () => bListeAc({ u: s.uid }); return b; }) : [BV.tek ? bosYazi('Sinema bulunamadı', 'IT sinemanı bölgeden çıkarmış olabilir.') : bosYazi('Bu bölgede henüz sinema yok', 'IT sinemayı ekleyince burada görünür.')]));
  // izinler
  const gon = BV.sl.flatMap(s => (s.ozet?.talepler ?? []).filter(x => x.id in (y ?? {})).map(x => [x, s]));
  $('bizl').replaceChildren(...(is.length ? is.map(([x, s]) => istekKart(x, s)) : [bosYazi('Bekleyen istek yok', 'Çalışan telefonundan izin isteyince burada görünür.')]), ...(gon.length ? bolum('Yanıtladıkların', null, gon.map(([x, s]) => satir(x.kisi, `${s.ad}, ${aralik(x.bas, x.bit)}. Sinemanın bilgisayarı ${s.kapali ? 'açılınca' : 'birazdan'} işler.`, cipY(...(y[x.id] ? ['Onaylandı', 'iyi'] : ['Reddedildi', 'kotu']))))) : []));
  // puantaj
  const aylar = [...new Set(BV.sl.flatMap(s => Object.keys(s.ozet?.puantaj ?? {})))].sort().reverse().slice(0, 2); if (!aylar.includes(bAy)) bAy = aylar[0] ?? ''; const sl = BV.sl.filter(s => s.ozet?.puantaj?.[bAy]); if (!sl.some(s => s.uid === bSin)) bSin = '';
  $('baylar').hidden = !aylar.length; $('baylar').replaceChildren(...aylar.map(a => { const d = el('button', tarih(a + '-15', { month: 'long' })); d.toggleAttribute('aria-current', a === bAy); d.onclick = () => { bAy = a; bolgeCiz(); }; return d; })); $('bsec').hidden = sl.length < 2; $('bsec').replaceChildren(...[['', 'Bütün sinemalar'], ...sl.map(s => [s.uid, s.ad])].map(([v, m]) => { const o = el('option', m); o.value = v; return o; })); $('bsec').value = bSin;
  const gs = sl.filter(s => !bSin || s.uid === bSin), hep = gs.flatMap(s => s.ozet.puantaj[bAy].kisiler), top = i => hep.reduce((a, k) => a + (Number(k[i]) || 0), 0); kutular($('btop'), hep.length ? [[sure(top(2)), 'Toplam çalışma'], [onda(Math.round(top(3) * 10) / 10) + ' sa', 'Fazla mesai'], [String(top(5)), 'Gelinmeyen gün']] : []);
  $('bpl').replaceChildren(...(hep.length ? gs.flatMap(s => bolum(s.ad, s.ozet.puantaj[bAy].kisiler.length, s.ozet.puantaj[bAy].kisiler.map(([ad, gun, net, fm, hatali, dev, izin]) => satir(ad, `${onda(gun)} gün`, sure(net), ...[fm && cipY(`${onda(fm)} sa fazla mesai`, 'iyi'), izin && cipY(`${onda(izin)} gün izin`), dev && cipY(`${dev} gün gelmedi`, 'kotu'), hatali && cipY(`${hatali} gün saati eksik`, 'uyar')].filter(Boolean))))) : [bosYazi('Henüz puantaj yok', 'Sinemalardan bilgi gelince burada görünür.')]));
  bListeCiz();
}
function istekKart(t, s) {
  const d = el('div', null, 'kart ist'), ikili = el('div', null, 'ikili'), h = el('p', null, 'hatam'), on = el('button', 'Onayla', 'ana'), red = el('button', 'Reddet'); h.hidden = true; h.setAttribute('role', 'alert');
  const yap = async (onay, yanit) => { on.disabled = red.disabled = true; h.hidden = true; try { await izinYanitla(s, t, onay, yanit); bolgeCiz(); } catch (x) { if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); h.textContent = x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu. Yeniden dene.'; h.hidden = false; on.disabled = red.disabled = false; } };
  on.onclick = () => yap(true, ''); red.onclick = () => { const f = $('fred'); f.reset(); $('redkim').textContent = `${t.kisi}, ${aralik(t.bas, t.bit)}`; f.onsubmit = e => { e.preventDefault(); $('redform').close(); yap(false, f.m.value.trim()); }; $('redform').showModal(); };
  return ekle(d, ekle(el('div', null, 'kim'), el('span', kisaAd(t.kisi), 'av'), ekle(el('div'), el('b', t.kisi), el('small', [s.ad, t.gorev].filter(Boolean).join(', ')))), el('b', `${t.tur}, ${aralik(t.bas, t.bit)}`), el('small', [`${onda(t.gun)} gün`, t.kalan != null && `kalan hakkı ${onda(t.kalan)}`].filter(Boolean).join(', ')), t.not ? el('p', t.not) : null, t.cakisan?.length ? el('small', `Aynı günlerde izinli: ${t.cakisan.join(', ')}`, 'uyarili') : null, h, ekle(ikili, on, red));
}
const kisi = (k, c) => satir(k[1], [k[6], k[3]].filter(Boolean).join(', '), k[4] ? cipY(k[4], / geç/.test(k[4]) ? 'uyar' : c) : null), sinemaNot = s => s.kapali ? `Sinemanın bilgisayarı kapalı.${s.son ? ` Son bilgi ${anYaz(s.son)}.` : ''}` : `Son bilgi ${anYaz(s.son)}`;
/** Bir sinemanın kişileri duruma göre, sonra eksik okutmalar. */
function sinemaListe(s) {
  const bol = []; for (const [d, m, c] of DURUMLAR) { const l = s.kisiler.filter(k => k[2] === d); if (l.length) bol.push(...bolum(m, l.length, l.map(k => kisi(k, c)))); }
  const ek = s.n ? s.ozet.eksik : []; if (ek.length) bol.push(...bolum('Eksik okutmalar', s.ozet.eksikSay, ek.map(([ad, t, g, c]) => satir(ad, tarih(t), g ? `${g} giriş, çıkış yok` : c ? `${c} çıkış, giriş yok` : 'Kayıt yok')))); return bol;
}
/** Bir sinemanın kişileri, ya da bir durumdaki kişiler sinemaya göre. */
function bListeCiz() {
  if (!BG || ekran !== 'bliste') return; const bol = [];
  if (BG.u) {
    const s = BV.sl.find(x => x.uid === BG.u); if (!s) { BG = null; return goster('bolge'); } $('blb').textContent = s.ad; $('blalt').textContent = sinemaNot(s); bol.push(...sinemaListe(s));
  } else { $('blb').textContent = { icerde: 'İçeride', gelmedi: 'Gelmedi', gec: 'Geç kaldı', izinli: 'İzinli' }[BG.k]; $('blalt').textContent = ''; const c = DURUMLAR.find(x => x[0] === BG.k)?.[2] ?? 'uyar'; for (const s of BV.sl) { const l = s.kisiler.filter(k => BG.k === 'gec' ? / geç/.test(k[4]) : k[2] === BG.k); if (l.length) bol.push(...bolum(s.ad, l.length, l.map(k => kisi(k, c)))); } }
  $('blalt').hidden = !$('blalt').textContent; $('blist').replaceChildren(...(bol.length ? bol : [bosYazi(BG.u ? 'Bugün bilgi yok' : 'Kimse yok', BG.u ? 'Sinemanın bilgisayarı açılınca burada görünür.' : '')]));
}
const bListeAc = g => { BG = g; izKoy(); goster('bliste'); bListeCiz(); };
const bEski = m => { $('beski').textContent = m ?? ''; $('beski').hidden = !m; };
async function bolgeYenile() {
  const n = nesil; bSon = Date.now();
  try { const v = await bolgeAl(); if (n !== nesil) return; BV = v; bEski(); bolgeCiz(); } catch (x) { if (n !== nesil) return; if (x instanceof OturumBitti) return girisEkrani(x.message); if (!(x instanceof Bilinen)) console.error(x); const m = x instanceof Bilinen ? x.message : 'Beklenmeyen bir sorun oldu.'; if (!BV) return tekrar('Kayıtlar açılamadı', m); bEski(x.ag ? `İnternet yok. ${anYaz(BV.an)} bilgisi gösteriliyor.` : m); }
}
/** Bölge hesabıyla açılış: telefonda kalan bilgi hemen, yenisi gelince o. */
async function bolgeBasla() {
  const n = nesil, h = sakla.al('bolge'); if (!BV && h) try { const v = await bolgeCoz(h); if (n !== nesil) return; BV = v; } catch { /* yenisi alınır */ }
  if (!BV) ust('', 'Kayıtlar açılıyor'); else { goster('bolge'); bolgeCiz(); } await bolgeYenile(); if (n === nesil && BV && ekran === 'islem') { goster('bolge'); bolgeCiz(); }
}
setInterval(() => { if (!document.hidden && !$('bmenu').hidden && Date.now() - bSon > 6e4) bolgeYenile(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('bmenu').hidden && Date.now() - bSon > 1e4) bolgeYenile(); });
$('bsec').onchange = e => { bSin = e.target.value; bolgeCiz(); }; $('redvazgec').onclick = () => $('redform').close();
for (const b of document.querySelectorAll('[data-b]')) b.onclick = () => { if (b.dataset.b === 'bolge' && history.state?.i) return history.back(); if (b.dataset.b !== 'bolge') izKoy(); BG = null; goster(b.dataset.b); if (Date.now() - bSon > 1e4) bolgeYenile(); };
