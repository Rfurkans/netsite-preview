/* Tema ön yüklemesi: sayfa çizilmeden önce açık/koyu temayı ayarlar (yanıp sönmeyi önler).
   CSP uyumu için satır içi değil, ayrı dosya olarak <head> içinde senkron yüklenir. */
(function () {
  'use strict';
  var root = document.documentElement;
  var theme = null;
  try {
    var saved = window.localStorage.getItem('netsite-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch (e) { /* depolama kapalıysa sistem tercihi kullanılır */ }
  if (!theme) {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', theme);
  root.classList.add('js');
})();
