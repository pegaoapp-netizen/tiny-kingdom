/* v12.72 (dueño: «un botón en la cuenta de dueño para sacar torneos — liquidación de tropas, entrenamiento, alianza —
   que yo lo pueda seleccionar el día que yo quiera sacarlo, para tener la gente contenta»).
   TORNEOS QUE SACA EL DUEÑO:
   - Panel del dueño (Menú ▲ › 🏆 Sacar torneo): tipo, día y hora de inicio, cuántos días dura; cancelar antes de que empiece.
   - La lista vive en la nube en config/eventos del servidor (reino) en el que está el dueño. Solo el dueño la escribe (firestore.rules).
   - Cada jugador lo ve en Clasificación › Torneos (tarjeta con su reloj) y le llega un correo cuando sale.
   - Puntos: Liquidación los suma SOLO el juez de batallas (servidor); Entrenamiento y Alianza los apunta el servidor (guardián),
     que recorta lo imposible. Premios al terminar, una sola vez, con el puesto que dice el servidor. NUNCA gemas.
   Usa el puente window.__tkEv de juego.js. */
(function () {
  function J() { return window.__tkEv; }
  function L(es, en) { return J() ? J().L(es, en) : es; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return J() ? J().num(Math.round(n || 0)) : String(Math.round(n || 0)); }
  var DIA = 86400000, ID = /^ev(liq|ent|ali|for|cof|rul|aza)[0-9]{8}$/;
  var TIPOS = {
    liq: { ico: '⚔️', es: 'Torneo de Liquidación', en: 'Kill Tournament', c1: '#7a2a2a', c2: '#3a0e0e',
      des: ['Gana quien más tropas enemigas derrote, atacando o defendiendo. Lo cuenta el juez de batallas.', 'Whoever defeats the most enemy troops, attacking or defending, wins. The battle judge counts it.'], unidad: ['de liquidación', 'kill points'] },
    ent: { ico: '🛡️', es: 'Torneo de Entrenamiento', en: 'Training Tournament', c1: '#2f7a3a', c2: '#123d1a',
      des: ['Gana quien más poder de tropas entrene mientras dure. Cada tropa suma su poder (las más fuertes suman más). Acelerar no suma aquí.', 'Whoever trains the most troop power while it lasts wins. Each troop adds its power (stronger troops add more). Speed-ups do not score here.'], unidad: ['de poder', 'power'] },
    /* v15.11 (dueño: «esa fortaleza que sirva para sacar un torneo individual y que ganen premios»): solo cuenta lo que mates en la Fortaleza; lo suma el servidor */
    for: { ico: '🏰', es: 'Torneo de la Fortaleza', en: 'Fortress Tournament', c1: '#8a3a1a', c2: '#3a1206',
      des: ['Gana quien más tropas derrote en la Fortaleza del Torneo. Cada uno por su cuenta. Búscala en el Mundo y atácala las veces que quieras.', 'Whoever defeats the most troops at the Tournament Fortress wins. Everyone for themselves. Find it on the World map and attack as often as you like.'], unidad: ['puntos', 'points'] },
    /* v12.75 (dueño: «un torneo de si compras … tres cofres … se les da uno … mientras más compren más ganarán»): oferta 3 + 1 del Cofre de fichas grande */
    cof: { ico: '🧰', es: 'Oferta 3 + 1 de cofres', en: '3 + 1 chest deal', c1: '#6a3a8a', c2: '#2c1240', sinTabla: true,
      des: ['Por cada 3 Cofres de fichas grandes que compres, te regalamos 1 al terminar la oferta (cada uno trae de 40 a 500 fichas de Azar y 15 de Ruleta). ¡Cuantos más compres, más ganas!', 'For every 3 Large token chests you buy, you get 1 free when the deal ends (each has 40 to 500 Lucky tokens and 15 Wheel tokens). The more you buy, the more you win!'], unidad: ['cofres', 'chests'] },
    /* v13.07 (dueño: «un botón para la ruleta y uno para el azar y que yo escoja igual los premios y el tiempo»): el dueño abre la Ruleta y el Azar Premium cuando quiera */
    rul: { ico: '🎡', es: 'Ruleta', en: 'Wheel', c1: '#8a6a1a', c2: '#3d2a08', sinTabla: true, juego: 'ruleta',
      des: ['¡La Ruleta está abierta! Gira y gana cofres, aceleradores y llaves del Galeón.', 'The Wheel is open! Spin to win chests, speed-ups and Galleon keys.'], unidad: ['tiradas', 'spins'] },
    aza: { ico: '🎲', es: 'Azar Premium', en: 'Premium Lucky', c1: '#5a2a7a', c2: '#220e33', sinTabla: true, juego: 'premium',
      des: ['¡El Azar Premium está abierto! Abre cofres con tus fichas de Azar y gana premios mejores.', 'Premium Lucky is open! Open chests with your Lucky tokens and win better prizes.'], unidad: ['cofres', 'chests'] },
    ali: { ico: '🤝', es: 'Torneo de Alianza', en: 'Alliance Tournament', c1: '#2a5a7a', c2: '#0e2a3a',
      des: ['Gana la alianza que más puntos sume entre todos sus miembros: entrenar (el poder de cada tropa: las más fuertes suman más), acelerar (5 cada vez), construir (25 por obra) y atacar (120 por ataque).', 'The alliance whose members score the most wins: train (each troop adds its power: stronger troops add more), speed up (5 each time), build (25 per build) and attack (120 per attack).'], unidad: ['puntos', 'points'] }
  };
  /* v13.80 (dueño: «en alianza que me deje escoger si es de entrenamiento, de liquidación o de lo que sea»): qué suma en el Torneo de Alianza */
  var MODOS_AL = { '': ['📋', 'De todo', 'Everything'], ent: ['🛡️', 'Entrenamiento', 'Training'], liq: ['⚔️', 'Liquidación', 'Liquidation'] };
  var DES_AL = { ent: ['Gana la alianza que más poder entrene entre todos sus miembros (como el Torneo de Entrenamiento).', 'The alliance whose members train the most power wins (like the Training Tournament).'],
    liq: ['Gana la alianza que más tropas enemigas mate entre todos sus miembros atacando (como la Liquidación).', 'The alliance whose members kill the most enemy troops in attacks wins (like Liquidation).'] };
  function modoDe(e) { return e && e.tipo === 'ali' && MODOS_AL[e.modo] && e.modo ? e.modo : ''; }
  /* v15.04 (dueño: «quiero que sea por poder entrenado, no por tropa»): en Alianza «De todo», entrenar suma el PODER de las tropas.
     Los torneos que ya habían empezado antes terminan con su regla (2 por tropa) para no mezclar puntos. La misma fecha está en nube/functions/seguridad/eventos.js */
  var ALI_PODER_DESDE = 1798135200000;
  var DES_AL_VIEJA = ['Gana la alianza que más puntos sume entre todos sus miembros: entrenar (2 por tropa), acelerar (5 cada vez), construir (25 por obra) y atacar (120 por ataque).', 'The alliance whose members score the most wins: train (2 per troop), speed up (5 each time), build (25 per build) and attack (120 per attack).'];
  function aliPorPoder(e) { return !(+e.ini < ALI_PODER_DESDE); }
  function desDe(e) { var d = DES_AL[modoDe(e)] || (e.tipo === 'ali' && !aliPorPoder(e) ? DES_AL_VIEJA : TIPOS[e.tipo].des); return L(d[0], d[1]); }
  /* ¿estos puntos (de tipo ali = todo, ent = entrenamiento) van a este torneo? */
  function cuentaEn(e, tipo) { var m = modoDe(e); if (e.tipo === 'ali') return m === '' ? tipo === 'ali' : m === tipo; return e.tipo === tipo; }
  /* premios por el puesto de tu ALIANZA (cada miembro que sumó). El oro y los relojes son los mismos que PREMIO_ORO.Ali de nube/functions/seguridad/guardian.js */
  var PREMIOS_AL = [
    { hasta: 1, oro: 150000, objs: { oro_500k: 5, comida_500k: 5, acel_1h: 10, acel_8h: 2 }, botellas: 30, reliquia: 1200 },
    { hasta: 2, oro: 100000, objs: { oro_500k: 4, comida_500k: 4, acel_1h: 8, acel_8h: 1 }, botellas: 22, reliquia: 800 },
    { hasta: 3, oro: 80000, objs: { oro_500k: 3, comida_500k: 3, acel_1h: 6, acel_8h: 1 }, botellas: 18, reliquia: 600 },
    { hasta: 5, oro: 50000, objs: { oro_500k: 2, acel_1h: 4 }, botellas: 12, reliquia: 300 },
    { hasta: 10, oro: 30000, objs: { oro_500k: 1, acel_1h: 3 }, botellas: 8, reliquia: 150 },
    { hasta: 1e9, oro: 3000, objs: { acel_15m: 2 }, botellas: 3, reliquia: 50 }
  ];
  function tabla(tipo) { return tipo === 'ali' ? PREMIOS_AL : J().premiosTX; }
  /* v12.73 (dueño: «que yo escoja … lo que van a ganar»): tamaño de los premios (×1, ×2, ×3, ×5) y un premio especial para el 1.º. Nunca gemas. */
  var MULTS = [1, 2, 3, 5];
  var EXTRAS = { '': ['Ninguno', 'None', '—'], heroe: ['Fragmentos de héroe ×30', 'Hero fragments ×30', '🧩'], mitico: ['Fragmentos de héroe ×30', 'Hero fragments ×30', '🧩', '', 1], /* v13.99: «mitico» es la clave vieja, ver SIN_HEROE */ caballero: ['Caballero listo', 'Ready knight', '🏇', '', 1], villa: ['Escritura de villa (su próxima)', 'Village deed (their next one)', '📜', '', 1], /* v13.93: ya no salen como botón (v13.95), pero los torneos ya sacados siguen valiendo */ piezas: ['3 piezas de armadura mítica', '3 mythic armor pieces', '🛡️'], acel24: ['10 aceleradores de 24 h', '10 × 24 h speed-ups', '⏩'], cofres: ['5 cofres de fichas grandes', '5 big token chests', '🎁'] };
  /* v13.77 (dueño: «todo lo nuevo tiene que ir a la cuenta del dueño para sacarlo en torneos»): los objetos marcados premio: true en OBJETOS salen solos aquí (5 unidades) */
  Object.keys(window.OBJETOS || {}).forEach(function (k) { var o = OBJETOS[k]; if (!o || !o.premio) return; var n = (window.NOMBRES || {})[k] || { es: k, en: k }; EXTRAS['o_' + k] = [n.es + ' ×5', n.en + ' ×5', o.icono || '🎁']; });
  /* v13.11 (dueño): el 1.º puede ganar el retrato de un héroe famoso para su foto de perfil (js/tk-retratos.js) */
  (window.RETRATOS_FAMOSOS || []).forEach(function (id) { var n = (window.NOMBRES_HEROES || {})[id] || { es: id, en: id }; var im = window.RETRATOS_IMG && RETRATOS_IMG['h_' + id]; EXTRAS['ret_' + id] = ['Retrato de ' + n.es, n.en + ' portrait', '🖼️', im ? '<img class="tkev-ret" src="iconos/ui/' + im + '.webp" alt="" draggable="false">' : '']; }); /* v13.14: el botón lleva la cara del héroe */
  /* v13.93 (dueño: «agrégame los caballeros … y una villa para ponerla en torneo»): un caballero listo (nivel más alto de su Salón) y la escritura de su próxima villa */
  /* v13.95 (dueño: «que me deje escoger qué caballero … y qué villa, la 2, la 3, la 4 o la 5»): un botón por cada caballero (su cara) y por cada escritura de villa.
     Van justo después del Héroe mítico: se rearma EXTRAS con ellos en ese sitio. */
  (function () { var FIG = { k_1: ['a caballo', 'on horseback'], k_2: ['a caballo', 'on horseback'], k_3: ['guardián', 'guardian'], k_4: ['espadachín', 'swordsman'], k_5: ['guardián', 'guardian'], k_6: ['espadachín', 'swordsman'], k_7: ['espadachín', 'swordsman'] }, nuevo = {}, ORD = ['1.ª', '2.ª', '3.ª', '4.ª', '5.ª'], ORDEN = ['1st', '2nd', '3rd', '4th', '5th'];
    Object.keys(EXTRAS).forEach(function (k) { nuevo[k] = EXTRAS[k]; if (k !== 'heroe') return;
      Object.keys(FIG).forEach(function (r, i) { nuevo['cab_' + r] = ['Caballero ' + (i + 1) + ' · ' + FIG[r][0], 'Knight ' + (i + 1) + ' · ' + FIG[r][1], '🏇', '<img class="tkev-ret" src="iconos/ui/' + r + '.webp" alt="" draggable="false">']; });
      [2, 3, 4, 5].forEach(function (n) { if (window.OBJETOS && !OBJETOS['escritura_v' + n]) return; nuevo['villa_' + n] = ['Escritura de la ' + ORD[n - 1] + ' villa', ORDEN[n - 1] + ' village deed', '📜', '<img class="tkev-ret" src="iconos/ui/v_villa' + n + '.webp" alt="" draggable="false">']; }); });
    Object.keys(EXTRAS).forEach(function (k) { delete EXTRAS[k]; }); Object.keys(nuevo).forEach(function (k) { EXTRAS[k] = nuevo[k]; }); })();
  var GEMAS = [0, 100, 300, 500, 1000, 2000], GEMAS_PARTE = [1, 0.6, 0.4];
  function gemasDe(e) { return e && GEMAS.indexOf(+e.gemas) >= 0 ? +e.gemas : 0; }
  function multDe(e) { return e && MULTS.indexOf(+e.mult) >= 0 ? +e.mult : 1; }
  /* v13.79 (dueño: «que me deje escoger varios premios, y para los tres primeros»): extra = '3|a,b,c' (3| = para el 1.º, 2.º y 3.º; sin él, solo el 1.º).
     Lo viejo ('acel24', 'ret_x'…) sigue valiendo igual. */
  /* v13.99 (dueño: «quítame los héroes de todos los torneos; que salgan solo cuando yo los ponga»): los torneos que ya estaban sacados y no habían
     terminado pierden el héroe (clave vieja «mitico»); los terminados antes lo conservan. Desde ahora la clave es «heroe» y sale solo si el dueño la marca. */
  var SIN_HEROE = 1797032773430;
  /* v14.01 (dueño: «ponme ahí de 500k para arriba recursos y lo que yo quiera poner en el torneo»): recursos como premio especial.
     Clave «r_oro_20» = 20 cofres de 500.000 de oro (10 millones). Van en cofres al inventario y no cuentan en el límite de 8 premios.
     Tope: 100 cofres (50 M) de cada uno, para que el guardián del servidor no los recorte al abrirlos (300 M de golpe). */
  var RECS = { oro: ['Oro', 'Gold', '🪙', 'r_oro'], comida: ['Comida', 'Food', '🌾', 'r_comida'], madera: ['Madera', 'Wood', '🪵', 'r_madera'], piedra: ['Piedra', 'Stone', '🪨', 'r_piedra'] };
  var CANT_REC = [1, 2, 4, 6, 10, 20, 40, 60, 100], MAX_REC = 100;
  function recDe(k) { var m = /^r_(oro|comida|madera|piedra)_([1-9][0-9]{0,2})$/.exec(k); return m && +m[2] <= MAX_REC ? { r: m[1], n: +m[2] } : null; }
  function txtRec(n) { return n === 1 ? '500k' : String(n / 2).replace('.', L(',', '.')) + ' M'; }
  function infoEx(k) { var mt = matDe(k); if (mt) { var nm = nomObj(mt.k); return [nm[0] + ' ×' + mt.n, nm[1] + ' ×' + mt.n, icoObj(mt.k)]; } var c = recDe(k); if (!c) return EXTRAS[k]; var t = RECS[c.r]; return [txtRec(c.n) + ' de ' + t[0].toLowerCase(), txtRec(c.n) + ' ' + t[1].toLowerCase(), t[2]]; }
  function recsDe(e) { var o = {}; extrasDe(e).l.forEach(function (k) { var c = recDe(k); if (c) o[c.r] = c.n; }); return o; }
  function ponerRec(cual, n) { /* cual: 'oro'… o 'todos' */
    var ex = extrasDe(form), q = cual === 'todos' ? Object.keys(RECS) : [cual]; n = Math.max(0, Math.min(MAX_REC, Math.round(n) || 0));
    ex.l = ex.l.filter(function (k) { var c = recDe(k); return !c || q.indexOf(c.r) < 0; }); if (n) q.forEach(function (r) { ex.l.push('r_' + r + '_' + n); });
    form.extra = (ex.hasta === 3 ? '3|' : '') + ex.l.join(',');
  }
  function seccionRecursos() {
    var t = recsDe(form), sel = form.rec || 'todos', ks = Object.keys(RECS), v = sel === 'todos' ? (ks.every(function (r) { return t[r] === t.oro; }) ? t.oro || 0 : -1) : t[sel] || 0;
    return '<small class="nota">💰 ' + L('Recursos para el ganador: toca uno y elige cuánto', 'Resources for the winner: tap one and pick how much') + '</small><div class="tkev-tipos tkev-recs">' +
      ks.concat('todos').map(function (r) { var c = RECS[r]; return '<button data-tkev="rec" data-r="' + r + '" class="' + (sel === r ? 'activo' : '') + '"><i>' + (c ? '<img src="iconos/ui/' + c[3] + '.webp" alt="" draggable="false">' : '💰') + '</i><span>' + (c ? L(c[0], c[1]) : L('Los 4', 'All 4')) + '</span>' + (c ? '<b>' + (t[r] ? txtRec(t[r]) : '—') + '</b>' : '') + '</button>'; }).join('') + '</div>' +
      '<small class="nota">' + (sel === 'todos' ? L('¿Cuánto de cada uno?', 'How much of each?') : L('¿Cuánto? ', 'How much? ') + L(RECS[sel][0], RECS[sel][1])) + '</small><div class="tkev-tipos tkev-dias tkev-cant">' +
      [0].concat(CANT_REC).map(function (n) { return '<button data-tkev="rec-n" data-n="' + n + '" class="' + (v === n ? 'activo' : '') + '">' + (n ? txtRec(n) : L('Nada', 'None')) + '</button>'; }).join('') + '</div>' +
      '<div class="tkev-fila"><input id="tkev-rec" type="text" inputmode="decimal" autocomplete="off" placeholder="' + L('Otra: millones (máx. 50)', 'Other: millions (max 50)') + '"><button data-tkev="rec-otra">' + L('Poner', 'Set') + '</button></div>';
  }
  /* v14.07 (dueño: «agregar cristales al torneo para subir el castillo … y así todo lo que no se vende en la tienda, porque de alguna forma lo tienen que conseguir»):
     MATERIALES con la cantidad que elija el dueño. Clave «m_cristal_encantado_50» = 50 cristales encantados. Van aparte del límite de 8 premios.
     La lista se arma sola: todo lo que piden los edificios y todo lo que NO está en la TIENDA (un objeto nuevo sale en «Otros»).
     Fuera: retratos y premio: true (ya tienen botón), tropas y recursos guardados.
     v14.09: + aceleradores de obras (obra_*), con tope de 50: el guardián del servidor da por buenos 60 relojes por hora (objHora, hasta 6 h juntas). */
  var GRUPOS_MAT = { edi: ['🏰', 'Castillo y edificios', 'Castle and buildings'], arm: ['🛡️', 'Armadura', 'Armor'], tro: ['🎖️', 'Tropas especiales', 'Special troops'], fra: ['🧩', 'Fragmentos de héroe', 'Hero fragments'], her: ['🦸', 'Héroes', 'Heroes'], cab: ['🏇', 'Caballeros', 'Knights'], emb: ['🌟', 'Emblemas', 'Emblems'], sel: ['🌠', 'Sellos', 'Seals'], otr: ['🎁', 'Cofres y otros', 'Chests and more'] };
  var CANT_MAT = [1, 2, 5, 10, 20, 50, 100, 200, 500], MAX_MAT = 5000, TOPE_MAT = 20;
  var MATS = (function () {
    var g = {}, v = {}, O = window.OBJETOS || {}, T = {}; Object.keys(GRUPOS_MAT).forEach(function (k) { g[k] = []; }); (window.TIENDA || []).forEach(function (x) { T[x.id] = 1; });
    function pon(q, k) { if (O[k] && !v[k]) { v[k] = q; g[q].push(k); } }
    ['cristal_mistico', 'cristal_encantado', 'cristal_arcano', 'caracola', 'flor_coral', 'estrella_mar', 'caracola_real', 'perla_rey', 'corona_coral', 'elevacion_sol', 'estrella_rey', 'piedra_astral', 'ambar_celeste', 'corazon_estrella'].forEach(function (k) { pon('edi', k); });
    [window.ESPECIAL_CASTILLO, window.ESPECIAL_EDIFICIO].forEach(function (e) { Object.keys(e || {}).forEach(function (n) { pon('edi', e[n]); }); });
    Object.keys(O).forEach(function (k) { if (T[k] || O[k].premio || /^(ret_|tr_|res_)/.test(k)) return;
      pon(/^(polvo_forja|carmot|piedra_templado)$/.test(k) ? 'arm' : /^(frag_reliquia$|insig_)/.test(k) ? 'tro' : O[k].guia || O[k].expH ? 'her' : /^emb_/.test(k) ? 'emb' : /^sello_/.test(k) ? 'sel' : O[k].cab ? 'cab' : 'otr', k); });
    /* v14.10 (dueño: «revisa si hay fragmentos de esto en los torneos; si no, pónmelos para sacarlos»): fragmentos de cada héroe, clave «m_fh_luna_50» */
    (window.HEROES || []).forEach(function (h) { v['fh_' + h.id] = 'fra'; if (typeof HEROES_ABIERTOS === 'undefined' || HEROES_ABIERTOS.indexOf(h.id) >= 0) g.fra.push('fh_' + h.id); }); /* v15.13: solo los héroes que ya salieron (de los demás el jugador no recibe nada) */
    return { g: g, de: v };
  })();
  function topeMat(k) { return /^obra_/.test(k) ? 50 : MAX_MAT; }
  function matDe(k) { var m = /^m_([a-z0-9_]+)_([1-9][0-9]{0,3})$/.exec(k); return m && MATS.de[m[1]] && +m[2] <= topeMat(m[1]) ? { k: m[1], n: +m[2] } : null; }
  function aparte(k) { return recDe(k) || matDe(k); } /* no cuentan en el límite de 8 premios especiales */
  function icoObj(k) { return /^fh_/.test(k) ? '🧩' : OBJETOS[k].icono || '🎁'; }
  function carObj(k) { var im = /^fh_/.test(k) && window.RETRATOS_IMG && RETRATOS_IMG['h_' + k.slice(3)]; return im ? '<img class="tkev-ret" src="iconos/ui/' + im + '.webp" alt="" draggable="false">' : icoObj(k); }
  function desObj(k) {
    if (/^fh_/.test(k)) { var h = (window.NOMBRES_HEROES || {})[k.slice(3)] || { es: '?', en: '?' }, q = J().medallasPara(k.slice(3)); return L('Sirven para elevar a ' + h.es + ' (subirle estrellas) y mejorar sus habilidades. Quien no lo tiene los junta: con ' + q + ' se desbloquea.', 'Used to raise ' + h.en + ' (more stars) and improve its skills. Players without it collect them: ' + q + ' unlock it.'); }
    var d = (window.NOMBRES || {})[k]; return d && d.des_es ? L(d.des_es, d.des_en || d.des_es) : '';
  }
  function nomObj(k) { if (/^fh_/.test(k)) { var h = (window.NOMBRES_HEROES || {})[k.slice(3)] || { es: k, en: k }; return ['Fragmentos de ' + h.es, 'Fragments of ' + h.en]; } var n = (window.NOMBRES || {})[k] || { es: k, en: k }; return [n.es, n.en]; }
  function matsDe(e) { var o = {}; extrasDe(e).l.forEach(function (k) { var c = matDe(k); if (c) o[c.k] = c.n; }); return o; }
  function ponerMat(k, n) {
    var ex = extrasDe(form), t = matsDe(form); n = Math.max(0, Math.min(topeMat(k), Math.round(n) || 0));
    if (n && !t[k] && Object.keys(t).length >= TOPE_MAT) { J().consejo(L('Ya hay 20 materiales en este torneo. Quita uno primero.', 'There are already 20 materials in this tournament. Remove one first.')); return; }
    ex.l = ex.l.filter(function (q) { var c = matDe(q); return !c || c.k !== k; }); if (n && MATS.de[k]) ex.l.push('m_' + k + '_' + n);
    form.extra = (ex.hasta === 3 ? '3|' : '') + ex.l.join(',');
  }
  function repintarMat() { var c = document.querySelector('#tkev-dueno .tkev-mats'), y = c ? c.scrollTop : 0; pintarDueno(); c = document.querySelector('#tkev-dueno .tkev-mats'); if (c) c.scrollTop = y; } /* la lista se queda donde estaba */
  function seccionMateriales() {
    var t = matsDe(form), g = GRUPOS_MAT[form.matG] ? form.matG : 'edi', sel = MATS.de[form.mat] === g ? form.mat : '', v = sel ? t[sel] || 0 : 0, d = sel && desObj(sel);
    return '<small class="nota">💠 ' + L('Cristales, materiales y todo lo que no se vende: toca uno y elige cuántos', 'Crystals, materials and everything not sold in the shop: tap one and pick how many') + '</small><div class="tkev-tipos tkev-dias tkev-gmat">' +
      Object.keys(GRUPOS_MAT).filter(function (q) { return MATS.g[q].length; }).map(function (q) { var c = GRUPOS_MAT[q], n = MATS.g[q].filter(function (k) { return t[k]; }).length; return '<button data-tkev="mat-g" data-g="' + q + '" class="' + (g === q ? 'activo' : '') + '">' + c[0] + ' ' + L(c[1], c[2]) + (n ? ' (' + n + ')' : '') + '</button>'; }).join('') + '</div><div class="tkev-tipos tkev-mats">' +
      MATS.g[g].map(function (k) { var n = nomObj(k); return '<button data-tkev="mat" data-k="' + k + '" class="' + (t[k] ? 'activo' : '') + (sel === k ? ' eleg' : '') + '"><i>' + carObj(k) + '</i><span>' + esc(L(n[0], n[1])) + '</span><b>' + (t[k] ? '×' + num(t[k]) : J().lanzado(k) ? '—' : '🔒') + '</b></button>'; }).join('') + '</div>' +
      (sel ? '<small class="nota"><b>' + esc(L(nomObj(sel)[0], nomObj(sel)[1])) + '</b>' + (d ? ' · ' + esc(d) : '') + (J().lanzado(sel) ? '' : '<br>🔒 ' + (/^cofre_/.test(sel) ? L('Todavía no lo has lanzado en el juego. Si lo pones, el ganador lo guarda cerrado hasta que salga.', 'You have not launched it in the game yet. If you add it, the winner keeps it closed until it comes out.') : L('Todavía no lo has lanzado en el juego. Si lo pones, el ganador lo recibe antes que nadie.', 'You have not launched it in the game yet. If you add it, the winner gets it before anyone else.'))) + '</small><div class="tkev-tipos tkev-dias tkev-cant">' +
        [0].concat(CANT_MAT.filter(function (n) { return n <= topeMat(sel); })).map(function (n) { return '<button data-tkev="mat-n" data-n="' + n + '" class="' + (v === n ? 'activo' : '') + '">' + (n ? '×' + n : L('Nada', 'None')) + '</button>'; }).join('') + '</div>' +
        '<div class="tkev-fila"><input id="tkev-mat" type="text" inputmode="numeric" autocomplete="off" placeholder="' + L('Otra cantidad (máx. ', 'Other amount (max ') + topeMat(sel) + ')' + '"><button data-tkev="mat-otra">' + L('Poner', 'Set') + '</button></div>' : '');
  }
  function extrasDe(e) { var t = String((e && e.extra) || ''), h = /^3\|/.test(t) ? 3 : 1, sp = 0; return { hasta: h, l: t.replace(/^3\|/, '').split(',').filter(function (k, i, a) { return k && (EXTRAS[k] || aparte(k)) && a.indexOf(k) === i && !(k === 'mitico' && !(e.fin <= SIN_HEROE)); }).filter(function (k) { return aparte(k) || ++sp <= 8; }) }; }
  function extraDe(e) { return extrasDe(e).l.join(','); }
  function txtExtras(e) { var x = extrasDe(e); return x.l.map(function (k) { return String(infoEx(k)[2]).replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '$1'); /* v15.10: este texto va escapado, el dibujo salía como código */ }).join('') + ' ' + x.l.map(function (k) { var i = infoEx(k); return L(i[0], i[1]); }).join(' + ') + (x.hasta === 3 ? L(' al 1.º, 2.º y 3.º', ' for 1st, 2nd and 3rd') : L(' al 1.º', ' for 1st')); }
  function ajustar(p, e, primero) {
    var m = multDe(e), x = extraDe(e), q = JSON.parse(JSON.stringify(p)); delete q.gemas;
    var g = gemasDe(e); if (g && p.hasta <= 3) q.gemas = Math.round(g * GEMAS_PARTE[p.hasta - 1]); /* v12.75 (dueño: «si quiero sacar algún día gemas … yo tener la opción»): solo el podio */
    if (m > 1) { ['oro', 'botellas', 'reliquia', 'insignias', 'templado'].forEach(function (k) { if (q[k]) q[k] = q[k] * m; }); Object.keys(q.objs || {}).forEach(function (k) { q.objs[k] = q.objs[k] * m; }); }
    var ex = extrasDe(e); if (p.hasta <= ex.hasta) ex.l.forEach(function (x) { q.objs = q.objs || {}; var rc = recDe(x); if (rc) { q.objs[rc.r + '_500k'] = (q.objs[rc.r + '_500k'] || 0) + rc.n; return; } /* v14.01 */
      var mt = matDe(x); if (mt && /^fh_/.test(mt.k)) { q.frags = q.frags || {}; q.frags[mt.k.slice(3)] = mt.n; return; } /* v14.10 */ if (mt) { q.objs[mt.k] = (q.objs[mt.k] || 0) + mt.n; return; } /* v14.07: la cantidad exacta que puso el dueño (no se multiplica) */
      if (x === 'mitico' || x === 'heroe') q.mitico = true; else if (x === 'piezas') q.piezas = (q.piezas || 0) + 3;
      else if (x === 'caballero') q.caballero = (q.caballero || 0) + 1; else if (x === 'villa') q.villa = 1; /* v13.93 */
      else if (/^cab_k_\d$/.test(x)) { q.cabsR = (q.cabsR || []).concat([x.slice(4)]); } /* v13.95: el caballero que eligió el dueño */
      else if (/^villa_[2-5]$/.test(x)) q.objs['escritura_v' + x.slice(6)] = (q.objs['escritura_v' + x.slice(6)] || 0) + 1; /* v13.95: la escritura de esa villa */
      else if (x === 'acel24') q.objs.acel_24h = (q.objs.acel_24h || 0) + 10; else if (x === 'cofres') q.objs.cofre_fichas3 = (q.objs.cofre_fichas3 || 0) + 5;
      else if (x.indexOf('ret_') === 0 && window.OBJETOS && OBJETOS[x]) q.objs[x] = 1; /* v13.11: retrato (no se multiplica) */
      else if (x.indexOf('o_') === 0 && window.OBJETOS && OBJETOS[x.slice(2)]) q.objs[x.slice(2)] = (q.objs[x.slice(2)] || 0) + 5; /* v13.77 */ });
    return q;
  }
  function tablaDe(e) { return tabla(e.tipo).map(function (p, i) { return ajustar(p, e, i === 0); }); }
  function premio(tipo, pos, e) { var t = tabla(tipo), i = 0; while (i < t.length - 1 && pos > t[i].hasta) i++; return ajustar(t[i], e, i === 0); }
  function txtPremios(e) { if (e.tipo === 'cof') return '🧰 3 + 1'; if (TIPOS[e.tipo].juego) return '🎁 ' + L('Premios ×', 'Prizes ×') + multDe(e); var m = multDe(e), x = extraDe(e), g = gemasDe(e); return '🎁 ' + L('Premios ×', 'Prizes ×') + m + (g ? ' · 💎 ' + g + L(' al 1.º', ' for 1st') : '') + (x ? ' · ' + txtExtras(e) : ''); }
  function nombre(e) { var c = TIPOS[e.tipo], m = modoDe(e); return L(c.es, c.en) + (m ? ' · ' + L(MODOS_AL[m][1], MODOS_AL[m][2]) : ''); }

  // ---------- la lista de la nube ----------
  var evs = [], leido = 0, cargando = null;
  function db() { try { return window.firebase && firebase.firestore ? firebase.firestore() : null; } catch (x) { return null; } }
  function uid() { var u = window.Cuentas && Cuentas.usuario && Cuentas.usuario(); return u ? u.uid : null; }
  function valido(e) { return !!e && ID.test(String(e.id)) && String(e.id).slice(2, 5) === e.tipo && +e.ini > 0 && +e.fin > +e.ini; }
  /* v14.00 (dueño: «le das a ver torneo y no sale, hay que darle varias veces»): la última lista se guarda en el teléfono y sale al instante;
     mientras tanto se pide la nueva a la nube. Si la nube falla se reintenta a los 10 s (antes: 5 minutos sin torneos). */
  function claveLista() { var id = ''; try { id = window.TK_SRV && TK_SRV.actual ? TK_SRV.actual() || '' : ''; } catch (x) {} return 'tk_evs_' + id; }
  function recordar() { try { localStorage.setItem(claveLista(), JSON.stringify(evs)); } catch (x) {} }
  function deMemoria() { if (listaLeida || evs.length) return; try { var l = JSON.parse(localStorage.getItem(claveLista()) || '[]'); if (Array.isArray(l)) evs = l.filter(valido); } catch (x) {} }
  function firma() { var t = Date.now(); return (listaLeida || grupo() ? 1 : 0) + JSON.stringify(evs.map(function (e) { return [e.id, estadoDe(e, t), e.fin, e.mult, e.gemas, e.extra]; })); }
  /* la lista de Torneos llama aquí al abrirse: si llega algo nuevo, se vuelve a dibujar sola */
  function refrescarLista(repintar) {
    if (!db() || !uid()) return; var antes = firma();
    cargar(Date.now() - leido > 30000).then(function () { if (firma() !== antes) repintar(); });
  }
  function buscando() { return !listaLeida && !!uid() && !!db(); }
  function cargar(forzar) {
    deMemoria();
    if (!db() || !uid()) return Promise.resolve(evs);
    if (cargando) return cargando;
    if (!forzar && Date.now() - leido < 300000) return Promise.resolve(evs);
    leido = Date.now();
    cargando = db().collection('config').doc('eventos').get().then(function (d) {
      cargando = null; evs = (d.exists && Array.isArray(d.data().lista) ? d.data().lista : []).filter(valido); listaLeida = true; recordar(); try { aplicarPendientes(); } catch (x) {} if (J() && J().dueno() && !tPub) tPub = setTimeout(function () { tPub = null; publicar(); }, 3000); /* v13.82 */ avisar(); programar(); return evs;
    }, function () { cargando = null; leido = Date.now() - 290000; return evs; });
    var esta = cargando; setTimeout(function () { if (cargando === esta) { cargando = null; leido = Date.now() - 290000; } }, 12000); /* v14.00: si la conexión se queda colgada, se vuelve a pedir */
    return cargando;
  }
  function estadoDe(e, t) { t = t || Date.now(); return t < e.ini ? 'prox' : t < e.fin ? 'ya' : 'fin'; }
  function datos() { var s = J().estado(); if (!s.evDueno || typeof s.evDueno !== 'object') s.evDueno = {}; return s.evDueno; }
  function mio(id) { var d = datos(); return d[id] || (d[id] = { p: 0 }); }
  function fecha(ms) { var d = new Date(ms); return d.toLocaleDateString(L('es', 'en'), { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* v15.12: coordenadas de la Fortaleza que el dueño puso al sacar el torneo (fx, fy) */
  function usaFort(e) { return e.tipo === 'for' || e.tipo === 'liq' || modoDe(e) === 'liq'; }
  function sitioDe(e) { var ab = estadoDe(e) === 'ya' && window.TkFortaleza && TkFortaleza.donde(), x = Math.floor(ab ? ab.x : +e.fx), y = Math.floor(ab ? ab.y : +e.fy); /* si está abierta, manda donde está de verdad (y sale en los torneos sacados antes) */ return usaFort(e) && x > 0 && x < 800 && y > 0 && y < 800 ? 'X ' + x + ' · Y ' + y : ''; }

  // ---------- aviso en el Buzón (una vez por torneo) ----------
  function avisar() {
    if (!J() || !J().listo()) return;
    var d = datos(), cambio = false, ahora = Date.now();
    evs.forEach(function (e) {
      if (estadoDe(e, ahora) === 'fin' || (e.auto && estadoDe(e, ahora) === 'prox') || mio(e.id).visto) return; /* v14.12: las repeticiones avisan cuando empiezan */
      mio(e.id).visto = 1; cambio = true; var c = TIPOS[e.tipo];
      J().correo('correo', c.ico + ' ' + L('¡Nuevo torneo! ', 'New tournament! ') + nombre(e), L('Torneos', 'Tournaments'),
        '<p><b>' + esc(nombre(e)) + '</b></p><p>' + esc(desDe(e)) + '</p>' + J().informe([[L('Empieza', 'Starts'), esc(fecha(e.ini))], [L('Termina', 'Ends'), esc(fecha(e.fin))]].concat(sitioDe(e) ? [['🏰 ' + L('Fortaleza', 'Fortress'), '<b>' + sitioDe(e) + '</b>']] : [])) +
        '<p>' + (c.juego ? L('Ábrelo desde Clasificación › Torneos o desde su botón en la pantalla.', 'Open it from Ranking › Tournaments or from its button on screen.') + (multDe(e) > 1 ? ' ' + L('¡Premios ×', 'Prizes ×') + multDe(e) + '!' : '') : L('Míralo en Clasificación › Torneos. ¡Premios para todos los que sumen!', 'See it in Ranking › Tournaments. Prizes for everyone who scores!')) + '</p>');
    });
    Object.keys(d).forEach(function (k) { if (!evs.some(function (e) { return e.id === k; }) && d[k].cob) delete d[k]; }); /* lo viejo se olvida */
    if (cambio) J().guardar();
  }

  // ---------- puntos (Entrenamiento y Alianza; Liquidación la suma el servidor) ----------
  var tPub = null, listaLeida = false, pendientes = [];
  function aplicarPendientes() { var l = pendientes; pendientes = []; var hay = false;
    l.forEach(function (x) { evs.forEach(function (e) { if (cuentaEn(e, x[0]) && e.ini <= x[2] && x[2] < e.fin) { mio(e.id).p = (mio(e.id).p || 0) + valeEn(e, x[1], x[3]); hay = true; } }); });
    if (hay && J()) { J().guardar(); if (!tPub) tPub = setTimeout(function () { tPub = null; publicar(); }, 5000); } }
  function valeEn(e, n, poder) { return e.tipo === 'ali' && poder != null && !modoDe(e) && aliPorPoder(e) ? poder : n; } /* v15.04 */
  function sumar(tipo, n, poder) {
    if (!(n > 0) || !J() || J().dueno()) return; var ahora = Date.now(), hay = false; /* v13.82 (dueño: «quítale los puntos a Brother Kingdom»): el dueño no compite en sus propios torneos */
    /* solo cuenta desde que el servidor te apuntó (así sus cuentas y las tuyas son las mismas y nadie sale como tramposo) */
    /* v13.01 (dueño: «la alianza que va en segundo puesto no le cuenta el entrenamiento»): antes solo contaba después de que el servidor
       te apuntara (el primer envío, hasta 1 min después de abrir) y lo hecho antes de leer la lista de torneos se perdía. Ahora todo cuenta:
       lo de antes de leer la lista espera aquí y el servidor sigue poniendo el tope (su ritmo desde que empezó el torneo). */
    if (!listaLeida) { pendientes.push([tipo, n, ahora, poder]); if (pendientes.length > 500) pendientes.shift(); return; }
    evs.forEach(function (e) { if (cuentaEn(e, tipo) && estadoDe(e, ahora) === 'ya') { mio(e.id).p = (mio(e.id).p || 0) + valeEn(e, n, poder); hay = true; } });
    if (hay && !tPub) tPub = setTimeout(function () { tPub = null; publicar(); }, 20000);
  }
  function publicar() {
    if (!uid() || !window.TkSeguridad || !TkSeguridad.puntos) return; var ahora = Date.now(), s = J().estado();
    evs.forEach(function (e) {
      if (e.tipo === 'liq' || e.tipo === 'for' || modoDe(e) === 'liq' || TIPOS[e.tipo].sinTabla || estadoDe(e, ahora) !== 'ya') return; /* v13.80: Alianza de Liquidación la suma el servidor */ var m = mio(e.id);
      if (J().dueno()) m.p = 0; /* v13.82: la cuenta del dueño publica 0 (borra lo que sumó antes) */
      if (m.reg && m.pub === Math.round(m.p || 0)) return;
      var p = Math.round(m.p || 0);
      TkSeguridad.puntos('torneos', e.id, { nombre: Cuentas.nombrePublico(), puntos: Math.min(1e15, p), alianza: s.alianza || null, actualizado: ahora })
        .then(function (r) { if (r === 'servidor') { m.reg = 1; m.pub = p; } }).catch(function () {});
    });
  }

  // ---------- premios al terminar ----------
  var revisando = {};
  function revisar() {
    if (!J() || !J().listo() || !uid() || !window.TkSeguridad || !TkSeguridad.puesto) return; var ahora = Date.now();
    evs.forEach(function (e) {
      var m = mio(e.id); if (m.cob || estadoDe(e, ahora) !== 'fin' || revisando[e.id] || ahora - e.fin > 10 * DIA) return;
      if (e.tipo === 'cof') { pagarCof(e, m); return; } /* v13.08: los cofres de regalo de la oferta 3 + 1 se dan al terminar */
      if (TIPOS[e.tipo].sinTabla || (e.tipo !== 'liq' && e.tipo !== 'for' && !(m.p > 0))) { m.cob = 1; return; } /* no jugó: nada que cobrar */
      if (J().ocupado()) return;
      revisando[e.id] = 1;
      TkSeguridad.puesto('torneos', e.id).then(function (r) {
        revisando[e.id] = 0; if (!r || r === 'directo' || !r.ok || m.cob) return;
        m.cob = 1;
        if (r.repetida || r.sinPuntos || !(r.puntos > 0)) { J().guardar(); return; }
        var c = TIPOS[e.tipo], pos = r.pos || 101, txtPos = pos > 100 ? '100+' : '#' + pos, p = J().sortear(premio(e.tipo, pos, e));
        var items = [{ ico: '🪙', n: p.oro, nom: L('Oro', 'Gold') }]; if (p.objeto && J().objeto(p.objeto)) items.push(J().objeto(p.objeto)); if (p.botellas) items.push({ ico: '🧪', n: p.botellas, nom: L('Botellas de campaña', 'Campaign flasks') });
        for (var ip = 0; ip < (p.piezas || 0); ip++) items.push({ ico: '🛡️', n: 1, nom: L('Pieza de armadura de héroe', 'Hero armor piece') });
        if (p.templado) items.push({ ico: '💠', n: p.templado, nom: L('Piedra de Templado', 'Tempering stone') });
        if (p.mitico) items.push({ ico: '🧩', n: 30, nom: L('Fragmentos de héroe', 'Hero fragments') });
        if (p.caballero) items.push({ ico: '🏇', n: p.caballero, nom: L('Caballero listo', 'Ready knight') });
        (p.cabsR || []).forEach(function (r) { var ex = EXTRAS['cab_' + r]; items.push({ ico: '🏇', n: 1, nom: ex ? L(ex[0], ex[1]) : L('Caballero', 'Knight') }); }); /* v13.95 */
        if (p.villa) items.push({ ico: '📜', n: 1, nom: L('Escritura de villa', 'Village deed') });
        if (p.gemas) items.unshift({ ico: '💎', n: p.gemas, nom: L('Gemas', 'Gems') });
        items = items.concat(J().itemsEspecial(p));
        var gan = (r.lista || [])[0], filas = [[L('Tus puntos', 'Your points'), num(r.puntos)], [e.tipo === 'ali' ? L('Puesto de tu alianza', 'Your alliance place') : L('Puesto', 'Place'), txtPos]];
        if (gan) filas.push([L('Ganador', 'Winner'), '🥇 ' + esc(gan.nombre || '?') + ' · ' + num(gan.puntos)]);
        /* v13.11 (dueño): todo premio llega primero al Correo; al tocar «Reclamar» pasa al inventario */
        J().premioCorreo(c.ico + ' ' + nombre(e) + ': ' + L('puesto ', 'place ') + txtPos, L('Torneos', 'Tournaments'), J().informe(filas), items, 'ev', { p: p });
      }).catch(function () { revisando[e.id] = 0; });
    });
  }

  // ---------- tarjetas en Clasificación › Torneos ----------
  /* v13.19 (dueño: «cada torneo que se acabe pase abajo y arriba queden los torneos activos»): grupo() da los activos y los que van a empezar
     (primero los que están en marcha); grupo(true) da los terminados, que juego.js pone al final de toda la lista */
  function grupo(terminados) {
    deMemoria(); /* v14.00 */
    var ahora = Date.now(), l = visibles(evs, ahora).filter(function (e) { return ahora - e.fin < DIA && (estadoDe(e, ahora) === 'fin') === !!terminados; })
      .sort(function (a, b) { var ya = (estadoDe(b, ahora) === 'ya') - (estadoDe(a, ahora) === 'ya'); return ya || (terminados ? b.fin - a.fin : a.ini - b.ini); });
    if (!l.length) return null;
    return { fin: !!terminados, titulo: terminados ? '🔒 ' + L('Torneos terminados', 'Finished tournaments') : L('Torneos especiales', 'Special tournaments'), items: l.map(function (e) {
      var c = TIPOS[e.tipo], st = estadoDe(e, ahora);
      return { id: e.id, nom: nombre(e), ico: c.ico, c1: c.c1, c2: c.c2, punto: st === 'ya', viejo: st === 'fin',
        fin: st === 'ya' ? e.fin : 0, cerrado: st === 'prox' ? L('Empieza ', 'Starts ') + fecha(e.ini) : st === 'fin' ? L('Terminado', 'Finished') : '',
        sub: c.sinTabla ? desDe(e) : '' }; /* v15.10 (dueño: «que solo diga el torneo, los premios ya los dice adentro») */
    }) };
  }

  // ---------- la ventana de un torneo ----------
  var vista = { id: null, lista: [], pag: 0, premios: false };
  function abrir(id) {
    var e = evs.filter(function (x) { return x.id === id; })[0];
    if (e && e.tipo === 'cof') { pintarCof(e); return; }
    if (e && TIPOS[e.tipo].juego) { if (estadoDe(e) === 'ya' && J().abrirJuegoEv) { J().abrirJuegoEv(TIPOS[e.tipo].juego); return; } pintarJuego(e); return; }
    if (!e) { J().abrirPanel('🏆 ' + L('Ranking', 'Ranking'), J().volver('') + '<p class="nota">' + L('Ese torneo ya no está.', 'That tournament is gone.') + '</p>'); return; }
    if (vista.id !== id) { vista = { id: id, lista: [], pag: 0, premios: false, cargado: false }; }
    pintar(e);
    if (!uid()) return;
    var col = db().collection('torneos').doc(id).collection('puntos');
    col.orderBy('puntos', 'desc').limit(e.tipo === 'ali' ? 500 : 100).get().then(function (q) {
      var l = q.docs.map(function (d) { var x = d.data(); return { uid: d.id, nombre: x.nombre || '?', alianza: x.alianza || null, puntos: +x.puntos || 0 }; }).filter(function (x) { return x.puntos > 0; });
      if (e.tipo === 'ali') { var por = {}; l.forEach(function (x) { if (x.alianza && x.puntos > 0) { /* v13.82: los que tienen 0 no cuentan */ var a = por[x.alianza] = por[x.alianza] || { uid: x.alianza, nombre: x.alianza, alianza: x.alianza, puntos: 0, n: 0 }; a.puntos += x.puntos; a.n++; } });
        vista.mios = l.filter(function (x) { return x.uid === uid(); })[0]; l = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.puntos - a.puntos; }); }
      else vista.mios = l.filter(function (x) { return x.uid === uid(); })[0];
      vista.lista = l; vista.cargado = true; if (abierto(id)) pintar(e);
    }).catch(function () { vista.cargado = true; if (abierto(id)) pintar(e); });
  }
  function abierto(id) { return J().panelAbierto() && vista.id === id && document.getElementById('tkev-vista'); }
  function misPuntos(e) { var m = mio(e.id); return Math.max(e.tipo === 'liq' || e.tipo === 'for' || modoDe(e) === 'liq' ? 0 : Math.round(m.p || 0), vista.mios ? vista.mios.puntos : 0); }
  function pintar(e) {
    var c = TIPOS[e.tipo], st = estadoDe(e), ahora = Date.now(), s = J().estado(), yoTag = s.alianza || '';
    var reloj = st === 'prox' ? [L('Empieza en', 'Starts in'), J().fmtLargo((e.ini - ahora) / 1000)] : st === 'ya' ? [L('Termina en', 'Ends in'), J().fmtLargo((e.fin - ahora) / 1000)] : [L('Terminado', 'Finished'), fecha(e.fin)];
    var l = vista.lista, POR = 8, pags = Math.max(1, Math.ceil(l.length / POR)); if (vista.pag >= pags) vista.pag = pags - 1;
    var yoKey = e.tipo === 'ali' ? yoTag : uid(), i = l.map(function (x) { return x.uid; }).indexOf(yoKey), misP = misPuntos(e);
    var miPr = (st !== 'prox' && misP > 0) ? premio(e.tipo, i >= 0 ? i + 1 : 101, e) : null;
    var nota = e.tipo === 'for' ? L('Ataca la Fortaleza en el Mundo (botón rojo de arriba): cada tropa que derrotas suma. Lo cuenta el servidor, así que tarda un poquito en salir.', 'Attack the Fortress on the World map (red button at the top): every troop you defeat scores. The server counts it, so it takes a moment to show.')
      : e.tipo === 'liq' ? L('Ataca a otros jugadores en el Mundo: cada tropa enemiga que derrotas suma. Lo cuenta el servidor, así que tarda un poquito en salir.', 'Attack other players on the World map: every enemy troop you defeat scores. The server counts it, so it takes a moment to show.')
      : e.tipo === 'ent' ? L('Entrena tropas en el Cuartel: cada una suma su poder.', 'Train troops in the Barracks: each one adds its power.')
      : (yoTag ? L('Todo lo que hagas suma para tu alianza [', 'Everything you do scores for your alliance [') + esc(yoTag) + ']. ' + L('Cada miembro que sume se lleva el premio del puesto de la alianza.', 'Every member who scores gets the prize of the alliance place.')
        : L('Únete a una alianza para que tus puntos cuenten.', 'Join an alliance so your points count.'));
    if (sitioDe(e)) nota = '🏰 ' + L('Fortaleza: ', 'Fortress: ') + '<b>' + sitioDe(e) + '</b><br>' + nota; /* v15.12 */
    var h = J().volver(c.ico + ' ' + nombre(e)) + '<div id="tkev-vista">' +
      '<div class="ev-cab"><div class="ev-ico">' + c.ico + '</div><div class="ev-dat"><b>' + esc(nombre(e)) + '</b><small>' + esc(desDe(e)) + '</small><div class="ev-reloj"><span>' + reloj[0] + '</span><b>⏳ ' + esc(reloj[1]) + '</b></div></div></div>' +
      '<button class="ev-ver" data-tkev="premios">🎁 ' + (vista.premios ? L('Ocultar premios', 'Hide prizes') : L('Ver premios', 'See prizes')) + '</button>' +
      (vista.premios ? '<div class="tkev-premios">' + (window.TkPremios ? TkPremios.lista(tablaDe(e), J().premiosHTML, L) : '') + '<p class="nota">' + (e.tipo === 'ali' ? L('El puesto es el de tu alianza. Necesitas al menos 1 punto tuyo. ', 'The place is your alliance\'s. You need at least 1 point of your own. ') : L('Necesitas al menos 1 punto. ', 'You need at least 1 point. ')) + L('El premio llega solo cuando entras después de que termine. Sin gemas.', 'The prize arrives when you log in after it ends. No gems.') + '</p></div>' : '') +
      '<div class="ev-tuyo"><small>' + L('Tus puntos: ', 'Your points: ') + num(misP) + ' ' + L(c.unidad[0], c.unidad[1]) + '</small>' + (miPr ? '<span class="chip">🪙 ' + num(miPr.oro) + (miPr.botellas ? ' · 🧪 ' + miPr.botellas : '') + '</span>' : '') + '<p class="nota">' + nota + '</p></div>';
    if (st === 'prox') h += '<p class="nota">⏳ ' + L('Todavía no empieza: ', 'Not started yet: ') + esc(fecha(e.ini)) + '</p>';
    else {
      h += '<div class="ev-tabla"><div class="ev-th"><span>' + L('Puesto', 'Place') + '</span><span>' + (e.tipo === 'ali' ? L('Alianza', 'Alliance') : L('Nombre', 'Name')) + '</span><span>' + L('Puntos', 'Points') + '</span></div>' +
        (l.length ? l.slice(vista.pag * POR, vista.pag * POR + POR).map(function (a, j) { var n = vista.pag * POR + j + 1;
          return '<div class="ev-tr' + (a.uid === yoKey ? ' yo' : '') + (n % 2 ? '' : ' par') + '"><span>' + (['🥇', '🥈', '🥉'][n - 1] || n) + '</span><span>' + (e.tipo === 'ali' ? J().nombreAl(a.alianza, true) + '<small> · ' + a.n + ' ' + L('jugadores', 'players') + '</small>' : '<b>' + esc(a.nombre) + '</b>' + (a.alianza ? J().nombreAl(a.alianza) : '')) + '</span><span>' + num(a.puntos) + '</span></div>'; }).join('')
          : '<p class="nota" style="padding:8px">' + (vista.cargado ? L('Todavía nadie suma. ¡Sé el primero!', 'Nobody has scored yet. Be the first!') : L('Cargando…', 'Loading…')) + '</p>') +
        '<div class="ev-yo"><span>' + (i >= 0 ? i + 1 : (misP > 0 ? '100+' : '—')) + '</span><span><b>' + (e.tipo === 'ali' ? (yoTag ? J().nombreAl(yoTag, true) : esc(L('Sin alianza', 'No alliance'))) : esc(Cuentas.nombrePublico ? Cuentas.nombrePublico() : L('Tú', 'You'))) + '</b></span><span>' + num(i >= 0 ? l[i].puntos : misP) + '</span></div></div>' +
        (pags > 1 ? '<div class="ev-pag"><button data-tkev="pag" data-p="0">⏮</button><button data-tkev="pag" data-p="' + Math.max(0, vista.pag - 1) + '">◀</button><span>' + (vista.pag + 1) + ' / ' + pags + '</span><button data-tkev="pag" data-p="' + Math.min(pags - 1, vista.pag + 1) + '">▶</button><button data-tkev="pag" data-p="' + (pags - 1) + '">⏭</button></div>' : '');
    }
    h += '</div>';
    J().abrirPanel('🏆 ' + L('Torneos', 'Tournaments'), h);
  }

  // ---------- panel del dueño ----------
  var form = { tipo: 'liq', horas: 72, mult: 1, extra: '', gemas: 0 };
  /* v12.95 (dueño: «regular el tiempo que duren los torneos por ejemplo de 2 horas de 6 y de 12»): duración en horas */
  var DURAS = [2, 6, 12, 24, 48, 72, 168];
  function txtDura(h) { return h < 24 ? h + ' h' : (h / 24) + ' ' + (h === 24 ? L('día', 'day') : L('días', 'days')); }
  function seccionPremios() {
    if (TIPOS[form.tipo].juego) return '<b>' + L('4. Premios', '4. Prizes') + '</b><small class="nota">' + L('Cuánto da cada premio mientras esté abierto (Normal = lo de siempre). Sin gemas.', 'How much each prize gives while it is open (Normal = as usual). No gems.') + '</small><div class="tkev-tipos tkev-dias">' + MULTS.map(function (m) { return '<button data-tkev="mult" data-m="' + m + '" class="' + (form.mult === m ? 'activo' : '') + '">' + (m === 1 ? L('Normal', 'Normal') : '×' + m) + '</button>'; }).join('') + '</div>';
    if (form.tipo === 'cof') return '<p class="nota">🧰 ' + L('Aquí no hay tabla: cada jugador que compre 3 Cofres de fichas grandes (229 💎 cada uno) recibe 1 gratis cuando termina la oferta, y así cada 3.', 'No standings here: every player who buys 3 Large token chests (229 💎 each) gets 1 free right away, and so on every 3.') + '</p>';
    return '<b>' + L('4. Premios', '4. Prizes') + '</b><small class="nota">' + L('Tamaño (oro, aceleradores, cofres, botellas…).', 'Size (gold, speed-ups, chests, flasks…).') + '</small><div class="tkev-tipos tkev-dias">' + MULTS.map(function (m) { return '<button data-tkev="mult" data-m="' + m + '" class="' + (form.mult === m ? 'activo' : '') + '">' + (m === 1 ? L('Normal', 'Normal') : '×' + m) + '</button>'; }).join('') + '</div>' +
      '<small class="nota">💎 ' + L('Gemas para el podio (el 2.º lleva el 60 % y el 3.º el 40 %)', 'Gems for the podium (2nd gets 60 %, 3rd 40 %)') + (form.tipo === 'ali' ? L(' · en Alianza, cada miembro de esas alianzas', ' · in Alliance, every member of those alliances') : '') + '</small><div class="tkev-tipos tkev-dias">' + GEMAS.map(function (g) { return '<button data-tkev="gemas" data-g="' + g + '" class="' + (form.gemas === g ? 'activo' : '') + '">' + (g ? '💎 ' + g : L('Sin gemas', 'No gems')) + '</button>'; }).join('') + '</div>' +
      '<small class="nota">' + L('¿Quién gana los recursos y los premios especiales?', 'Who wins the resources and the special prizes?') + (form.tipo === 'ali' ? L(' · cada miembro de la alianza', ' · every member of the alliance') : '') + '</small>' +
      '<div class="tkev-tipos tkev-dias">' + [['1', L('🥇 Solo el 1.º', '🥇 1st only')], ['3', L('🥇🥈🥉 1.º, 2.º y 3.º', '🥇🥈🥉 1st, 2nd and 3rd')]].map(function (o) { return '<button data-tkev="extra-para" data-h="' + o[0] + '" class="' + (String(extrasDe(form).hasta) === o[0] ? 'activo' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      seccionRecursos() + seccionMateriales() + '<small class="nota">🎁 ' + L('Premios especiales: toca los que quieras (puedes marcar varios, hasta 8)', 'Special prizes: tap the ones you want (several allowed, up to 8)') + (form.tipo === 'ali' ? L(' · cada miembro de la alianza', ' · every member of the alliance') : '') + '</small>' +
      '<div class="tkev-tipos tkev-extras">' + Object.keys(EXTRAS).filter(function (k) { return !EXTRAS[k][4]; }).map(function (k) { var exS = extrasDe(form).l.filter(function (q) { return !aparte(q); }); return '<button data-tkev="extra" data-x="' + k + '" class="' + ((k ? exS.indexOf(k) >= 0 : !exS.length) ? 'activo' : '') + '"><i>' + (EXTRAS[k][3] || EXTRAS[k][2]) + '</i><span>' + esc(L(EXTRAS[k][0], EXTRAS[k][1])) + '</span></button>'; }).join('') + '</div>' +
      '<p class="nota">' + L('El 1.º gana: ', '1st place wins: ') + esc(String(resumen(premio(form.tipo, 1, form))).replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '$1')) /* v15.11: salía el dibujo como código */ + '</p>' +
      (extrasDe(form).hasta === 3 ? '<p class="nota">' + L('El 2.º gana: ', '2nd place wins: ') + esc(String(resumen(premio(form.tipo, 2, form))).replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '$1')) + '</p><p class="nota">' + L('El 3.º gana: ', '3rd place wins: ') + esc(String(resumen(premio(form.tipo, 3, form))).replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '$1')) + '</p>' : '');
  }
  /* v13.07: ventana de la Ruleta / Azar Premium cuando todavía no empieza o ya terminó */
  function pintarJuego(e) {
    var c = TIPOS[e.tipo], st = estadoDe(e), ahora = Date.now();
    var reloj = st === 'prox' ? [L('Empieza en', 'Starts in'), J().fmtLargo((e.ini - ahora) / 1000)] : [L('Terminado', 'Finished'), fecha(e.fin)];
    J().abrirPanel('🏆 ' + L('Torneos', 'Tournaments'), J().volver(c.ico + ' ' + nombre(e)) + '<div id="tkev-vista"><div class="ev-cab"><div class="ev-ico">' + c.ico + '</div><div class="ev-dat"><b>' + esc(nombre(e)) + '</b><small>' + esc(desDe(e)) + '</small><div class="ev-reloj"><span>' + reloj[0] + '</span><b>⏳ ' + esc(reloj[1]) + '</b></div></div></div>' +
      (multDe(e) > 1 ? '<p class="nota">🎁 ' + L('Cada premio sale ×', 'Every prize comes ×') + multDe(e) + '</p>' : '') + '</div>');
  }
  /* v13.07: para juego.js: ¿hay una Ruleta / Azar Premium del dueño abierta ahora? */
  function activo(juego) {
    var ahora = Date.now(), e = evs.filter(function (x) { return TIPOS[x.tipo] && TIPOS[x.tipo].juego === juego && estadoDe(x, ahora) === 'ya'; }).sort(function (a, b) { return b.fin - a.fin; })[0];
    return e ? { fin: e.fin, id: juego + '_' + e.id, mult: multDe(e) } : null;
  }
  /* la ventana de la oferta 3 + 1 */
  function pintarCof(e) {
    var c = TIPOS.cof, st = estadoDe(e), ahora = Date.now(), m = mio(e.id), n = m.compras || 0, falta = 3 - (n % 3);
    var reloj = st === 'prox' ? [L('Empieza en', 'Starts in'), J().fmtLargo((e.ini - ahora) / 1000)] : st === 'ya' ? [L('Termina en', 'Ends in'), J().fmtLargo((e.fin - ahora) / 1000)] : [L('Terminado', 'Finished'), fecha(e.fin)];
    J().abrirPanel('🏆 ' + L('Torneos', 'Tournaments'), J().volver(c.ico + ' ' + nombre(e)) + '<div id="tkev-vista">' +
      '<div class="ev-cab"><div class="ev-ico">' + c.ico + '</div><div class="ev-dat"><b>' + esc(nombre(e)) + '</b><small>' + esc(desDe(e)) + '</small><div class="ev-reloj"><span>' + reloj[0] + '</span><b>⏳ ' + esc(reloj[1]) + '</b></div></div></div>' +
      '<div class="ev-tuyo"><small>' + L('Has comprado: ', 'You bought: ') + n + ' · ' + (st === 'fin' ? L('regalados: ', 'free: ') + (m.gratis || 0) : L('regalos al terminar: ', 'free at the end: ') + Math.max(0, Math.floor(n / 3) - (m.gratis || 0))) + '</small>' +
      (st === 'ya' ? '<p class="nota">' + L('Te faltan ', 'You need ') + falta + L(' para el siguiente gratis. Los cofres de regalo te llegan cuando termina la oferta.', ' more for the next free one. Free chests arrive when the deal ends.') + '</p>' : '') +
      '<p class="nota">' + L('Cómpralos en la Tienda › Varios › Cofre de fichas grande (229 💎). Cuentan solo los que compres mientras dure la oferta.', 'Buy them in Shop › Misc › Large token chest (229 💎). Only those bought while the deal lasts count.') + '</p>' +
      '<p class="nota">' + L('Cofres de fichas: pequeño 39 💎 = 5 de Azar + 2 de Ruleta · mediano 99 💎 = 15 + 6 · grande 229 💎 = de 40 a 500 + 15.', 'Token chests: small 39 💎 = 5 Lucky + 2 Wheel · medium 99 💎 = 15 + 6 · large 229 💎 = 40 to 500 + 15.') + '</p></div></div>');
  }
  /* la tienda avisa de cada compra. v13.08 (dueño: «ese cofre lo tiene que dar el torneo cuando termina, no cuando lo compran»):
     mientras dura la oferta solo se cuentan las compras; al terminar, cada 3 Cofres de fichas grandes comprados = 1 de regalo */
  function compro(id, n) {
    if (id !== 'cofre_fichas3' || !(n > 0) || !J()) return; var ahora = Date.now(), hay = false;
    evs.forEach(function (e) {
      if (e.tipo !== 'cof' || estadoDe(e, ahora) !== 'ya') return; var m = mio(e.id);
      m.compras = (m.compras || 0) + n; hay = true; var falta = 3 - (m.compras % 3);
      setTimeout(function () { J().consejo('🧰 ' + L('Oferta 3 + 1: llevas ', '3 + 1 deal: you bought ') + m.compras + ' · ' + L('regalos al terminar: ', 'free at the end: ') + Math.floor(m.compras / 3) + (falta < 3 ? ' · ' + L('te faltan ', 'need ') + falta + L(' para el siguiente', ' for the next') : '')); }, 1500);
    });
    if (hay) J().guardar();
  }
  var pagandoCof = {};
  function pagarCof(e, m) {
    var toca = Math.floor((m.compras || 0) / 3) - (m.gratis || 0);
    if (!(toca > 0)) { m.cob = 1; return; }
    if (J().ocupado() || pagandoCof[e.id]) return; pagandoCof[e.id] = 1;
    m.gratis = (m.gratis || 0) + toca; m.cob = 1; /* primero se apunta: nunca se da dos veces. v13.11: llega al Correo y se cobra con «Reclamar» */
    J().premioCorreo('🧰 ' + L('¡Cofres de regalo! ', 'Free chests! ') + toca + ' × ' + L('Cofre de fichas grande', 'Large token chest'), L('Torneos', 'Tournaments'),
      '<p>' + L('Terminó la oferta 3 + 1: compraste ', 'The 3 + 1 deal ended: you bought ') + m.compras + L(' y te regalamos ', ' and you get ') + toca + '.</p><p>' + L('Toca «Reclamar» y las fichas pasan a Azar y Ruleta.', 'Tap «Claim» and the tokens go to Lucky and Wheel.') + '</p>',
      [{ ico: '🧰', n: toca, nom: L('Cofre de fichas grande', 'Large token chest') }], 'evcof', { n: toca });
  }
  function aLocal(ms) { var d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); }
  function panelDueno() {
    if (!J() || !J().dueno()) return;
    if (form.edit) { form = antesDeEditar || form; delete form.edit; antesDeEditar = null; } /* v13.99: al abrir de nuevo se empieza en la lista */
    cargar(true).then(function () { if (!form.edit) pintarDueno(); }); pintarDueno();
  }
  /* v13.99 (dueño: «ahora están fijos y no los puedo quitar»): cambiar los premios de un torneo ya sacado (próximo o en marcha) */
  var antesDeEditar = null;
  function editar(id) {
    var e = evs.filter(function (x) { return x.id === id; })[0]; if (!e || estadoDe(e, Date.now()) === 'fin') return;
    antesDeEditar = form; var x = extrasDe(e);
    form = { edit: id, tipo: e.tipo, modo: modoDe(e), horas: antesDeEditar.horas, mult: multDe(e), gemas: gemasDe(e), extra: (x.hasta === 3 ? '3|' : '') + x.l.join(',') };
    pintarDueno(); var arr = document.getElementById('tkev-dueno'); if (arr && arr.scrollIntoView) arr.scrollIntoView({ block: 'start' });
  }
  function dejarDeEditar() { form = antesDeEditar || { tipo: 'liq', horas: 72, mult: 1, extra: '', gemas: 0 }; antesDeEditar = null; pintarDueno(); }
  function pintarEditar() {
    var e = evs.filter(function (x) { return x.id === form.edit; })[0]; if (!e) { dejarDeEditar(); return; }
    J().abrirPanelDueno('✏️ ' + L('Cambiar premios', 'Change prizes'), '<div id="tkev-dueno"><div class="carta"><b>' + TIPOS[e.tipo].ico + ' ' + esc(nombre(e)) + '</b><small class="nota">' + esc(fecha(e.ini)) + ' → ' + esc(fecha(e.fin)) + '</small>' +
      '<p class="nota">' + L('Los premios marcados en dorado son los que tiene ahora. Toca uno para quitarlo o ponerlo y luego «Guardar premios». Los puntos de los jugadores no cambian.', 'The prizes in gold are the ones it has now. Tap one to remove or add it, then «Save prizes». Players keep their points.') + '</p>' +
      seccionPremios().replace('4. ', '') +
      '<button class="comprar naranja tkev-sacar" data-tkev="guardar-ed">💾 ' + L('Guardar premios', 'Save prizes') + '</button><button class="tkev-sacar tkev-pj" data-tkev="dejar-ed">◀ ' + L('Volver sin cambiar', 'Back without changes') + '</button></div></div>');
  }
  function guardarEditar() {
    if (sacando || !form.edit) return; var id = form.edit, st = TIPOS[form.tipo].sinTabla, x = extrasDe(form);
    var nuevo = { mult: form.mult, gemas: st ? 0 : form.gemas, extra: st || !x.l.length ? '' : (x.hasta === 3 ? '3|' : '') + x.l.join(',') }, paso = false;
    sacando = true; J().consejo('⏳ ' + L('Guardando los premios…', 'Saving the prizes…'));
    guardarLista(function (l) { var ed = l.filter(function (q) { return q.id === id; })[0]; l = l.map(function (q) { if (ed && q.id !== id && q.tipo === ed.tipo && q.ini > ed.ini && TkRepetir.libre(q, Date.now())) return Object.assign({}, q, nuevo, { gemas: 0 }); /* v14.12: y las repeticiones que siguen */ if (q.id !== id || q.fin <= Date.now()) return q; paso = true; return Object.assign({}, q, nuevo); }); return paso ? l : null; })
      .then(function (l) { sacando = false; if (!l) { J().consejo(L('Ese torneo ya terminó o se quitó.', 'That tournament already ended or was removed.')); dejarDeEditar(); return; }
        J().sonar('listo'); J().consejo('✅ ' + L('Premios cambiados.', 'Prizes changed.')); avisar(); dejarDeEditar(); })
      .catch(function (er) { sacando = false; J().consejo('⚠️ ' + L('No se pudo guardar: ', 'Could not save: ') + (er && er.message || er)); });
  }
  /* v14.12: de las repeticiones que no han empezado solo se ve la próxima de cada tipo */
  function visibles(l, ahora) { var ya = {}; return l.slice().sort(function (a, b) { return a.ini - b.ini; }).filter(function (e) { if (!e.auto || e.ini <= ahora) return true; if (ya[e.tipo]) return false; return (ya[e.tipo] = true); }); }
  function pintarDueno() {
    if (form.edit) { pintarEditar(); return; }
    var ahora = Date.now(), srv = window.TK_SRV && TK_SRV.nombre ? TK_SRV.nombre() : '';
    var ini = form.ini || (Math.ceil(ahora / 3600000) * 3600000);
    var h = '<div id="tkev-dueno"><p class="nota">' + L('Elige el torneo, el día y la hora en que empieza y cuánto dura (de 2 horas a 7 días). Les llega un correo a todos y sale en Clasificación › Torneos. Los premios son sin gemas.', 'Pick the tournament, the day and time it starts and how long it lasts (2 hours to 7 days). Everyone gets a mail and it shows in Ranking › Tournaments. Prizes have no gems.') +
      (srv ? ' <b>' + L('Servidor: ', 'Server: ') + esc(srv) + '</b>' : '') + '</p>' +
      '<div class="carta"><b>' + L('1. Tipo de torneo', '1. Tournament type') + '</b><div class="tkev-tipos">' + Object.keys(TIPOS).map(function (k) { var c = TIPOS[k];
        return '<button data-tkev="tipo" data-t="' + k + '" class="' + (form.tipo === k ? 'activo' : '') + '"><i>' + c.ico + '</i><span>' + esc(L(c.es, c.en).replace(/^Torneo de (la )?/, '')) + '</span></button>'; }).join('') + '</div>' +
      (form.tipo === 'ali' ? '<small class="nota">' + L('¿Qué suma puntos?', 'What scores points?') + '</small><div class="tkev-tipos">' + Object.keys(MODOS_AL).map(function (k) { var o = MODOS_AL[k]; return '<button data-tkev="modo" data-m="' + k + '" class="' + ((form.modo || '') === k ? 'activo' : '') + '"><i>' + o[0] + '</i><span>' + L(o[1], o[2]) + '</span></button>'; }).join('') + '</div>' : '') +
      '<small class="nota">' + esc(desDe({ tipo: form.tipo, modo: form.modo })) + '</small>' +
      (form.tipo === 'for' ? '<p class="nota">🏰 ' + L('Este torneo no abre la Fortaleza: ábrela tú más abajo, en «Fortaleza del Torneo». Con ella cerrada nadie suma. Las coordenadas que pongas ahí salen en el correo de todos.', 'This tournament does not open the Fortress: open it yourself below, in «Tournament Fortress». While it is closed nobody scores. The coordinates you set there go in everyone\'s mail.') + '</p>' : '') +
      '<b>' + L('2. Empieza', '2. Starts') + '</b><div class="tkev-fila"><input type="datetime-local" id="tkev-ini" value="' + aLocal(ini) + '"><button data-tkev="ahora">' + L('Ahora', 'Now') + '</button></div>' +
      '<b>' + L('3. Dura', '3. Lasts') + '</b><div class="tkev-tipos tkev-dias">' + DURAS.map(function (h) { return '<button data-tkev="horas" data-h="' + h + '" class="' + (form.horas === h ? 'activo' : '') + '">' + txtDura(h) + '</button>'; }).join('') + '</div>' +
      seccionPremios() + seccionRepetir() +
      '<button class="comprar naranja tkev-sacar" data-tkev="sacar">🏆 ' + L('Sacar torneo', 'Release tournament') + '</button>' +
      '<button class="tkev-sacar tkev-pj" data-tkev="premiosjuegos">🎁 ' + L('Premios de Ruleta y Azar', 'Wheel & Lucky prizes') + '</button></div>' + /* v13.09 */
      (window.TkFortaleza ? TkFortaleza.cartaDueno() : '') + /* v15.11 */
      cartaRepetir() + '<div class="carta"><b>' + L('Torneos sacados', 'Released tournaments') + '</b>' + (evs.length ? visibles(evs, ahora).sort(function (a, b) { return b.ini - a.ini; }).map(function (e) { var st = estadoDe(e, ahora);
        return '<div class="tkev-item"><span>' + TIPOS[e.tipo].ico + ' <b>' + esc(nombre(e)) + '</b><small>' + esc(fecha(e.ini)) + ' → ' + esc(fecha(e.fin)) + '</small>' + (sitioDe(e) ? '<small>🏰 ' + sitioDe(e) + '</small>' : '') + '<small>' + esc(txtPremios(e)) + '</small><small>' + (st === 'prox' ? '⏳ ' + L('Próximo', 'Upcoming') + (e.auto ? ' · 🔁' : '') : st === 'ya' ? '🟢 ' + L('En marcha', 'Running') : '✔️ ' + L('Terminado', 'Finished')) + '</small></span>' +
          (st !== 'fin' && e.tipo !== 'cof' ? '<button class="tkev-ed" data-tkev="editar" data-id="' + esc(e.id) + '">✏️ ' + L('Cambiar premios', 'Change prizes') + '</button>' : '') +
          (st !== 'fin' ? '<button data-tkev="cancelar" data-id="' + esc(e.id) + '">✖ ' + (st === 'ya' ? L('Quitar', 'Remove') : L('Cancelar', 'Cancel')) + '</button>' : '') /* v12.92: también los que están en marcha */ + '</div>'; }).join('') : '<p class="nota">' + L('Todavía no has sacado ninguno.', 'None released yet.') + '</p>') + '</div></div>';
    J().abrirPanelDueno('🏆 ' + L('Sacar torneo', 'Release tournament'), h);
  }
  /* v14.12 (dueño: «cuando se acabe un torneo que salga al otro día»): su juego deja programadas las repeticiones (cuentas en js/tk-repetir.js) */
  var programando = false;
  function programar() {
    if (!J() || !J().dueno() || !window.TkRepetir || programando || sacando || !TkRepetir.completar(evs, Date.now())) return; programando = true;
    guardarLista(function (l) { return TkRepetir.completar(l, Date.now()); }).then(function (l) { programando = false; if (l && !form.edit && document.getElementById('tkev-dueno')) { guardarIni(); repintarDueno(); } }, function () { programando = false; });
  }
  function repintarDueno() { var c = document.getElementById('tkev-dueno'), q = c; while (q && !(q.scrollTop > 0)) q = q.parentElement; var y = q ? q.scrollTop : 0, id = q && q.id; pintarDueno(); q = id && document.getElementById(id); if (q) q.scrollTop = y; }
  function repActivo() { return form.rep === undefined ? !TIPOS[form.tipo].sinTabla && form.tipo !== 'for' /* la Fortaleza la abre el dueño a mano */ : !!form.rep; } /* los torneos se repiten si no dices que no; las ofertas, solo si lo marcas */
  function seccionRepetir() {
    var si = repActivo();
    return '<b>' + L('5. ¿Se repite?', '5. Repeat?') + '</b><small class="nota">' + L('Si se repite, cuando termine sale otro igual al otro día, a la misma hora y con los mismos premios (sin gemas).', 'If it repeats, when it ends another one just like it comes out the next day, at the same time and with the same prizes (no gems).') + '</small><div class="tkev-tipos tkev-dias">' +
      '<button data-tkev="rep" data-r="1" class="' + (si ? 'activo' : '') + '">🔁 ' + L('Sí, al otro día', 'Yes, the next day') + '</button><button data-tkev="rep" data-r="0" class="' + (si ? '' : 'activo') + '">' + L('No, solo una vez', 'No, just once') + '</button></div>';
  }
  function cartaRepetir() {
    var ts = TkRepetir.tipos(evs); if (!ts.length) return '';
    return '<div class="carta"><b>🔁 ' + L('Torneos que se repiten solos', 'Tournaments that repeat on their own') + '</b><small class="nota">' + L('Con «Sí», cuando se acabe sale otro igual al otro día. El juego programa la semana cuando entras con tu cuenta.', 'With «Yes», when it ends another one comes out the next day. The game schedules the week when you log in with your account.') + '</small>' +
      ts.map(function (t) { var si = TkRepetir.activo(evs, t), c = TIPOS[t]; return '<div class="tkev-item tkev-rep"><span>' + c.ico + ' <b>' + esc(L(c.es, c.en)) + '</b></span><button data-tkev="rep-tipo" data-t="' + t + '" class="' + (si ? 'si' : '') + '">' + (si ? '🔁 ' + L('Sí, se repite', 'Yes, repeats') : L('No se repite', 'Does not repeat')) + '</button></div>'; }).join('') + '</div>';
  }
  function cambiarRep(t) {
    if (sacando || programando) return; var si = TkRepetir.activo(evs, t), n = L(TIPOS[t].es, TIPOS[t].en), ahora = Date.now(), g = !si && TkRepetir.ultimo(evs, t);
    if (!window.confirm(si ? L('¿Que ya no se repita ', 'Stop repeating ') + n + '?' + L('\nSe quitan los que están programados y no han empezado. El que está en marcha sigue.', '\nScheduled ones that have not started are removed. The running one goes on.')
      : L('¿Repetir ', 'Repeat ') + n + '?' + L('\nEl próximo sale el ', '\nNext one starts ') + fecha(TkRepetir.cuando(g, ahora)) + L(', con los mismos premios del último (sin gemas):\n', ', with the same prizes as the last one (no gems):\n') + txtPremios(Object.assign({}, g, { gemas: 0 })))) return;
    sacando = true; J().consejo('⏳ ' + L('Guardando… espera un momento.', 'Saving… please wait.'));
    guardarLista(function (l) { return (si ? TkRepetir.parar : TkRepetir.seguir)(l, t, ahora); })
      .then(function (l) { sacando = false; if (!l) return; J().sonar('listo'); J().consejo(si ? L('Ya no se repite.', 'No longer repeats.') : '🔁 ' + L('Listo: saldrá solo al otro día de terminar.', 'Done: it will come out the day after it ends.')); repintarDueno(); })
      .catch(function (x) { sacando = false; J().consejo('⚠️ ' + L('No se pudo guardar: ', 'Could not save: ') + (x && x.message || x)); });
  }
  function guardarLista(cambiar) {
    var ref = db().collection('config').doc('eventos');
    return ref.get().then(function (d) {
      var l = (d.exists && Array.isArray(d.data().lista) ? d.data().lista : []).filter(valido), ahora = Date.now();
      l = l.filter(function (e) { return ahora - e.fin < 14 * DIA; }); /* los terminados hace más de 2 semanas se borran solos */
      l = cambiar(l); if (!l) return null;
      l = l.slice(-TkRepetir.MAX); return ref.set({ lista: l, fecha: Date.now() }).then(function () { evs = l; leido = Date.now(); recordar(); return l; });
    });
  }
  var sacando = false;
  function sacar() {
    if (sacando) return; /* v12.92: un doble toque ya no saca dos */
    var v = (document.getElementById('tkev-ini') || {}).value, ini = v ? new Date(v).getTime() : Date.now();
    if (!(ini > 0)) { J().consejo(L('Elige el día y la hora.', 'Pick the day and time.')); return; }
    if (ini < Date.now() - 300000) { J().consejo(L('Esa hora ya pasó. Toca «Ahora» o elige otra.', 'That time has passed. Tap «Now» or pick another.')); return; }
    ini = Math.max(ini, Date.now()); var e = { id: 'ev' + form.tipo + Math.floor(ini / 60000), tipo: form.tipo, ini: ini, fin: ini + form.horas * 3600000, mult: form.mult, extra: TIPOS[form.tipo].sinTabla || !extrasDe(form).l.length ? '' : (extrasDe(form).hasta === 3 ? '3|' : '') + extrasDe(form).l.join(','), gemas: TIPOS[form.tipo].sinTabla ? 0 : form.gemas };
    if (form.tipo === 'ali' && MODOS_AL[form.modo] && form.modo) e.modo = form.modo; /* v13.80 */ e.rep = repActivo() ? 1 : 0; /* v14.12 */
    if (usaFort(e) && window.TkFortaleza) { var si = TkFortaleza.sitio(); /* v15.12 */
      if (si.mal) { J().consejo('🏰 ' + L('Esas coordenadas de la Fortaleza no sirven (ocupadas, agua o montaña). Prueba otras.', 'Those Fortress coordinates cannot be used (taken, water or mountain). Try others.')); return; }
      if (si.falta && e.tipo === 'for') { J().consejo('🏰 ' + L('Pon primero las coordenadas, más abajo, en «Fortaleza del Torneo»: salen en el correo.', 'First set the coordinates below, in «Tournament Fortress»: they go in the mail.')); return; }
      if (si.x) { e.fx = si.x; e.fy = si.y; } }
    var txt = nombre(e) + '\n' + L('Empieza: ', 'Starts: ') + fecha(e.ini) + '\n' + L('Termina: ', 'Ends: ') + fecha(e.fin) + '\n' + (sitioDe(e) ? '🏰 ' + L('Fortaleza: ', 'Fortress: ') + sitioDe(e) + '\n' : '') + txtPremios(e) + '\n' + (e.rep ? '🔁 ' + L('Se repite: al terminar sale otro al otro día (sin gemas).', 'Repeats: when it ends another comes out the next day (no gems).') : L('Solo una vez: no se repite.', 'Just once: does not repeat.')) + '\n\n' + L('¿Sacarlo? Les llega un correo a todos.', 'Release it? Everyone gets a mail.');
    if (!window.confirm(txt)) return;
    sacando = true; J().consejo('⏳ ' + L('Sacando el torneo… espera un momento.', 'Releasing the tournament… please wait.')); /* v12.93 (dueño: «se tardó y no reaccionó y le volví a dar»): se ve que está trabajando */
    guardarLista(function (l) { l = TkRepetir.quitarCopias(l, e.tipo, Date.now()); /* v14.12: el nuevo toma el sitio de las repeticiones */ if (l.some(function (x) { return x.id === e.id; })) { J().consejo(L('Ya hay uno igual a esa hora.', 'There is already one at that time.')); return null; }
      /* v12.92 (dueño: salieron dos Liquidación a la vez por tocar dos veces): no se puede sacar uno del mismo tipo que coincida en fechas */
      var choca = l.filter(function (x) { return x.tipo === e.tipo && x.ini < e.fin && e.ini < x.fin; })[0];
      if (choca) { J().consejo('⚠️ ' + L('Ya hay un ' + nombre(choca) + ' en esas fechas (' + fecha(choca.ini) + ' → ' + fecha(choca.fin) + '). Quítalo primero o elige otras fechas.', 'There is already a ' + nombre(choca) + ' on those dates. Remove it first or pick other dates.')); return null; }
      if (l.length >= TkRepetir.MAX) { J().consejo(L('Hay demasiados torneos en la lista. Espera a que terminen.', 'There are too many tournaments listed. Wait for them to finish.')); return null; } l = l.concat([e]); return TkRepetir.completar(l, Date.now()) || l; })
      .then(function (l) { sacando = false; if (!l) return; J().sonar('listo'); J().consejo('🏆 ' + L('¡Torneo sacado!', 'Tournament released!')); avisar(); pintarDueno(); })
      .catch(function (x) { sacando = false; J().consejo('⚠️ ' + L('No se pudo guardar: ', 'Could not save: ') + (x && x.message || x)); });
  }
  function cancelar(id) {
    var e = evs.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    var rep = TkRepetir.libre(e, Date.now()); /* v14.12: quitar una repetición = que ya no se repita */
    var yaEmpezo = e.ini <= Date.now(); /* v12.92: también se puede quitar uno en marcha (avisando) */
    if (!window.confirm(L('¿Quitar ', 'Remove ') + nombre(e) + ' (' + fecha(e.ini) + ')?' + (yaEmpezo ? L('\n\nYa empezó: desaparece de Clasificación, los puntos que lleven no cuentan y no habrá premios de este torneo.', '\n\nIt already started: it disappears from Ranking, points do not count and there will be no prizes.') : '') + (rep ? L('\n\nEs una repetición: si la quitas, este torneo deja de repetirse.', '\n\nThis is a repeat: if you remove it, this tournament stops repeating.') : ''))) return;
    J().consejo('⏳ ' + L('Quitando… espera un momento.', 'Removing… please wait.'));
    guardarLista(function (l) { if (rep) l = TkRepetir.parar(l, e.tipo, Date.now()); return l.filter(function (q) { return q.id !== id; }); })
      .then(function (l) { if (l) { J().consejo(L('Quitado.', 'Removed.')); pintarDueno(); } })
      .catch(function (x) { J().consejo('⚠️ ' + (x && x.message || x)); });
  }

  // ---------- botones ----------
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tkev]'); if (!b || !J()) return;
    var a = b.getAttribute('data-tkev'); J().sonar('click');
    if (a === 'premios') { vista.premios = !vista.premios; var e1 = evs.filter(function (x) { return x.id === vista.id; })[0]; if (e1) pintar(e1); }
    else if (a === 'pag') { vista.pag = +b.getAttribute('data-p') || 0; var e2 = evs.filter(function (x) { return x.id === vista.id; })[0]; if (e2) pintar(e2); }
    else if (a === 'tipo') { form.tipo = b.getAttribute('data-t'); guardarIni(); pintarDueno(); }
    else if (a === 'horas') { form.horas = DURAS.indexOf(+b.getAttribute('data-h')) >= 0 ? +b.getAttribute('data-h') : 72; guardarIni(); pintarDueno(); }
    else if (a === 'modo') { form.modo = MODOS_AL[b.getAttribute('data-m')] ? b.getAttribute('data-m') : ''; guardarIni(); pintarDueno(); }
    else if (a === 'gemas') { form.gemas = +b.getAttribute('data-g') || 0; guardarIni(); pintarDueno(); }
    else if (a === 'mult') { form.mult = +b.getAttribute('data-m') || 1; guardarIni(); pintarDueno(); }
    else if (a === 'extra') { var kx = b.getAttribute('data-x') || '', ex = extrasDe(form); /* v13.79: se marcan y desmarcan varios */
      var esp = ex.l.filter(function (y) { return !aparte(y); }).length; /* los recursos van aparte */
      if (!kx) ex.l = ex.l.filter(aparte); else if (ex.l.indexOf(kx) >= 0) ex.l = ex.l.filter(function (y) { return y !== kx; }); else if (esp < 8) ex.l.push(kx);
      form.extra = (ex.hasta === 3 ? '3|' : '') + ex.l.join(','); guardarIni(); pintarDueno(); }
    else if (a === 'extra-para') { var ex2 = extrasDe(form); form.extra = (b.getAttribute('data-h') === '3' ? '3|' : '') + ex2.l.join(','); guardarIni(); pintarDueno(); }
    else if (a === 'mat-g') { form.matG = b.getAttribute('data-g'); form.mat = ''; guardarIni(); pintarDueno(); } /* v14.07 */
    else if (a === 'mat') { var km = b.getAttribute('data-k'); form.mat = km; if (!matsDe(form)[km]) ponerMat(km, 5); guardarIni(); repintarMat(); }
    else if (a === 'mat-n') { if (form.mat) ponerMat(form.mat, +b.getAttribute('data-n')); guardarIni(); repintarMat(); }
    else if (a === 'mat-otra') { var cm = Math.floor(+String((document.getElementById('tkev-mat') || {}).value || '').replace(/[.,\s]/g, ''));
      if (!(cm >= 1 && cm <= topeMat(form.mat))) { J().consejo(L('Escribe una cantidad de 1 a ', 'Type an amount from 1 to ') + topeMat(form.mat) + '.'); return; }
      ponerMat(form.mat, cm); guardarIni(); repintarMat(); }
    else if (a === 'rec') { form.rec = b.getAttribute('data-r'); guardarIni(); pintarDueno(); } /* v14.01 */
    else if (a === 'rec-n') { ponerRec(form.rec || 'todos', +b.getAttribute('data-n')); guardarIni(); pintarDueno(); }
    else if (a === 'rec-otra') { var mi = parseFloat(String((document.getElementById('tkev-rec') || {}).value || '').replace(',', '.'));
      if (!(mi >= 0.5 && mi <= 50)) { J().consejo(L('Escribe los millones, de 0,5 a 50. Por ejemplo: 7,5', 'Type the millions, from 0.5 to 50. For example: 7.5')); return; }
      ponerRec(form.rec || 'todos', mi * 2); guardarIni(); pintarDueno(); }
    else if (a === 'rep') { form.rep = b.getAttribute('data-r') === '1' ? 1 : 0; guardarIni(); repintarDueno(); } /* v14.12 */
    else if (a === 'rep-tipo') cambiarRep(b.getAttribute('data-t'));
    else if (a === 'ahora') { form.ini = Date.now(); pintarDueno(); }
    else if (a === 'sacar') sacar();
    else if (a === 'premiosjuegos') { if (J().abrirPremiosJuegos) J().abrirPremiosJuegos(); }
    else if (a === 'editar') editar(b.getAttribute('data-id'));
    else if (a === 'guardar-ed') guardarEditar();
    else if (a === 'dejar-ed') dejarDeEditar();
    else if (a === 'cancelar') cancelar(b.getAttribute('data-id'));
  });
  function resumen(p) { var t = (p.gemas ? ['💎 ' + num(p.gemas)] : []).concat(['🪙 ' + num(p.oro)]); Object.keys(p.objs || {}).forEach(function (k) { var o = (window.OBJETOS || {})[k], n = (window.NOMBRES || {})[k]; t.push(n && n.es && (MATS.de[k] || !/^[a-z]+_\d/.test(k)) ? (o && o.icono ? o.icono + ' ' : '') + L(n.es, n.en) + ' ×' + p.objs[k] : k + ' ×' + p.objs[k]); }); /* v13.77: nombre en vez del código */ Object.keys(p.frags || {}).forEach(function (h) { var n = nomObj('fh_' + h); t.push('🧩 ' + L(n[0], n[1]) + ' ×' + num(p.frags[h])); }); if (p.botellas) t.push('🧪 ' + p.botellas); if (p.piezas) t.push('🛡️ ×' + p.piezas); if (p.mitico) t.push('🧩 ' + L('Fragmentos de héroe', 'Hero fragments') + ' ×30'); if (p.caballero) t.push('🏇 ×' + p.caballero); (p.cabsR || []).forEach(function (r) { var ex = EXTRAS['cab_' + r]; t.push('🏇 ' + (ex ? L(ex[0], ex[1]) : r)); }); if (p.villa) t.push('📜'); return t.join(' · ').replace(/acel_(\w+)/g, '⏩ $1').replace(/oro_500k/g, '🪙 500k').replace(/comida_500k/g, '🌾 500k').replace(/madera_500k/g, '🪵 500k').replace(/piedra_500k/g, '🪨 500k').replace(/cofre_fichas3/g, '🎁 cofre').replace(/ret_([a-z0-9_]+) ×1/g, function (x, id) { var n = (window.NOMBRES_HEROES || {})[id]; return '🖼️ ' + L('Retrato de ', 'Portrait: ') + (n ? L(n.es, n.en) : id); }); }
  function guardarIni() { var v = (document.getElementById('tkev-ini') || {}).value; if (v) form.ini = new Date(v).getTime(); }

  var CSS = '.tkev-tipos{display:flex;gap:6px;margin:6px 0 8px;flex-wrap:wrap}.tkev-tipos button{flex:1 1 0;min-width:84px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:10px;border:2px solid #8a5a17;background:#3a2610;color:#f5e6c8;font:700 13px system-ui,sans-serif}' +
    '.ev-yo .tq-al{color:inherit !important;font-size:inherit !important;font-weight:inherit}.ev-tr .tq-al[data-solo]{font-size:14px;font-weight:800}.tkev-tipos button i{font-style:normal;font-size:22px}.tkev-tipos button i .tkev-ret{display:block;width:54px;height:54px;object-fit:cover;object-position:50% 18%;border-radius:10px;border:2px solid #d9a94a;box-shadow:0 2px 5px rgba(0,0,0,.45);margin:0 auto 2px}.tkev-tipos button.activo{background:linear-gradient(#ffe08a,#e2a93c);color:#3a2414}.tkev-dias button{min-height:40px;min-width:60px}.tkev-tipos button span{text-align:center}.tkev-extras button{flex:1 1 45%;min-height:52px;font-size:12px}' +
    '.tkev-fila{display:flex;gap:6px;margin:6px 0 8px}.tkev-fila input{flex:1;min-width:0;min-height:40px;border-radius:8px;border:2px solid #8a5a17;padding:4px 8px;font:600 15px system-ui,sans-serif}.tkev-fila button{min-height:40px;padding:0 14px;border-radius:8px;border:2px solid #8a5a17;background:#3a2610;color:#ffd86a;font-weight:800}' +
    '.tkev-sacar{width:100%;min-height:48px;font-size:17px;margin-top:4px}.tkev-pj{margin-top:8px;border-radius:10px;border:2px solid #8a5a17;background:#3a2610;color:#ffd86a;font-weight:800}' +
    '.tkev-item{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid rgba(138,90,23,.35)}.tkev-item>span{flex:1;min-width:0;display:flex;flex-direction:column}.tkev-item small{opacity:.85}.tkev-item{flex-wrap:wrap}.tkev-item>span{flex:1 1 100%}.tkev-item button.tkev-ed{border-color:#4a7ac0;background:#1c3c6e}' +
    '.tkev-item button{min-height:38px;padding:0 10px;border-radius:8px;border:2px solid #a33;background:#5a1414;color:#fff;font-weight:700}' +
    '.tkev-recs button{flex:1 1 0;min-width:56px;padding:6px 2px}.tkev-recs button i img{display:block;width:30px;height:30px;object-fit:contain}.tkev-recs button b{font-size:13px}.tkev-cant button{flex:1 1 18%;min-width:54px}' +
    '.tkev-gmat button{flex:1 1 30%;font-size:12px;padding:4px}.tkev-mats{max-height:330px;overflow-y:auto;-webkit-overflow-scrolling:touch}.tkev-mats button{flex:1 1 30%;min-width:92px;padding:6px 3px;font-size:12px}.tkev-mats button i img{display:block;width:34px;height:34px;object-fit:contain}.tkev-mats button.eleg{outline:3px solid #fff;outline-offset:-3px}' +
    '.tkev-rep.tkev-item{flex-wrap:nowrap}.tkev-rep.tkev-item>span{flex:1 1 auto;display:block}.tkev-rep.tkev-item button{border-color:#8a5a17;background:#3a2610;color:#f5e6c8;flex:0 0 auto}.tkev-rep.tkev-item button.si{border-color:#2f7a3a;background:#1c5a2a;color:#fff}' +
    '#tkev-dueno .carta>b{display:block;margin-top:6px}.tkev-premios{margin:6px 0}';
  function css() { if (document.getElementById('tkev-css')) return; var s = document.createElement('style'); s.id = 'tkev-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  // ---------- reloj: leer la lista, apuntar, cobrar ----------
  function tic() { if (!J() || !J().listo() || !uid()) return; cargar(false).then(function () { publicar(); revisar(); }); }
  setTimeout(tic, 9000); setInterval(tic, 60000);
  /* v14.00: la lista se pide en cuanto entras, sin esperar 9 segundos */
  var pronto = 0, ivPronto = setInterval(function () { if (listaLeida || ++pronto > 90) { clearInterval(ivPronto); return; } if (J() && J().listo() && uid()) cargar(false); }, 1000);

  window.TkEventos = { activo: activo, compro: compro, sumar: sumar, publicarYa: function () { if (tPub) { clearTimeout(tPub); tPub = null; } if (listaLeida) publicar(); } /* v13.48 */, grupo: grupo, abrir: abrir, esEvento: function (id) { return ID.test(String(id || '')); }, panelDueno: panelDueno, cargar: cargar, refrescarLista: refrescarLista, buscando: buscando, _evs: function (l) { if (l) evs = l; return evs; } };
})();
