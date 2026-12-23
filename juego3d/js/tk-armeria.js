/* Brother Kingdom · ARMERÍA (v14.96, dueño): caballero nuevo pintado por piezas y ESCUDO en lugar de guantes.
 * Interruptor: TK_SRV.activo('armeria') (en el servidor de pruebas ya está encendido). Apagado, todo sigue como antes.
 * - La ranura «guantes» se queda igual por dentro (mismas piezas, nivel, calidad y poder): solo cambia su nombre y su dibujo a escudo.
 * - Dibujos en iconos/armeria/ (560×999, todos con el mismo lienzo): pechera_S, botas_S, escudo_S, cabeza_B (sin casco), casco_S_B, arma_S_B y
 *   puno_S_B (la mano por delante del mango). S = juego de la pieza, B = juego de la pechera que lleva («m» = sin pechera).
 * - Para añadir una armadura nueva: pon sus dibujos y su nombre en DIBUJO. Las piezas sin dibujo propio salen con el de la pechera o en acero. */
(function () {
  'use strict';
  var R = 'iconos/armeria/', V = '.webp?v=1496';
  var DIBUJO = { luna: 1, sol: 1, ancla: 1, dragon: 1 };
  var ESCUDO = { noel: 1, nieve: 1 }; /* tienen escudo propio aunque su armadura aún no tenga dibujo */
  function activa() { try { return !!(window.TK_SRV && TK_SRV.activo('armeria') && TK_SRV.activo('cabCapas') && TK_SRV.activo('cabManiqui')); } catch (e) { return false; } }
  function geo(s) { return s === 'acero' ? 'sol' : s; } /* el acero usa el mismo cuerpo que el Alba */
  function capas(piezas) {
    var por = {}; piezas.forEach(function (p) { por[p.t] = p; });
    var pe = por.pechera ? (DIBUJO[por.pechera.s] ? por.pechera.s : 'acero') : 'm', gb = geo(pe), l = [];
    function de(t) { var p = por[t]; return DIBUJO[p.s] ? p.s : pe !== 'm' ? pe : 'acero'; }
    function pon(t, f) { l.push({ t: t, f: R + f + V }); }
    if (por.botas) pon('botas', 'botas_' + de('botas')); else pon('maniqui', 'botas_m');
    pon(por.pechera ? 'pechera' : 'maniqui', 'pechera_' + pe);
    if (por.casco) pon('casco', 'casco_' + de('casco') + '_' + gb); else pon('maniqui', 'cabeza_' + gb);
    if (por.arma) { var a = de('arma'); pon('arma', 'arma_' + a + '_' + gb); pon(por.pechera ? 'pechera' : 'maniqui', 'puno_' + geo(a) + '_' + pe); }
    if (por.guantes) pon('guantes', 'escudo_' + escudo(por.guantes));
    return l;
  }
  function escudo(p) { return DIBUJO[p.s] || ESCUDO[p.s] ? p.s : p.r || 'comun'; }
  function img(src, alt) { return '<img class="ico-obj" src="' + src + '" alt="' + alt + '" draggable="false">'; }
  function icono(p) {
    if (!activa() || !p) return '';
    if (DIBUJO[p.s] && p.t !== 'amuleto') return img(R + 'i_' + (p.t === 'guantes' ? 'escudo' : p.t) + '_' + p.s + V, p.t === 'guantes' ? '🛡️' : '');
    return p.t === 'guantes' ? img('iconos/ui/q_escudo_' + escudo(p) + '.webp', '🛡️') : '';
  }
  if (activa() && typeof TEXTOS !== 'undefined') { TEXTOS.es.eq_guantes = 'Escudo'; TEXTOS.en.eq_guantes = 'Shield'; }
  window.TkArmeria = { activa: activa, capas: capas, icono: icono, juegos: Object.keys(DIBUJO), cara: function (s) { return R + 't_' + s + V; } };
})();
