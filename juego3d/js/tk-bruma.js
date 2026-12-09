/* Brother Kingdom · MANTO DE BRUMA (v13.41, pedido del dueño)
 * Objeto de defensa: mientras está puesto (24 h) nadie puede espiar tu reino. Te pueden seguir atacando.
 * Se compra y se usa de una vez en la Torre de vigilancia (50 gemas). La hora final viaja en aldeas/{uid}.niebla
 * (las reglas de la nube aceptan como mucho 48 h) y el que espía la lee antes de mandar a su explorador.
 * Habla con el juego por window.__tkBru (juego.js). */
(function () {
  'use strict';
  var DURA = 24 * 3600 * 1000, PRECIO = 50;
  function J() { return window.__tkBru; }
  function L(es, en) { return J() && J().L ? J().L(es, en) : es; }
  function hasta() { var j = J(); return j ? (j.hasta() || 0) : 0; }
  function activo() { return hasta() > Date.now(); }
  function tiempo(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h + 'h ' + (m < 10 ? '0' : '') + m + 'm ' + (s % 60 < 10 ? '0' : '') + (s % 60) + 's'; }

  var css = document.createElement('style');
  css.textContent =
    '.tbr-carta{display:flex;gap:12px;align-items:center;margin:14px 0 4px;padding:12px;border-radius:12px;background:linear-gradient(135deg,#3b4a63,#27314a);color:#eef3ff;border:2px solid #8fa3c9;box-shadow:0 3px 0 rgba(0,0,0,.25)}' +
    '.tbr-ico{flex:0 0 64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:38px;background:radial-gradient(circle at 40% 35%,#c9d6ee,#6d80a6 70%);box-shadow:inset 0 -4px 8px rgba(0,0,0,.25)}' +
    '.tbr-txt{flex:1;min-width:0}.tbr-txt b{display:block;font-size:16px;color:#fff}.tbr-txt p{margin:3px 0 8px;font-size:13px;line-height:1.3;color:#dfe7f7}' +
    '.tbr-barra{position:relative;height:24px;border-radius:12px;background:#1a2133;border:2px solid #8fa3c9;overflow:hidden}' +
    '.tbr-barra i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ffb347,#e8590c)}' +
    '.tbr-barra span{position:relative;display:block;text-align:center;line-height:20px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000;font-size:13px}' +
    '.tbr-carta button.comprar{width:100%;margin:0}';
  document.head.appendChild(css);

  function html() {
    var on = activo(), falta = hasta() - Date.now();
    return '<div class="tbr-carta"><div class="tbr-ico">🌫️</div><div class="tbr-txt"><b>' + L('Manto de Bruma', 'Mist Cloak') + '</b>' +
      '<p>' + L('Cubre tu reino de bruma durante 24 horas: nadie te puede espiar. Te pueden seguir atacando, pero sin ver lo que tienes.', 'Covers your kingdom in mist for 24 hours: nobody can scout you. You can still be attacked, but blind.') + '</p>' +
      (on ? '<div class="tbr-barra"><i style="width:' + Math.max(2, Math.min(100, falta / DURA * 100)).toFixed(1) + '%"></i><span class="tbr-t">' + tiempo(falta) + '</span></div>'
          : '<button class="comprar verde" data-tbr="usar">' + L('Comprar y usar', 'Buy and use') + ' <span class="ico gema"></span>' + PRECIO + '</button>') +
      '</div></div>';
  }
  function usar() {
    var j = J(); if (!j || activo()) return;
    if (!j.hayCuenta()) { j.consejo(L('Crea una cuenta para usar el Manto de Bruma.', 'Create an account to use the Mist Cloak.')); return; }
    if (!j.pagar({ gemas: PRECIO })) return;
    j.poner(Date.now() + DURA);
    j.sonar('magia'); j.consejo('🌫️ ' + L('Tu reino está cubierto de bruma: nadie te puede espiar durante 24 horas.', 'Your kingdom is covered in mist: nobody can scout you for 24 hours.'));
    setTimeout(function () { j.repintar(); }, 0);
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-tbr]'); if (!b) return; if (b.getAttribute('data-tbr') === 'usar') usar(); });
  setInterval(function () {
    var t = document.querySelector('.tbr-t'); if (!t) return;
    var falta = hasta() - Date.now(); if (falta <= 0) { var j = J(); if (j) j.repintar(); return; }
    t.textContent = tiempo(falta); var i = t.parentNode.querySelector('i'); if (i) i.style.width = Math.max(2, falta / DURA * 100).toFixed(1) + '%';
  }, 1000);
  window.TkBruma = { html: html, activo: activo, hasta: hasta };
})();
