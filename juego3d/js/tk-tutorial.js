// AVISO PARA QUIEN SUBA CAMBIOS (personas o IA): lee CLAUDE.md en la raíz del repositorio.
// =====================================================================
//  TUTORIAL DE BIENVENIDA (v13.47) — guía paso a paso a los jugadores nuevos.
//  · Señala con flecha y brillo dónde tocar; cada paso se cumple haciendo la acción de verdad.
//  · Solo arranca solo en jugadores nuevos (reino recién creado). Los reinos que ya existían no lo ven.
//  · Se guarda en la partida (estado.tutorial): si cierras el juego sigue donde ibas.
//  · Se puede saltar y volver a ver desde Ajustes.
//  · Va detrás del interruptor del servidor 'tutorial' (en s0 encendido solo; en los reinos desde el panel).
//  Solo usa window.__tkTut (puente de juego.js). No cambia reglas, costes ni tiempos del juego.
// =====================================================================
(function () {
  'use strict';
  var B = function () { return window.__tkTut; };
  var $ = function (id) { return document.getElementById(id); };
  function L(es, en) { var b = B(); return b ? b.L(es, en) : es; }
  function E() { return B().estado(); }
  /* v13.47 (dueño: «súbelo ya al servidor Génesis»): encendido en todos los servidores. Para apagarlo en uno,
     en el panel del dueño (Ajustes › Servidor › Panel › Funciones) añade «tutorial» y déjalo en ⚪ apagado. */
  function encendido() { try { var f = (window.TK_SRV && TK_SRV.info() && TK_SRV.info().funciones) || {}; return 'tutorial' in f ? !!f.tutorial : true; } catch (e) { return true; } }

  // ---------- utilidades de lectura del juego ----------
  function visible(el) { if (!el) return null; var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; var s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return null; return el; }
  function q(sel, dentro) { var l = (dentro || document).querySelectorAll(sel); for (var i = 0; i < l.length; i++) if (visible(l[i])) return l[i]; return null; }
  function cuenta(tipo, conObra) { var n = 0; B().slots.forEach(function (s) { if (s.edificio && s.edificio.tipo === tipo) n++; else if (conObra && s.obra && s.obra.tipo === tipo && s.obra.nivel === 1) n++; }); return n; }
  var CAMPOS = ['granja', 'aserradero', 'cantera', 'mina'];
  function campos(conObra) { return CAMPOS.reduce(function (a, t) { return a + cuenta(t, conObra); }, 0); }
  function obraDe(tipo) { return B().slots.some(function (s) { return s.obra && s.obra.tipo === tipo; }); }
  function slotDe(tipo) { var sl = B().slots; for (var i = 0; i < sl.length; i++) if (sl[i].edificio && sl[i].edificio.tipo === tipo) return i; return -1; }
  function parcelaLibre(tipo) { var sl = B().slots, mejor = -1, o = 1e9; for (var i = 0; i < sl.length; i++) { var s = sl[i]; if (s.edificio || s.obra || B().cerrada(i) || !B().acepta(i, tipo)) continue; var k = s.campo ? s.oc : s.orden; if (k < o) { o = k; mejor = i; } } return mejor; }
  function pantallaSlot(i, alto) { var s = B().slots[i]; if (!s) return null; var v = s.pos.clone(); v.y += alto || 2; v.project(B().camara); if (v.z > 1) return null; return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  function pantallaCastillo() { var c = B().castillo(); if (!c) return null; var v = new THREE.Vector3(); c.getWorldPosition(v); v.y += 4; v.project(B().camara); if (v.z > 1) return null; return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  function dentroPantalla(p) { return p && p.x > 20 && p.x < innerWidth - 20 && p.y > 90 && p.y < innerHeight - 120; }
  function panelAbierto() { var p = $('panel'); return p && !p.classList.contains('oculto') ? (B().panel() || 'otro') : ''; }
  function botonGratis() { var b = q('#bo-acelerar'); return b && /gratis|free|🆓/i.test(b.textContent) ? b : null; }
  function texto(el) { return el ? (el.textContent || '').toLowerCase() : ''; }
  // dentro de una ventana: lleva el botón a la vista (las ventanas largas lo dejan abajo)
  function traer(el) { if (el && !el.__tktVisto) { el.__tktVisto = 1; try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {} } return el; }
  var foco = { k: '', t: 0 };
  function enfocarUnaVez(i, clave) { if (foco.k === clave && Date.now() - foco.t < 6000) return; foco = { k: clave, t: Date.now() }; B().enfocar(i); }

  // ---------- guías que se repiten: ir a una vista y construir algo ----------
  function irVista(v) {
    var actual = B().enMundo() ? 'mundo' : B().vista();
    if (actual === v) return null;
    if (panelAbierto()) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
    var nom = { ciudad: L('tu Ciudad', 'your City'), campos: L('tus Campos', 'your Fields'), mundo: L('al Mapa del Mundo', 'the World Map') }[v];
    return { el: q('#btn-vista'), sub: L('Toca aquí para ir ', 'Tap here to go to ') + (v === 'mundo' ? '' : L('a ', '')) + nom };
  }
  function guiaConstruir(tipo, vista, valen) {
    var b = B(), c = b.colocando();
    if (c && c !== tipo && valen && valen.indexOf(c) >= 0) tipo = c; // también vale otro de la misma familia (p. ej. otro campo)
    if (c && c !== tipo && !encima(q('#btn-cancelar-colocar'))) tipo = c; // si no se ve Cancelar, que lo coloque igual
    if (c === tipo) {
      var i = parcelaLibre(tipo); if (i < 0) return { sub: L('No queda sitio libre: sube el Castillo para abrir más parcelas.', 'No free plot left: upgrade the Castle to open more plots.') };
      enfocarUnaVez(i, 'p' + i); var p = pantallaSlot(i, 0.5);
      return { punto: dentroPantalla(p) ? p : null, sub: L('Toca la parcela que brilla', 'Tap the glowing plot') };
    }
    if (c) return { el: encima(q('#btn-cancelar-colocar')), sub: L('Cancela lo que estás colocando', 'Cancel what you are placing') };
    var iv = irVista(vista); if (iv) return iv;
    var pa = panelAbierto();
    if (pa) {
      var y = q('#panel-cuerpo [data-accion="construir"][data-tipo="' + tipo + '"]') || q('#panel-cuerpo [data-accion="detalle-construir"][data-tipo="' + tipo + '"]');
      if (y) return { el: traer(y), sub: L('Elige ', 'Choose ') + b.N(tipo) };
      return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
    }
    return { el: q('#btn-construir'), sub: L('Toca Edificios', 'Tap Buildings') };
  }
  // ¿se ve de verdad (no lo tapa otra cosa)?
  function encima(el) { if (!visible(el)) return null; var r = el.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (e && raiz && raiz.contains(e)) return el; return e && (e === el || el.contains(e)) ? el : null; }
  // ventana de Acelerar del juego (#acelerar-elegir): Gratis, Usar un acelerador o Aceptar
  function guiaVentanaAcelerar(conObjeto) {
    var v = $('acelerar-elegir'); if (!visible(v)) return null;
    var ok = q('#ac-ok', v); if (ok) return { el: ok, sub: L('¡Listo! Toca Aceptar', 'Done! Tap OK') };
    var gr = q('#ac-gratis', v); if (gr) return { el: gr, sub: L('Toca «Gratis»', 'Tap «Free»') };
    if (conObjeto) { var u = q('[data-ac="acel_5m"]', v) || q('[data-ac="acel_15m"]', v) || q('[data-ac]', v); if (u) return { el: traer(u), sub: L('Toca «Usar» en un acelerador', 'Tap «Use» on a speed-up') }; }
    return { sub: L('Elige cómo acelerar', 'Choose how to speed up') };
  }
  function botonAcelerarDock(prefijo) {
    var l = document.querySelectorAll('[data-pacel^="' + prefijo + '"], .co-acel[data-acel^="' + prefijo + '"]');
    for (var i = 0; i < l.length; i++) if (encima(l[i])) return l[i];
    var d = $('dk-accion'); if (d && encima(d) && (d.getAttribute('data-a') || '').indexOf('acel:' + (prefijo === 'entreno:' ? 'entreno' : prefijo)) === 0) return d;
    return null;
  }
  function guiaTerminar(tipo) {
    var va = guiaVentanaAcelerar(false); if (va) return va;
    var g = botonGratis(); if (g && encima(g) && !panelAbierto()) return { el: g, sub: L('Las primeras obras son gratis: toca «Gratis»', 'Early builds are free: tap «Free»') };
    if (panelAbierto()) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
    var d = botonAcelerarDock(tipo === 'castillo' ? 'castillo' : 'obra:');
    if (d) return { el: d, sub: L('Toca «Acelerar»: las primeras obras terminan gratis', 'Tap «Speed up»: early builds finish for free') };
    var tp = q('[data-dk="procesos"]'); if (tp && encima(tp) && !tp.classList.contains('activo')) return { el: tp, sub: L('Abre Procesos', 'Open Activity') };
    return { sub: L('Un momento… la obra está terminando.', 'One moment… the build is finishing.') };
  }

  // ---------- LOS PASOS ----------
  // n = número que ve el jugador (1 a 10). base(): lo que se mira al empezar el paso. hecho(b): si ya se cumplió.
  var PASOS = [
    /* v14.69 (dueño: «algo divertido en los primeros 10 segundos»): primero la batalla (Mundo → atacar una bestia con los soldados del Cofre de Bienvenida), luego construir */
    { id: 'hola', n: 1, ico: '👑', info: true, modal: true,
      tit: function () { return L('¡Bienvenido a tu reino!', 'Welcome to your kingdom!'); },
      txt: function () { return L('¡Una bestia salvaje ronda tu reino! Tienes 60 soldados listos. Vamos a derrotarla y después te enseño a construir tu ciudad.', 'A wild beast is prowling your kingdom! You have 60 soldiers ready. Let\'s defeat it, then I will show you how to build your city.'); } },
    { id: 'mundo', n: 2, ico: '🌍',
      tit: function () { return L('El Mapa del Mundo', 'The World Map'); },
      txt: function () { return L('La bestia está en el Mapa del Mundo, cerca de tu castillo. ¡Sal a buscarla!', 'The beast is on the World Map, near your castle. Go find it!'); },
      base: function () { return {}; },
      hecho: function () { return B().enMundo(); },
      info: true, boton: function () { return '🌍 ' + L('Ir al mapa', 'Go to the map'); }, alSig: function () { if (B().irMundo) B().irMundo(); }, /* v14.69: un toque y al mapa */
      guia: function () { var bm = q('#btn-mundo'); if (bm && !panelAbierto()) return { el: bm, sub: L('Toca Mundo', 'Tap World') }; return irVista('mundo') || {}; } },
    { id: 'ataque', n: 3, ico: '🐗', premio: { oro: 30000, objs: { acel_15m: 1 } },
      tit: function () { return L('Tu primer ataque', 'Your first attack'); },
      txt: function () { return L('Cerca de tu castillo hay una bestia salvaje. Atácala con tus tropas: da botín y experiencia.', 'There is a wild beast near your castle. Attack it with your troops: it gives loot and experience.'); },
      base: function () { return { m: B().marchas() }; },
      hecho: function (b) { return B().marchas() > b.m; },
      guia: function (b) {
        var mc = $('marcha');
        if (visible(mc)) {
          var todo = q('[data-mc="todo"]', mc);
          if (todo) { // pantalla de elegir tropas
            var suma = 0; Array.prototype.forEach.call(mc.querySelectorAll('input'), function (i) { suma += +i.value || 0; });
            if (suma <= 0) return { el: todo, sub: L('Toca «Todas» para llevar tus tropas', 'Tap «All» to take your troops') };
            var vs = mc.querySelectorAll('[data-mc="volver"]'), sg = null; for (var k = 0; k < vs.length; k++) if (visible(vs[k]) && /siguiente|next|▶/i.test(vs[k].textContent)) sg = vs[k];
            return { el: sg ? traer(sg) : null, sub: L('Toca «Siguiente»', 'Tap «Next»') };
          }
          var mar = q('[data-mc="marchar"]', mc), ed = q('[data-mc="tropas2"]', mc);
          if (mar && mar.disabled && ed) return { el: ed, sub: L('Toca «Editar» para elegir tus tropas', 'Tap «Edit» to choose your troops') };
          var x = mar || q('[data-mc="siguiente"]', mc) || q('[data-mc="sig"]', mc);
          return { el: x, sub: x && x.dataset.mc === 'marchar' ? L('¡Toca Marchar!', 'Tap March!') : L('Elige tus tropas y sigue', 'Pick your troops and continue') };
        }
        if (!B().enMundo()) return irVista('mundo') || {};
        var at = q('#bestia-atacar'); if (at) return { el: at, sub: L('Toca Atacar', 'Tap Attack') };
        var be = b.bestia || (b.bestia = B().bestiaCerca());
        if (!be) return { sub: L('Busca una bestia en el mapa y tócala.', 'Find a beast on the map and tap it.') };
        if (!b.elegida || Date.now() - b.elegida > 8000) { b.elegida = Date.now(); B().elegirCelda(be.x, be.y); }
        var p = B().pantallaCelda(be.x, be.y);
        return { punto: p, sub: L('Toca la bestia', 'Tap the beast') };
      } },
    { id: 'ataque2', n: 3, ico: '🏇', sinTitulo: true,
      tit: function () { return L('¡Tus tropas marchan!', 'Your troops are marching!'); },
      txt: function () { return L('Mira cómo llegan. Al terminar, el informe llega a tu Correo. Si pierdes, no pasa nada: entrena más tropas y vuelve a intentarlo.', 'Watch them arrive. When it ends, the report goes to your Mail. If you lose, no problem: train more troops and try again.'); },
      base: function () { return { m: B().marchas(), b: Object.keys(E().bestias || {}).length }; },
      hecho: function (b) { return Object.keys(E().bestias || {}).length > b.b || B().marchas() < b.m; },
      guia: function () { return { sub: L('Espera unos segundos…', 'Wait a few seconds…'), siguiente: true }; } },
    { id: 'casa', n: 4, ico: '🏠', premio: { madera: 20000, objs: { acel_5m: 2 } },
      tit: function () { return L('Tu primera casa', 'Your first house'); },
      txt: function () { return L('Las Cabañas dan población: gente para trabajar y para tu ejército. Construye una.', 'Cottages give population: people to work and join your army. Build one.'); },
      base: function () { return { n: cuenta('cabana') }; },
      hecho: function (b) { return cuenta('cabana') > b.n; },
      guia: function (b) { return cuenta('cabana', true) > b.n ? guiaTerminar('cabana') : guiaConstruir('cabana', 'ciudad'); } },
    { id: 'campos', n: 5, ico: '🌾', premio: { piedra: 20000, objs: { acel_5m: 2 } },
      tit: function () { return L('Recursos', 'Resources'); },
      txt: function () { return L('Fuera de la muralla están tus campos: 🌾 Granja = comida, 🪵 Aserradero = madera, 🪨 Cantera = piedra, 🪙 Mina = oro. Construye una Cantera.', 'Outside the walls are your fields: 🌾 Farm = food, 🪵 Sawmill = wood, 🪨 Quarry = stone, 🪙 Mine = gold. Build a Quarry.'); },
      base: function () { return { n: campos() }; },
      hecho: function (b) { return campos() > b.n; },
      guia: function (b) { return campos(true) > b.n ? guiaTerminar('obra') : guiaConstruir('cantera', 'campos', CAMPOS); } },
    { id: 'tropas', n: 6, ico: '⚔️', premio: { comida: 20000, objs: { acel_15m: 1 } },
      tit: function () { return L('Tu primer ejército', 'Your first army'); },
      txt: function () { return L('En el Cuartel se entrenan las tropas. Entra y entrena al menos 5 soldados.', 'Troops are trained in the Barracks. Go in and train at least 5 soldiers.'); },
      base: function () { return { t: B().tropas(), c: B().colaEntreno() }; },
      hecho: function (b) { return B().tropas() > b.t || B().colaEntreno() > b.c; },
      guia: function () {
        var iv = irVista('ciudad'); if (iv && !panelAbierto()) return iv;
        var bt = q('#panel-cuerpo [data-accion="det-entrenar"]') || q('#panel-cuerpo [data-accion="entrenar"]') || q('#btn-tropa-ent');
        if (bt) {
          var mx = /[×x]\s*([\d.,]+)/.exec(bt.textContent || ''), n = +(bt.getAttribute('data-n') || (mx ? mx[1].replace(/[.,]/g, '') : 1)) || 1;
          if (n < 5) { var mas = q('#panel-cuerpo [data-accion="det-mas"]') || q('#panel-cuerpo [data-accion="tropa-mas"]'); if (mas) return { el: traer(mas), sub: L('Toca «+» hasta tener 5 o más', 'Tap «+» until you have 5 or more') }; }
          return { el: traer(bt), sub: L('Toca Entrenar', 'Tap Train') };
        }
        var fila = q('#panel-cuerpo [data-accion="cuartel-tropa"][data-tipo="miliciano"]') || q('#panel-cuerpo [data-accion="tropa-fila"][data-tipo="miliciano"]') || q('#panel-cuerpo [data-accion="tropa-tipo"][data-tipo="miliciano"]');
        if (fila) return { el: traer(fila), sub: L('Elige el Miliciano', 'Choose the Militia') };
        if (panelAbierto()) {
          var t = q('#panel-cuerpo [data-accion="tr-ir-tropas"]') || q('#panel-cuerpo [data-pest="entrenar"]');
          if (t) return { el: traer(t), sub: L('Toca aquí para entrenar', 'Tap here to train') };
          return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        }
        if (slotDe('cuartel') < 0) return guiaConstruir('cuartel', 'ciudad');
        // al Cuartel por el menú grande (▲): «Cuartel». Siempre se ve, en el teléfono y en el ordenador
        var mg = q('[data-mg="mg-entrenar"]'); if (mg && encima(mg)) return { el: mg, sub: L('Toca «Cuartel»', 'Tap «Barracks»') };
        var mm = q('#btn-menu-mas'); if (mm && encima(mm)) return { el: mm, sub: L('Abre el menú', 'Open the menu') };
        var i = slotDe('cuartel'); enfocarUnaVez(i, 'c' + i); var p = pantallaSlot(i, 1);
        return { punto: dentroPantalla(p) ? p : null, sub: L('Toca el Cuartel', 'Tap the Barracks') };
      } },
    { id: 'tropas2', n: 6, ico: '⏩', sinTitulo: true,
      tit: function () { return L('Acelera el entrenamiento', 'Speed up training'); },
      txt: function () { return L('Usa un Acelerador para que tus soldados salgan ya. Los aceleradores sirven para obras, tropas e investigación.', 'Use a Speed-up so your soldiers are ready now. Speed-ups work for builds, troops and research.'); },
      base: function () { return { t: B().tropas() }; },
      hecho: function (b) { return B().tropas() > b.t || B().colaEntreno() === 0; },
      guia: function () {
        var va = guiaVentanaAcelerar(true); if (va) return va;
        if (panelAbierto()) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        var d = botonAcelerarDock('entreno:');
        if (d) return { el: d, sub: L('Toca «Acelerar»', 'Tap «Speed up»') };
        var tp = q('[data-dk="procesos"]'); if (tp && encima(tp) && !tp.classList.contains('activo')) return { el: tp, sub: L('Abre Procesos', 'Open Activity') };
        var pe = q('#pill-entreno'); if (pe && encima(pe)) return { el: pe, sub: L('Toca el reloj del entrenamiento', 'Tap the training timer') };
        return { sub: L('Tus tropas se están entrenando…', 'Your troops are training…'), siguiente: true };
      } },
    { id: 'recoger', n: 7, ico: '🧺', premio: { comida: 20000 },
      tit: function () { return L('Recoge tus recursos', 'Collect your resources'); },
      txt: function () { var b = (T() || {}).base || {}, r = (E().logros || {}).recolectas || 0; return L('Los campos guardan lo que producen. Tócalos para recogerlo', 'Fields store what they produce. Tap them to collect it') + (b.meta ? ' (' + Math.min(r, b.meta) + '/' + b.meta + ')' : '') + '.'; },
      base: function () { var n = (E().logros || {}).recolectas || 0; return { n: n, meta: Math.max(n + 1, 3) }; }, /* el Castillo 2 pide 3 recogidas */
      hecho: function (b) { return ((E().logros || {}).recolectas || 0) >= (b.meta || b.n + 1); },
      guia: function () {
        var iv = irVista('campos'); if (iv) return iv;
        if (panelAbierto()) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        var sl = B().slots, mejor = -1, g = 0;
        for (var i = 0; i < sl.length; i++) if (sl[i].edificio && sl[i].campo && (sl[i].guardado || 0) > g) { g = sl[i].guardado; mejor = i; }
        if (mejor < 0 || g < 1) return { sub: L('Tus campos están produciendo… en unos segundos podrás recoger.', 'Your fields are producing… you can collect in a few seconds.') };
        enfocarUnaVez(mejor, 'r' + mejor); var p = pantallaSlot(mejor, 2);
        return { punto: dentroPantalla(p) ? p : null, sub: L('Toca este campo para recoger', 'Tap this field to collect') };
      } },
    { id: 'misiones', n: 7, ico: '📜', sinTitulo: true,
      tit: function () { return L('Cobra tus recompensas', 'Claim your rewards'); },
      txt: function () { return L('Al cumplir misiones ganas premios. Abre Misiones y cóbralos.', 'Completing quests earns prizes. Open Quests and claim them.'); },
      base: function () { return { n: B().misCobradas() }; },
      hecho: function (b) { return B().misCobradas() > b.n; },
      sinAccion: function () { return !panelAbierto() && !(($('badge-misiones') || {}).textContent || '').trim(); },
      guia: function () {
        var pa = panelAbierto();
        if (pa === 'misiones' || q('#panel-cuerpo [data-accion="mis-reclamar"]')) {
          var r = q('#panel-cuerpo [data-accion="mis-todas"]') || q('#panel-cuerpo [data-accion="mis-reclamar"]');
          return r ? { el: traer(r), sub: L('Toca para cobrar', 'Tap to claim') } : { sub: L('Aquí verás tus misiones y sus premios.', 'Here you will see your quests and their prizes.'), siguiente: true };
        }
        if (pa) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        var bm = q('#btn-misiones'); if (bm && encima(bm)) return { el: bm, sub: L('Toca Misiones', 'Tap Quests') };
        var bg = q('[data-mg="btn-misiones"]'); if (bg && encima(bg)) return { el: bg, sub: L('Toca Misiones', 'Tap Quests') };
        return { el: q('#btn-menu-mas'), sub: L('Abre el menú', 'Open the menu') };
      } },
    { id: 'mejorar', n: 8, ico: '⬆️', premio: { oro: 20000, objs: { acel_15m: 1 } },
      tit: function () { return L('Mejora tu Castillo', 'Upgrade your Castle'); },
      txt: function () { return L('Mejorar edificios los hace más fuertes. El Castillo es el más importante: abre más parcelas y deja subir todo lo demás.', 'Upgrading buildings makes them stronger. The Castle matters most: it opens more plots and lets everything else level up.'); },
      base: function () { return { n: E().castillo || 1 }; },
      hecho: function (b) { return (E().castillo || 1) > b.n; },
      guia: function () {
        if (E().obraCastillo) return guiaTerminar('castillo');
        var bt = q('#panel-cuerpo [data-accion="mejorar-castillo"]');
        if (bt) return { el: traer(bt), sub: L('Toca Mejorar', 'Tap Upgrade') };
        var pa = panelAbierto();
        if (pa === 'castillo') {
          var ir = q('#panel-cuerpo [data-accion="tr-ir-campos"]') || q('#panel-cuerpo [data-accion="tr-ir-tropas"]');
          if (ir) return { el: traer(ir), sub: L('Te falta un requisito: toca «Ir»', 'A requirement is missing: tap «Go»') };
          return { sub: L('Mira lo que pide la mejora (en rojo lo que falta).', 'Check what the upgrade needs (missing items in red).'), siguiente: true };
        }
        if (pa) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        var iv = irVista('ciudad'); if (iv) return iv;
        var p = pantallaCastillo();
        return { punto: dentroPantalla(p) ? p : null, el: dentroPantalla(p) ? null : q('#btn-centrar'), sub: L('Toca tu Castillo', 'Tap your Castle') };
      } },
    { id: 'heroes', n: 9, ico: '🦸', premio: { objs: { libro_peq: 3 } },
      tit: function () { return L('Tus héroes', 'Your heroes'); },
      txt: function () { return L('Los héroes dirigen tus tropas y las hacen más fuertes. Asigna a Luna, la heroína que te regaló el reino.', 'Heroes lead your troops and make them stronger. Assign Luna, the heroine the kingdom gave you.'); },
      base: function () { return { n: (E().equipo || []).length }; },
      hecho: function (b) { return (E().equipo || []).length > b.n; },
      libre: function () { var e = E(), eq = e.equipo || [], ids = Object.keys(e.heroes || {}); for (var i = 0; i < ids.length; i++) if (eq.indexOf(ids[i]) < 0) return ids[i]; return null; },
      guia: function () {
        var id = this.libre();
        if (!id) return { sub: L('Todos tus héroes ya están asignados.', 'All your heroes are already assigned.'), siguiente: true };
        var a = q('#panel-cuerpo [data-accion="heroe-equipo"][data-id="' + id + '"]');
        if (a) return { el: traer(a), sub: L('Toca Asignar', 'Tap Assign') };
        var v = q('#panel-cuerpo [data-accion="heroe-ver"][data-id="' + id + '"]');
        if (v) return { el: traer(v), sub: L('Toca a ', 'Tap ') + (id === 'luna' ? 'Luna' : L('tu héroe', 'your hero')) };
        if (panelAbierto()) return { el: q('#panel-cerrar'), sub: L('Cierra esta ventana', 'Close this window') };
        return { el: q('#btn-heroes'), sub: L('Toca Héroes', 'Tap Heroes') };
      } },
    { id: 'defensa', n: 10, ico: '🛡️', info: true,
      tit: function () { return L('Protege tu ciudad', 'Protect your city'); },
      txt: function () { return L('Tu Escudo de Paz te protege los primeros días. Sube la Muralla y deja la Defensa en ON: así tus tropas defienden la ciudad si te atacan.', 'Your Peace Shield protects you for the first days. Upgrade the Wall and keep Defense ON: your troops will defend the city if attacked.'); },
      guia: function () {
        if (B().enMundo()) return irVista('ciudad');
        var es = q('#pill-escudo'), de = q('#btn-defensa');
        return { el: es || de, sub: es ? L('Aquí ves cuánto escudo te queda', 'Here you see how much shield is left') : L('Botón de Defensa', 'Defense button') };
      } },
    { id: 'fin', n: 10, ico: '🏆', modal: true, info: true, final: true, premio: { comida: 50000, madera: 50000, piedra: 50000, oro: 50000, objs: { acel_1h: 2, acel_15m: 2 } },
      tit: function () { return L('¡Ya sabes lo básico!', 'You know the basics!'); },
      txt: function () { return L('Tienes ciudad, ejército y héroes. Abajo verás misiones recomendadas para seguir creciendo (no son obligatorias). Puedes repasar el tutorial en Ajustes.', 'You have a city, an army and heroes. Below you will see recommended quests to keep growing (they are optional). You can replay the tutorial in Settings.'); } }
  ];
  var IDX = {}; PASOS.forEach(function (p, i) { IDX[p.id] = i; });
  var TOTAL = 10;

  // ---------- estado guardado del tutorial (en la partida) ----------
  // estado.tutorial = { paso, base, nuevo (1 = jugador nuevo: recibe premios), repaso, premios: {id:1}, fin, saltado, t }
  function T() { var e = E(); return e && e.tutorial; }
  function fresco(e) { var lg = e.logros || {}; return !e.regaloBienvenidaReclamado && (e.castillo || 1) <= 1 && !(lg.tropas > 0) && !(lg.recolectas > 0) && !(lg.campamentos > 0); }
  function iniciar(repaso) {
    var e = E(), t = e.tutorial || {};
    e.tutorial = { paso: 'hola', base: {}, nuevo: repaso ? (t.nuevo || 0) : 1, repaso: repaso ? 1 : 0, premios: t.premios || {}, fin: 0, saltado: 0, t: Date.now() };
    pasoEmpieza = Date.now(); B().guardar(); pintar();
  }
  function terminar(saltado) {
    var t = T(); if (!t) return;
    t.fin = 1; t.saltado = saltado ? 1 : 0; t.paso = ''; B().guardar(); quitar();
    if (saltado) B().consejo(L('📘 Puedes ver el tutorial cuando quieras en ⚙️ Ajustes.', '📘 You can replay the tutorial anytime in ⚙️ Settings.'));
  }
  var pasoEmpieza = Date.now(), confirmaSaltar = false;
  function irA(i) {
    var t = T(); var p = PASOS[i];
    if (!p) { terminar(false); return; }
    t.paso = p.id; t.base = p.base ? p.base() : {}; pasoEmpieza = Date.now(); confirmaSaltar = false; B().guardar();
  }
  function completar(p) {
    var t = T(), i = IDX[p.id];
    var dar = p.premio && t.nuevo && !t.repaso && !t.premios[p.id];
    if (dar) { t.premios[p.id] = 1; B().darPremio(p.premio); }
    B().sonar(p.final ? 'victoria' : 'magia');
    if (p.final) { terminar(false); if (dar) B().recompensas(L('Tutorial completado', 'Tutorial complete'), p.premio); historiaAlFinal(); return; }
    irA(i + 1);
    if (dar) B().recompensas(L('Paso cumplido', 'Step complete') + ': ' + p.tit(), p.premio);
  }

  /* v14.69: la historia del reino ya no sale al entrar: sale al terminar el tutorial, cuando se cierran los premios */
  function historiaAlFinal() {
    if (!window.TKHistoria || !(T() || {}).nuevo || (T() || {}).repaso) return; var n = 0;
    var iv = setInterval(function () { if (++n > 120) { clearInterval(iv); return; } if (hayVentanaQueTapa()) return; clearInterval(iv); try { TKHistoria.abrir(E().idioma); } catch (e) {} }, 500);
  }
  // ---------- dibujo: tarjeta, flecha y brillo ----------
  var raiz = null, foc = null, flecha = null, carta = null;
  function css() {
    if ($('tkt-css')) return;
    var s = document.createElement('style'); s.id = 'tkt-css';
    s.textContent = [
      'body.tkt-on #mision, body.tkt-on #flecha-mision { display: none !important; }',
      '#tkt { position: fixed; inset: 0; z-index: 9000; pointer-events: none; font-family: Georgia, "Times New Roman", serif; }',
      '#tkt .tkt-foco { position: fixed; border-radius: 14px; border: 3px solid #ffd76a; box-shadow: 0 0 0 200vmax rgba(12,8,3,.42), 0 0 18px 6px rgba(255,200,80,.85), inset 0 0 12px rgba(255,215,120,.6); transition: left .18s, top .18s, width .18s, height .18s; animation: tkt-pulso 1.3s ease-in-out infinite; }',
      '#tkt .tkt-foco.punto { border-radius: 50%; }',
      '#tkt .tkt-velo { position: fixed; inset: 0; background: rgba(12,8,3,.55); }',
      '@keyframes tkt-pulso { 0%,100% { transform: scale(1); } 50% { transform: scale(1.07); } }',
      '#tkt .tkt-flecha { position: fixed; width: 44px; height: 52px; margin-left: -22px; filter: drop-shadow(0 3px 4px rgba(0,0,0,.6)); animation: tkt-bota .75s ease-in-out infinite alternate; transition: left .18s, top .18s; }',
      '#tkt .tkt-flecha.arriba { transform: rotate(180deg); animation-name: tkt-bota2; }',
      '@keyframes tkt-bota { from { margin-top: -6px; } to { margin-top: 6px; } }',
      '@keyframes tkt-bota2 { from { margin-top: 6px; } to { margin-top: -6px; } }',
      '#tkt .tkt-carta { position: fixed; left: 50%; transform: translateX(-50%); width: min(92vw, 430px); box-sizing: border-box; pointer-events: auto; color: #3a2510;',
      '  background: linear-gradient(180deg, #f6e7c4 0%, #ead2a0 100%); border: 3px solid #a8782a; border-radius: 14px; padding: 12px 14px 11px 74px;',
      '  box-shadow: 0 0 0 2px #3a2510, 0 10px 28px rgba(0,0,0,.55), inset 0 0 22px rgba(160,110,40,.35); animation: tkt-entra .35s ease-out; }',
      '#tkt .tkt-carta.modal { top: 50% !important; bottom: auto !important; transform: translate(-50%,-50%); padding: 64px 18px 16px; text-align: center; }',
      '@keyframes tkt-entra { from { opacity: 0; margin-top: 14px; } to { opacity: 1; margin-top: 0; } }',
      '#tkt .tkt-med { position: absolute; left: 10px; top: 12px; width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 27px;',
      '  background: radial-gradient(circle at 35% 30%, #5a3a1a, #2a1808); border: 3px solid #e8c46a; box-shadow: 0 0 0 2px #3a2510, 0 3px 8px rgba(0,0,0,.5); }',
      '#tkt .modal .tkt-med { left: 50%; top: -36px; margin-left: -38px; width: 76px; height: 76px; font-size: 40px; }',
      '#tkt .tkt-cab { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }',
      '#tkt .tkt-tit { flex: 1; font-family: "Cinzel", Georgia, serif; font-weight: 700; font-size: 16px; color: #5a2e0a; letter-spacing: .3px; }',
      '#tkt .modal .tkt-cab { justify-content: center; } #tkt .modal .tkt-tit { font-size: 21px; flex: none; }',
      '#tkt .tkt-num { font-size: 11px; font-weight: 700; color: #f6e7c4; background: #7a4a18; border-radius: 9px; padding: 2px 7px; white-space: nowrap; }',
      '#tkt .tkt-txt { font-size: 14px; line-height: 1.35; margin: 0; }',
      '#tkt .tkt-sub { margin: 7px 0 0; font-size: 14.5px; font-weight: 700; color: #1d5a12; }',
      '#tkt .tkt-sub:before { content: "👉 "; }',
      '#tkt .tkt-barra { height: 5px; border-radius: 3px; background: rgba(90,46,10,.2); margin: 9px 0 0; overflow: hidden; }',
      '#tkt .tkt-barra i { display: block; height: 100%; background: linear-gradient(90deg, #3f8a26, #8ccf4a); border-radius: 3px; transition: width .4s; }',
      '#tkt .tkt-bts { display: flex; gap: 8px; justify-content: flex-end; align-items: center; margin-top: 8px; }',
      '#tkt .modal .tkt-bts { justify-content: center; margin-top: 14px; }',
      '#tkt button { font-family: inherit; cursor: pointer; border-radius: 9px; font-weight: 700; }',
      '#tkt .tkt-si { background: linear-gradient(180deg, #5cbf3a, #2f8a1c); color: #fff; border: 2px solid #1d5a12; padding: 8px 18px; font-size: 15px; text-shadow: 0 1px 1px rgba(0,0,0,.5); box-shadow: 0 3px 0 #1d4a10; }',
      '#tkt .modal .tkt-si { font-size: 17px; padding: 11px 30px; }',
      '#tkt .tkt-no { background: none; border: none; color: #7a4a18; font-size: 12.5px; text-decoration: underline; padding: 6px 4px; margin-right: auto; }',
      '#tkt .tkt-pregunta { font-size: 13.5px; font-weight: 700; margin: 8px 0 0; color: #7a1d10; }',
      '#tkt .tkt-premio { margin: 10px auto 0; display: inline-block; font-size: 13px; background: rgba(90,46,10,.12); border: 1px dashed #a8782a; border-radius: 8px; padding: 5px 10px; }',
      '@media (min-width: 900px) { #tkt .tkt-carta { width: 430px; } #tkt .tkt-txt { font-size: 15px; } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function quitar() { if (raiz) { raiz.remove(); raiz = null; foc = flecha = carta = null; } document.body.classList.remove('tkt-on'); }
  function ocultarGuia() { if (raiz) raiz.style.display = 'none'; }
  function asegurar() {
    css();
    if (!raiz) {
      raiz = document.createElement('div'); raiz.id = 'tkt';
      raiz.innerHTML = '<div class="tkt-foco"></div><svg class="tkt-flecha" viewBox="0 0 44 52"><path d="M22 51 L2 25 H14 V2 H30 V25 H42 Z" fill="#ffd76a" stroke="#5a2e0a" stroke-width="3" stroke-linejoin="round"/></svg><div class="tkt-carta"></div>';
      document.body.appendChild(raiz); foc = raiz.querySelector('.tkt-foco'); flecha = raiz.querySelector('.tkt-flecha'); carta = raiz.querySelector('.tkt-carta');
      carta.addEventListener('click', alTocarCarta);
    }
    raiz.style.display = ''; document.body.classList.add('tkt-on');
  }
  function alTocarCarta(ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-t'), p = PASOS[IDX[(T() || {}).paso]];
    B().sonar('click');
    if (a === 'saltar') { confirmaSaltar = true; ultimoHtml = ''; pintar(); return; }
    if (a === 'seguir') { confirmaSaltar = false; ultimoHtml = ''; pintar(); return; }
    if (a === 'saltar-si') { terminar(true); return; }
    if (a === 'sig' && p && p.alSig) { p.alSig(); ultimoHtml = ''; return; } /* v14.69 */
    if (a === 'sig' && p) { completar(p); ultimoHtml = ''; pintar(); return; }
  }

  // ventanas del juego que tapan la guía (se espera a que se cierren). Estas no tapan: son el juego o lo que el tutorial señala.
  var PROPIAS = { tkt: 1, juego: 1, flotantes: 1, relojes: 1, panel: 1, mundo: 1, marcha: 1, 'acelerar-elegir': 1, 'mundo-transicion': 1, arriba: 1, abajo: 1, lateral: 1, 'menu-grande': 1, 'barra-acciones': 1, consejo: 1 };
  function hayVentanaQueTapa() {
    if (B().oleada()) return true;
    var pa = $('pantalla'); if (pa && !pa.classList.contains('oculto')) return true;
    // cualquier otra ventana grande encima (cofre, historia, premios del mes, recompensas…): se espera a que el jugador la cierre
    var hijos = document.body.children, area = innerWidth * innerHeight * 0.35;
    for (var i = 0; i < hijos.length; i++) {
      var d = hijos[i]; if (PROPIAS[d.id] || d.classList.contains('oculto')) continue;
      var s = getComputedStyle(d); if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none' || +s.opacity < 0.05 || (s.position !== 'fixed' && s.position !== 'absolute')) continue;
      var r = d.getBoundingClientRect(); if (r.width * r.height > area) return true;
    }
    return false;
  }

  var ultimoHtml = '';
  function pintar() {
    var b = B(); if (!b || !b.listo()) { ocultarGuia(); return; }
    var t = T();
    if (!t || t.fin || !t.paso) { quitar(); return; }
    if (b.villa() !== 0 || hayVentanaQueTapa()) { ocultarGuia(); return; }
    var i = IDX[t.paso], p = PASOS[i]; if (!p) { terminar(false); return; }
    t.base = t.base || {};
    if (p.hecho && p.hecho(t.base)) { completar(p); return; }
    var g = (p.guia ? p.guia.call(p, t.base) : null) || {};
    var va = $('acelerar-elegir'); // la ventana de Acelerar se quedó abierta: primero se cierra
    if (visible(va) && !(g.el && va.contains(g.el))) g = { el: q('#ac-ok', va) || q('#ac-cerrar', va), sub: L('Cierra esta ventana', 'Close this window') };
    asegurar();
    // tarjeta
    var lento = Date.now() - pasoEmpieza > 75000; // si un paso se atasca, se puede pasar
    var sig = p.info || g.siguiente || t.repaso || lento || (p.sinAccion && p.sinAccion());
    var h = '<div class="tkt-med">' + p.ico + '</div><div class="tkt-cab"><div class="tkt-tit">' + p.tit() + '</div>' + (p.modal ? '' : '<span class="tkt-num">' + p.n + ' / ' + TOTAL + '</span>') + '</div>' +
      '<p class="tkt-txt">' + p.txt() + '</p>' + (g.sub && !p.info ? '<p class="tkt-sub">' + g.sub + '</p>' : '') +
      (p.final && t.nuevo && !t.repaso && !t.premios.fin ? '<div class="tkt-premio">🎁 ' + L('Premio final: recursos y aceleradores', 'Final prize: resources and speed-ups') + '</div>' : '') +
      (p.modal ? '' : '<div class="tkt-barra"><i style="width:' + Math.round((p.n - 1) / TOTAL * 100) + '%"></i></div>') +
      (confirmaSaltar ? '<p class="tkt-pregunta">' + L('¿Saltar el tutorial? Podrás verlo otra vez en Ajustes.', 'Skip the tutorial? You can see it again in Settings.') + '</p><div class="tkt-bts"><button class="tkt-no" data-t="seguir">' + L('No, seguir', 'No, continue') + '</button><button class="tkt-si" data-t="saltar-si">' + L('Sí, saltar', 'Yes, skip') + '</button></div>'
        : '<div class="tkt-bts">' + (p.final ? '' : '<button class="tkt-no" data-t="saltar">' + L('Saltar tutorial', 'Skip tutorial') + '</button>') +
          (p.id === 'hola' ? '<button class="tkt-si" data-t="sig">⚔️ ' + L('¡A la batalla!', 'To battle!') + '</button>' : p.final ? '<button class="tkt-si" data-t="sig">' + L('¡A jugar!', 'Let\'s play!') + '</button>' : sig ? '<button class="tkt-si" data-t="sig">' + (p.boton ? p.boton() : p.info ? L('Entendido', 'Got it') : L('Siguiente ›', 'Next ›')) + '</button>' : '') + '</div>');
    if (h !== ultimoHtml) { carta.innerHTML = h; ultimoHtml = h; }
    carta.classList.toggle('modal', !!p.modal);
    // brillo y flecha
    var r = null;
    if (!p.modal) {
      if (g.el && visible(g.el)) { var q0 = g.el.getBoundingClientRect(); r = { x: q0.left - 5, y: q0.top - 5, w: q0.width + 10, h: q0.height + 10, punto: false }; }
      else if (g.punto) r = { x: g.punto.x - 34, y: g.punto.y - 34, w: 68, h: 68, punto: true };
    }
    foc.style.display = r ? '' : 'none'; flecha.style.display = r ? '' : 'none';
    if (p.modal) { foc.style.display = ''; foc.className = 'tkt-velo'; foc.removeAttribute('style'); }
    else foc.className = 'tkt-foco' + (r && r.punto ? ' punto' : '');
    if (r) {
      foc.style.left = r.x + 'px'; foc.style.top = r.y + 'px'; foc.style.width = r.w + 'px'; foc.style.height = r.h + 'px';
      var cx = r.x + r.w / 2, arriba = r.y < 150; // si el objetivo está muy arriba, la flecha va debajo y apunta hacia arriba
      flecha.style.left = Math.max(24, Math.min(innerWidth - 24, cx)) + 'px';
      flecha.style.top = (arriba ? r.y + r.h + 6 : r.y - 58) + 'px';
      flecha.classList.toggle('arriba', arriba);
    }
    // la tarjeta va donde no tape el objetivo
    if (!p.modal) {
      var abajo = !r || (r.y + r.h / 2) < innerHeight * 0.52;
      carta.style.top = abajo ? 'auto' : Math.max(70, Math.min(120, innerHeight * 0.1)) + 'px';
      carta.style.bottom = abajo ? Math.max(96, innerHeight * 0.13) + 'px' : 'auto';
      if (abajo && r && r.y + r.h > innerHeight - Math.max(96, innerHeight * 0.13) - carta.offsetHeight - 10) { carta.style.bottom = 'auto'; carta.style.top = Math.max(70, r.y - carta.offsetHeight - 70) + 'px'; }
    } else { carta.style.top = ''; carta.style.bottom = ''; }
  }

  // ---------- arranque: solo jugadores nuevos ----------
  var listoDesde = 0;
  function revisar() {
    var b = B(); if (!b || !b.listo()) { listoDesde = 0; ocultarGuia(); return; }
    if (!listoDesde) listoDesde = Date.now();
    var e = E();
    if (!e.tutorial) {
      if (b.villa() !== 0 || !encendido()) return; // interruptor apagado: no se toca la partida
      // decide una sola vez por partida: los reinos que ya existían quedan marcados y nunca lo ven solos
      if (fresco(e)) e.tutorial = { paso: 'hola', base: {}, nuevo: 1, repaso: 0, premios: {}, fin: 0, saltado: 0, t: Date.now() };
      else e.tutorial = { fin: 1, viejo: 1, premios: {} };
      pasoEmpieza = Date.now(); b.guardar();
    }
    try { pintar(); } catch (er) { console.error('tutorial', er); ocultarGuia(); }
  }
  setInterval(revisar, 200);
  window.addEventListener('resize', function () { ultimoHtml = ''; });

  // ---------- Ajustes: «Ver tutorial» ----------
  setInterval(function () {
    var b = B(); if (!b || b.panel() !== 'ajustes' || !encendido()) return;
    var cu = $('panel-cuerpo'); if (!cu || cu.querySelector('#tkt-ajustes')) return;
    var d = document.createElement('div'); d.className = 'carta'; d.id = 'tkt-ajustes';
    d.innerHTML = '<h3>📘 ' + L('Tutorial de bienvenida', 'Welcome tutorial') + '</h3><p class="nota">' + L('Repasa paso a paso lo básico del juego.', 'Go over the game basics step by step.') + '</p><button class="comprar azul" type="button">' + L('Ver tutorial', 'Play tutorial') + '</button>';
    d.querySelector('button').addEventListener('click', function () { b.sonar('click'); var c = $('panel-cerrar'); if (c) c.click(); iniciar(true); });
    cu.insertBefore(d, cu.firstChild);
  }, 500);

  window.TkTutorial = { primeros: function () { var t = B() && T(); return !!(t && t.paso && !t.fin && ['hola', 'mundo', 'ataque', 'ataque2'].indexOf(t.paso) >= 0); }, /* v14.69: la primera batalla no la tapan otras ventanas */ _tapa: function () { return hayVentanaQueTapa(); }, _ir: function (id) { if (!T()) iniciar(false); irA(IDX[id]); }, /* solo pruebas */ iniciar: function () { iniciar(true); }, saltar: function () { terminar(true); }, pasos: PASOS, estado: function () { return T(); } };
})();
