/* Brother Kingdom · HORA DEL SERVIDOR (rama mejora-seguridad, dic 2026)
 * Antes el juego usaba el reloj del teléfono: adelantarlo terminaba obras, entrenamientos e investigaciones y repetía los premios diarios.
 * Ahora, en cuanto el servidor dice qué hora es (al entrar y en cada guardado), Date.now() y new Date() usan ESA hora
 * y avanzan con un cronómetro interno del navegador (performance.now), que no cambia aunque toques la fecha o la hora del teléfono.
 * Al volver de segundo plano se vuelve a preguntar la hora. Sin cuenta (juego solo en el teléfono) sigue el reloj del teléfono.
 * Se carga antes que todo lo demás.
 */
(function () {
  'use strict';
  var D0 = window.Date, P = window.performance, base = null, perf0 = 0;
  if (!P || typeof P.now !== 'function' || window.TkHora) return;
  function ahora() { return base == null ? D0.now() : Math.round(base + (P.now() - perf0)); }
  function D() {
    var a = arguments;
    if (!(this instanceof D)) return new D0(ahora()).toString(); /* Date() sin new: texto con la hora buena */
    if (!a.length) return new D0(ahora());
    return new (Function.prototype.bind.apply(D0, [null].concat(Array.prototype.slice.call(a))))();
  }
  D.prototype = D0.prototype; D.now = ahora; D.UTC = D0.UTC; D.parse = D0.parse;
  try { Object.setPrototypeOf(D, D0); } catch (e) {}
  window.Date = D;
  window.TkHora = {
    ahora: ahora,
    /* ms: hora del servidor; ida: ms que tardó la pregunta (se cuenta la mitad) */
    sincronizar: function (ms, ida) { ms = +ms; if (!(ms > 1.5e12)) return; var nueva = ms + Math.max(0, +ida || 0) / 2; if (base == null || Math.abs(nueva - ahora()) > 1500) { base = nueva; perf0 = P.now(); } },
    sincronizado: function () { return base != null; },
    desfase: function () { return base == null ? 0 : ahora() - D0.now(); }, /* cuánto miente el reloj del teléfono (ms) */
    original: D0
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && window.TkSeguridad && TkSeguridad.hora) TkSeguridad.hora().catch(function () {}); });
})();
