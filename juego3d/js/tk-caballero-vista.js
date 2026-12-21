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
  /* v14.86: la barra de piezas recuerda dónde estaba al volver a dibujarse, y una pieza se puede arrastrar hacia arriba hasta el caballero */
  var barraX = 0;
  function barra(c) { var f = c.querySelector('.cb-fila'); if (!f || f._tcv) return; f._tcv = 1; f.scrollLeft = barraX; f.addEventListener('scroll', function () { barraX = f.scrollLeft; }, { passive: true }); }
  var arr = null;
  function arrastre(c) {
    c.addEventListener('pointerdown', function (ev) { var b = ev.target.closest && ev.target.closest('.cb-pz'); if (!b) return; arr = { b: b, x: ev.clientX, y: ev.clientY, g: null }; }, true);
    window.addEventListener('pointermove', function (ev) { if (!arr) return; var dy = arr.y - ev.clientY, dx = Math.abs(ev.clientX - arr.x);
      if (!arr.g) { if (dy > 14 && dy > dx) { var img = arr.b.querySelector('img'); arr.g = document.createElement('div'); arr.g.className = 'cb-fantasma'; arr.g.innerHTML = img ? img.outerHTML : ''; document.body.appendChild(arr.g); } else if (dx > 14) { arr = null; return; } else return; }
      ev.preventDefault(); arr.g.style.left = ev.clientX + 'px'; arr.g.style.top = ev.clientY + 'px';
      var v = document.getElementById('visor-cab'); if (v) { var r = v.getBoundingClientRect(); v.classList.toggle('cb-sobre', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); } }, { passive: false });
    function fin(ev) { if (!arr) return; var a = arr; arr = null; if (!a.g) return; a.g.remove(); var v = document.getElementById('visor-cab'); if (!v) return; var dentro = v.classList.contains('cb-sobre'); v.classList.remove('cb-sobre');
      a.b._noClick = 1; setTimeout(function () { a.b._noClick = 0; }, 400);
      if (dentro) { a.b.classList.add('cb-sel'); a.b._noClick = 0; a.b.click(); } }
    window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
    c.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('.cb-pz'); if (b && b._noClick) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  }
  function iniciar() {
    var c = document.getElementById('panel-cuerpo'); if (!c) return setTimeout(iniciar, 500);
    arrastre(c);
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; montar(c); barra(c); }); }).observe(c, { childList: true, subtree: true });
    montar(c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
