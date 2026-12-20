// AVISO PARA QUIEN SUBA CAMBIOS (personas o IA): lee CLAUDE.md en la raíz del repositorio.
// =====================================================================
//  PRÓXIMA META (v14.69) — dueño: «que el jugador siempre vea la próxima meta».
//  Una franja fija arriba, debajo de la hora, con la misión que toca y su premio. Al tocarla se cobra o se abre Misiones.
//  La barra vieja (#mision) se quitó en la v13.81 porque parpadeaba en el iPhone: dos relojes la movían a la vez.
//  Esta no parpadea: solo este archivo la coloca, color sólido, sin animación ni desenfoque, y solo se toca si algo cambia.
//  Usa window.__tkMeta (puente de juego.js). No cambia misiones ni premios.
// =====================================================================
(function () {
  'use strict';
  var el = null, ultimo = '', ultTop = -1;
  function css() {
    if (document.getElementById('tkmeta-css')) return;
    var s = document.createElement('style'); s.id = 'tkmeta-css';
    s.textContent = '#tk-meta{position:fixed;left:50%;transform:translateX(-50%);z-index:31;max-width:calc(100vw - 130px);box-sizing:border-box;padding:5px 12px;border-radius:14px;' +
      'background:#3a2210;border:1.5px solid #e0b44c;color:#fff3d6;font:800 12px/1.25 inherit;font-family:inherit;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.55);cursor:pointer;' +
      'white-space:normal;animation:none!important;transition:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
      '#tk-meta.listo{background:#245c17;border-color:#9be37a}#tk-meta b{color:#ffd76a}#tk-meta.listo b{color:#d9ffc4}#tk-meta small{font-weight:700;color:#f3d79a;margin-left:6px}' +
      'body.panel-abierto #tk-meta,body.en-batalla #tk-meta,body.tkt-on #tk-meta{display:none!important}';
    document.head.appendChild(s);
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function crear() {
    css(); el = document.createElement('div'); el.id = 'tk-meta'; el.setAttribute('role', 'button');
    el.addEventListener('click', function () { if (window.__tkMeta && window.__tkMeta.tocar) window.__tkMeta.tocar(); });
    document.body.appendChild(el);
  }
  function arriba() {
    var y = 0;
    [document.getElementById('tk-reloj'), document.getElementById('arriba'), document.getElementById('pill-escudo')].forEach(function (e) { if (!e || !e.offsetHeight) return; var q = e.getBoundingClientRect(); if (q.bottom > y && q.bottom < innerHeight * 0.3) y = q.bottom; });
    return Math.round((y || 60) + 4);
  }
  function pintar() {
    var d = null; try { d = window.__tkMeta ? window.__tkMeta() : null; } catch (e) { d = null; }
    if (!el) { if (!d) return; crear(); }
    var h = d ? '🎯 ' + esc(d.txt) + (d.listo ? ' <b>' + esc(d.cobrar) + '</b>' : d.premio ? '<small>🎁 ' + esc(d.premio) + '</small>' : '') : '';
    if (h !== ultimo) { ultimo = h; el.innerHTML = h; el.style.display = h ? '' : 'none'; el.classList.toggle('listo', !!(d && d.listo)); }
    if (h) { var t = arriba(); if (Math.abs(t - ultTop) > 2) { ultTop = t; el.style.top = t + 'px'; } }
  }
  setInterval(pintar, 700);
  window.addEventListener('resize', function () { ultTop = -1; });
})();
