// =====================================================================
//  CUENTAS: usuario + contraseña con Firebase, y partida guardada en la nube.
//  Cada jugador solo puede leer y escribir su propia partida (ver nube/firestore.rules).
// =====================================================================
var Cuentas = (function () {
  'use strict';
  var DOMINIO = 'jugador.tinykingdom.app'; // para convertir "usuario" en correo interno
  var listo = false, usuario = null, avisar = function () {};
  var db = null, auth = null, disponible = false;
  var pendiente = null, timer = null, nGuardado = 0;

  try {
    // Abierto con doble clic (file://): Firebase no funciona ahí, se juega como invitado
    if (location.protocol === 'file:' || typeof firebase === 'undefined') throw new Error('sin nube');
    firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.firestore();
    // algunas redes y el navegador de WhatsApp cortan la conexión normal: se detecta y se usa otra que sí pasa
    try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {}
    // Solo para pruebas en la computadora: usa el emulador local de Firebase
    if (/^(localhost|127.0.0.1)$/.test(location.hostname) && /emulador/.test(location.search)) {
      auth.useEmulator('http://127.0.0.1:9099');
      // el navegador de pruebas corta el canal abierto: en el emulador se pide de a poco
      try { db.settings({ experimentalForceLongPolling: true, experimentalAutoDetectLongPolling: false, merge: true }); } catch (e) {}
      db.useEmulator('127.0.0.1', 8080);
    }
    // el juego es solo con internet: no se guarda copia de la base de datos en el teléfono
    disponible = true;
  } catch (e) { disponible = false; }

  // v6.54: el Mundo mide MAPA_TAM × MAPA_TAM casillas y cada reino guarda su casilla exacta.
  // Los reinos guardados con el mapa viejo (coordenadas 0 a 99, sin el campo "mapa") se pasan a su lugar en el mapa nuevo.
  var MAPA_TAM = 800; /* v14.19 (dueño): 800 × 800, con el mapa de 300 de antes en el centro. Va junto con TAM_MUNDO y las reglas: ver js/tk-mapa800.js */
  // v7.40: la partida en la nube no puede pasar de ~1 MB. El correo (informes de batalla con su detalle) es lo que más pesa:
  // si la partida es muy grande, a la nube va con el correo recortado (en el teléfono se queda completo).
  var nubeLeida = false, errorGuardar = '', TOPE_PARTIDA = 700000, ultEnvio = 0, cuandoSale = 0;
  function partidaCorta(e) {
    var t = JSON.stringify(e);
    if (window.TkGuardado) { var pq = TkGuardado.empacar(e, t.length); if (pq !== e) { e = pq; t = JSON.stringify(e); } } /* v14.53: miles de armaduras, juntas y cortas */
    if (t.length < TOPE_PARTIDA || !Array.isArray(e.buzon)) return t;
    var c = {}; for (var k in e) c[k] = e[k];
    var importantes = function (m) { return m && (m.marcado || (m.premio && !m.reclamado)); };
    c.buzon = e.buzon.filter(function (m, i) { return i < 40 || importantes(m); }).map(function (m, i) {
      if (i < 15) return m; var x = {}; for (var j in m) x[j] = m[j]; x.cuerpo = String(m.cuerpo || '').slice(0, 300); return x;
    });
    t = JSON.stringify(c);
    if (t.length >= TOPE_PARTIDA) { c.buzon = c.buzon.filter(importantes).map(function (m) { var x = {}; for (var j in m) x[j] = m[j]; x.cuerpo = ''; return x; }); t = JSON.stringify(c); }
    return t;
  }
  function normAldea(x) { return TkMapa800.aldea(x); } /* v14.19: los reinos guardados con un mapa viejo, a su casilla del mapa de 800 (js/tk-mapa800.js) */
  function correoDe(texto) {
    var t = String(texto || '').trim().toLowerCase();
    return t.indexOf('@') >= 0 ? t : t + '@' + DOMINIO;
  }
  function nombreDe(u) {
    if (!u) return '';
    if (u.displayName) return u.displayName;
    var c = u.email || '';
    return c.slice(-DOMINIO.length - 1) === '@' + DOMINIO ? c.slice(0, -DOMINIO.length - 1) : c;
  }
  function usuarioValido(texto) {
    var t = String(texto || '').trim();
    if (t.indexOf('@') >= 0) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
    return /^[a-zA-Z0-9_.]{3,20}$/.test(t);
  }
  // Traduce errores de Firebase a una clave de TEXTOS
  function claveError(e) {
    var c = (e && e.code) || '';
    if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found' || c === 'auth/invalid-login-credentials') return 'e_clave';
    if (c === 'auth/email-already-in-use') return 'e_existe';
    if (c === 'auth/weak-password') return 'e_debil';
    if (c === 'tk/nombre-reservado') return 'e_reservado'; /* v9.81 */
    if (c === 'auth/invalid-email') return 'e_usuario';
    if (c === 'auth/network-request-failed') return 'e_red';
    if (c === 'auth/too-many-requests') return 'e_muchos';
    return 'e_general';
  }

  if (disponible) {
    auth.onAuthStateChanged(function (u) {
      if (window.TkSeguridad) { TkSeguridad._reiniciar(); if (u) TkSeguridad.hora().catch(function () {}); } /* mejora-seguridad: hora del servidor al entrar */
      if (usuario && (!u || u.uid !== usuario.uid)) { pendiente = null; clearTimeout(timer); nubeLeida = false; } /* v14.39: lo que faltaba por guardar era de la cuenta de antes: nunca se sube con la nueva */
      usuario = u;
      listo = true;
      try { if (u) localStorage.setItem('bk_sesion', '1'); else localStorage.removeItem('bk_sesion'); } catch (e) {}
      avisar(u);
    });
    // si la cuenta no contesta en 9 segundos, se sigue igual (sale la pantalla de entrar); si contesta después, entra sola
    setTimeout(function () { if (!listo) { listo = true; avisar(null); } }, (function () { try { return localStorage.getItem('bk_sesion') ? 20000 : 9000; } catch (e) { return 9000; } })()); /* v14.20: si ya habías entrado en este teléfono, se espera más antes de pedirte el usuario otra vez */
  } else listo = true;

  return {
    disponible: function () { return disponible; },
    listo: function () { return listo; },
    alCambiar: function (fn) { avisar = fn; if (listo) fn(usuario); },
    usuario: function () { return usuario; },
    nombre: function () { return nombreDe(usuario); },
    correo: function () { return usuario ? (usuario.email || '') : ''; },
    usuarioValido: usuarioValido,
    claveError: claveError,

    entrar: function (texto, clave) {
      return auth.signInWithEmailAndPassword(correoDe(texto), clave);
    },
    crear: function (texto, clave) {
      if (window.nombreReservado && nombreReservado(String(texto).split('@')[0])) return Promise.reject({ code: 'tk/nombre-reservado' }); /* v9.81 */
      return auth.createUserWithEmailAndPassword(correoDe(texto), clave).then(function (r) {
        var nombre = String(texto).trim();
        if (nombre.indexOf('@') < 0) return r.user.updateProfile({ displayName: nombre }).then(function () { return r; });
        return r;
      });
    },
    // Apple exige poder borrar la cuenta desde la app
    borrarCuenta: function (clave) {
      var u = usuario;
      if (!u) return Promise.reject(new Error('sin usuario'));
      var cred = firebase.auth.EmailAuthProvider.credential(u.email, clave);
      pendiente = null; clearTimeout(timer);
      return u.reauthenticateWithCredential(cred)
        .then(function () { return db.collection('aldeas').doc(u.uid).delete().catch(function () {}); })
        .then(function () { return db.collection('jugadores').doc(u.uid).delete(); })
        .then(function () { try { localStorage.removeItem('tinykingdom_v1_' + u.uid); localStorage.removeItem('bk_usuario'); } catch (e) {} return u.delete(); });
    },
    salir: function () { return this.guardarYa().catch(function () {}).then(function () { return auth.signOut(); }); },

    // Partida en la nube
    cargarPartida: function () {
      if (!usuario) return Promise.resolve(null);
      nubeLeida = false;
      // v7.40: { source: 'server' }: nunca se toma una copia vacía del caché como si fuera la de la nube
      return db.collection('jugadores').doc(usuario.uid).get({ source: 'server' }).then(function (d) {
        if (!d.exists) { nubeLeida = true; return null; }
        var x = d.data();
        try { var r = { estado: JSON.parse(x.partida), actualizado: x.actualizado || 0 }; nubeLeida = true; return r; }
        catch (e) { throw new Error('partida rota'); } // no se pisa: mejor no guardar que borrar el reino
      });
    },
    // Guarda con un poco de espera para no escribir a cada rato
    guardarPartida: function (estado, ya) {
      if (!usuario) return;
      pendiente = estado;
      /* v14.53 (dueño: «guardado al instante»): antes cada cosa que hacías volvía a empezar la espera de 8 s y podía no subir nunca mientras jugabas.
         Ahora lo importante sube ya (como mucho uno cada 2,2 s, para no pasar de los 30 por minuto del servidor) y lo demás en 3 s; la espera no se alarga. */
      var ahora = Date.now(), fuera = typeof document !== 'undefined' && document.visibilityState === 'hidden', falta = Math.max(0, 2200 - (ahora - ultEnvio)), cuando = ahora + (ya ? falta : Math.max(3000, falta));
      if (ya && (fuera || !falta)) { this.guardarYa(); return; }
      if (timer && cuandoSale <= cuando && cuandoSale > ahora - 1000) return;
      clearTimeout(timer); cuandoSale = cuando; timer = setTimeout(this.guardarYa.bind(this), cuando - ahora);
    },
    guardarYa: function () {
      clearTimeout(timer); timer = null;
      if (!usuario || !pendiente) return Promise.resolve();
      // v7.40 ARREGLO: si no se pudo leer tu reino de la nube, no se escribe encima (antes un reino nuevo podía borrar el de verdad)
      if (!nubeLeida) return Promise.resolve();
      var e = pendiente, yo = this, num = ++nGuardado; pendiente = null; ultEnvio = Date.now();
      var doc = { usuario: nombreDe(usuario).slice(0, 60), partida: partidaCorta(e), actualizado: Math.floor(e.actualizado || Date.now()), version: 1 };
      var uid = usuario.uid;
      function directo() { return db.collection('jugadores').doc(uid).set(doc); }
      /* mejora-seguridad: primero el guardián del servidor; «directo» solo mientras no esté publicado o en modo observar */
      var p = window.TkSeguridad ? TkSeguridad.guardar(doc).then(function (via) { if (via === 'directo') return directo(); }) : directo();
      return p.then(function () { errorGuardar = ''; }).catch(function (err) { errorGuardar = (err && err.code) || 'error'; try { console.warn('No se pudo guardar en la nube', err); } catch (x) {}
        if (!pendiente && num === nGuardado /* v14.13: si ya salió uno más nuevo, el viejo no se repite */ && usuario && usuario.uid === uid) { pendiente = e; clearTimeout(timer); cuandoSale = Date.now() + 20000; timer = setTimeout(yo.guardarYa.bind(yo), 20000); } }); /* no se pierde: se reintenta */
    },
    // v7.92: compras verificadas por el servidor que aún no se entregaron
    comprasPendientes: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('compras').where('uid', '==', usuario.uid).where('cobrada', '==', false).limit(20).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    marcarCompra: function (id) { return db.collection('compras').doc(id).update({ cobrada: true, cobradaEn: Date.now() }); },
    // v7.85: COPIA DE SEGURIDAD aparte (respaldos/{uid}): solo se escribe si el reino no es mucho menor que el último respaldo
    leerRespaldo: function () {
      if (!usuario) return Promise.resolve(null);
      return db.collection('respaldos').doc(usuario.uid).get({ source: 'server' }).then(function (d) {
        if (!d.exists) return null; var x = d.data();
        try { return { estado: JSON.parse(x.partida), progreso: x.progreso || 0, actualizado: x.actualizado || 0 }; } catch (e) { return null; }
      });
    },
    guardarRespaldo: function (estado, progreso) {
      if (!usuario || !nubeLeida) return Promise.resolve();
      return db.collection('respaldos').doc(usuario.uid).set({ partida: partidaCorta(estado), progreso: Math.floor(progreso || 0), actualizado: Date.now() }).catch(function () {});
    },
    nubeLeida: function () { return nubeLeida; },
    errorGuardar: function () { return errorGuardar; },

    // ---------------- MAPA DEL MUNDO Y ALIANZAS ----------------
    // Nombre que ven los demás: nunca el correo completo
    // v7.14: cambio de nombre (objeto de la tienda)
    cambiarNombre: function (n) { if (!usuario) return Promise.reject(new Error('sin cuenta')); return usuario.updateProfile({ displayName: String(n).slice(0, 30) }); },
    nombrePublico: function () {
      var n = nombreDe(usuario) || '';
      return (n.indexOf('@') >= 0 ? n.split('@')[0] : n).slice(0, 30) || '?';
    },
    // Lugar fijo de la aldea en el mapa (sale del id de la cuenta)
    lugar: function () {
      var s = usuario ? usuario.uid : 'x', h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return { x: 250 + 20 + (h % 260), y: 250 + 20 + (Math.floor(h / 260) % 260) }; /* v14.19: el mismo sitio de siempre, corrido al centro del mapa de 800 */
    },
    publicarAldea: function (d) {
      if (!usuario) return Promise.resolve();
      // v6.94: todo se limpia para que la nube lo acepte (números enteros y dentro de los límites de las reglas)
      function ent(v, mn, mx) { v = Math.floor(+v); if (!isFinite(v)) v = mn; return Math.max(mn, Math.min(mx, v)); }
      var nom = String(d.nombre || '?').slice(0, 30) || '?';
      var doc = { nombre: nom, nivel: ent(d.nivel, 1, 100000), poder: ent(d.poder, 0, 1000000000000000), x: ent(d.x, 0, MAPA_TAM - 1), y: ent(d.y, 0, MAPA_TAM - 1), mapa: MAPA_TAM,
        alianza: d.alianza || null, actualizado: Date.now(), escudo: ent(d.escudo, 0, 9e15) };
      var nb = +((window.TkBruma && TkBruma.hasta()) || 0); if (nb > Date.now()) doc.niebla = ent(nb, 0, Date.now() + 47 * 3600 * 1000); /* v13.41: Manto de Bruma (las reglas aceptan hasta 48 h) */
      // v7.08: puntos de Liquidación (total para siempre, y los de la temporada con su número)
      if (d.kp !== undefined) { doc.kp = ent(d.kp, 0, 1e15); doc.kpt = ent(d.kpt, 0, 1e15); doc.kps = ent(d.kps, 0, 1e9); }
      if (!d.minimo) {
        doc.defensa = ent(d.defensa, 0, 100000000);
        var e = d.espia || {}, es = {};
        ['nivelJ', 'castillo', 'muralla', 'heroes'].forEach(function (k) { if (e[k] !== undefined) es[k] = ent(e[k], 0, 1e9); });
        if (e.tropas && typeof e.tropas === 'object') { es.tropas = {}; Object.keys(e.tropas).slice(0, 40).forEach(function (k) { es.tropas[k] = ent(e.tropas[k], 0, 1e12); /* v10.37: antes 1e9 (límite oculto); el servidor admite 1e12 */ }); }
        // v8.32: las defensas fijas de la villa (muralla y torres) para la batalla del que ataca
        if (e.fd && typeof e.fd === 'object') es.fd = { a: ent(e.fd.a, 0, 1e15), v: ent(e.fd.v, 0, 1e15), t: ent(e.fd.t, 0, 1000), m: ent(e.fd.m, 0, 1000), p: ent(e.fd.p == null ? 100 : e.fd.p, 0, 100) };
        // v8.31: los recursos (los ve el espía)
        if (e.rec && typeof e.rec === 'object') { es.rec = {}; ['comida', 'oro', 'madera', 'piedra', 'hierro'].forEach(function (k) { if (e.rec[k] !== undefined) es.rec[k] = ent(e.rec[k], 0, 1e15); }); }
        // v8.16: el héroe defensor también viaja (antes se perdía y el que defendía peleaba sin su héroe)
        if (e.san) es.san = 1; /* v10.34 (auditoría): Defensa en OFF (antes se perdía y el servidor peleaba con todas tus tropas) */
        if (e.esc != null && isFinite(+e.esc)) es.esc = Math.round(Math.max(0.5, Math.min(4, +e.esc)) * 1000) / 1000; /* v10.34: investigación y armaduras del defensor */
        if (e.hd && typeof e.hd === 'object') { es.hd = { h: String(e.hd.h || '').slice(0, 30) }; ['n', 'c', 'a', 'v', 'fa', 'fv', 's'].forEach(function (k) { var v = +e.hd[k]; if (isFinite(v)) es.hd[k] = Math.max(-1e6, Math.min(1e6, Math.round(v * 10) / 10)); }); }
        try { var rt = window.TkRetratos && TkRetratos.mio(); if (rt) es.ret = rt; } catch (eR) {} /* v14.18: el retrato, para la tarjeta del mapa */
        doc.espia = es;
      }
      return db.collection('aldeas').doc(usuario.uid).set(doc);
    },
    // v6.94: reinos alrededor de unas coordenadas (aunque no estén entre los 150 más fuertes)
    aldeasCerca: function (x, y, r) {
      r = r || 4;
      /* v14.19: los que ya guardaron en el mapa de 800 y los que siguen con las coordenadas del de 300 */
      function pedir(x0, vale) { return db.collection('aldeas').where('x', '>=', x0 - r).where('x', '<=', x0 + r).limit(300).get().then(function (q) { return q.docs.map(function (d) { var a = d.data(); if (!vale(a.mapa)) return null; a.uid = d.id; return normAldea(a); }); }); }
      var l = [pedir(x, function (m) { return m === MAPA_TAM; })], xv = x - 250; if (xv > -r && xv < 300 + r) l.push(pedir(xv, function (m) { return m === 300; }).catch(function () { return []; }));
      return Promise.all(l).then(function (p) { return p[0].concat(p[1] || []).filter(function (a) { return a && Math.abs(a.y - y) <= r; }); });
    },
    aldeas: function () {
      // v6.94: los 150 más fuertes + los 150 que jugaron hace poco (así salen también los reinos nuevos)
      function lista(q) { return q.docs.map(function (d) { var x = normAldea(d.data()); x.uid = d.id; return x; }); }
      return Promise.all([
        db.collection('aldeas').orderBy('poder', 'desc').limit(150).get().then(lista),
        db.collection('aldeas').orderBy('actualizado', 'desc').limit(150).get().then(lista).catch(function () { return []; })
      ]).then(function (r) { var vistos = {}, out = []; r[0].concat(r[1]).forEach(function (a) { if (!vistos[a.uid]) { vistos[a.uid] = 1; out.push(a); } }); return out; });
    },
    // v6.34: buscar alianza por nombre o etiqueta (sin importar mayúsculas ni tildes)
    buscarAlianzas: function (texto) {
      function limpio(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
      var q = limpio(texto), tag = String(texto || '').trim().toUpperCase();
      var porTag = /^[A-Z0-9]{2,4}$/.test(tag) ? db.collection('alianzas').doc(tag).get().then(function (d) { return d.exists ? [d.data()] : []; }).catch(function () { return []; }) : Promise.resolve([]);
      var todas = db.collection('alianzas').orderBy('creada', 'desc').limit(400).get().then(function (r) { return r.docs.map(function (d) { return d.data(); }); });
      return Promise.all([porTag, todas]).then(function (r) {
        var vistos = {}, out = [];
        r[0].concat(r[1].filter(function (a) { return limpio(a.nombre).indexOf(q) >= 0 || limpio(a.tag).indexOf(q) >= 0; })).forEach(function (a) { if (a && !vistos[a.tag]) { vistos[a.tag] = 1; out.push(a); } });
        return out;
      });
    },
    // v6.34: ranking de todos los jugadores por poder
    rankingLiquidacion: function () {
      return db.collection('aldeas').orderBy('kp', 'desc').limit(100).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.uid = d.id; return normAldea(x); }); });
    },
    ranking: function () {
      return db.collection('aldeas').orderBy('poder', 'desc').limit(100).get().then(function (q) {
        return q.docs.map(function (d) { var x = normAldea(d.data()); x.uid = d.id; return x; });
      });
    },
    // v6.34: torneo semanal
    puntosTorneo: function (semana, datos) {
      if (!usuario) return Promise.resolve();
      var uid = usuario.uid; function directo() { return db.collection('torneos').doc(String(semana)).collection('puntos').doc(uid).set(datos); }
      return window.TkSeguridad && TkSeguridad.puntos ? TkSeguridad.puntos('torneos', semana, datos).then(function (v) { if (v === 'directo') return directo(); }) : directo(); /* fase 4: los apunta el servidor */
    },
    topTorneo: function (semana, n) {
      return db.collection('torneos').doc(String(semana)).collection('puntos').orderBy('puntos', 'desc').limit(n || 50).get().then(function (q) {
        return q.docs.map(function (d) { var x = d.data(); x.uid = d.id; return x; });
      });
    },
    // v7.76: torneo de temporada (14 días)
    puntosTemporada: function (id, datos) {
      if (!usuario) return Promise.resolve();
      var uid = usuario.uid; function directo() { return db.collection('temporadas').doc(String(id)).collection('puntos').doc(uid).set(datos); }
      return window.TkSeguridad && TkSeguridad.puntos ? TkSeguridad.puntos('temporadas', id, datos).then(function (v) { if (v === 'directo') return directo(); }) : directo(); /* fase 4 */
    },
    topTemporada: function (id, n) {
      return db.collection('temporadas').doc(String(id)).collection('puntos').orderBy('puntos', 'desc').limit(n || 50).get().then(function (q) {
        return q.docs.map(function (d) { var x = d.data(); x.uid = d.id; return x; });
      });
    },
    alianza: function (tag) {
      return db.collection('alianzas').doc(tag).get().then(function (d) { return d.exists ? d.data() : null; });
    },
    // v7.99: DONAR a la alianza: sube la experiencia (nivel) y el Mérito de Alianza que gasta el Canciller en bonificaciones
    donarAlianza: function (tag, xp, ma, r) { var yo = this; function directo() { return yo._donarDirecto(tag, xp, ma); } /* fase 4: con «r» (el recurso) la hace el servidor */
      return r && window.TkSeguridad && TkSeguridad.donar ? TkSeguridad.donar(tag, r).then(function (v) { if (v === 'directo') return directo(); }) : directo(); },
    _donarDirecto: function (tag, xp, ma) { var FV = firebase.firestore.FieldValue; return db.collection('alianzas').doc(tag).update({ xp: FV.increment(Math.floor(xp)), ma: FV.increment(Math.floor(ma)) }); },
    mejorarBonifAlianza: function (tag, k, nivel, costo) { var FV = firebase.firestore.FieldValue, u = { ma: FV.increment(-Math.floor(costo)) }; u['bonif.' + k] = nivel; return db.collection('alianzas').doc(tag).update(u); },
    alianzas: function () {
      return db.collection('alianzas').orderBy('creada', 'desc').limit(50).get().then(function (q) {
        return q.docs.map(function (d) { return d.data(); });
      });
    },
    miembros: function (tag) {
      return db.collection('aldeas').where('alianza', '==', tag).limit(60).get().then(function (q) {
        return q.docs.map(function (d) { var x = normAldea(d.data()); x.uid = d.id; return x; });
      });
    },
    crearAlianza: function (nombre, tag) {
      if (!usuario) return Promise.reject(new Error('sin usuario'));
      return db.collection('alianzas').doc(tag).set({
        nombre: nombre, tag: tag, lider: usuario.uid, liderNombre: this.nombrePublico(), creada: Date.now()
      });
    },
    borrarAlianza: function (tag) { return db.collection('alianzas').doc(tag).delete(); },
    // v8.04: expulsar de la alianza (Canciller o Vicecanciller)
    expulsarDeAlianza: function (tag, uid) { var d = {}; d['expulsados.' + uid] = Date.now(); return db.collection('alianzas').doc(tag).update(d); },
    ajustesAlianza: function (tag, datos) { return db.collection('alianzas').doc(tag).update(datos); },
    /* v11.42 (dueño: «mandé y se hicieron dos ataques»): el ataque lleva SIEMPRE el mismo número aunque se reintente; si ya llegó a la nube, no se crea otro */
    idAtaque: function () { return db.collection('ataques').doc().id; },
    atacar: function (r, id) { if (!id) return db.collection('ataques').add(r); var ref = db.collection('ataques').doc(id);
      return ref.set(r).then(function () { return ref; }, function (e) { return ref.get().then(function (s) { if (s.exists) return ref; throw e; }, function () { throw e; }); }); },
    ataquesNuevos: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('ataques').where('defensor', '==', usuario.uid).where('visto', '==', false).limit(20).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    marcarVisto: function (id) { return db.collection('ataques').doc(id).update({ visto: true }); },
    // ataques con marcha: el defensor los escucha en vivo; el atacante revisa los suyos
    escucharAtaques: function (fn) {
      if (!usuario) return function () {};
      return db.collection('ataques').where('defensor', '==', usuario.uid).where('resuelto', '==', false).limit(20)
        .onSnapshot(function (q) { fn(q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; })); }, function () {});
    },
    ataquesEnviados: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('ataques').where('atacante', '==', usuario.uid).where('cobrado', '==', false).limit(20).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    // v7.39: GUERRA DE LA ALIANZA (solo el Canciller): ataques de los últimos 7 días contra los miembros y hechos por ellos
    /* v8.51: ataques en camino contra compañeros de mi alianza (hoy y ayer) */
    ataquesAAliados: function (tag) {
      if (!usuario || !tag) return Promise.resolve([]);
      var ahora = Date.now(), dias = [new Date(ahora).toISOString().slice(0, 10), new Date(ahora - 86400000).toISOString().slice(0, 10)];
      return db.collection('ataques').where('alD', '==', tag).where('dia', 'in', dias).limit(60).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }).filter(function (x) { return !x.resuelto && !x.cancelado && (x.llega || 0) > Date.now() && x.defensor !== usuario.uid; }); });
    },
    guerraAlianza: function (tag) {
      if (!usuario || !tag) return Promise.resolve({ recibidos: [], hechos: [] });
      var dias = [], ahora = Date.now();
      for (var i = 0; i < 7; i++) dias.push(new Date(ahora - i * 86400000).toISOString().slice(0, 10));
      function leer(campo) {
        return db.collection('ataques').where(campo, '==', tag).where('dia', 'in', dias).limit(100).get()
          .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
      }
      return Promise.all([leer('alD'), leer('alA')]).then(function (r) { return { recibidos: r[0], hechos: r[1] }; });
    },
    leerAtaque: function (id) { return db.collection('ataques').doc(id).get().then(function (d) { var x = d.data(); x.id = d.id; return x; }); },
    resolverAtaque: function (id, datos) { return db.collection('ataques').doc(id).update(datos); },
    acelerarMarcha: function (id, llega) { return db.collection('ataques').doc(id).update({ llega: llega }); },
    cobrarAtaque: function (id) { return db.collection('ataques').doc(id).update({ cobrado: true }); },
    leerAldea: function (uid) { return db.collection('aldeas').doc(uid).get().then(function (d) { return d.exists ? normAldea(d.data()) : null; }); },
    // ---------------- REFUERZOS ENTRE ALIADOS ----------------
    enviarRefuerzo: function (r) { return db.collection('refuerzos').add(r); },
    refuerzosRecibidos: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('refuerzos').where('para', '==', usuario.uid).limit(30).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    refuerzosEnviados: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('refuerzos').where('de', '==', usuario.uid).limit(30).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    leerRefuerzo: function (id) {
      return db.collection('refuerzos').doc(id).get().then(function (d) { if (!d.exists) return null; var x = d.data(); x.id = d.id; return x; });
    },
    actualizarRefuerzo: function (id, datos) { return db.collection('refuerzos').doc(id).update(datos); },
    borrarRefuerzo: function (id) { return db.collection('refuerzos').doc(id).delete(); },
    pedirRefuerzos: function (tag) {
      if (!usuario) return Promise.reject(new Error('sin usuario'));
      return db.collection('pedidos').doc(usuario.uid).set({ nombre: this.nombrePublico(), alianza: tag, fecha: Date.now() });
    },
    quitarPedido: function () { return usuario ? db.collection('pedidos').doc(usuario.uid).delete() : Promise.resolve(); },
    pedidos: function (tag) {
      return db.collection('pedidos').where('alianza', '==', tag).limit(60).get()
        .then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; x.uid = x.uid || d.id; if (x.destino && x.fecha < 1797140000000 && typeof x.destino.x === 'number') { x.destino.x += 250; x.destino.y += 250; } /* v14.19: los pedidos hechos justo antes del cambio de mapa */ return x; }); });
    },
    // pedidos nuevos (v5.4): uno de tropas (_t) y uno de recursos (_r) por jugador
    crearPedido: function (sufijo, datos) { if (!usuario) return Promise.reject(new Error('sin usuario')); datos.uid = usuario.uid; return db.collection('pedidos').doc(usuario.uid + '_' + sufijo).set(datos); },
    quitarPedidoId: function (id) { return db.collection('pedidos').doc(id).delete(); },
    donarPedido: function (id, n, nombre, porRecurso) { var FV = firebase.firestore.FieldValue, u = { recibido: FV.increment(n), donantes: FV.arrayUnion(String(nombre).slice(0, 20) + '|' + n + '|' + Date.now()) }; Object.keys(porRecurso || {}).forEach(function (r) { if (porRecurso[r] > 0) u['recibidos.' + r] = FV.increment(Math.floor(porRecurso[r])); }); return db.collection('pedidos').doc(id).update(u); }, // v7.98: recibidos por recurso
    // casillas del mapa conquistadas (id 'x_y')
    casillas: function () {
      /* v14.19: las del mapa de 800 («m800_x_y») y las que sus dueños aún no han pasado (mapa viejo); si hay dos en la misma, vale la nueva */
      return db.collection('casillas').limit(1500).get().then(function (q) {
        var por = {}; q.docs.forEach(function (d) { var x = d.data(), nueva = d.id.indexOf('m800_') === 0; x.id = nueva ? d.id.slice(5) : TkMapa800.clave(d.id, x.mapa || 80); x.vieja = !nueva; if (!por[x.id] || nueva) por[x.id] = x; });
        return Object.keys(por).map(function (k) { return por[k]; });
      });
    },
    tomarCasilla: function (id, datos) { var dd = {}; for (var k in datos) dd[k] = datos[k]; dd.mapa = MAPA_TAM; return db.collection('casillas').doc('m800_' + id).set(dd); } /* v14.19: «m800_» para que no choque con las del mapa viejo */,
    soltarCasilla: function (id) { return Promise.all([db.collection('casillas').doc('m800_' + id).delete(), this.soltarCasillaVieja(id)]); },
    soltarCasillaVieja: function (id) { var p = id.split('_'), x = +p[0] - 250, y = +p[1] - 250; return x < 0 || y < 0 || x > 299 || y > 299 ? Promise.resolve() : db.collection('casillas').doc(x + '_' + y).delete().catch(function () {}); },
    // envíos de recursos dentro de la hermandad
    enviarRecursos: function (e) { /* mejora-seguridad fase 2: el envío lo crea el servidor (comprueba que tienes lo que mandas) */
      function directo() { return db.collection('envios').add(e); }
      return window.TkSeguridad && TkSeguridad.enviar ? TkSeguridad.enviar(e).then(function (via) { if (via === 'directo') return directo(); }) : directo(); },
    enviosRecibidos: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('envios').where('para', '==', usuario.uid).limit(20).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    borrarEnvio: function (id) { return db.collection('envios').doc(id).delete(); },
    // chat: canal 'global' o 'al_TAG' (cada canal guarda sus mensajes)
    escucharChat: function (canal, fn, desde) { /* desde (v14.24): solo lo posterior a esa hora; ahorra lecturas */
      if (!usuario) return function () {};
      var ms = db.collection('canales').doc(canal).collection('mensajes'); return (desde ? ms.where('fecha', '>', desde) : ms).orderBy('fecha', 'desc').limit(60)
        .onSnapshot({ includeMetadataChanges: true }, function (q) { if (q.metadata.fromCache) return; /* solo lo que confirma el servidor (no la caché de otra cuenta) */ fn(q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }).reverse()); }, function () { fn(null); });
    },
    // v6.57: chat privado: canal pv_<uidA>_<uidB> y una lista de conversaciones por jugador (privados/{uid}/conv/{otro})
    canalPrivado: function (otro) { return 'pv_' + [usuario.uid, otro].sort().join('_'); },
    escucharPrivados: function (fn) {
      if (!usuario) return function () {};
      return db.collection('privados').doc(usuario.uid).collection('conv').orderBy('fecha', 'desc').limit(20)
        .onSnapshot(function (q) { fn(q.docs.map(function (d) { var x = d.data(); x.uid = d.id; return x; })); }, function () { fn([]); });
    },
    avisarPrivado: function (otro, otroNombre, miNombre, texto) {
      var f = Date.now(), t = String(texto).slice(0, 200);
      return Promise.all([
        db.collection('privados').doc(otro).collection('conv').doc(usuario.uid).set({ nombre: String(miNombre).slice(0, 30), texto: t, fecha: f, nuevo: true }),
        db.collection('privados').doc(usuario.uid).collection('conv').doc(otro).set({ nombre: String(otroNombre).slice(0, 30), texto: t, fecha: f, nuevo: false })
      ]);
    },
    privadoVisto: function (otro) { return db.collection('privados').doc(usuario.uid).collection('conv').doc(otro).update({ nuevo: false }); },
    vaciarPrivados: function () { return db.collection('privados').doc(usuario.uid).collection('conv').get().then(function (q) { return Promise.all(q.docs.map(function (d) { return d.ref.delete(); })); }); },
    enviarChat: function (canal, m) { return db.collection('canales').doc(canal).collection('mensajes').add(m); },
    borrarChat: function (canal, id) { return db.collection('canales').doc(canal).collection('mensajes').doc(id).delete(); },
    // v6.84: regalos del dueño (solo la cuenta del dueño puede crearlos; ver nube/firestore.rules)
    enviarRegalo: function (g) { return db.collection('regalos').add(g); },
    // v7.07: SOPORTE: el jugador escribe, el dueño lee y responde (nadie ve el correo del dueño)
    enviarSoporte: function (d) { return db.collection('soporte').add(d); },
    misSoportes: function () { if (!usuario) return Promise.resolve([]); return db.collection('soporte').where('de', '==', usuario.uid).limit(30).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); }); },
    todosSoportes: function () { return db.collection('soporte').orderBy('fecha', 'desc').limit(60).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); }); },
    responderSoporte: function (id, txt) { return db.collection('soporte').doc(id).update({ respuesta: String(txt).slice(0, 600), respondido: Date.now(), ia: false }); },
    // v8.40: héroes lanzados (los decide el dueño)
    leerConfigHeroes: function () { return db.collection('config').doc('heroes').get().then(function (d) { return d.exists ? (d.data().lanzados || null) : null; }); },
    leerConfigJuego: function () { return db.collection('config').doc('heroes').get().then(function (d) { return d.exists ? d.data() : null; }); }, /* v8.41 */
    guardarConfigHeroes: function (l, arm, tr, vi, cab) { var o = { lanzados: (l || []).slice(0, 30).map(String), fecha: Date.now() }; if (Array.isArray(arm)) o.armaduras = arm.slice(0, 40).map(String); if (Array.isArray(tr)) o.tropas = tr.slice(0, 40).map(String); if (Array.isArray(vi)) o.villas = vi.slice(0, 4).map(Number); /* v10.52 */ if (cab && typeof cab === 'object') { o.cab = {}; Object.keys(cab).slice(0, 80).forEach(function (k) { var v = Math.round(+cab[k]); if (v > 0) o.cab[String(k)] = v; }); } /* v10.66: fechas de los objetos de caballero */ return db.collection('config').doc('heroes').set(o); },
    premioSoporteListo: function (id) { return db.collection('soporte').doc(id).update({ premioListo: Date.now() }); }, // v8.23
    /* v11.40: chat con Soporte: el jugador suma su mensaje (y la respuesta de la IA) al final; el dueño suma las suyas */
    seguirSoporte: function (id, hilo, premio) { var o = { hilo: hilo, ult: Date.now() }; if (premio) o.iaPremio = String(premio).slice(0, 400); return db.collection('soporte').doc(id).update(o); },
    seguirSoporteDueno: function (id, hiloEq) { return db.collection('soporte').doc(id).update({ hiloEq: hiloEq, ult: Date.now() }); },
    borrarSoporte: function (id) { return db.collection('soporte').doc(id).delete(); },
    regalosRecibidos: function () {
      if (!usuario) return Promise.resolve([]);
      return db.collection('regalos').where('para', '==', usuario.uid).limit(20).get().then(function (q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); });
    },
    borrarRegalo: function (id) { function directo() { return db.collection('regalos').doc(id).delete(); } /* mejora-seguridad: lo cobra el servidor (y lo apunta en su libro) */
      return window.TkSeguridad && TkSeguridad.pedir ? TkSeguridad.pedir({ accion: 'regalo', id: id }).then(function (v) { if (v === 'directo') return directo(); }) : directo(); },
    // v8.07: COMPENSACIONES del dueño por Correo (a un jugador o a todos)
    enviarCompensacion: function (d) { return db.collection('compensaciones').add(d); },
    /* v11.83 (dueño: «creé una cuenta nueva y no me llegó el link de Instagram»): antes se leían solo 40 compensaciones sin orden y la nueva podía quedarse fuera; ahora se leen las de todos y las tuyas por separado (sin índice nuevo) y se quitan las caducadas */
    misCompensaciones: function () { if (!usuario) return Promise.resolve([]); var col = db.collection('compensaciones'), ahora = Date.now(); function lista(q) { return q.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; }); }
      return Promise.all([col.where('para', '==', 'todos').limit(300).get().then(lista), col.where('para', '==', usuario.uid).limit(100).get().then(lista).catch(function () { return []; })]).then(function (r) { return r[0].concat(r[1]).filter(function (c) { return !c.vence || c.vence > ahora; }); }); },
    buscarJugador: function (nombre) {
      // v6.94: nombre exacto o que empiece así
      var t = String(nombre).trim(); function lista(q) { return q.docs.map(function (d) { var x = normAldea(d.data()); x.uid = d.id; return x; }); }
      return Promise.all([
        db.collection('aldeas').where('nombre', '==', t).limit(5).get().then(lista),
        db.collection('aldeas').where('nombre', '>=', t).where('nombre', '<', t + '\uf8ff').limit(10).get().then(lista).catch(function () { return []; })
      ]).then(function (r) { return r[0].concat(r[1]); });
    },
    reportar: function (r) { return db.collection('reportes').add(r); },
    borrarAldea: function () { return usuario ? db.collection('aldeas').doc(usuario.uid).delete() : Promise.resolve(); }
  };
})();
