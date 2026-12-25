/* Brother Kingdom · FORTALEZA DEL TORNEO (v15.11, dueño: «una fortaleza que yo la abra y la cierre, con tropas ilimitadas, para cuando haya torneos»; «sin recursos»)
 * Un solo documento en la nube: aldeas/fortaleza = { x, y, fuerza 1-3, desde, hasta… }. Solo lo escribe el dueño (firestore.rules).
 * Existe y no ha pasado «hasta» = abierta. La batalla la decide el servidor (nube/functions/combate/fortaleza.js): siempre pelea la guarnición
 * completa, no da recursos y los puntos van solo a los torneos de Liquidación. Aquí solo se enseña y se manda la marcha de siempre. */
(function () {
  'use strict';
  var ID = 'fortaleza', TAM = 800, HORA = 3600000;
  /* las mismas cantidades que en el servidor */
  var FUERZAS = {
    1: { es: 'Fácil', en: 'Easy', tropas: { espadachin: 20000, arquero: 20000, guardian: 10000 } },
    2: { es: 'Media', en: 'Medium', tropas: { espadachin: 200000, arquero: 200000, guardian: 100000, caballeria: 100000 } },
    3: { es: 'Difícil', en: 'Hard', tropas: { espadachin: 2000000, arquero: 2000000, guardian: 1000000, caballeria: 1000000 } }
  };
  var DURAS = [1, 2, 6, 12, 24, 48, 72, 168];
  var F = null, leido = 0, pidiendo = null, ocupado = false, form = { fuerza: 2, horas: 2, x: '', y: '' };

  function P() { return window.__tkFort; }
  function E() { return window.__tkEv; }
  function L(es, en) { return E() ? E().L(es, en) : es; }
  function num(n) { return E() ? E().num(n) : String(n); }
  function dueno() { return !!(E() && E().dueno()); }
  function uid() { var u = window.Cuentas && Cuentas.usuario && Cuentas.usuario(); return u ? u.uid : null; }
  function ref() { return window.firebase && firebase.firestore ? firebase.firestore().collection('aldeas').doc(ID) : null; }
  function el(id) { return document.getElementById(id); }
  function es(a) { return !!a && a.uid === ID; }
  function abierta(a) { return !!a && +a.hasta > Date.now(); }
  function fuerza(a) { return FUERZAS[a.fuerza] || FUERZAS[1]; }
  function total(f) { return Object.keys(f.tropas).reduce(function (n, k) { return n + f.tropas[k]; }, 0); }
  function falta(a) { return E().fmtLargo(Math.max(0, (a.hasta - Date.now()) / 1000)); }
  function nombre() { return L('Fortaleza del Torneo', 'Tournament Fortress'); }
  function vestir(d) { return Object.assign({}, d, { uid: ID, nombre: L('Fortaleza', 'Fortress') /* corto: en el mapa caben 14 letras */, alianza: null, escudo: 0 }); }

  // ---------- leer y poner en el mapa ----------
  function cargar(ya) {
    if (!uid() || !ref()) return Promise.resolve(F);
    if (pidiendo) return pidiendo;
    if (!ya && Date.now() - leido < 60000) return Promise.resolve(F);
    return (pidiendo = ref().get().then(function (d) { pidiendo = null; leido = Date.now(); usar(d.exists ? vestir(d.data()) : null); return F; }, function () { pidiendo = null; leido = Date.now() - 45000; return F; }));
  }
  function usar(d) {
    var antes = F, clave = function (a) { return a ? [a.x, a.y, a.fuerza, a.desde, a.hasta].join() : ''; };
    if (d && !abierta(d)) { if (dueno() && !ocupado) limpiar(d); d = null; }
    F = d; if (clave(antes) !== clave(F) && P()) P().poner(F);
    avisar(); boton();
  }
  /* se acabó el tiempo: cuando entra el dueño se borra sola y se suelta la casilla */
  function limpiar(d) { ref().delete().catch(function () {}); if (window.TkSitios) TkSitios.soltar(d.x, d.y).catch(function () {}); }
  /* las listas de reinos: la fortaleza no sale en rankings ni en el mapa después de cerrar */
  function envolver(k, quitar) {
    var o = window.Cuentas && Cuentas[k]; if (typeof o !== 'function' || o.__fort) return;
    var n = function () { return o.apply(this, arguments).then(function (l) { return Array.isArray(l) ? l.filter(function (a) { return !es(a) || (!quitar && abierta(a)); }).map(function (a) { return es(a) ? vestir(a) : a; }) : l; }); };
    n.__fort = true; if (o.__sinEquipo) n.__sinEquipo = true; Cuentas[k] = n;
  }
  function envolverTodo() { envolver('aldeas'); envolver('aldeasCerca'); envolver('ranking', true); envolver('rankingLiquidacion', true); }

  // ---------- avisos ----------
  function avisar() {
    if (!F || !E() || !E().listo()) return;
    var k = 'tk_fort_' + uid(), v = String(F.desde); try { if (localStorage.getItem(k) === v) return; localStorage.setItem(k, v); } catch (x) { return; }
    E().correo('correo', '🏰 ' + L('¡La Fortaleza del Torneo está abierta!', 'The Tournament Fortress is open!'), L('Torneos', 'Tournaments'),
      '<p>' + L('Está en el Mundo, en <b>X ' + F.x + ' · Y ' + F.y + '</b>. Se cierra en ' + falta(F) + '.', 'It is on the World map at <b>X ' + F.x + ' · Y ' + F.y + '</b>. It closes in ' + falta(F) + '.') + '</p><p>' + reglas() + '</p>');
    E().guardar(); E().consejo('🏰 ' + L('¡Fortaleza abierta! Búscala en el Mundo: X ' + F.x + ' · Y ' + F.y, 'Fortress open! Find it on the World map: X ' + F.x + ' · Y ' + F.y));
  }
  function reglas() { return L('Sus tropas nunca se acaban: ataca las veces que quieras. Las que mates suman en el Torneo de la Fortaleza, en el de Liquidación y en el de Alianza por liquidación. No da recursos y tus bajas son de verdad.', 'Its troops never run out: attack as often as you like. The ones you kill score in the Fortress Tournament, the Kill Tournament and in the Alliance Tournament by kills. It gives no resources and your losses are real.'); }
  function boton() {
    var m = el('mundo'), b = el('tkfor-ir'); if (!m) return;
    if (!F || !abierta(F) || !E()) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'tkfor-ir'; b.type = 'button'; b.setAttribute('data-tkfor', 'ir'); m.appendChild(b); }
    var t = '🏰 ' + L('Fortaleza', 'Fortress') + ' · ' + falta(F); if (b.textContent !== t) b.textContent = t;
  }

  // ---------- la tarjeta del mapa ----------
  function ficha(a) {
    if (F) a = F; if (!E()) return;
    var f = fuerza(a), d = document.createElement('div'), ab = abierta(a); d.id = 'ficha-ciudad';
    d.innerHTML = '<div class="fc-caja"><button class="fc-x" data-tkfor="x">✕</button><div class="fc-cab">🏰 ' + nombre() + '</div>' +
      '<div class="tkfor-dat"><div><small>' + L('Está en', 'Located at') + '</small><b>X ' + a.x + ' · Y ' + a.y + '</b></div><div><small>' + L('Fuerza', 'Strength') + '</small><b>' + L(f.es, f.en) + '</b></div><div><small>' + L('Tropas', 'Troops') + '</small><b>' + num(total(f)) + ' ♾️</b></div><div><small>' + L('Se cierra en', 'Closes in') + '</small><b id="tkfor-t">' + (ab ? falta(a) : L('Cerrada', 'Closed')) + '</b></div></div>' +
      '<p class="tkfor-txt">' + reglas() + '</p>' +
      '<div class="fc-botones"><button class="comprar rojo" data-tkfor="atacar"' + (ab ? '' : ' disabled') + '>⚔️ ' + L('Atacar', 'Attack') + '</button></div></div>';
    d.addEventListener('click', function (ev) { if (ev.target === d) P().cerrarFicha(); });
    el('mundo').appendChild(d);
  }
  function atacar() {
    if (!F || !abierta(F)) { E().consejo('🏰 ' + L('La Fortaleza ya cerró.', 'The Fortress has closed.')); return; }
    var no = P().puedeAtacar(F); if (no) { E().consejo(no); E().sonar('error'); return; }
    P().cerrarFicha(); P().marchar(F);
  }
  /* en el mapa: más grande que un reino, con un aro rojo y siempre con su nombre */
  function adornar(g, et) {
    if (g.children[0]) g.children[0].scale.multiplyScalar(1.45);
    if (window.THREE) { var aro = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.5, 32), new THREE.MeshBasicMaterial({ color: 0xff3b2a, depthWrite: false, transparent: true, opacity: 0.9 })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.05; g.add(aro); }
    if (et) { et.visible = true; et.position.y += 1.1; }
  }

  // ---------- panel del dueño (dentro de «Sacar torneo») ----------
  function cartaDueno() {
    if (!dueno()) return ''; guardarForm(); /* v15.12: tocar otra opción del panel no borra las coordenadas escritas */
    var h = '<div class="carta" id="tkfor-dueno"><b>🏰 ' + nombre() + '</b>';
    if (F && abierta(F)) return h + '<p class="nota">🟢 ' + L('Abierta en', 'Open at') + ' <b>X ' + F.x + ' · Y ' + F.y + '</b> · ' + L(fuerza(F).es, fuerza(F).en) + ' · ' + L('se cierra en ', 'closes in ') + falta(F) + '</p>' +
      '<button class="tkev-sacar tkev-pj" data-tkfor="cerrar">✖ ' + L('Cerrar fortaleza', 'Close fortress') + '</button></div>';
    return h + '<small class="nota">' + L('Un castillo en el Mundo con tropas que nunca se acaban. Lo que maten ahí suma en el Torneo de la Fortaleza y en los de Liquidación. Se cierra sola al acabar el tiempo.', 'A castle on the World map whose troops never run out. Kills there score in the Fortress Tournament and in Kill tournaments. It closes by itself when time is up.') + '</small>' +
      '<small class="nota">' + L('Coordenadas (0 a 799)', 'Coordinates (0 to 799)') + '</small><div class="tkev-fila"><input id="tkfor-x" type="text" inputmode="numeric" autocomplete="off" placeholder="X" value="' + form.x + '"><input id="tkfor-y" type="text" inputmode="numeric" autocomplete="off" placeholder="Y" value="' + form.y + '"><button data-tkfor="buscar">🎲 ' + L('Buscar sitio', 'Find a spot') + '</button></div>' +
      '<small class="nota">' + L('Fuerza', 'Strength') + '</small><div class="tkev-tipos tkev-dias">' + Object.keys(FUERZAS).map(function (k) { var f = FUERZAS[k]; return '<button data-tkfor="fuerza" data-f="' + k + '" class="' + (form.fuerza === +k ? 'activo' : '') + '"><span>' + L(f.es, f.en) + '</span><small>' + num(total(f)) + '</small></button>'; }).join('') + '</div>' +
      '<small class="nota">' + L('Dura', 'Lasts') + '</small><div class="tkev-tipos tkev-dias">' + DURAS.map(function (n) { return '<button data-tkfor="horas" data-h="' + n + '" class="' + (form.horas === n ? 'activo' : '') + '">' + (n < 24 ? n + ' h' : (n / 24) + ' ' + (n === 24 ? L('día', 'day') : L('días', 'days'))) + '</button>'; }).join('') + '</div>' +
      '<button class="comprar naranja tkev-sacar" data-tkfor="abrir">🏰 ' + L('Abrir fortaleza', 'Open fortress') + '</button></div>';
  }
  function repintar() { var c = el('tkfor-dueno'); if (c) c.outerHTML = cartaDueno(); }
  function guardarForm() { ['x', 'y'].forEach(function (k) { var i = el('tkfor-' + k); if (i) form[k] = i.value.replace(/\D/g, '').slice(0, 3); }); }
  /* un sitio libre cerca del castillo del dueño (de 4 a 12 casillas) */
  function buscar() {
    var m = P().miLugar();
    for (var i = 0; i < 600; i++) { var x = Math.round(m.x + (Math.random() - 0.5) * 24), y = Math.round(m.y + (Math.random() - 0.5) * 24); if (Math.max(Math.abs(x - m.x), Math.abs(y - m.y)) >= 4 && P().libre(x, y)) { form.x = String(x); form.y = String(y); ['x', 'y'].forEach(function (k) { var i = el('tkfor-' + k); if (i) i.value = form[k]; }); repintar(); return; } }
    E().consejo(L('No encontré un sitio libre cerca. Escribe las coordenadas.', 'No free spot found nearby. Type the coordinates.'));
  }
  /* v15.12 (dueño: «que en el correo que les llega a todos salgan las coordenadas que yo ponga»): el sitio que lleva el torneo.
     Abierta: el suyo. Cerrada: el que está escrito. { falta } = no ha puesto ninguno; { mal } = esa casilla no sirve */
  function sitio() {
    if (F && abierta(F)) return { x: F.x, y: F.y };
    guardarForm(); if (form.x === '' && form.y === '') return { falta: true }; var x = parseInt(form.x, 10), y = parseInt(form.y, 10);
    return x >= 1 && x <= TAM - 2 && y >= 1 && y <= TAM - 2 && P().libre(x, y) ? { x: x, y: y } : { mal: true };
  }
  function abrir() {
    if (ocupado) return; guardarForm(); var x = parseInt(form.x, 10), y = parseInt(form.y, 10);
    if (!(x >= 1 && x <= TAM - 2 && y >= 1 && y <= TAM - 2)) { E().consejo(L('Escribe las dos coordenadas, o toca «Buscar sitio».', 'Type both coordinates, or tap «Find a spot».')); E().sonar('error'); return; }
    var NO = L('Esa casilla está ocupada (un reino, una aldea, agua o montaña). Prueba otra.', 'That tile is taken (a kingdom, a village, water or mountain). Try another.');
    if (!P().libre(x, y)) { E().consejo(NO); E().sonar('error'); return; }
    var f = FUERZAS[form.fuerza], horas = form.horas;
    if (!window.confirm(L('¿Abrir la Fortaleza en X ' + x + ' · Y ' + y + '?\nFuerza: ' + f.es + ' (' + num(total(f)) + ' tropas)\nDura: ' + horas + ' h\n\nLes llega un aviso a todos.', 'Open the Fortress at X ' + x + ' · Y ' + y + '?\nStrength: ' + f.en + ' (' + num(total(f)) + ' troops)\nLasts: ' + horas + ' h\n\nEveryone gets a notice.'))) return;
    ocupado = true; E().consejo('⏳ ' + L('Abriendo…', 'Opening…')); var reservada = false;
    Cuentas.aldeasCerca(x, y, 1).then(function (l) {
      if (l.some(function (a) { return a.x === x && a.y === y && !es(a); })) throw new Error(NO);
      return TkSitios.reservar(x, y, 'castillo'); /* así nadie se muda encima */
    }).then(function (ok) {
      if (!ok) throw new Error(NO); reservada = true; var t = Date.now();
      var d = { nombre: 'Fortaleza del Torneo', nivel: 100, poder: 0, x: x, y: y, mapa: TAM, alianza: null, escudo: 0, actualizado: t, defensa: total(f), fuerza: form.fuerza, desde: t, hasta: t + horas * HORA, espia: { castillo: 30, muralla: 0, nivelJ: 100, tropas: f.tropas } };
      return ref().set(d).then(function () { ocupado = false; usar(vestir(d)); repintar(); E().sonar('listo'); E().consejo('🏰 ' + L('¡Fortaleza abierta!', 'Fortress open!')); });
    }).catch(function (er) { ocupado = false; if (reservada) TkSitios.soltar(x, y).catch(function () {}); E().sonar('error'); E().consejo('⚠️ ' + (er && er.message || er)); });
  }
  function cerrar() {
    if (ocupado || !F) return; var a = F;
    if (!window.confirm(L('¿Cerrar la Fortaleza?\nLas marchas que van de camino vuelven a casa sin pelear. Los puntos ganados se quedan.', 'Close the Fortress?\nMarches on the way return home without fighting. Points already scored stay.'))) return;
    ocupado = true;
    ref().delete().then(function () { ocupado = false; usar(null); repintar(); if (window.TkSitios) TkSitios.soltar(a.x, a.y).catch(function () {}); E().sonar('listo'); E().consejo('🏰 ' + L('Fortaleza cerrada.', 'Fortress closed.')); })
      .catch(function (er) { ocupado = false; E().consejo('⚠️ ' + L('No se pudo cerrar: ', 'Could not close: ') + (er && er.message || er)); });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tkfor]'); if (!b || !P() || !E()) return; var a = b.getAttribute('data-tkfor');
    if (a !== 'atacar') E().sonar('click');
    if (a === 'ir') { if (F) P().ir(F.x, F.y); }
    else if (a === 'x') P().cerrarFicha();
    else if (a === 'atacar') atacar();
    else if (!dueno()) return;
    else if (a === 'fuerza') { guardarForm(); form.fuerza = FUERZAS[b.getAttribute('data-f')] ? +b.getAttribute('data-f') : 2; repintar(); }
    else if (a === 'horas') { guardarForm(); form.horas = DURAS.indexOf(+b.getAttribute('data-h')) >= 0 ? +b.getAttribute('data-h') : 2; repintar(); }
    else if (a === 'buscar') buscar();
    else if (a === 'abrir') abrir();
    else if (a === 'cerrar') cerrar();
  });
  var s = document.createElement('style'); s.textContent = '#tkfor-ir{position:absolute;z-index:6;top:calc(env(safe-area-inset-top) + 92px);left:50%;transform:translateX(-50%);min-height:38px;padding:4px 14px;border-radius:999px;border:2px solid #ffcf6a;background:linear-gradient(#a32a1c,#5e120b);color:#fff;font:800 14px system-ui,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,.45);white-space:nowrap}' +
    '#ficha-ciudad .fc-botones [data-tkfor]{flex:1 1 100%;width:100%}.tkfor-dat{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}.tkfor-dat>div{text-align:center;padding:6px 4px;border-radius:10px;background:rgba(138,90,23,.18)}.tkfor-dat small,.tkfor-dat b{display:block}.tkfor-txt{margin:6px 0 10px;font-size:14px;line-height:1.35}';
  document.head.appendChild(s);

  envolverTodo(); document.addEventListener('DOMContentLoaded', envolverTodo);
  /* cada segundo solo se mueve el reloj; la nube se lee cada 2 minutos (cada minuto con el Mundo abierto) */
  setInterval(function () {
    if (!P() || !E() || !E().listo() || !uid()) return;
    if (F && !abierta(F)) usar(F);
    boton(); var t = el('tkfor-t'); if (t && F) t.textContent = falta(F);
    if (Date.now() - leido > (P().enMundo() ? 60000 : 120000)) cargar(true); else avisar();
  }, 1000);

  window.TkFortaleza = { sitio: sitio, donde: function () { return F && abierta(F) ? { x: F.x, y: F.y } : null; }, es: es, ficha: ficha, adornar: adornar, cartaDueno: cartaDueno, cargar: cargar, _usar: function (d) { usar(d ? vestir(d) : null); }, FUERZAS: FUERZAS };
})();
