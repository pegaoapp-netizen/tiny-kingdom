/* v14.81 (dueño): en la pantalla del caballero, «Del equipo: ⚔ +80 · ⚔ +40 % · …» pasa a chapas fáciles de leer. Solo cambia cómo se ve. */
(function () {
  'use strict';
  function montar(c) {
    c.querySelectorAll('.cabv .cabv-cuerpo > p.nota').forEach(function (p) {
      if (p.classList.contains('tcv-hecho') || p.classList.contains('eq-ayuda')) return;
      var t = (p.textContent || '').replace(/\s+/g, ' ').trim();
      var m = /^([^:]{3,30}):\s*(.+)$/.exec(t); if (!m || !/[⚔❤🛡🏃⏱]/.test(m[2])) return;
      var partes = m[2].split(' · ').map(function (x) { return x.trim(); }).filter(Boolean);
      var d = document.createElement('div'); d.className = 'tcv-bonos';
      d.innerHTML = '<span class="tcv-bonos-tit">' + m[1] + '</span>' + partes.map(function (x) {
        var pz = !/[⚔❤🛡🏃⏱]/.test(x); return '<span' + (pz ? ' class="tcv-pz"' : '') + '>' + x.replace(/[<>&]/g, '') + '</span>';
      }).join('');
      p.classList.add('tcv-hecho'); p.style.display = 'none'; p.parentNode.insertBefore(d, p);
    });
  }
  function iniciar() {
    var c = document.getElementById('panel-cuerpo'); if (!c) return setTimeout(iniciar, 500);
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; montar(c); }); }).observe(c, { childList: true, subtree: true });
    montar(c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
