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
      'html body #panel .tkrg-t input{width:100%;box-sizing:border-box;margin:0;text-align:right;font-size:16px}';
    document.head.appendChild(s);
  }
  function contar(sec) { var n = 0; sec.querySelectorAll('input[type=number]').forEach(function (i) { if (i.id === 'comp-cant' || i.classList.contains('rg-on')) return; if (+i.value > 0) n++; });
    sec.querySelectorAll('select').forEach(function (s) { if (!s.value) return; if (s.id === 'rg-heroe' || s.id === 'rg-ret' || s.id === 'comp-heroe') n++; else if (s.classList.contains('rg-o')) { var q = sec.querySelector('.rg-on[data-i="' + s.getAttribute('data-i') + '"]'); if (q && +q.value > 0) n++; } });
    return n + sec.querySelectorAll('.comp-it').length; }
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
    raiz.addEventListener('input', cambio); raiz.addEventListener('change', cambio); pintar();
  }
  /* grupos: [[título, [{ k, foto, nom, nota, n }]]] */
  function tropas(grupos, clase, max) {
    return grupos.map(function (g) { return g[1].length ? '<p class="tkrg-tit">' + g[0] + '</p><div class="tkrg-tropas">' + g[1].map(function (t) {
      return '<label class="tkrg-t' + (t.n ? ' puesta' : '') + '"><span class="tkrg-f">' + t.foto + '</span><span class="tkrg-n">' + t.nom + (t.nota ? '<small>' + t.nota + '</small>' : '') + '</span><input class="campo ' + clase + '" data-t="' + t.k + '" type="number" min="0" max="' + max + '" inputmode="numeric" placeholder="0" value="' + (t.n || '') + '"></label>'; }).join('') + '</div>' : ''; }).join('');
  }
  window.TkRegalos = { ordenar: ordenar, tropas: tropas };
})();
