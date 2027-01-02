// Hesap ve veri: kullanıcı adıyla giriş, oturum, Firestore istekleri.
'use strict';
if (top !== self) document.documentElement.remove(); // başka bir sitenin içinde gösterilmesin
const TABAN = 'projects/selogic-pdks/databases/(default)/documents', API = 'https://firestore.googleapis.com/v1/', KIMLIK = 'https://identitytoolkit.googleapis.com/v1/accounts:', ANAHTAR = 'AIzaSyBEWxkCy5q2vAe-eoOKPJHGnPuKBirIg6Q';
const IOS = /iPhone|iPad/.test(navigator.userAgent), $ = i => document.getElementById(i), iki = n => String(n).padStart(2, '0'), sure = d => Math.floor(d / 60) + ':' + iki(d % 60);
const sakla = { al(a) { try { return JSON.parse(localStorage.getItem(a)); } catch { return null; } }, koy(a, d) { try { localStorage.setItem(a, JSON.stringify(d)); return true; } catch { return false; } }, sil(...l) { for (const a of l) try { localStorage.removeItem(a); } catch { /* gizli sekme */ } } };
const rastgele = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
/** Sunucu saatini İstanbul saatine çevirir (yıl boyu UTC+3). */
const yerel = z => new Date(Date.parse(z) + 108e5).toISOString().slice(0, 16), bugunAl = () => yerel(new Date().toISOString()).slice(0, 10);
class Bilinen extends Error {}
class OturumBitti extends Bilinen { constructor() { super('Oturumun kapandı. Yeniden giriş yap. Şifren çalışmıyorsa yenisini iste.'); } }
const AG = 'İnternete ulaşılamadı. Bağlantını kontrol edip yeniden dene.';
async function iste(url, o) { let r; try { r = await fetch(url, { cache: 'no-store', referrerPolicy: 'no-referrer', ...o }); } catch { throw Object.assign(new Bilinen(AG), { ag: true }); } return { kod: r.status, ok: r.ok, j: await r.json().catch(() => ({})) }; }
const gonder = (url, v, bas) => iste(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...bas }, body: JSON.stringify(v) });

// oturum: u iş yeri, k kişinin belgesi, e Google'daki adsız hesap, r yenileme anahtarı
let jeton = null;
const oturum = () => sakla.al('oturum');
function jetonKoy(t, sn) { jeton = { t, bit: Date.now() + (Number(sn) - 300) * 1000 }; }
async function jetonAl() {
  if (jeton?.bit > Date.now()) return jeton.t; const s = oturum(); if (!s) throw new OturumBitti();
  const r = await iste(`https://securetoken.googleapis.com/v1/token?key=${ANAHTAR}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.r }) });
  if (r.kod === 400) throw new OturumBitti(); if (!r.ok) throw new Bilinen('Şu anda yanıt alınamadı. Birazdan yeniden dene.');
  if (r.j.refresh_token !== s.r) sakla.koy('oturum', { ...s, r: r.j.refresh_token }); jetonKoy(r.j.id_token, r.j.expires_in); return jeton.t;
}
async function getir(yol, acik) {
  const r = await iste(`${API}${TABAN}/${yol}?key=${ANAHTAR}`, acik ? {} : { headers: { Authorization: 'Bearer ' + await jetonAl() } });
  if (r.kod === 404 || r.kod === 403) return null; if (!r.ok) throw new Bilinen('Şu anda yanıt alınamadı. Birazdan yeniden dene.'); return { ...r.j.fields, guncel: r.j.updateTime };
}
async function kisiAl() {
  const s = oturum(); if (!s) throw new OturumBitti(); const f = await getir(`i/${s.u}/k/${s.k}`); if (!f) throw new OturumBitti(); const o = JSON.parse(f.j.stringValue);
  // Telefondaki son okutma yalnızca program onu alana kadar gösterilir. Sonra programdaki geçerlidir, çünkü yönetici kaydı düzeltmiş ya da silmiş olabilir.
  const y = sakla.al('son'), an = y && (y.t ?? Date.parse(y.z + 'Z') - 108e5); if (y && (o.son?.n === y.n && o.son.z.slice(0, 16) === y.z || Date.parse(f.guncel) > an + 45000)) sakla.sil('son');
  sakla.koy('ozet', o); return o;
}
const yerAl = async (u, y) => { const f = await getir(`i/${u}/y/${y}`, true), s = x => Number(x.doubleValue ?? x.integerValue); return f && { ad: f.ad.stringValue, en: s(f.e), boy: s(f.b), r: s(f.r) }; };
const YANLIS = 'Kullanıcı adı ya da şifre yanlış.';
async function sifreyleGir(e, sifre) {
  const r = await gonder(`${KIMLIK}signInWithPassword?key=${ANAHTAR}`, { email: e, password: sifre, returnSecureToken: true }), m = r.j.error?.message ?? '';
  if (/INVALID|NOT_FOUND|MISSING/.test(m)) throw new Bilinen(YANLIS); if (/TOO_MANY/.test(m)) throw new Bilinen('Çok fazla yanlış deneme oldu. Biraz bekleyip yeniden dene.'); if (!r.ok) throw new Bilinen('Şu anda giriş yapılamadı. Birazdan yeniden dene.');
  return r.j;
}
/** Kullanıcı adını küçük harfe ve Türkçe karaktersiz yazıma çevirir. */
const adCevir = s => s.trim().toLocaleLowerCase('tr').replace(/[çğıöşü]/g, h => 'cgiosu'['çğıöşü'.indexOf(h)]).replace(/\s+/g, '.');
async function girisYap(ad, sifre) {
  ad = adCevir(ad); if (!/^[a-z0-9.]{3,40}$/.test(ad)) throw new Bilinen(YANLIS); const h = await getir('a/' + ad, true); if (!h) throw new Bilinen(YANLIS);
  const e = h.e.stringValue, r = await sifreyleGir(e, sifre); jetonKoy(r.idToken, r.expiresIn); if (h.m?.stringValue) return bolgeGir(ad, h, r, sifre); const eski = sakla.al('cihaz'); if (!eski) sakla.koy('cihaz', rastgele());
  if (sakla.al('kim') !== ad) sakla.sil('son', 'ozet', 'talep'); sakla.koy('kim', ad);
  if (!sakla.koy('oturum', { u: h.u.stringValue, k: h.k.stringValue, e, r: r.refreshToken, ad, ilk: r.displayName === 'ilk' })) throw new Bilinen('Tarayıcı oturumu saklayamıyor. Gizli sekmede açtıysan normal sekmede aç.');
}
async function sifreKoy(yeni, eski) {
  const s = oturum(); if (s.m) return bolgeSifre(yeni, eski); if (eski != null) { const r = await sifreyleGir(s.e, eski).catch(x => { throw x.message === YANLIS ? new Bilinen('Şimdiki şifren yanlış.') : x; }); jetonKoy(r.idToken, r.expiresIn); }
  return sifreGuncelle(s, yeni);
}
async function sifreGuncelle(s, yeni) {
  const r = await gonder(`${KIMLIK}update?key=${ANAHTAR}`, { idToken: await jetonAl(), password: yeni, displayName: 'tamam', returnSecureToken: true });
  if (!r.ok) { if (/CREDENTIAL_TOO_OLD|TOKEN|USER/.test(r.j.error?.message)) throw new OturumBitti(); throw new Bilinen(/WEAK|PASSWORD/.test(r.j.error?.message) ? 'Bu şifre çok kolay. Daha uzun bir şifre yaz.' : 'Şifre değiştirilemedi. Birazdan yeniden dene.'); }
  jetonKoy(r.j.idToken, r.j.expiresIn); sakla.koy('oturum', { ...s, r: r.j.refreshToken, ilk: false });
}
/** İzin isteği ya da isteği geri alma (tur 'iptal', m alanında isteğin kodu). Program alıp yöneticiye gösterir. */
async function talepGonder(v, id = rastgele()) {
  const s = oturum(), x = a => ({ stringValue: a }); if (!s) throw new OturumBitti();
  const r = await gonder(`${API}${TABAN}:commit?key=${ANAHTAR}`, { writes: [{ update: { name: `${TABAN}/i/${s.u}/t/${id}`, fields: { k: x(s.k), t: x(v.tur), b: x(v.bas), e: x(v.bit), m: x(v.m ?? '') } }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }] }] }, { Authorization: 'Bearer ' + await jetonAl() });
  if (!r.ok && r.kod !== 409) throw new Bilinen(r.kod === 403 ? 'İstek kabul edilmedi. Yöneticine haber ver.' : 'Şu anda gönderilemedi. Birazdan yeniden dene.'); return id;
}
function cikisYap() { jeton = null; bolgeUnut(); sakla.sil('oturum', 'ozet', 'son', 'kim', 'talep'); }
