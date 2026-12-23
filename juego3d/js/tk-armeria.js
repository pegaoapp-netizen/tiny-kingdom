/* Brother Kingdom · ARMERÍA (v14.96, dueño): caballero nuevo pintado por piezas y ESCUDO en lugar de guantes.
 * Interruptor: TK_SRV.activo('armeria') (en el servidor de pruebas ya está encendido). Apagado, todo sigue como antes.
 * - La ranura «guantes» se queda igual por dentro (mismas piezas, nivel, calidad y poder): solo cambia su nombre y su dibujo a escudo.
 * - Dibujos en iconos/armeria/ (560×999, todos con el mismo lienzo): pechera_S, botas_S, escudo_S, cabeza_B (sin casco), casco_S_B, arma_S_B y
 *   puno_S_B (la mano por delante del mango). S = juego de la pieza, B = juego de la pechera que lleva («m» = sin pechera).
 * - capa_S (685×999, más ancha por la izquierda): la capa de tela que trae cada pechera. Se coloca en css/tk-armeria.css para que cuadre con las demás.
 * - Las piezas sin juego (hierro, plata, solar y mítica) se dibujan por su calidad. Las de un juego que aún no tiene dibujo, también.
 * - Para añadir una armadura nueva: pon sus dibujos y añádela a DIBUJO con el cuerpo al que se parece (luna, sol o dragon). */
(function () {
  'use strict';
  var R = 'iconos/armeria/', V = '.webp?v=1498';
  /* juego (o calidad) → cuerpo B que usa al llevar su pechera */
  var DIBUJO = { luna: 'luna', sol: 'sol', ancla: 'sol', dragon: 'dragon', noel: 'sol', nieve: 'luna', mitico: 'luna', legendario: 'luna', raro: 'luna', comun: 'luna' };
  var ORDEN = ['luna', 'sol', 'ancla', 'dragon', 'noel', 'nieve', 'mitico', 'legendario', 'raro', 'comun'];
  function activa() { try { return !!(window.TK_SRV && TK_SRV.activo('armeria') && TK_SRV.activo('cabCapas') && TK_SRV.activo('cabManiqui')); } catch (e) { return false; } }
  function clave(p) { return DIBUJO[p.s] ? p.s : DIBUJO[p.r] ? p.r : 'comun'; }
  function capas(piezas) {
    var por = {}; piezas.forEach(function (p) { por[p.t] = p; });
    var pe = por.pechera ? clave(por.pechera) : 'm', gb = DIBUJO[pe] || 'm', l = [];
    function pon(t, f) { l.push({ t: t, f: R + f + V }); }
    if (por.pechera) pon('pechera', 'capa_' + pe); /* la capa va detrás de todo y sale con su pechera: no es otra pieza ni da poder */
    if (por.botas) pon('botas', 'botas_' + clave(por.botas)); else pon('maniqui', 'botas_m');
    pon(por.pechera ? 'pechera' : 'maniqui', 'pechera_' + pe);
    if (por.casco) pon('casco', 'casco_' + clave(por.casco) + '_' + gb); else pon('maniqui', 'cabeza_' + gb);
    if (por.arma) { var a = clave(por.arma); pon('arma', 'arma_' + a + '_' + gb); pon(por.pechera ? 'pechera' : 'maniqui', 'puno_' + DIBUJO[a] + '_' + pe); }
    if (por.guantes) pon('guantes', 'escudo_' + clave(por.guantes));
    return l;
  }
  function img(src, alt) { return '<img class="ico-obj" src="' + src + '" alt="' + alt + '" draggable="false">'; }
  function icono(p) {
    if (!activa() || !p || p.t === 'amuleto' || !/^(arma|casco|pechera|guantes|botas)$/.test(p.t)) return '';
    return img(R + 'i_' + (p.t === 'guantes' ? 'escudo' : p.t) + '_' + clave(p) + V, p.t === 'guantes' ? '🛡️' : '');
  }
  if (activa() && typeof TEXTOS !== 'undefined') { TEXTOS.es.eq_guantes = 'Escudo'; TEXTOS.en.eq_guantes = 'Shield'; }
  window.TkArmeria = { activa: activa, capas: capas, icono: icono, juegos: ORDEN, clave: clave, cara: function (s) { return R + 't_' + s + V; } };
})();
