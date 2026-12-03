/* Brother Kingdom · RELOJ DEL JUEGO (v11.40, dic 2026)
 * Una pestañita con la hora (HH:MM) colgando debajo de la fila de recursos, en el centro, como en los juegos de castillos.
 * Es la misma hora para todos los jugadores (hora del servidor, UTC). Usa Date, que tk-hora.js ya pone con la hora del servidor (no se puede engañar cambiando la hora del teléfono).
 * Solo añade su propio elemento (#tk-reloj); no toca la barra de arriba ni ningún otro sistema.
 */
(function () {
  'use strict';
  if (window.__tkReloj) return; window.__tkReloj = true;
  var css = document.createElement('style');
  css.textContent =
    '#tk-arriba{overflow:visible!important}' +
    'html body #tk-arriba #tk-reloj{position:absolute!important;top:100%!important;left:50%!important;transform:translateX(-50%)!important;z-index:2;' +
    'pointer-events:none!important;margin:0!important;padding:1px 16px 3px!important;min-width:64px;text-align:center;' +
    'font:800 14px/18px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;letter-spacing:.5px!important;font-variant-numeric:tabular-nums;' +
    'color:#fff4d0!important;text-shadow:0 1px 2px #000!important;background:linear-gradient(180deg,#5a3a1e,#2e1d0e)!important;' +
    'border:1px solid #c9a25a!important;border-top:0!important;border-radius:0 0 12px 12px!important;' +
    'box-shadow:0 2px 4px rgba(0,0,0,.45)!important}' +
    '@media (max-width:420px){html body #tk-arriba #tk-reloj{font-size:13px!important;line-height:17px!important}}';
  document.head.appendChild(css);

  var el = null, ultimo = '';
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function tic() {
    var tk = document.getElementById('tk-arriba');
    if (!tk) return;
    if (!el || el.parentNode !== tk) {
      el = document.createElement('div'); el.id = 'tk-reloj'; el.title = 'Hora del juego (igual para todos)';
      tk.appendChild(el); ultimo = '';
    }
    var d = new Date(), t = dos(d.getUTCHours()) + ':' + dos(d.getUTCMinutes());
    if (t !== ultimo) { el.textContent = t; ultimo = t; }
  }
  tic();
  setInterval(tic, 1000);
})();
