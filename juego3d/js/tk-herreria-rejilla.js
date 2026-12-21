/* v14.75 (dueño, su vídeo de la Herrería: «que se vea más claro y mejor»): Herrería › Equipo en REJILLA.
   Cada pieza en una casilla (dibujo grande, «Nv X», color de su calidad y 👤 si alguien la lleva) y abajo la ficha
   de la elegida: bonos, quién la lleva, «En batalla» ahora y en el siguiente nivel, y el botón «Mejorar» con su coste y éxito.
   Solo cambia cómo se VE: el botón de la ficha es una copia del de siempre (data-accion="inv-mejorar"), mejora igual.
   Para volver atrás: quitar este <script> y css/tk-herreria-rejilla.css. */
(function () {
  'use strict';
  var cuerpo = null, elegida = null, abierta = false; /* v14.77: ficha pequeña; se abre tocándola */ /* índice de la pieza elegida (p.i), para que siga elegida después de mejorarla */
  var CAL = { comun: ['de hierro', 'iron'], raro: ['de plata', 'silver'], legendario: ['solar', 'solar'], mitico: ['mítica', 'mythic'] };
  function en() { try { return (JSON.parse(localStorage.getItem('tinykingdom_pref') || '{}').idioma || 'es') === 'en'; } catch (e) { return false; } }
  function idx(f) { var b = f.querySelector('[data-accion="inv-mejorar"]'); return b ? b.getAttribute('data-i') : (f.getAttribute('data-thr') || ''); }
  function calidad(f) { var r = ''; ['comun', 'raro', 'legendario', 'mitico'].forEach(function (c) { if (f.classList.contains(c)) r = c; }); return r; }

  function ficha(lista, f) {
    var d = lista.nextElementSibling;
    if (!d || !d.classList.contains('thr-ficha')) { d = document.createElement('div'); d.className = 'thr-ficha'; lista.parentNode.insertBefore(d, lista.nextSibling); }
    var ico = f.querySelector('.eq-ico'), txt = f.querySelector('.ob-txt'), bot = f.querySelector('.her-bot');
    var nom = txt && txt.querySelector('b'), smalls = txt ? txt.querySelectorAll(':scope > small') : [];
    var stats = smalls[0] ? smalls[0].innerHTML : '', quien = f.querySelector('.her-quien'), comb = f.querySelector('.eq-comb'); var comp = f.querySelector('.her-comp'); /* v14.78 */
    var c = calidad(f), cal = CAL[c] ? CAL[c][en() ? 1 : 0] : '';
    d.className = 'thr-ficha ' + c + (abierta ? ' thr-abierta' : '');
    d.innerHTML = '<div class="thr-f-cab"><div class="thr-f-ico">' + (ico ? ico.innerHTML : '') + '</div><div class="thr-f-dat"><b>' + (nom ? nom.innerHTML : '') + '</b>' +
      (cal ? '<span class="thr-cal">' + cal + '</span>' : '') + '<small class="thr-stats">' + stats + '</small>' + (quien ? '<small class="thr-quien">' + quien.innerHTML + '</small>' : '') + '</div><span class="thr-abrir">' + (abierta ? '▾' : '▴') + '</span></div>' +
      (comp ? '<div class="thr-comp ' + comp.className.replace('her-comp', '').trim() + '">' + comp.innerHTML + '</div>' : '') + (comb ? '<div class="thr-comb">' + comb.innerHTML + '</div>' : '') + (bot ? '<div class="thr-bot">' + bot.innerHTML + '</div>' : '');
    var rc = d.querySelector('.her-reciclar'); /* v14.79: reciclar varias iguales de golpe */
    if (rc) {
      var mx = +rc.getAttribute('data-max') || 1, fila = document.createElement('div'); fila.className = 'thr-rec';
      fila.innerHTML = (mx > 1 ? '<div class="tkr-cant"><button type="button" class="thr-menos">−</button><b class="thr-n"></b><button type="button" class="thr-mas">+</button><button type="button" class="thr-todas">' + (en() ? 'All' : 'Todas') + '</button></div>' : '');
      rc.parentNode.removeChild(rc); fila.appendChild(rc); d.appendChild(fila); ponerRec(d, mx);
    }
  }
  function ponerRec(d, n) {
    var rc = d.querySelector('.her-reciclar'); if (!rc) return;
    var mx = +rc.getAttribute('data-max') || 1, oro = +rc.getAttribute('data-oro') || 0; n = Math.max(1, Math.min(mx, Math.floor(n) || 1));
    rc.setAttribute('data-n', n); var e = d.querySelector('.thr-n'); if (e) e.textContent = n.toLocaleString('es-ES');
    rc.innerHTML = '<span>♻️ ' + (en() ? 'Recycle ' : 'Reciclar ') + n.toLocaleString('es-ES') + '</span><small>+' + (oro * n).toLocaleString('es-ES') + ' 🪙</small>';
  }
  function elegir(lista, f) {
    lista.querySelectorAll('.thr-sel').forEach(function (x) { x.classList.remove('thr-sel'); });
    f.classList.add('thr-sel'); elegida = idx(f); ficha(lista, f);
  }
  function montar() {
    if (!cuerpo) return;
    var l = cuerpo.querySelector('.her-lista');
    if (!l || l.classList.contains('thr')) return;
    l.classList.add('thr');
    var filas = l.querySelectorAll(':scope > .her-fila'), sel = null;
    filas.forEach(function (f, n) {
      if (!f.getAttribute('data-thr')) f.setAttribute('data-thr', 'f' + n);
      var nom = f.querySelector('.ob-txt b'), nv = nom && /·\s*(\S+\s*\d+)\s*$/.exec(nom.textContent || '');
      var pie = document.createElement('span'); pie.className = 'thr-pie'; pie.textContent = nv ? nv[1] : ''; f.appendChild(pie);
      var nc = +f.getAttribute('data-cant') || 0; if (nc > 1) { var cn = document.createElement('span'); cn.className = 'thr-cant'; cn.textContent = '×' + (nc >= 10000 ? Math.floor(nc / 1000) + 'k' : nc); f.appendChild(cn); } /* v14.76: piezas iguales juntas */
      var q = f.querySelector('.her-quien'); if (q && /👤/.test(q.textContent || '')) f.classList.add('thr-puesta');
      if (elegida && idx(f) === elegida) sel = f;
    });
    sel = sel || filas[0]; if (sel) elegir(l, sel);
  }
  function iniciar() {
    cuerpo = document.getElementById('panel-cuerpo');
    if (!cuerpo) return setTimeout(iniciar, 500);
    cuerpo.addEventListener('click', function (ev) {
      var fi = ev.target.closest && ev.target.closest('.thr-ficha');
      if (fi) { var rc = fi.querySelector('.her-reciclar'), nn = rc ? +rc.getAttribute('data-n') : 1;
        if (ev.target.closest('.thr-menos')) { ev.stopPropagation(); ponerRec(fi, nn - 1); return; }
        if (ev.target.closest('.thr-mas')) { ev.stopPropagation(); ponerRec(fi, nn + 1); return; }
        if (ev.target.closest('.thr-todas')) { ev.stopPropagation(); ponerRec(fi, 1e9); return; }
        if (ev.target.closest('.thr-rec') && !ev.target.closest('[data-accion]')) { ev.stopPropagation(); return; } }
      if (fi && !ev.target.closest('[data-accion]')) { ev.stopPropagation(); abierta = !abierta; fi.classList.toggle('thr-abierta', abierta); var ab = fi.querySelector('.thr-abrir'); if (ab) ab.textContent = abierta ? '▾' : '▴'; return; }
      var f = ev.target.closest && ev.target.closest('.thr > .her-fila');
      if (!f) return;
      ev.stopPropagation(); ev.preventDefault();
      if (f.classList.contains('thr-sel')) return;
      try { if (typeof window.sonar === 'function') sonar('click'); } catch (e) {}
      elegir(f.parentNode, f);
    }, true);
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; montar(); }); })
      .observe(cuerpo, { childList: true, subtree: true });
    montar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
