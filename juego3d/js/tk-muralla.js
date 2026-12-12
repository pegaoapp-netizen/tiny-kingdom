/* v13.33 (dueño: «cuando tocas el muro te abre esa tarjeta y ahí se puede entrenar»):
   DEFENSAS DE MURALLA. Se entrenan en la Muralla, no salen nunca a marchar y solo defienden el castillo.
   Cuando te atacan pelean junto a las torres (grupo «defensas»): el enemigo tiene que romperlas.
   Nombres, textos y dibujos son nuestros. Tres grupos que se abren con el nivel de la muralla;
   cada grupo tiene su tope de espacio, que sube con la muralla.
   Guarda en estado.defMuro = { tipo: cantidad } y estado.colaMuro = [{ k, n, ini, fin }]. */
(function () {
  'use strict';
  function J() { return window.__tkMur; }
  function R() { return window.__tkRet; }
  function L(es, en) { return R() ? R().L(es, en) : es; }
  function est() { return R() && R().estado(); }
  function num(n) { return J() ? J().num(n) : String(Math.floor(n)); }

  /* v14.03 (dueño: «el límite es muy bajo»): topes ×3 (antes 1000/500/250). Si se cambian, cambia también el 54000 de nube/functions/seguridad/obras.js */
  var GRUPOS = [
    { id: 'g1', es: 'Defensas ligeras', en: 'Light defenses', desde: 1, tope: 3000, est: 1 },
    { id: 'g2', es: 'Defensas pesadas', en: 'Heavy defenses', desde: 8, tope: 1500, est: 2 },
    { id: 'g3', es: 'Defensas reales', en: 'Royal defenses', desde: 16, tope: 750, est: 3 }
  ];
  var CONTRA = { cab: ['la caballería', 'cavalry'], inf: ['la infantería', 'infantry'], ase: ['el asedio', 'siege'], tod: ['todos', 'everyone'] };
  var TIPOS = [
    { k: 'estacas', g: 'g1', ico: '🪵', c: 'cab', atk: 12, vida: 120, costo: { madera: 40, piedra: 10, oro: 10 }, seg: 0.8,
      es: ['Estacas de roble', 'Palos afilados clavados frente al muro: la caballería que carga se queda clavada.'],
      en: ['Oak stakes', 'Sharp poles planted before the wall: charging cavalry gets stuck on them.'] },
    { k: 'pozos', g: 'g1', ico: '🕳️', c: 'inf', atk: 12, vida: 120, costo: { madera: 25, piedra: 25, oro: 10 }, seg: 0.8,
      es: ['Pozos con púas', 'Hoyos tapados con ramas junto a la puerta: la infantería que los pisa cae dentro.'],
      en: ['Spike pits', 'Holes hidden under branches by the gate: infantry that steps on them falls in.'] },
    { k: 'ballesta', g: 'g1', ico: '🏹', c: 'ase', atk: 14, vida: 100, costo: { madera: 45, piedra: 10, oro: 15 }, seg: 1,
      es: ['Ballesta de almena', 'Una ballesta gigante sobre el muro que dispara virotes contra las máquinas de asedio.'],
      en: ['Battlement crossbow', 'A giant crossbow on the wall that shoots bolts at siege engines.'] },
    { k: 'rocas', g: 'g2', ico: '🪨', c: 'tod', atk: 40, vida: 350, costo: { madera: 30, piedra: 160, oro: 40 }, seg: 2,
      es: ['Rocas de almena', 'Piedras enormes que se dejan caer desde lo alto del muro sobre quien se acerque.'],
      en: ['Battlement boulders', 'Huge stones dropped from the top of the wall on anyone who comes close.'] },
    { k: 'brea', g: 'g2', ico: '🫕', c: 'inf', atk: 46, vida: 300, costo: { madera: 120, piedra: 60, oro: 50 }, seg: 2,
      es: ['Calderos de brea', 'Brea caliente que se vuelca sobre los que intentan trepar o romper la puerta.'],
      en: ['Pitch cauldrons', 'Hot pitch poured on those who try to climb or break the gate.'] },
    { k: 'mangonela', g: 'g2', ico: '☄️', c: 'ase', atk: 48, vida: 300, costo: { madera: 140, piedra: 80, oro: 50 }, seg: 2.4,
      es: ['Mangonela de torre', 'Una catapulta pequeña en la torre que tira piedras contra arietes y catapultas.'],
      en: ['Tower mangonel', 'A small catapult on the tower that throws stones at rams and catapults.'] },
    { k: 'barriles', g: 'g3', ico: '🛢️', c: 'tod', atk: 110, vida: 900, costo: { madera: 260, piedra: 180, oro: 120 }, seg: 5,
      es: ['Barriles de fuego', 'Barriles encendidos que ruedan cuesta abajo y arrasan las filas enemigas.'],
      en: ['Fire barrels', 'Burning barrels that roll downhill and sweep through enemy lines.'] },
    { k: 'humo', g: 'g3', ico: '🌫️', c: 'cab', atk: 120, vida: 800, costo: { madera: 200, piedra: 200, oro: 140 }, seg: 5,
      es: ['Ollas de humo picante', 'Humo que pica los ojos de los caballos: se espantan y tiran a sus jinetes.'],
      en: ['Pepper smoke pots', 'Smoke that stings the horses’ eyes: they panic and throw their riders.'] },
    { k: 'trueno', g: 'g3', ico: '⚡', c: 'tod', atk: 140, vida: 1000, costo: { madera: 220, piedra: 320, oro: 180 }, seg: 6,
      es: ['Torre del trueno', 'La defensa más fuerte del reino: lanza bolas de hierro ardiendo a todo el que llega.'],
      en: ['Thunder tower', 'The strongest defense of the kingdom: it hurls burning iron balls at everyone who comes.'] }
  ];
  var TIPO = {}; TIPOS.forEach(function (t) { TIPO[t.k] = t; });
  var GRUPO = {}; GRUPOS.forEach(function (g) { GRUPO[g.id] = g; });

  /* v13.86 (dueño): las defensas de muralla dan Poder (y suman en el Torneo de Poder): ligeras como T1, pesadas como T2, reales como T3 */
  var PODER_G = { g1: 4, g2: 16, g3: 24 };
  function poder() { var e = est(), s = e && e.defMuro, p = 0; if (!s || typeof s !== 'object') return 0; Object.keys(s).forEach(function (k) { var t = TIPO[k]; if (t) p += Math.max(0, +s[k] || 0) * (PODER_G[t.g] || 0); }); return p; }
  function muro() { return J() ? J().muro() : 0; }
  function abierto(g) { return muro() >= g.desde; }
  function tope(g) { var n = muro(); return abierto(g) ? Math.round(g.tope * n * n) : 0; }
  function stock() { var e = est(); if (!e) return {}; if (!e.defMuro || typeof e.defMuro !== 'object') e.defMuro = {}; return e.defMuro; }
  function cola() { var e = est(); if (!e) return []; if (!Array.isArray(e.colaMuro)) e.colaMuro = []; return e.colaMuro; }
  /* lo que ocupa un grupo: lo que ya tienes + lo que se está entrenando */
  function usado(gid) {
    var s = stock(), u = 0;
    TIPOS.forEach(function (t) { if (t.g === gid) u += Math.max(0, +s[t.k] || 0); });
    cola().forEach(function (o) { if (TIPO[o.k] && TIPO[o.k].g === gid) u += o.n; });
    return u;
  }
  function segUnidad(t) { return t.seg / (1 + 0.04 * muro()); }

  /* lo que suman al grupo «defensas» de la batalla (ataque total y vida total) */
  function fuerza() {
    var s = stock(), a = 0, v = 0, n = 0;
    TIPOS.forEach(function (t) { var q = Math.max(0, Math.floor(+s[t.k] || 0)); n += q; a += q * t.atk; v += q * t.vida; });
    return { a: a, v: v, n: n };
  }
  /* después de un ataque: se pierde el mismo % que perdió el grupo «defensas» */
  function perder(pct) {
    var s = stock(), f = Math.max(0, Math.min(1, (+pct || 0) / 100)), total = 0, l = [];
    if (!f) return '';
    /* v14.04: si el golpe fue pequeño, muere al menos 1 de cada tipo tocado; el informe dice cuántas de cada una y cuántas quedan */
    TIPOS.forEach(function (t) { var q = Math.max(0, Math.floor(+s[t.k] || 0)), p = Math.min(q, Math.max(q > 0 ? 1 : 0, Math.round(q * f))); if (p > 0) { s[t.k] = q - p; total += p; l.push(nombre(t) + ' <b>−' + num(p) + '</b> (' + L('quedan ', 'left: ') + num(q - p) + ')'); } });
    if (!total) return '';
    return '<p class="nota aviso-rojo">🧱 ' + L('Murieron ', 'You lost ') + num(total) + L(' defensas de la muralla: ', ' wall defenses: ') + l.join(' · ') + '. ' + L('Entrena más en la Muralla › Defensas.', 'Train more at the Wall › Defenses.') + '</p>';
  }

  /* la cola avanza sola */
  /* v13.35 (dueño: «entrené todo eso y no se marcó nada en el torneo»): una sola vez, las defensas que ya tenías cuentan ahora */
  function ponerAlDia() {
    var e = est(); if (!e || e.defMuroHechas != null) return;
    var s = stock(), n = 0; TIPOS.forEach(function (t) { n += Math.max(0, Math.floor(+s[t.k] || 0)); });
    e.defMuroHechas = n;
    if (n > 0) { J().puntos(n); R().consejo('🏆 ' + L('Tus ', 'Your ') + num(n) + L(' defensas de muralla ya suman en los torneos.', ' wall defenses now count in tournaments.')); }
    R().guardar();
  }
  function tic() {
    ponerAlDia();
    var c = cola(); if (!c.length) return;
    var ahora = Date.now(), s = stock(), hubo = false;
    while (c.length && c[0].fin <= ahora) { var o = c.shift(); s[o.k] = (Math.max(0, +s[o.k] || 0)) + o.n; hubo = true;
      est().defMuroHechas = (+est().defMuroHechas || 0) + o.n; J().puntos(o.n); /* v13.35: suman en los torneos como tropas entrenadas (2 por unidad) */
      if (R()) R().consejo('🧱 ' + L('Listas: ', 'Ready: ') + num(o.n) + ' ' + nombre(TIPO[o.k])); }
    if (hubo) { R().guardar(); if (J().activo()) abrir(); }
    else if (J().activo() && pest === 'cola') pintarRelojes();
  }
  function pintarRelojes() {
    var ahora = Date.now();
    cola().forEach(function (o, i) {
      var r = document.getElementById('tmu-r' + i), b = document.getElementById('tmu-b' + i); if (!r) return;
      var ini = Math.max(o.ini, i ? cola()[i - 1].fin : o.ini), tot = Math.max(1, o.fin - ini), hecho = Math.max(0, Math.min(1, (ahora - ini) / tot));
      r.textContent = J().fmt(Math.max(0, (o.fin - ahora) / 1000)); if (b) b.style.width = Math.round(hecho * 100) + '%';
    });
  }

  /* v13.36: los dibujos del dueño (iconos/ui/dm_*.webp); si no carga, queda el emoji */
  function dibujo(t) { return t.ico + '<img class="tmu-img" src="iconos/ui/dm_' + t.k + '.webp?v=1336" alt="" draggable="false" onerror="this.remove()">'; }
  function nombre(t) { return L(t.es[0], t.en[0]); }
  function txt(t) { return L(t.es[1], t.en[1]); }
  function estrellas(g) { return '<i class="tmu-est">' + new Array(g.est + 1).join('★') + '</i>'; }

  var pest = 'defensas', elegido = null, cant = 0;

  function htmlResumen() {
    return '<div class="tmu-resumen">' + GRUPOS.map(function (g) {
      return '<div>' + L(g.es, g.en) + ': <b>' + (abierto(g) ? num(usado(g.id)) + ' / ' + num(tope(g)) : '🔒 ' + L('Muralla Nv ', 'Wall Lv ') + g.desde) + '</b></div>';
    }).join('') + '<div class="tmu-mejora">' + L('Mejora la muralla para tener más espacio y abrir defensas nuevas.', 'Upgrade the wall for more room and new defenses.') + '</div></div>';
  }
  function htmlLista() {
    var s = stock();
    return htmlResumen() + '<div class="tmu-lista">' + TIPOS.map(function (t) {
      var g = GRUPO[t.g], ok = abierto(g);
      return '<button class="tmu-fila' + (ok ? '' : ' tmu-cerr') + '" data-tmu="ver" data-k="' + t.k + '"><span class="tmu-ico">' + dibujo(t) + (ok ? '' : '<i class="tmu-cand">🔒</i>') + estrellas(g) + '</span>' +
        '<span class="tmu-info"><span class="tmu-top"><b>' + nombre(t) + '</b><small>' + L('Tienes: ', 'Owned: ') + num(Math.max(0, +s[t.k] || 0)) + '</small></span>' +
        '<span class="tmu-des">' + txt(t) + '</span>' +
        (ok ? '' : '<span class="tmu-pide">🔒 ' + L('Pide Muralla Nv ', 'Needs Wall Lv ') + g.desde + '</span>') + '</span><span class="tmu-flecha">›</span></button>';
    }).join('') + '</div>';
  }
  /* v13.94 (Felix: «en otros juegos entrenar muros gasta la población; aquí se entrenaban las dos a la vez»): cada defensa pide habitantes libres, igual que las tropas */
  function pobDe(t) { return ({ 1: 1, 2: 2, 3: 4 })[(GRUPO[t.g] || {}).est] || 1; }
  function pobLibre() { return J() && J().pobLibre ? J().pobLibre() : 1e12; }
  function pobHTML() { return J() && J().pobHTML ? J().pobHTML().replace(/data-accion="pob-rapida"/g, 'data-tmu="pob"') : ''; }
  function maxPosible(t) {
    var g = GRUPO[t.g], libre = Math.max(0, tope(g) - usado(g.id)), e = est(), m = Math.min(libre, Math.floor(pobLibre() / pobDe(t)));
    if (e && !e.oroInfinito) Object.keys(t.costo).forEach(function (r) { m = Math.min(m, Math.floor(J().cantidad(r) / t.costo[r])); });
    return Math.max(0, m);
  }
  function htmlDetalle() {
    var t = TIPO[elegido]; if (!t) { elegido = null; return htmlLista(); }
    var g = GRUPO[t.g], ok = abierto(g), mx = maxPosible(t), s = stock();
    if (cant > mx) cant = mx;
    var costo = {}; Object.keys(t.costo).forEach(function (r) { costo[r] = t.costo[r] * cant; });
    var h = '<button class="tmu-volver" data-tmu="lista">‹ ' + L('Volver', 'Back') + '</button>' +
      '<div class="carta tmu-det"><div class="tmu-cab"><span class="tmu-ico grande">' + dibujo(t) + estrellas(g) + '</span><div><h3>' + nombre(t) + '</h3><p>' + txt(t) + '</p></div></div>' +
      '<div class="stats"><span>⚔ ' + L('Ataque ', 'Attack ') + t.atk + '</span><span>❤ ' + L('Vida ', 'Health ') + t.vida + '</span><span>🎯 ' + L('Fuerte contra ', 'Strong vs ') + L(CONTRA[t.c][0], CONTRA[t.c][1]) + '</span></div>' +
      '<p class="nota">' + L('Tienes: ', 'Owned: ') + '<b>' + num(Math.max(0, +s[t.k] || 0)) + '</b> · ' + L(g.es, g.en) + ': <b>' + num(usado(g.id)) + ' / ' + num(tope(g)) + '</b></p>';
    if (!ok) return h + '<div class="banner-rojo">🔒 ' + L('Sube la muralla al nivel ', 'Raise the wall to level ') + g.desde + L(' para entrenar esta defensa.', ' to train this defense.') + '</div></div>';
    h += '<div class="tmu-cant"><button data-tmu="menos">−</button><input id="tmu-n" type="number" min="0" max="' + mx + '" value="' + cant + '"><button data-tmu="mas">+</button><button data-tmu="max" class="tmu-max">' + L('Máx', 'Max') + ' ' + num(mx) + '</button></div>' +
      '<input id="tmu-sl" class="tmu-sl" type="range" min="0" max="' + mx + '" value="' + cant + '">' +
      J().tabla(costo, Math.ceil(segUnidad(t) * cant)) +
      '<p class="nota">👥 ' + L('Cada una pide ', 'Each needs ') + pobDe(t) + L(' de población', ' population') + (cant > 0 ? ' · ' + L('gasta ', 'uses ') + num(cant * pobDe(t)) : '') + '</p>' +
      (mx < 1 && Math.max(0, tope(g) - usado(g.id)) > 0 && pobLibre() < pobDe(t) ? '<p class="nota aviso-rojo">👥 ' + L('Sin población libre para entrenar.', 'No free population to train.') + '</p>' : '') +
      '<button class="comprar' + (cant > 0 ? '' : ' gris') + '" data-tmu="entrenar"' + (cant > 0 ? '' : ' disabled') + '>🧱 ' + L('Entrenar ', 'Train ') + num(cant) + '</button>' + pobHTML() + '</div>';
    return h;
  }
  function htmlCola() {
    var c = cola();
    if (!c.length) return '<p class="nota tmu-vacio">' + L('No se está entrenando ninguna defensa. Elige una en «Defensas».', 'No defenses in training. Pick one in «Defenses».') + '</p>';
    var falta = Math.max(0, (c[c.length - 1].fin - Date.now()) / 1000), gem = J().gemas(falta);
    return c.map(function (o, i) { var t = TIPO[o.k]; if (!t) return '';
      return '<div class="carta tmu-ord"><span class="tmu-ico">' + dibujo(t) + '</span><div class="tmu-ord-i"><b>' + num(o.n) + ' × ' + nombre(t) + '</b>' +
        '<div class="cola"><div class="barra"><div id="tmu-b' + i + '" style="width:0%"></div></div></div><small>' + (i ? L('Después: ', 'Next: ') : L('Entrenando: ', 'Training: ')) + '<span id="tmu-r' + i + '"></span></small></div></div>'; }).join('') +
      '<button class="comprar naranja" data-tmu="acel">⏩ ' + L('Acelerar con aceleradores', 'Use speed-ups') + '</button>' + /* v13.93 */
      '<button class="comprar morado" data-tmu="gemas" data-g="' + gem + '">💎 ' + L('Terminar todo ya', 'Finish all now') + ' <span class="ico gema"></span>' + gem + '</button>';
  }
  /* se pinta después del clic: si se repinta el panel en el mismo clic, el juego cree que tocaste fuera y lo cierra */
  function abrir() { setTimeout(pintar, 0); }
  function pintar() {
    if (!J()) return;
    var tabs = '<div class="cafe-tabs ve-tabs tmu-tabs">' + [['detalles', L('Detalles', 'Details')], ['defensas', L('Defensas', 'Defenses')], ['cola', L('Entrenando', 'Training') + (cola().length ? ' (' + cola().length + ')' : '')]].map(function (q) {
      return '<button data-tmu="tab" data-t="' + q[0] + '" class="' + (pest === q[0] ? 'activo' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>';
    var cuerpo = pest === 'detalles' ? '<div class="tmu-intro"><span class="tmu-foto">' + J().foto() + '</span><p>' + L('La muralla protege tu ciudad y guarda tus defensas. Mejórala para tener más espacio y abrir defensas más fuertes. Las defensas no salen a marchar: solo pelean cuando te atacan.', 'The wall protects your city and holds your defenses. Upgrade it for more room and stronger defenses. Defenses never march: they only fight when you are attacked.') + '</p></div>' + J().htmlDetalles()
      : pest === 'cola' ? htmlCola() : (elegido ? htmlDetalle() : htmlLista());
    J().abrirPanel('🧱 ' + L('Muralla', 'Wall') + (muro() ? ' (' + L('Nv.', 'Lv.') + J().nivelTxt(muro()) + ')' : ''), tabs + '<div class="tmu">' + cuerpo + '</div>');
    if (pest === 'cola') pintarRelojes();
  }
  function entrenar() {
    var t = TIPO[elegido]; if (!t || !abierto(GRUPO[t.g])) return;
    var n = Math.min(cant, maxPosible(t)); if (n <= 0) return;
    var costo = {}; Object.keys(t.costo).forEach(function (r) { costo[r] = t.costo[r] * n; });
    if (!J().pagar(costo)) return;
    if (J().gastarPob) J().gastarPob(n * pobDe(t)); /* v13.94 */
    var c = cola(), ini = Math.max(Date.now(), c.length ? c[c.length - 1].fin : 0);
    c.push({ k: t.k, n: n, ini: ini, fin: ini + Math.ceil(segUnidad(t) * n * 1000) });
    R().sonar('moneda'); R().consejo('🧱 ' + L('Entrenando ', 'Training ') + num(n) + ' ' + nombre(t)); R().guardar();
    cant = 0; elegido = null; pest = 'cola'; abrir();
  }
  function terminarYa() {
    var c = cola(); if (!c.length) return;
    var gem = J().gemas(Math.max(0, (c[c.length - 1].fin - Date.now()) / 1000));
    if (!J().pagar({ gemas: gem })) return;
    var ahora = Date.now(); c.forEach(function (o) { o.fin = ahora - 1; o.ini = Math.min(o.ini, ahora - 1); });
    R().sonar('magia'); tic();
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tmu]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-tmu');
    accion(a, b);
  });
  function accion(a, b) {
    if (a === 'abrir') { pest = 'defensas'; elegido = null; R().sonar('click'); abrir(); return; }
    if (!J() || !J().activo()) return;
    if (a === 'tab') { pest = b.getAttribute('data-t'); elegido = null; R().sonar('click'); abrir(); }
    else if (a === 'ver') { elegido = b.getAttribute('data-k'); cant = 0; R().sonar('click'); abrir(); }
    else if (a === 'lista') { elegido = null; R().sonar('click'); abrir(); }
    else if (a === 'mas' || a === 'menos' || a === 'max') { var t = TIPO[elegido]; if (!t) return; var mx = maxPosible(t), paso = Math.max(1, Math.round(mx / 20));
      cant = a === 'max' ? mx : Math.max(0, Math.min(mx, cant + (a === 'mas' ? paso : -paso))); abrir(); }
    else if (a === 'entrenar') entrenar();
    else if (a === 'gemas') terminarYa();
    else if (a === 'pob') { if (J().usarPob && J().usarPob(b.getAttribute('data-k'))) abrir(); }
    else if (a === 'acel') { R().sonar('click'); J().acelerar(); }
  }
  document.addEventListener('change', function (ev) {
    if (!ev.target || (ev.target.id !== 'tmu-n' && ev.target.id !== 'tmu-sl')) return;
    var t = TIPO[elegido]; if (!t) return; cant = Math.max(0, Math.min(maxPosible(t), Math.floor(+ev.target.value || 0))); abrir();
  });
  document.addEventListener('input', function (ev) {
    if (!ev.target || ev.target.id !== 'tmu-sl') return;
    var i = document.getElementById('tmu-n'); if (i) i.value = ev.target.value;
  });
  setInterval(function () { try { if (R() && R().listo()) tic(); } catch (e) {} }, 1000);

  var css = document.createElement('style');
  css.textContent =
    'html body #panel .tmu-tabs{display:flex !important;gap:6px;margin:0 0 10px;padding:0;background:none;border:0}html body #panel .tmu-tabs button{flex:1;min-width:0;padding:9px 4px;border-radius:10px 10px 6px 6px;border:2px solid #6b4423;background:linear-gradient(#5a3a1e,#3a2410) !important;color:#f6e6c0 !important;-webkit-text-fill-color:#f6e6c0 !important;font:700 15px/1.1 Fredoka,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}' +
    'html body #panel .tmu-tabs button.activo{background:linear-gradient(#e08a3a,#a4501a) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;box-shadow:0 2px 0 rgba(0,0,0,.3)}.tmu-intro{display:flex;gap:10px;align-items:flex-start;margin:4px 0 10px}.tmu-foto{flex:0 0 70px;width:70px;height:70px;border-radius:8px;overflow:hidden;border:2px solid #a0703c;display:grid;place-items:center;font-size:36px}' +
    '.tmu-foto img{width:100%;height:100%;object-fit:cover}.tmu-intro p{margin:0;font-size:14px;line-height:1.35}' +
    '.tmu-resumen{border:2px solid #a0703c;border-radius:10px;padding:8px 12px;margin:0 0 10px;background:rgba(58,38,16,.08);font-size:14px;line-height:1.6}.tmu-mejora{color:#b8651a;font-weight:700;font-size:13px;margin-top:2px}' +
    '.tmu-lista{display:flex;flex-direction:column;gap:8px}.tmu-fila{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:8px 10px;border-radius:12px;border:2px solid #8a5a2a;background:linear-gradient(#fffaf0,#f3e2bd);cursor:pointer;font:inherit;color:#2a1505}' +
    '.tmu-fila.tmu-cerr{filter:grayscale(.7);opacity:.75}.tmu-ico{position:relative;flex:0 0 58px;width:58px;height:58px;border-radius:10px;display:grid;place-items:center;font-size:32px;background:radial-gradient(circle at 50% 40%,#fff6dc,#d9b97a);border:2px solid #a0703c}' +
    '.tmu-ico{overflow:hidden}.tmu-ico .tmu-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:8px;display:block}.tmu-ico.grande{flex-basis:76px;width:76px;height:76px;font-size:44px}.tmu-cand{position:absolute;inset:0;display:grid;place-items:center;font-size:26px;font-style:normal;background:rgba(40,25,10,.45);border-radius:8px}' +
    '.tmu-est{position:absolute;left:2px;bottom:0;font-style:normal;font-size:11px;color:#f6c032;text-shadow:0 1px 1px #000}.tmu-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '.tmu-top{display:flex;justify-content:space-between;gap:6px;align-items:baseline}.tmu-top b{font-size:16px}.tmu-top small{white-space:nowrap;font-weight:700;color:#5a3416}.tmu-des{font-size:13px;color:#8a4a12;line-height:1.3}' +
    '.tmu-pide{font-size:12px;font-weight:700;color:#a33}.tmu-flecha{font-size:30px;color:#d08a1a;font-weight:900}.tmu-volver{margin:0 0 8px;padding:6px 12px;border-radius:8px;border:2px solid #8a5a2a;background:#f3e2bd;font:inherit;font-weight:700;color:#5a3416;cursor:pointer}' +
    '.tmu-cab{display:flex;gap:10px;align-items:center;margin-bottom:6px}.tmu-cab h3{margin:0 0 4px}.tmu-cab p{margin:0;font-size:13px}' +
    '.tmu-cant{display:flex;gap:6px;align-items:center;margin:8px 0 4px}.tmu-cant button{min-width:40px;height:38px;border-radius:8px;border:2px solid #8a5a2a;background:#f3e2bd;font:700 20px/1 system-ui;color:#5a3416;cursor:pointer}' +
    '.tmu-cant .tmu-max{font-size:14px;padding:0 10px}.tmu-cant input{flex:1;min-width:0;height:38px;text-align:center;font:700 18px system-ui;border-radius:8px;border:2px solid #8a5a2a}.tmu-sl{width:100%;margin:6px 0 10px}' +
    'html body #panel .tmu-ord{display:flex !important;flex-direction:row !important;gap:10px;align-items:center !important;text-align:left !important}.tmu-ord-i{flex:1;min-width:0}html body #panel .tmu-ord .cola,html body #panel .tmu-ord .barra{width:100%}.tmu-ord .cola{margin:4px 0}.tmu-vacio{text-align:center;padding:20px 6px}' +
    '.tmu-abrir{margin-top:8px;width:100%}';
  document.head.appendChild(css);

  /* v13.93: para la ventana «Acelerar» del juego (aceleradores de tiempo y Finalizar ahora) */
  function falta() { var c = cola(); return c.length ? Math.max(0, (c[c.length - 1].fin - Date.now()) / 1000) : 0; }
  function adelantar(seg) { var ms = Math.max(0, +seg || 0) * 1000; cola().forEach(function (o) { o.fin -= ms; o.ini -= ms; }); tic(); }
  function terminar() { var ahora = Date.now(); cola().forEach(function (o) { o.fin = ahora - 1; o.ini = Math.min(o.ini, ahora - 1); }); tic(); }
  window.TkMuralla = { falta: falta, adelantar: adelantar, terminar: terminar, abrir: function () { pest = 'defensas'; elegido = null; abrir(); }, reabrir: abrir, fuerza: fuerza, perder: perder, poder: poder, TIPOS: TIPOS };
})();
