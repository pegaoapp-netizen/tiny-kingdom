/* v14.81 (dueño, su vídeo del Salón de Caballeros: «que se vea mejor»): la ventana para elegir pieza (#eq-elegir) en REJILLA.
   Arriba la pieza que lleva el caballero; debajo, las demás en casillas (dibujo, «Nv X», color de su calidad, 👤 si la lleva otro
   y las iguales juntas con «×N»); abajo la ficha de la elegida con sus bonos, la comparación con la puesta (verde o roja)
   y los botones de siempre (Equipar, 🔥). Solo cambia cómo se VE: los botones son los mismos (data-eq).
   Para volver atrás: quitar este <script> y css/tk-elegir-rejilla.css. */
(function () {
  'use strict';
  var elegidaTxt = '';
  function txt(e) { return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function calidad(f) { var r = ''; ['comun', 'raro', 'legendario', 'mitico'].forEach(function (c) { if (f.classList.contains(c)) r = c; }); return r; }
  function clave(f) { var b = f.querySelector('.ob-txt b'); return calidad(f) + '|' + txt(b); }
  function ficha(caja, f) {
    var d = caja.querySelector('.ter-ficha');
    if (!d) { d = document.createElement('div'); d.className = 'ter-ficha'; caja.appendChild(d); }
    var ico = f.querySelector('.eq-ico'), ob = f.querySelector('.ob-txt'), nom = ob && ob.querySelector('b'), span = ob && ob.querySelector(':scope > span'),
      req = ob && ob.querySelector('.ei-req'), comb = ob && ob.querySelector('.eq-comb'), bts = f.querySelector('.eq-bts');
    var sube = comb ? comb.querySelectorAll('.eq-sube').length : 0, baja = comb ? comb.querySelectorAll('.eq-baja').length : 0;
    var comp = '';
    if (comb && /vs/.test(comb.textContent)) {
      var vs = comb.innerHTML.slice(comb.innerHTML.search(/vs /));
      comp = '<div class="ter-comp ' + (sube && !baja ? 'mejor' : baja && !sube ? 'peor' : 'mixto') + '">' + vs + '</div>';
    }
    d.className = 'ter-ficha ' + calidad(f);
    d.innerHTML = '<div class="ter-f-cab"><div class="ter-f-ico"' + (ico && ico.getAttribute('data-i') ? ' data-eq="info" data-i="' + ico.getAttribute('data-i') + '"' : '') + '>' + (ico ? ico.innerHTML : '') + '</div><div class="ter-f-dat"><b>' + (nom ? nom.innerHTML : '') + '</b>' +
      (span ? '<small>' + span.innerHTML + '</small>' : '') + (req ? req.outerHTML : '') + '</div></div>' + comp + (bts ? '<div class="ter-bts">' + bts.innerHTML + '</div>' : '');
  }
  function elegir(caja, f) {
    caja.querySelectorAll('.ter-sel').forEach(function (x) { x.classList.remove('ter-sel'); });
    f.classList.add('ter-sel'); elegidaTxt = clave(f); ficha(caja, f);
  }
  function montar(v) {
    var caja = v.querySelector('.ac-caja'), l = v.querySelector('.eq-lista');
    if (!caja || !l || l.classList.contains('ter')) return;
    v.classList.add('ter-on'); l.classList.add('ter');
    var puesta = caja.querySelector(':scope > .eq-fila'); if (puesta) puesta.classList.add('ter-puesta');
    var visto = {}, sel = null;
    l.querySelectorAll(':scope > .eq-fila').forEach(function (f) {
      var ob = f.querySelector('.ob-txt'), nom = ob && ob.querySelector('b');
      var k = clave(f) + (f.querySelector('[data-eq="fundir"]') ? '' : '|' + Math.random());
      if (visto[k]) { visto[k].n++; f.classList.add('ter-oculta'); return; }
      visto[k] = { f: f, n: 1 };
      var nv = nom && /·\s*(\S+\s*\d+)\s*$/.exec(txt(nom));
      var pie = document.createElement('span'); pie.className = 'ter-pie'; pie.textContent = nv ? nv[1] : ''; f.appendChild(pie);
      if (!f.querySelector('[data-eq="fundir"]')) f.classList.add('ter-otro'); /* la lleva otro caballero */
      if (elegidaTxt && clave(f) === elegidaTxt) sel = f;
    });
    Object.keys(visto).forEach(function (k) { var g = visto[k]; if (g.n > 1) { var c = document.createElement('span'); c.className = 'ter-cant'; c.textContent = '×' + g.n; g.f.appendChild(c); } });
    sel = sel || l.querySelector(':scope > .eq-fila:not(.ter-oculta)');
    if (sel) elegir(caja, sel);
    l.addEventListener('click', function (ev) {
      var f = ev.target.closest('.ter > .eq-fila'); if (!f) return;
      ev.stopPropagation(); ev.preventDefault();
      if (!f.classList.contains('ter-sel')) { try { if (typeof window.sonar === 'function') sonar('click'); } catch (e) {} elegir(caja, f); }
    }, true);
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.id === 'eq-elegir') montar(n); }); });
  }).observe(document.body || document.documentElement, { childList: true });
})();
