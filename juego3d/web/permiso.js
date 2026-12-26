/* Brother Kingdom · PERMISO PARA MEDIR LAS VISITAS (v15.20, dueño: «la medición solo carga si la persona acepta»)
 * Google Tag Manager NO se carga hasta que la persona toca «Aceptar». Si no contesta o dice que no, no se carga nada ni quedan sus cookies.
 * - El aviso sale en la portada (bienvenida.html), arriba, para no tapar «Jugar gratis». En el juego (index.html) no sale, para no tapar nada: solo se mide si ya aceptó.
 * - La elección se cambia cuando quiera en la página de privacidad: BKPermiso.cambiar().
 * - Dentro de la app de Android/iPhone (localhost) nunca se carga ni se pregunta. */
(function () {
  'use strict';
  var CLAVE = 'bk_medicion', EN_APP = location.hostname === 'localhost' || !/^https?:$/.test(location.protocol), cargado = false;
  function leer() { try { var v = localStorage.getItem(CLAVE); return v === 'si' || v === 'no' ? v : ''; } catch (e) { return ''; } }
  function cargar() {
    if (cargado || EN_APP) return; cargado = true;
    window.dataLayer = window.dataLayer || []; (function () { window.dataLayer.push(arguments); })('js', new Date()); /* igual que antes de la 15.20 */
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TMQT8QGX'; document.head.appendChild(s);
  }
  /* las cookies de medición (_ga, _gid, _gcl…) de esta web */
  function borrarCookies() {
    var h = location.hostname.split('.'), dom = [''];
    for (var i = 0; i < h.length - 1; i++) dom.push('; domain=.' + h.slice(i).join('.'));
    document.cookie.split(';').forEach(function (c) { var n = c.split('=')[0].trim(); if (!/^_(ga|gid|gat|gcl)/.test(n)) return; dom.forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; }); });
  }
  function quitarAviso() { var a = document.getElementById('bk-permiso'); if (a) a.remove(); }
  function elegir(v) {
    var antes = leer(); try { localStorage.setItem(CLAVE, v); } catch (e) {} quitarAviso();
    if (v === 'si') cargar(); else { borrarCookies(); if (cargado || antes === 'si') location.reload(); } /* al retirarlo, se recarga la página ya sin medición */
  }
  function T(es, en) { return '<span data-es>' + es + '</span><span data-en>' + en + '</span>'; }
  function preguntar() {
    if (EN_APP || document.getElementById('bk-permiso')) return;
    var d = document.createElement('div'); d.id = 'bk-permiso'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Privacidad / Privacy');
    d.innerHTML = '<style>#bk-permiso{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 72px);z-index:40;max-width:460px;margin:0 auto;box-sizing:border-box;background:#fffaf0;color:#3a2414;border:2px solid #c99a4a;border-radius:14px;padding:12px 14px;font:15px/1.4 "Segoe UI",system-ui,sans-serif;text-align:left;box-shadow:0 6px 24px rgba(0,0,0,.45)}' +
      '#bk-permiso p{margin:0 0 10px;color:#3a2414}#bk-permiso a{color:#7a3a10;font-weight:700}#bk-permiso div{display:flex;gap:10px}#bk-permiso button{flex:1;min-height:44px;border:2px solid #7a4a1c;border-radius:10px;background:#f1d9a4;color:#3a2414;font:700 15px "Segoe UI",system-ui,sans-serif;cursor:pointer}</style>' +
      '<p>' + T('¿Nos dejas medir las visitas con Google? Usa cookies. Puedes jugar igual si dices que no. <a href="/privacidad.html#es">Más información</a>', 'May we measure visits with Google? It uses cookies. You can play either way. <a href="/privacidad.html#en">Learn more</a>') + '</p>' +
      '<div><button type="button" data-v="no">' + T('No, gracias', 'No, thanks') + '</button><button type="button" data-v="si">' + T('Aceptar', 'Accept') + '</button></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) elegir(b.getAttribute('data-v')); });
    document.body.appendChild(d);
  }
  if (leer() === 'si') cargar(); else if (!EN_APP) borrarCookies();
  var yo = document.currentScript;
  if (yo && yo.hasAttribute('data-preguntar') && !leer()) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preguntar); else preguntar(); }
  /* dentro de la app no hay medición: el botón de la política no hace falta */
  if (EN_APP) document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('.permiso').forEach(function (b) { b.hidden = true; b.style.display = 'none'; }); });
  window.BKPermiso = { cambiar: preguntar, elegido: leer };
})();
