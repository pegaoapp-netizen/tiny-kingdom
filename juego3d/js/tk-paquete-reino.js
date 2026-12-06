/* Brother Kingdom · PAQUETE DEL REINO (v12.35)
 * Dueño: «sacar en la tienda por gemas un caballero, un héroe y un set de armadura de los más comunes» · «399 gemas, así el que no
 * tiene gemas compra el de 9,99 y uno de 4,99». Va en Tienda › Paquetes, arriba.
 * Trae: 1 héroe común a elegir (si ya lo tienes, 20 medallas de ese héroe), 1 caballero listo con el nivel más alto que deja tu Salón
 * (y, como todo caballero nuevo, un 15 % más fuerte que el mejor que tengas) y 6 piezas de armadura raras, una de cada parte.
 * Nunca da gemas. Lo que se entrega lo hace juego.js (window.__tkPaq.dar) con las mismas reglas que contratar o reclutar.
 */
(function () {
  'use strict';
  var PRECIO = 399, elegido = null, aviso = '';
  function P() { return window.__tkPaq; }
  function L(a, b) { return P() ? P().L(a, b) : a; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function html() {
    var p = P(); if (!p) return '';
    var hs = p.heroes(); if (!hs.length) return '';
    if (!elegido || !hs.some(function (h) { return h.id === elegido; })) elegido = (hs.filter(function (h) { return !h.tiene; })[0] || hs[0]).id;
    var nv = p.nivelCab();
    return '<div class="tg-paq tk-pr"><div class="tg-paq-cab"><span class="tg-paq-ico">👑</span><div><b>' + L('Paquete del Reino', 'Kingdom Bundle') + '</b>' +
      '<small>' + L('Un héroe, un caballero y una armadura', 'A hero, a knight and an armor set') + '</small></div></div>' +
      '<p class="tk-pr-t">1 · ' + L('Elige tu héroe', 'Pick your hero') + '</p><div class="tk-pr-heroes">' + hs.map(function (h) {
        return '<button type="button" class="tk-pr-h' + (h.id === elegido ? ' sel' : '') + '" data-tkpr="heroe" data-h="' + esc(h.id) + '"><img src="iconos/ui/h_' + esc(h.id) + '.webp" alt=""><b>' + esc(h.nom) + '</b>' +
          (h.tiene ? '<small>' + L('Ya lo tienes: +20 medallas', 'Owned: +20 medals') + '</small>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="tg-paq-cosas"><span><img class="tk-pr-i" src="iconos/ui/k_1.webp" alt=""><b>' + L('Nv ', 'Lv ') + nv + '</b><small>' + L('Caballero listo', 'Ready knight') + '</small></span>' +
      '<span><img class="tk-pr-i" src="iconos/ui/o_cofre_equipo.webp" alt=""><b>×6</b><small>' + L('Armadura rara (una de cada)', 'Rare armor (one of each)') + '</small></span></div>' +
      (aviso ? '<p class="tk-pr-aviso">⚠️ ' + esc(aviso) + '</p>' : '') + /* v12.39: el aviso de por qué no se puede comprar se ve DENTRO de la tarjeta (los avisos flotantes quedaban detrás de la Tienda) */
      '<button class="az-b verde tg-comprar" data-tkpr="comprar"><span class="ico gema"></span> ' + PRECIO + '</button></div>';
  }

  function repintar() { var c = document.querySelector('.tk-pr'); if (!c) return; var d = document.createElement('div'); d.innerHTML = html(); if (d.firstChild) c.replaceWith(d.firstChild); }

  function comprar() {
    var p = P(); if (!p) return;
    var no = p.sinSitioCab(); if (no) { aviso = no; p.sonar('error'); repintar(); return; }
    if (p.gemas() < PRECIO) { aviso = L('Te faltan ', 'You need ') + (PRECIO - p.gemas()) + L(' gemas. Tócalas arriba en «Más» para conseguirlas.', ' more gems. Tap «More» at the top to get them.'); p.sonar('error'); repintar(); return; }
    aviso = ''; /* antes de cobrar: el caballero tiene que caber */
    if (!p.pagar(PRECIO)) return; /* pide confirmar las gemas (o avisa si faltan) */
    p.sonar('magia'); p.dar(elegido); aviso = ''; repintar();
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-tkpr]') : null; if (!b) return;
    var q = b.getAttribute('data-tkpr');
    if (q === 'heroe') { elegido = b.getAttribute('data-h'); if (P()) P().sonar('click'); repintar(); }
    else if (q === 'comprar') comprar();
  });

  window.TKPaqReino = { html: html, PRECIO: PRECIO };
})();
