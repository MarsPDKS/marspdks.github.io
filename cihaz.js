// Bilgisayarda yalnızca tanıtım sayfası, telefonda ve tablette uygulama açılır. İki sayfanın da başında çalışır.
'use strict';
(() => {
  const u = navigator.userAgent, d = navigator.maxTouchPoints > 0, k = document.documentElement;
  // "Masaüstü sitesi" açık telefonlar ve iPad kendini bilgisayar gibi tanıtır: onlar dokunmatik ekrandan anlaşılır.
  const telefon = /Android|iPhone|iPad|iPod|Mobi/i.test(u) || d && (/Macintosh/.test(u) || !/Windows|CrOS/.test(u) && matchMedia('(pointer:coarse)').matches);
  const tanitim = k.hasAttribute('data-tanitim'), git = a => { k.style.display = 'none'; window.stop(); location.replace(a); };
  if (telefon && tanitim) git('./' + location.hash);
  else if (!telefon && !tanitim) git('tanitim.html' + (/^#[a-z]+$/.test(location.hash) ? location.hash : ''));
  else if (tanitim) history.replaceState(null, '', './' + location.hash);
})();
