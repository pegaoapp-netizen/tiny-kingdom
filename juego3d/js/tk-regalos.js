// Brother Kingdom · v14.37 (dueño: «pon en orden lo que regalas: una opción que diga Tropa, le das clic y sale toda la tropa»)
// Ordena los paneles «Regalar a un jugador» y «Compensación» por categorías. Cada <h4 data-cat="…"> del panel es una parte;
// aquí solo se enseña una a la vez con una fila de botones. Los campos siguen en el panel (aunque no se vean), así que Enviar los lee igual.
(function () {
  'use strict';
  var NOM = { tropas: ['⚔️', 'Tropas', 'Troops'], objetos: ['🎒', 'Objetos', 'Items'], recursos: ['💰', 'Gemas y recursos', 'Gems & resources'], heroe: ['🦸', 'Héroe', 'Hero'], equipo: ['🧰', 'Equipo', 'Gear'], retrato: ['🖼️', 'Retrato', 'Portrait'] };
  var ORDEN = ['tropas', 'objetos', 'recursos', 'heroe', 'equipo', 'retrato'], abierta = { regalo: 'tropas', comp: 'tropas' };
  function estilos() {
    if (document.getElementById('tk-regalos-css')) return; var s = document.createElement('style'); s.id = 'tk-regalos-css', s.textContent =
      '#panel .tkrg-barra{display:grid;grid-template-columns:repeat(auto-fit,minmax(98px,1fr));gap:6px;margin:12px 0 8px}' +
      'html body #panel .tkrg-b{position:relative;min-height:54px;padding:5px 4px;border-radius:10px;border:2px solid #8a6a3a;background:rgba(120,80,30,.10);color:inherit;font-size:12.5px;font-weight:700;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}' +
      'html body #panel .tkrg-b i{font-style:normal;font-size:19px;line-height:1}' +
      'html body #panel .tkrg-b.activo{background:linear-gradient(#f2c45a,#c8901e);color:#2a1a08;border-color:#7a4d10}' +
      'html body #panel .tkrg-b em{position:absolute;top:-6px;right:-4px;min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:#1f8a3b;color:#fff;font-style:normal;font-size:11px;line-height:19px;text-align:center}' +
      '#panel .tkrg-sec[hidden],#panel .tkrg-b em[hidden]{display:none!important}' +
      '#panel .tkrg-tit{margin:10px 0 4px;font-weight:800;font-size:13px}' +
      '#panel .tkrg-tropas{display:flex;flex-direction:column;gap:6px}' +
      '#panel .tkrg-t{display:grid;grid-template-columns:44px minmax(0,1fr) 112px;gap:8px;align-items:center;padding:4px 6px;border-radius:10px;border:1px solid rgba(138,106,58,.45)}' +
      '#panel .tkrg-t.puesta{border-color:#1f8a3b;box-shadow:inset 0 0 0 1px #1f8a3b}' +
      '#panel .tkrg-f{width:44px;height:44px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:8px;font-size:24px}#panel .tkrg-f img{width:100%;height:100%;object-fit:contain}' +
      '#panel .tkrg-n{font-size:14px;font-weight:700;line-height:1.15}#panel .tkrg-n small{display:block;font-weight:400;font-size:11px}' +
      '#panel .tkrg-f .ico-obj{width:100%;height:100%;margin:0}#panel .tkrg-f .ico-acel{width:100%;height:100%;display:flex;align-items:center;justify-content:center}' +
      '#panel .tkrg-n small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      'html body #panel .tkrg-bus{width:100%;box-sizing:border-box;margin:6px 0;font-size:16px}' +
      '#panel .tkrg-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}' +
      'html body #panel .tkrg-chip{min-height:34px;padding:4px 10px;border-radius:17px;border:1.5px solid #8a6a3a;background:rgba(120,80,30,.10);color:inherit;font-size:12.5px;font-weight:700}' +
      'html body #panel .tkrg-chip.activo{background:linear-gradient(#f2c45a,#c8901e);color:#2a1a08;border-color:#7a4d10}' +
      '#panel .tkrg-g[hidden],#panel .tkrg-t[hidden]{display:none!important}' +
      '#panel .comp-quitar .tkrg-mas{display:none!important}#panel .comp-quitar .tkrg-t.puesta{border-color:#c0281e;box-shadow:inset 0 0 0 1px #c0281e}html body #panel .comp-quitar .tkrg-b em{background:#c0281e}' + /* v14.46: en «Quitar», lo elegido va en rojo */
      'html body #panel .tkrg-t input{width:100%;box-sizing:border-box;margin:0;text-align:right;font-size:16px}';
    document.head.appendChild(s);
  }
  function contar(sec) { var n = 0; sec.querySelectorAll('input[type=number]').forEach(function (i) { if (+i.value > 0) n++; });
    sec.querySelectorAll('select').forEach(function (s) { if (!s.value) return; if (s.id === 'rg-heroe' || s.id === 'rg-ret' || s.id === 'comp-heroe') n++; });
    return n; }
  /* quien: 'regalo' | 'comp' · fin: selector del primer elemento que ya no es de ninguna parte */
  function ordenar(quien, fin, en) {
    var h0 = document.querySelector('#panel h4[data-cat]'), raiz = h0 && h0.parentNode, hs = raiz ? [].slice.call(raiz.querySelectorAll('h4[data-cat]')) : []; if (!hs.length) return;
    estilos(); var tope = raiz.querySelector(fin), secs = {}, barra = document.createElement('div'); barra.className = 'tkrg-barra'; raiz.insertBefore(barra, hs[0]);
    hs.forEach(function (h) { var c = h.getAttribute('data-cat'), d = secs[c]; if (!d) { d = secs[c] = document.createElement('div'); d.className = 'tkrg-sec'; raiz.insertBefore(d, h); }
      var x = h; do { var sig = x.nextSibling; d.appendChild(x); x = sig; } while (x && x !== tope && !(x.nodeType === 1 && x.hasAttribute('data-cat'))); });
    var cats = ORDEN.filter(function (c) { return secs[c]; }); if (cats.indexOf(abierta[quien]) < 0) abierta[quien] = cats[0];
    /* los botones se crean una vez y luego solo se retocan: si se rehicieran al salir de una casilla, se perdería el toque */
    barra.innerHTML = cats.map(function (c) { return '<button type="button" class="tkrg-b" data-rgcat="' + c + '"><i>' + NOM[c][0] + '</i><span>' + NOM[c][en ? 2 : 1] + '</span><em hidden></em></button>'; }).join('');
    function pintar() { cats.forEach(function (c, k) { var b = barra.children[k], m = b.lastChild, n = contar(secs[c]), si = c === abierta[quien]; if (secs[c].hidden === si) secs[c].hidden = !si; b.classList.toggle('activo', si); m.hidden = !n; if (m.textContent !== String(n)) m.textContent = n; }); }
    barra.addEventListener('click', function (e) { var b = e.target.closest('[data-rgcat]'); if (!b) return; e.stopPropagation(); abierta[quien] = b.getAttribute('data-rgcat'); pintar(); });
    function cambio(e) { var f = e.target.closest && e.target.closest('.tkrg-t'); if (f) f.classList.toggle('puesta', +e.target.value > 0); pintar(); }
    /* objetos: buscador, categorías y «+1 de todos» (lo que no se ve conserva su cantidad) */
    raiz.querySelectorAll('.tkrg-obj').forEach(function (o) {
      var bus = o.querySelector('.tkrg-bus'), cat = o.getAttribute('data-cat0'), vacio = o.querySelector('.tkrg-vacio');
      function ver() { var q = limpio(bus.value), hay = 0; o.querySelectorAll('.tkrg-g').forEach(function (g) { var n = 0, k = g.getAttribute('data-g'); g.querySelectorAll('.tkrg-t').forEach(function (t) { var si = q ? limpio(t.querySelector('.tkrg-n b').textContent).indexOf(q) >= 0 : cat === '*' ? +t.querySelector('input').value > 0 : k === cat; if (t.hidden === si) t.hidden = !si; if (si) n++; }); g.hidden = !n; hay += n; });
        vacio.hidden = !!hay; o.querySelectorAll('.tkrg-chip').forEach(function (c) { c.classList.toggle('activo', !q && c.getAttribute('data-g') === cat); }); }
      bus.addEventListener('input', function (e) { e.stopPropagation(); ver(); });
      o.addEventListener('click', function (e) { var c = e.target.closest('.tkrg-chip'), m = e.target.closest('.tkrg-mas'); if (c) { e.stopPropagation(); cat = c.getAttribute('data-g'); bus.value = ''; abiertaObj = cat; ver(); } else if (m) { e.stopPropagation(); m.closest('.tkrg-g').querySelectorAll('.tkrg-t input').forEach(function (i) { i.value = Math.min(+i.max, (+i.value || 0) + 1); i.closest('.tkrg-t').classList.add('puesta'); }); pintar(); } });
      ver();
    });
    raiz.addEventListener('input', cambio); raiz.addEventListener('change', cambio); pintar();
  }
  var abiertaObj = null;
  function limpio(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  function fila(t, clase, max) {
    return '<label class="tkrg-t' + (t.n ? ' puesta' : '') + '"><span class="tkrg-f">' + t.foto + '</span><span class="tkrg-n"><b>' + t.nom + '</b>' + (t.nota ? '<small>' + t.nota + '</small>' : '') + '</span><input class="campo ' + clase + '" data-t="' + t.k + '" type="number" min="0" max="' + max + '" inputmode="numeric" placeholder="0" value="' + (t.n || '') + '"></label>'; }
  /* grupos: [[título, [{ k, foto, nom, nota, n }]]] */
  function tropas(grupos, clase, max) {
    return grupos.map(function (g) { return g[1].length ? '<p class="tkrg-tit">' + g[0] + '</p><div class="tkrg-tropas">' + g[1].map(function (t) { return fila(t, clase, max); }).join('') + '</div>' : ''; }).join('');
  }
  /* v14.38 (dueño: «lo mismo que hiciste con la tropa, en objetos, que se vea la imagen»). grupos: [{ id, nom, todos, l: [{ k, foto, nom, nota, n }] }] */
  function objetos(grupos, clase, max, en) {
    grupos = grupos.filter(function (g) { return g.l.length; }); var c0 = abiertaObj && (abiertaObj === '*' || grupos.some(function (g) { return g.id === abiertaObj; })) ? abiertaObj : grupos[0].id;
    return '<div class="tkrg-obj" data-cat0="' + c0 + '"><input class="campo tkrg-bus" type="search" autocomplete="off" placeholder="🔍 ' + (en ? 'Search item' : 'Buscar objeto') + '"><div class="tkrg-chips">' + grupos.map(function (g) { return '<button type="button" class="tkrg-chip" data-g="' + g.id + '">' + g.nom + '</button>'; }).join('') + '<button type="button" class="tkrg-chip" data-g="*">✅ ' + (en ? 'Chosen' : 'Elegidos') + '</button></div>' +
      grupos.map(function (g) { return '<div class="tkrg-g" data-g="' + g.id + '"><p class="tkrg-tit">' + g.nom + '</p>' + (g.todos ? '<button type="button" class="comprar mini verde tkrg-mas">✨ ' + (en ? '+1 of each' : '+1 de todos') + '</button>' : '') + '<div class="tkrg-tropas">' + g.l.map(function (t) { return fila(t, clase, max); }).join('') + '</div></div>'; }).join('') +
      '<p class="nota tkrg-vacio" hidden>' + (en ? 'Nothing here.' : 'Aquí no hay nada.') + '</p></div>';
  }
  window.TkRegalos = { ordenar: ordenar, tropas: tropas, objetos: objetos };
})();
