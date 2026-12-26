/* Brother Kingdom · GUARDIÁN DE LA PARTIDA (rama mejora-seguridad, dic 2026)
 *
 * Antes: el teléfono escribía su partida (jugadores/{uid}.partida) directamente en Firestore, con las gemas, los recursos,
 * los objetos y hasta las marcas de dueño («gemasInfinitas», «oroInfinito»). Un teléfono trucado podía ponerse lo que quisiera.
 *
 * Ahora la partida se guarda a través de esta función (guardarPartida). En una transacción:
 *  1. Comprueba la sesión, el ritmo (máx. 30 guardados por minuto) y que la petición no sea repetida ni vieja (id de operación + versión).
 *  2. Pone la HORA DEL SERVIDOR (el reloj del teléfono no cuenta) y apunta si el teléfono iba adelantado.
 *  3. Quita las marcas de dueño a quien no es dueño.
 *  4. GEMAS con libro de cuentas del servidor (seguridad/{uid}): solo pueden subir lo que el servidor sabe que entró
 *     (compras verificadas y regalos del dueño) más un tope diario de gemas ganadas jugando (misiones, torneos…).
 *  5. Vigila recursos, objetos y tropas: si suben de forma imposible, lo apunta en «incidencias» para el panel del dueño.
 *  6. Guarda la partida y el libro de cuentas juntos. Si algo se corrigió, devuelve «fix» para que el teléfono lo aplique.
 *
 * Modos (config/seguridad.modo, lo cambia el dueño desde su panel):
 *   «observar» (por defecto): guarda todo como antes y solo APUNTA lo sospechoso (para probar sin riesgo).
 *   «aplicar»: corrige (gemas, marcas, números rotos) y las reglas de Firestore ya no dejan escribir la partida directamente.
 * Nunca se expulsa a nadie automáticamente: el dueño ve las incidencias y decide.
 */
'use strict';

const CORREOS_DUENO = ['maikelr@jugador.tinykingdom.app', 'maikelramirez55@jugador.tinykingdom.app'];
const HUELLAS_DUENO = ['04ffb008e35525eb03d5dea75e79bb0d8217c5aab3a3a8953ed15953563508c4', 'fd78fd09b2cd76c82a80675a4c758b65306b2309aaff68e598a4e344e7024bad', 'bc81ce5c754b6d193233a82763f34d3c63953a8f9f05d9060e46d2a9111790e2'];
const crypto = require('crypto');
function huella(c) { return crypto.createHash('sha256').update(String(c || '').toLowerCase()).digest('hex'); }
/* libre de vigilancia: el dueño (por su correo) y los socios del equipo (config/socios) */
function libre(A, uid, correo) { return esDueno(correo) || ((A && A.socios) || []).indexOf(String(uid)) >= 0; }
function esDueno(correo) { const c = String(correo || '').toLowerCase(); return !!c && (CORREOS_DUENO.indexOf(c) >= 0 || HUELLAS_DUENO.indexOf(huella(c)) >= 0); }

const TOPE_PARTIDA = 900000, MAX_MIN = 30, MAX_INC_DIA = 20, RELOJ_ADELANTADO = 120000, MAX_NUM = 1e15;
const AJUSTES = { modo: 'observar', topeGemasDia: 600, recHora: 5e7, tropasHora: 1e13, /* v13.05 (dueño): SIN tope de tropas nuevas por hora (antes 2e5 y 1e6); se sigue mirando que cada tropa espere su tiempo de cuartel */ objHora: 60, obrasVel: 5, invVel: 3, vipMin: 30,
  /* fase 4: puntos por hora que se dan por buenos en cada clasificación (además de lo que el servidor ve: tropas, obras, relojes, gemas, ataques) y poder extra (equipo, caballeros…) */
  ptsMain: 20000, ptsE: 0, ptsP: 20000, ptsCamp: 5000, ptsTemp: 20000, poderExtra: 3e6 };
const Obras = require('./obras.js'); /* fase 3 */
const TABLAS = require('./tablas.json'); /* v13.49: poder de cada tropa (Torneo de Entrenamiento por poder) */
const Entreno = require('./entreno.js'); /* entrenamiento: las tropas que salen antes de tiempo no pelean */
/* fase 2: lo que el servidor COBRA (relojes) y sus segundos y precio en gemas (igual que js/datos.js) */
const ACEL = { acel_1m: [60, 1], acel_5m: [300, 2], acel_15m: [900, 5], acel_1h: [3600, 10], acel_2h5: [9000, 15], acel_8h: [28800, 30], acel_12h: [43200, 35], acel_15h: [54000, 40], acel_24h: [86400, 60] };
const RE_OBJ = /^(acel_|inv_|obra_|acelerador$)/, /* v12.73: + aceleradores de obras (🔨) */ GEMAS_HORA = 20, HORAS_CUBO = 6, PASA_HERIDOS = 0.6;
const REC_PARTIDA = { oro: 'monedas', comida: 'comida', madera: 'madera', piedra: 'piedra', hierro: 'hierro' };
const RECS = ['monedas', 'comida', 'madera', 'piedra', 'hierro'];
const MARCAS = ['dueno', 'oroInfinito', 'gemasInfinitas'];

class Fallo extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
function no(codigo, msg) { throw new Fallo(codigo, msg); }
function dia(ms) { return new Date(ms).toISOString().slice(0, 10); }
function num(v) { v = +v; return isFinite(v) ? v : NaN; }
function aj(x) { const o = Object.assign({}, AJUSTES); x = x || {}; if (x.modo === 'aplicar' || x.modo === 'observar') o.modo = x.modo;
  ['ptsE'].forEach(function (k) { if (+x[k] === 0) o[k] = 0; });
  o.exigirAppCheck = x.exigirAppCheck === true; /* fase 5: sin App Check válido no se guarda (el dueño lo enciende cuando las apps lo tengan) */
  ['topeGemasDia', 'recHora', 'tropasHora', 'objHora', 'obrasVel', 'invVel', 'vipMin', 'ptsMain', 'ptsE', 'ptsP', 'ptsCamp', 'ptsTemp', 'poderExtra'].forEach(function (k) { const n = Math.floor(+x[k]); if (n > 0 && n < MAX_NUM && k !== 'tropasHora') o[k] = n; }); return o; } /* v13.05: el tope de tropas por hora ya no se puede volver a poner desde el panel */

/* config/seguridad se lee como mucho una vez por minuto por servidor (ahorra una lectura en cada guardado)
   v13.54: la memoria va POR BASE (antes era una sola y un servidor podía usar 1 minuto los ajustes de otro) y lee también
   config/servidor para saber si «ritmo-obras» está encendido (en s0 lo está si nadie lo apagó, igual que en el teléfono; si la base no tiene config/servidor, apagado = lo más estricto) */
const caches = new Map(), RITMO_T = require('./tablas.json').ritmo;
async function leerAjustes(db, ahora) {
  const cache = caches.get(db);
  if (cache && ahora - cache.t < 60000) return cache.a;
  let d = null, ds = null, dv = null; try { [d, ds, dv] = await Promise.all([db.collection('config').doc('seguridad').get(), db.collection('config').doc('socios').get().catch(function () { return null; }), db.collection('config').doc('servidor').get().catch(function () { return null; })]); } catch (e) { return cache ? cache.a : aj(null); } /* sin poder leer: lo último que se supo */
  const a = aj(d.exists ? d.data() : null), xs = ds && ds.exists ? ds.data() : {};
  a.socios = [].concat(xs.uids || [], xs.duenos || []).map(String); /* el dueño pidió que a los socios no se les vigile (igual que a él) */
  const sv = dv && dv.exists ? dv.data() : {}, fn = sv.funciones || {}, esS0 = sv.id === 's0';
  a.ritmo = 'ritmo-obras' in fn ? !!fn['ritmo-obras'] : (esS0 || !!(RITMO_T && RITMO_T.todos)); /* v13.58: encendido en todos salvo que el panel lo apague */
  caches.set(db, { t: ahora, a: a }); return a;
}
function _olvidarAjustes() { caches.clear(); }

/* resumen de lo que importa vigilar (se guarda en el libro, no la partida entera) */
function suma(o) { let s = 0; Object.keys(o || {}).forEach(function (k) { const n = num(o[k]); if (n > 0) s += n; }); return s; }
function resumen(e) {
  const r = { gemas: Math.max(0, num(e.gemas) || 0), obj: suma(e.mochila), tro: suma(e.tropas) };
  RECS.forEach(function (k) { r[k] = Math.max(0, num(e[k]) || 0); }); return r;
}
/* ===== FASE 2: LIBRO DE CONFIANZA =====
   El servidor lleva su propia copia de lo que importa: el ejército (todas las ciudades, en marcha, heridos y en cola), los recursos
   y los relojes. Solo sube con lo que el servidor sabe que entró (compras, regalos, envíos, botín) o con un ritmo máximo por hora
   (entrenar, producir, abrir cofres…). Lo que use el servidor (atacar, defender, enviar recursos, acelerar héroes) sale de AQUÍ,
   no de lo que diga el teléfono: un teléfono trucado ve sus números, pero no le sirven. */
function sumar(o, m, f) { Object.keys(m || {}).forEach(function (k) { const n = num(m[k]); if (n > 0 && n <= MAX_NUM && /^[a-z0-9_]{1,40}$/.test(k)) o[k] = (o[k] || 0) + Math.floor(n * (f || 1)); }); return o; }
function ciudades(e) { return [e].concat(((e.villas || {}).lista || []).map(function (v) { return v && v.datos; }).filter(function (x) { return x && typeof x === 'object'; })); }
function ejercito(e) {
  const o = {};
  ciudades(e).forEach(function (x) { sumar(o, x.tropas); sumar(o, x.reserva); sumar(o, x.heridos);
    Object.keys(x.marchaTropas || {}).forEach(function (id) { const m = x.marchaTropas[id]; sumar(o, m && m.tropas); });
    (Array.isArray(x.colaEntreno) ? x.colaEntreno : []).forEach(function (q) { if (Array.isArray(q) && typeof q[0] === 'string') sumar(o, { [q[0]]: (+q[1] || 0) * (+q[6] || 1) }); }); });
  return o;
}
function recursosDe(e) { const o = {}; ciudades(e).forEach(function (x) { RECS.forEach(function (k) { sumar(o, { [k]: x[k] }); }); }); return o; }
function relojesDe(e) { const o = {}; Object.keys(e.mochila || {}).forEach(function (k) { if (RE_OBJ.test(k)) sumar(o, { [k]: e.mochila[k] }); }); return o; }
function cubo(b, porHora, ahora) { const cap = porHora * HORAS_CUBO; if (!b || !(b.t > 0)) return { tok: cap, t: ahora }; return { tok: Math.min(cap, (b.tok || 0) + porHora * Math.max(0, ahora - b.t) / 3600000), t: ahora }; }
/* nuevo valor de confianza de cada cosa: si baja, se cree; si sube, solo lo que cubren los créditos y el cubo del ritmo */
function confiar(rep, prev, cred, b, porClave, peso) {
  const out = {}, exceso = []; let libre = 0, libreP = 0; /* v13.49: libreP = lo mismo pesado por el poder de cada tropa (Torneo de Entrenamiento) */ /* libre: lo que subió por el ritmo (entrenar, producir), sin créditos */
  Object.keys(Object.assign({}, prev, rep)).forEach(function (k) {
    const x = Math.max(0, rep[k] || 0), p = Math.max(0, prev[k] || 0); if (x <= p) { if (x > 0) out[k] = x; return; }
    let d = x - p; const c = Math.min(cred[k] || 0, d); if (c) { cred[k] -= c; if (!cred[k]) delete cred[k]; d -= c; }
    const bk = porClave ? (b[k] = b[k] || { tok: 0 }) : b, u = Math.min(bk.tok, d); bk.tok -= u; d -= u; libre += u; if (peso) libreP += u * (+peso[k] || 1);
    out[k] = x - d; if (d > 0) exceso.push(k + ' +' + Math.round(d));
  });
  return { out: out, exceso: exceso, libre: libre, libreP: libreP };
}
/* gastar algo que el servidor cobra (relojes, recursos de un envío, gemas). Vale lo que había antes del último guardado
   (el teléfono descuenta primero y a veces guarda antes de pedir), y se descuenta de los dos: no se puede gastar dos veces. */
function gastar(L, que, k, n) {
  n = Math.max(0, Math.floor(+n || 0)); if (!n) return true;
  if (que === 'gemas') { const hay = Math.max(L.gemas || 0, L.gemasAnt == null ? 0 : L.gemasAnt); if (n > hay) return false; L.gemas = Math.max(0, (L.gemas || 0) - n); L.gemasAnt = Math.max(0, (L.gemasAnt || 0) - n); return true; }
  const cur = L[que] || (L[que] = {}), ant = L[que + 'Ant'] || (L[que + 'Ant'] = {}), hay = Math.max(cur[k] || 0, ant[k] || 0);
  if (n > hay) return false; cur[k] = Math.max(0, (cur[k] || 0) - n); ant[k] = Math.max(0, (ant[k] || 0) - n); return true;
}
function tieneLibro2(L) { return !!(L && L.ej && L.rec && L.mo); }
function iniciarLibro2(L, ant) { L.ej = ejercito(ant || {}); L.rec = recursosDe(ant || {}); L.mo = relojesDe(ant || {}); L.cr = L.cr || { rec: {}, tro: {}, obj: {} }; L.bk = L.bk || {}; }
/* tope de tropas de un lado de la batalla con su libro (null = sin libro: como antes) */
/* v14.61: los héroes unidos a la marcha llevan tropas suyas (no están en el ejército del jugador): 500 × T² cada uno. «heroes» = cuántos héroes apuntó el servidor en esa marcha */
const ESC_TIPOS = [['miliciano', 'espadachin', 'guardian', 'caballeria_pesada', 'carro_hierro', 'muro_escudos'], ['arquero', 'ballestero', 'arquero_largo', 'tirador_elite', 'lanzallamas_real', 'trabuco_brasas']];
function margenHeroes(heroes) { const o = {}, n = Math.max(0, Math.min(3, Math.floor(+heroes || 0))); if (n) ESC_TIPOS.forEach(function (l) { l.forEach(function (k, i) { o[k] = n * 500 * (i + 1) * (i + 1); }); }); return o; }
/* v14.63: lo más que puede llevar una marcha: el doble de lo que da el Punto de reunión más alto del jugador (igual que maximoMarcha en js/juego.js). null = el servidor aún no conoce sus edificios */
function topeMarcha(L) { if (!L || !L.ob) return null; let nv = 0; Object.keys(L.ob).forEach(function (c) { Object.keys(L.ob[c] || {}).forEach(function (k) { const x = L.ob[c][k]; if (x && x.tipo === 'relevo') nv = Math.max(nv, +x.n || 0, (x.o && +x.o.nivel) || 0); }); }); return 2 * Math.max(5000, nv * 10000); }
function topeTropas(L, t, margen) { if (!tieneLibro2(L)) return null; const base = L.lis || L.ej, o = {}, cort = []; Object.keys(t || {}).forEach(function (k) { const n = Math.max(0, Math.floor(+t[k] || 0)), m = Math.min(n, (base[k] || 0) + ((margen || {})[k] || 0)); if (m > 0) o[k] = m; if (m < n) cort.push(k + ' ' + n + '→' + m); }); return { t: o, cort: cort }; }

/* números rotos (NaN, negativos o gigantes) en lo importante */
function numerosRotos(e) {
  const malos = [];
  ['gemas'].concat(RECS).forEach(function (k) { if (k in e) { const n = num(e[k]); if (!(n >= 0 && n <= MAX_NUM)) malos.push(k); } });
  ['mochila', 'tropas'].forEach(function (g) { Object.keys(e[g] || {}).forEach(function (k) { const n = num(e[g][k]); if (!(n >= 0 && n <= MAX_NUM)) malos.push(g + '.' + k); }); });
  return malos;
}
function arreglarNumeros(e, malos) { malos.forEach(function (k) { const p = k.split('.'); if (p.length === 2) e[p[0]][p[1]] = 0; else e[k] = 0; }); }

function libroNuevo() { return { creado: Date.now(), v: 0, op: '', gemas: null, gemasAnt: null, cr: { rec: {}, tro: {}, obj: {} }, bk: {}, cred: 0, credTot: 0, dia: '', jHoy: 0, t: 0, res: null, rl: { m: 0, n: 0 }, inc: { dia: '', n: 0 }, avisoReloj: 0 }; }

/* apunta una incidencia (como mucho MAX_INC_DIA por jugador y día, para no llenar la base de datos) */
function incidencia(t, db, L, uid, nombre, ahora, tipo, det, grave) {
  const d = dia(ahora); if (L.inc.dia !== d) L.inc = { dia: d, n: 0 }; if (L.inc.n >= MAX_INC_DIA) return; L.inc.n++;
  t.set(db.collection('incidencias').doc(), { uid: uid, nombre: String(nombre || '').slice(0, 40), tipo: tipo, det: String(det).slice(0, 300), grave: !!grave, t: ahora, visto: false });
}

/* sumar gemas que el servidor sabe que entraron (compras verificadas, regalos del dueño). Se usa dentro de otra transacción. */
/* «gemas» puede ser un número o { gemas, rec: {oro…}, tro: {tipo: n}, obj: {clave: n} } (regalos, compras con objetos, envíos) */
function sumarCredito(L, que, motivo, ahora) {
  const x = typeof que === 'object' && que ? que : { gemas: que };
  const gemas = Math.max(0, Math.floor(+x.gemas || 0)), rec = {}, tro = sumar({}, x.tro), obj = sumar({}, x.obj);
  Object.keys(x.rec || {}).forEach(function (k) { if (REC_PARTIDA[k]) sumar(rec, { [REC_PARTIDA[k]]: x.rec[k] }); });
  if (!gemas && !Object.keys(rec).length && !Object.keys(tro).length && !Object.keys(obj).length) return false;
  L.cr = L.cr || { rec: {}, tro: {}, obj: {} };
  L.cred = (L.cred || 0) + gemas; L.credTot = (L.credTot || 0) + gemas; sumar(L.cr.rec, rec); sumar(L.cr.tro, tro); sumar(L.cr.obj, obj);
  L.ultCred = { g: gemas, m: String(motivo || '').slice(0, 60), t: ahora }; return true;
}
async function acreditar(t, db, uid, que, motivo, ahora) {
  if (!uid) return; const ref = db.collection('seguridad').doc(String(uid)), d = await t.get(ref);
  const L = Object.assign(libroNuevo(), d.exists ? d.data() : {}); if (sumarCredito(L, que, motivo, ahora)) t.set(ref, L);
}

/* ===== GUARDAR ===== datos: { accion, partida (texto), op (id único), v (versión que tiene el teléfono), usuario } */
async function guardar(db, uid, correo, datos, ahora, extra) {
  extra = extra || {};
  const A = await leerAjustes(db, ahora), aplicar = A.modo === 'aplicar', dueno = libre(A, uid, correo);
  const accion = String(datos.accion || 'guardar');
  const refL = db.collection('seguridad').doc(uid), refJ = db.collection('jugadores').doc(uid);

  if (accion === 'hora') { /* al entrar: la hora del servidor, la versión y el modo */
    const d = await refL.get(); return { ok: true, ahora: ahora, v: d.exists ? (d.data().v || 0) : 0, modo: A.modo };
  }
  if (accion !== 'guardar') no('invalid-argument', 'Acción desconocida.');
  const texto = String(datos.partida || ''), op = String(datos.op || '');
  if (!texto || texto.length > TOPE_PARTIDA) no('invalid-argument', 'Partida vacía o demasiado grande.');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(op)) no('invalid-argument', 'Falta el id de la operación.');
  let e; try { e = JSON.parse(texto); } catch (x) { e = null; }
  if (!e || typeof e !== 'object' || Array.isArray(e)) no('invalid-argument', 'Partida rota: no se guarda (tu reino de la nube no se pisa).');
  const nombre = String(datos.usuario || '').slice(0, 60);

  return db.runTransaction(async function (t) {
    const dL = await t.get(refL); const nuevo = !dL.exists; const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {});
    /* repetida: la misma operación ya se guardó (el teléfono reintentó tras cortarse internet) → misma respuesta, nada más */
    if (L.op === op) return Object.assign({ ok: true, repetida: true, v: L.v, ahora: ahora }, L.resp || {});
    /* vieja o de otro aparato: la versión no coincide. Una petición antigua repetida no puede pisar lo nuevo. */
    if (datos.v != null && +datos.v !== L.v) return { ok: false, codigo: 'conflicto', v: L.v, ahora: ahora };
    /* ritmo */
    const m = Math.floor(ahora / 60000); if (!L.rl || L.rl.m !== m) L.rl = { m: m, n: 0 }; L.rl.n++;
    if (L.rl.n > MAX_MIN) { if (L.rl.n === MAX_MIN + 1) { incidencia(t, db, L, uid, nombre, ahora, 'ritmo', 'Más de ' + MAX_MIN + ' guardados en un minuto', false); t.set(refL, L); } return { ok: false, codigo: 'despacio', v: L.v, ahora: ahora }; }

    /* fase 5: App Check obligatorio (si el dueño lo encendió): sin él, no se guarda */
    if (A.exigirAppCheck && extra.sinAppCheck && !dueno) { if (ahora - (L.avisoACx || 0) > 86400000) { L.avisoACx = ahora; incidencia(t, db, L, uid, nombre, ahora, 'appcheck', 'Guardado sin App Check (app vieja o modificada)', false); t.set(refL, L); }
      return { ok: false, codigo: 'appcheck', v: L.v, ahora: ahora }; }
    /* fase 4: una vez por hora se mira el poder que publicó en el mapa (para ver si pasa del que el servidor sabe) */
    let poderPub = null; if (!dueno && ahora - (L.tPod || 0) > 3600000) { try { const dA = await t.get(db.collection('aldeas').doc(uid)); poderPub = dA.exists ? +dA.data().poder || 0 : null; } catch (x) { poderPub = null; } L.tPod = ahora; }
    /* primera vez con el guardián: el punto de partida de las gemas sale de la NUBE (lo último guardado), nunca de lo que manda el teléfono */
    if (L.gemas == null || !tieneLibro2(L) || !L.ob) {
      const dJ = await t.get(refJ); let ant = null; try { ant = dJ.exists ? JSON.parse(dJ.data().partida || '') : null; } catch (x) { ant = null; }
      if (L.gemas == null) { const r0 = ant ? resumen(ant) : resumen({ gemas: 20 }); L.gemas = r0.gemas; L.res = r0;
        if (r0.gemas > 20000 && !dueno) incidencia(t, db, L, uid, nombre, ahora, 'revisar', 'Empieza con ' + r0.gemas + ' gemas guardadas (compras verificadas: ' + (L.credTot || 0) + ')', false); }
      if (!tieneLibro2(L)) iniciarLibro2(L, ant);
      if (!L.ob) { Obras.iniciar(L, ant); L.tOb = ahora; }
    }
    if (L.dia !== dia(ahora)) { L.dia = dia(ahora); L.jHoy = 0; }
    const fix = {}; let corregido = false;

    /* 1) reloj: se apunta y la partida lleva SIEMPRE la hora del servidor */
    const tCli = num(e.actualizado);
    if (tCli > ahora + RELOJ_ADELANTADO && ahora - (L.avisoReloj || 0) > 3600000) { L.avisoReloj = ahora; incidencia(t, db, L, uid, nombre, ahora, 'hora', 'Reloj del teléfono adelantado ' + Math.round((tCli - ahora) / 60000) + ' min', false); }
    e.actualizado = ahora;
    /* 2) marcas de dueño */
    if (!dueno) { const con = MARCAS.filter(function (k) { return !!e[k]; });
      if (con.length) { incidencia(t, db, L, uid, nombre, ahora, 'dueno', 'Marcas de dueño en una cuenta normal: ' + con.join(', '), true); if (aplicar) { con.forEach(function (k) { e[k] = false; fix[k] = false; }); corregido = true; } } }
    /* 3) números rotos */
    const malos = numerosRotos(e); if (malos.length) { incidencia(t, db, L, uid, nombre, ahora, 'numeros', 'Valores imposibles: ' + malos.slice(0, 8).join(', '), true); if (aplicar) { arreglarNumeros(e, malos); corregido = true; fix.recargar = true; } }
    /* 4) gemas con libro de cuentas */
    L.gemasAnt = L.gemas;
    const r = resumen(e), base = L.gemas || 0, juego = Math.max(0, A.topeGemasDia - L.jHoy), permitido = base + (L.cred || 0) + juego;
    if (!dueno && r.gemas > permitido) {
      incidencia(t, db, L, uid, nombre, ahora, 'gemas', 'Gemas ' + base + ' → ' + r.gemas + ' (lo posible: ' + permitido + ')', r.gemas > permitido + 100);
      if (aplicar) { e.gemas = permitido; r.gemas = permitido; fix.gemas = permitido; corregido = true; }
    }
    const sube = r.gemas - base;
    if (sube > 0 && !dueno) { const deCred = Math.min(L.cred || 0, sube); L.cred = (L.cred || 0) - deCred; L.ev = L.ev || {}; L.ev.compra = (L.ev.compra || 0) + deCred; L.jHoy += Math.min(sube - deCred, Math.max(0, A.topeGemasDia - L.jHoy)); }
    L.gemas = dueno ? r.gemas : Math.min(r.gemas, permitido); /* en «observar» la partida se guarda tal cual, pero el libro solo cuenta lo posible */
    /* 5) fase 3: obras, castillo, muralla e investigación posibles con la hora del servidor y lo pagado (relojes, gemas) */
    let costes = {};
    if (dueno) { Obras.iniciar(L, e); L.tOb = ahora; }
    else {
      const rv = Obras.revisar(L, e, ahora, A, Obras.pagadoEntre(L.mo, relojesDe(e), L.gemasAnt, r.gemas), aplicar); costes = rv.costes;
      /* fase 4: lo que el servidor VE que hiciste (para los torneos): niveles, relojes y gemas gastados */
      L.ev = L.ev || {}; L.ev.obra = (L.ev.obra || 0) + rv.niveles; L.ev.gemas = (L.ev.gemas || 0) + Math.max(0, (L.gemasAnt || 0) - r.gemas);
      const moN = relojesDe(e); Object.keys(L.mo || {}).forEach(function (k) { const d = (L.mo[k] || 0) - (moN[k] || 0); if (d > 0) L.ev.acel = (L.ev.acel || 0) + d; });
      if (rv.malas.length) { incidencia(t, db, L, uid, nombre, ahora, 'obras', rv.malas.slice(0, 4).map(function (m) { return m.tipo + ' (ciudad ' + (+m.c + 1) + '): ' + m.motivo; }).join(' · '), true);
        if (aplicar) { fix.recargarNube = true; corregido = true; } }
    }
    /* 6) libro de confianza (fase 2): ejército, recursos y relojes. El servidor usa ESTOS números (batallas, envíos, acelerar). */
    L.recAnt = L.rec; L.moAnt = L.mo; L.cr = L.cr || { rec: {}, tro: {}, obj: {} }; L.bk = L.bk || {};
    if (!dueno) { const pr = Object.assign({}, L.rec || {}); Object.keys(costes).forEach(function (k) { if (k in pr || costes[k]) pr[k] = Math.max(0, (pr[k] || 0) - costes[k]); }); L.rec = pr; } /* lo que costaron las obras sale del libro */
    const ej = ejercito(e), rc = recursosDe(e), mo = relojesDe(e);
    if (dueno) { L.ej = ej; L.rec = rc; L.mo = mo; L.lis = Entreno.listas(e); L.ord = {}; }
    else {
      L.bk.tro = cubo(L.bk.tro, A.tropasHora, ahora); L.bk.obj = cubo(L.bk.obj, A.objHora, ahora); L.bk.rec = L.bk.rec || {};
      RECS.forEach(function (k) { L.bk.rec[k] = cubo(L.bk.rec[k], A.recHora, ahora); });
      const cE = confiar(ej, L.ej || {}, L.cr.tro, L.bk.tro, false, TABLAS.poder || {}), cR = confiar(rc, L.rec || {}, L.cr.rec, L.bk.rec, true), cM = confiar(mo, L.mo || {}, L.cr.obj, L.bk.obj, false);
      L.ej = cE.out; L.rec = cR.out; L.mo = cM.out; L.ev = L.ev || {}; L.ev.tro = (L.ev.tro || 0) + cE.libre; L.ev.trP = (L.ev.trP || 0) + cE.libreP; /* tropas nuevas = entrenadas (y su poder) */
      const en = Entreno.revisar(L, e, L.ej, ahora, L.moAnt, mo, !L.ord); L.lis = en.lis;
      if (en.bloqueadas.length) incidencia(t, db, L, uid, nombre, ahora, 'entreno', 'Tropas que salieron del cuartel antes de tiempo (no pelean hasta que pase su tiempo): ' + en.bloqueadas.slice(0, 5).map(function (b) { return b.tipo + ' ' + b.n; }).join(', '), true);
      const raros = [].concat(cE.exceso.length ? ['tropas: ' + cE.exceso.slice(0, 5).join(', ')] : [], cR.exceso.length ? ['recursos: ' + cR.exceso.join(', ')] : [], cM.exceso.length ? ['relojes: ' + cM.exceso.slice(0, 5).join(', ')] : []);
      if (raros.length) incidencia(t, db, L, uid, nombre, ahora, 'sospecha', 'Subida imposible (no se le cuenta para atacar, enviar ni acelerar): ' + raros.join(' · '), false);
    }
    L.poderMax = poderMaximo(L, A); /* fase 4: tope del poder que puede publicar en el mapa y el ranking */
    if (poderPub != null && poderPub > L.poderMax) incidencia(t, db, L, uid, nombre, ahora, 'poder', 'Publica ' + poderPub + ' de poder (lo posible: ' + L.poderMax + ')', poderPub > 2 * L.poderMax);
    if (extra.sinAppCheck && ahora - (L.avisoAC || 0) > 86400000) { L.avisoAC = ahora; L.sinAC = (L.sinAC || 0) + 1; contar(t, db, ahora, 'sin'); }
    if (!extra.sinAppCheck && ahora - (L.avisoACok || 0) > 86400000) { L.avisoACok = ahora; contar(t, db, ahora, 'con'); }
    L.res = r; L.t = ahora; L.v = (L.v || 0) + 1; L.op = op; L.resp = corregido ? { fix: fix } : {};
    t.set(refJ, { usuario: nombre, partida: JSON.stringify(e), actualizado: ahora, version: 1 });
    t.set(refL, L);
    return Object.assign({ ok: true, v: L.v, ahora: ahora, nuevo: nuevo }, L.resp);
  });
}

/* ===== ENVÍOS ENTRE ALIADOS (fase 2) =====
   Antes el teléfono creaba envios/{id} con lo que quisiera (hasta 100 millones de cada cosa) sin que nadie mirase si los tenía.
   Ahora lo crea el servidor: mismos aliados, y los recursos salen del libro de confianza del que envía y se le apuntan al que recibe. */
async function enviar(db, uid, correo, datos, ahora) {
  const A = await leerAjustes(db, ahora), aplicar = A.modo === 'aplicar', dueno = libre(A, uid, correo), e = datos.envio || {};
  const para = String(e.para || ''), op = String(datos.op || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(para) || para === uid) no('invalid-argument', 'Destino no válido.');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(op)) no('invalid-argument', 'Falta el id de la operación.');
  const rec = {}; let tot = 0;
  Object.keys(REC_PARTIDA).forEach(function (k) { const n = Math.max(0, Math.min(1e8, Math.floor(+((e.recursos || {})[k]) || 0))); rec[k] = n; tot += n; });
  if (!tot) no('invalid-argument', 'Elige cuánto quieres mandar.');
  const refL = db.collection('seguridad').doc(uid), refE = db.collection('envios').doc('e' + op.slice(1, 40));
  return db.runTransaction(async function (t) {
    const refP = db.collection('seguridad').doc(para); /* todas las lecturas antes de escribir (Firestore lo exige) */
    const [dE, dL, dA, dB, dP] = await Promise.all([t.get(refE), t.get(refL), t.get(db.collection('aldeas').doc(uid)), t.get(db.collection('aldeas').doc(para)), t.get(refP)]);
    if (dE.exists) return { ok: true, repetida: true, id: refE.id };
    const al = dA.exists ? dA.data().alianza : null;
    if (!al || !dB.exists || dB.data().alianza !== al) no('failed-precondition', 'Solo se envía a jugadores de tu misma alianza.');
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}), faltan = [];
    if (!dueno && tieneLibro2(L)) Object.keys(rec).forEach(function (k) { if (rec[k] && !gastar(L, 'rec', REC_PARTIDA[k], rec[k])) faltan.push(k); });
    else if (!dueno && aplicar) no('failed-precondition', 'Guarda tu partida y vuelve a intentarlo.');
    if (faltan.length) { incidencia(t, db, L, uid, e.deNombre, ahora, 'envio', 'Quiso enviar sin tenerlo: ' + faltan.map(function (k) { return k + ' ' + rec[k]; }).join(', '), true);
      if (aplicar) { t.set(refL, L); return { ok: false, codigo: 'sin-recursos', faltan: faltan }; } }
    const llega = Math.max(ahora + 5000, Math.min(ahora + 7200000, Math.floor(+e.llega || ahora)));
    const doc = { de: uid, deNombre: String(e.deNombre || '?').slice(0, 30), para: para, recursos: rec, alianza: al, fecha: ahora, llega: llega };
    if (e.carretas != null) doc.carretas = Math.max(0, Math.min(1e6, Math.floor(+e.carretas || 0)));
    t.set(refE, doc); if (dL.exists || tieneLibro2(L)) t.set(refL, L);
    const LP = Object.assign(libroNuevo(), dP.exists ? dP.data() : {}); if (sumarCredito(LP, { rec: rec }, 'envío de ' + uid, ahora)) t.set(refP, LP);
    return { ok: true, id: refE.id };
  });
}

/* ===== FASE 4: CLASIFICACIONES, TORNEOS Y ALIANZAS ===== */
const Eventos = require('./eventos.js'); /* v12.72 */
function poderMaximo(L, A) { let p = 0; Object.keys(L.ej || {}).forEach(function (k) { p += (L.ej[k] || 0) * (Obras.PODER[k] != null ? Obras.PODER[k] : 600); });
  return Math.round((p + Obras.poderObras(L.ob)) * 1.1 + A.poderExtra); }
const DIA_MS = 86400000;
/* qué clasificación es y cuándo empezó su periodo (las mismas fórmulas que el juego: semana desde el lunes, temporada de 14 días) */
function periodo(col, id, ahora) {
  if (col === 'temporadas') return { cat: 'Temp', ini: (+id * 14 - 3) * DIA_MS, fin: (+id * 14 + 11) * DIA_MS };
  const m = /^([ep]?)([0-9]{4,6})$/.exec(id); if (!m) return null;
  /* v12.71: la semana sale del número ('91' + semana % 10000): antes siempre era la semana en curso y el puesto final de la Campaña semanal no se podía pedir */
  if (/^91[0-9]{4}$/.test(id)) { const hoy = Math.floor((ahora / DIA_MS + 3) / 7), x = +id.slice(2), sem = hoy - (((hoy - x) % 10000) + 10000) % 10000; return { cat: 'Camp', ini: (sem * 7 - 3) * DIA_MS, fin: (sem * 7 + 4) * DIA_MS }; }
  if (id === '900000') return { cat: 'Camp', ini: null, fin: Infinity };
  const sem = +m[2]; return { cat: m[1] === 'e' ? 'E' : m[1] === 'p' ? 'P' : 'Main', ini: (sem * 7 - 3) * DIA_MS, fin: (sem * 7 + 4) * DIA_MS };
}
function ptsDe(cat, d, dPoder) { /* puntos que el servidor ve (los mismos pesos que PUNTOS_TORNEO del juego) */
  if (cat === 'E') return d.trP || 0; /* v13.49 (dueño): el Torneo de Entrenamiento va por poder, no por tropas */
  if (cat === 'P') return Math.max(0, dPoder);
  if (cat === 'Camp') return 0;
  return (cat === 'AliP' ? (d.trP || 0) : 2 * (d.tro || 0)) /* v15.04: Alianza por poder entrenado */ + 5 * (d.acel || 0) + 25 * (d.obra || 0) + 120 * (d.atk || 0) + (d.gemas || 0) + (d.compra || 0);
}
function resta(a, b) { const o = {}; Object.keys(a || {}).forEach(function (k) { o[k] = Math.max(0, (a[k] || 0) - ((b || {})[k] || 0)); }); return o; }
async function puntos(db, uid, correo, datos, ahora) {
  const A = await leerAjustes(db, ahora), aplicar = A.modo === 'aplicar', dueno = libre(A, uid, correo);
  const col = String(datos.col || ''), id = String(datos.id || ''), x = datos.datos || {};
  if (col !== 'torneos' && col !== 'temporadas') no('invalid-argument', 'Clasificación no válida.');
  const esEv = col === 'torneos' && Eventos.ID.test(id); /* v12.72: torneos que saca el dueño */
  if (!esEv && (col === 'temporadas' ? !/^[0-9]{3,6}$/.test(id) : !/^[ep]?[0-9]{4,6}$/.test(id))) no('invalid-argument', 'Clasificación no válida.');
  const pe = esEv ? await Eventos.periodo(db, id, ahora) : periodo(col, id, ahora); if (!pe || (pe.fin < ahora - (esEv ? 600000 : DIA_MS))) no('failed-precondition', 'Esa clasificación ya terminó.');
  if (esEv && pe.ini > ahora) no('failed-precondition', 'Ese torneo todavía no empieza.');
  if (esEv && (pe.cat === 'Liq' || pe.cat === 'For' || (pe.cat === 'Ali' && pe.ev && pe.ev.modo === 'liq'))) no('failed-precondition', 'Los puntos de Liquidación los suma el servidor.');
  const catP = pe.cat === 'Ali' ? (pe.ev && pe.ev.modo === 'ent' ? 'E' : pe.ini >= Eventos.ALI_PODER_DESDE ? 'AliP' : 'Main') : pe.cat; /* v13.80: la Alianza de Entrenamiento cuenta como el Entrenamiento */
  const pide = Math.max(0, Math.min(1e15, Math.floor(+x.puntos || 0)));
  const refL = db.collection('seguridad').doc(uid), refP = db.collection(col).doc(id).collection('puntos').doc(uid);
  return db.runTransaction(async function (t) {
    const [dL, dP, dAl] = await Promise.all([t.get(refL), t.get(refP), pe.cat === 'Ali' ? t.get(db.collection('aldeas').doc(uid)) : Promise.resolve(null)]);
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}); L.pt = L.pt || {}; L.ev = L.ev || {};
    const k = col.slice(0, 1) + id;
    /* la primera vez en este periodo: lo que ya tenía publicado vale hasta lo que da el ritmo desde que empezó */
    const ini = pe.ini != null ? Math.min(ahora, pe.ini) : (L.creado || ahora - 7 * DIA_MS);
    let pt = L.pt[k]; if (!pt) pt = { p: 0, ev: Object.assign({}, L.ev), pm: L.poderMax || 0, t: Math.max(ini, ahora - 14 * DIA_MS) };
    const ritmo = A['pts' + (catP === 'AliP' ? 'Main' : catP)] || 0, permitido = pt.p + ptsDe(catP, resta(L.ev, pt.ev), (L.poderMax || 0) - (pt.pm || 0)) + ritmo * Math.max(0, ahora - pt.t) / 3600000;
    let vale = pide;
    if (!dueno && pide > permitido + 1) { incidencia(t, db, L, uid, x.nombre, ahora, 'puntos', col + ' ' + id + ': pidió ' + pide + ' puntos (lo posible: ' + Math.floor(permitido) + ')', pide > permitido * 2 + 1000);
      if (aplicar || pt.fijo) vale = Math.floor(permitido); } /* v13.28: «fijo» = el dueño le corrigió los puntos; se recorta aunque esté en Observar */
    const doc = { nombre: String(x.nombre || '?').slice(0, 30) || '?', puntos: vale, alianza: typeof x.alianza === 'string' ? x.alianza.slice(0, 4) : null, actualizado: ahora };
    if (col === 'temporadas') doc.liq = Math.max(0, Math.min(vale, Math.floor(+x.liq || 0)));
    if (pe.cat === 'Ali') { const al = dAl && dAl.exists ? dAl.data().alianza : null; doc.alianza = typeof al === 'string' && /^[A-Z0-9]{2,4}$/.test(al) ? al : null; } /* la alianza la dice su aldea, no el teléfono */
    t.set(refP, doc);
    L.pt[k] = { p: dueno ? vale : Math.min(vale, Math.floor(permitido)), ev: Object.assign({}, L.ev), pm: L.poderMax || 0, t: ahora }; if (pt.fijo) L.pt[k].fijo = 1;
    Object.keys(L.pt).forEach(function (q) { if (ahora - (L.pt[q].t || 0) > 30 * DIA_MS) delete L.pt[q]; }); /* las viejas se olvidan */
    if (dL.exists || L.inc.n) t.set(refL, L);
    return { ok: true, puntos: vale, recortado: vale < pide };
  });
}
/* donar a la alianza: 100.000 de un recurso (del libro), como mucho 10 al día, y la alianza sube 100 de exp. y 100 de mérito */
const DONAR = { cant: 100000, xp: 100, ma: 100, dia: 10 };
async function donar(db, uid, correo, datos, ahora) {
  const A = await leerAjustes(db, ahora), aplicar = A.modo === 'aplicar', dueno = libre(A, uid, correo), tag = String(datos.tag || ''), r = String(datos.r || '');
  if (!/^[A-Z0-9]{2,4}$/.test(tag) || !REC_PARTIDA[r]) no('invalid-argument', 'Donación no válida.');
  const refL = db.collection('seguridad').doc(uid), refA = db.collection('alianzas').doc(tag);
  return db.runTransaction(async function (t) {
    const [dL, dA, dYo] = await Promise.all([t.get(refL), t.get(refA), t.get(db.collection('aldeas').doc(uid))]);
    if (!dA.exists || !dYo.exists || dYo.data().alianza !== tag) no('failed-precondition', 'No eres de esa alianza.');
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}), hoy = dia(ahora); if (!L.don || L.don.dia !== hoy) L.don = { dia: hoy, n: 0 };
    if (!dueno && L.don.n >= DONAR.dia) no('failed-precondition', 'Ya donaste ' + DONAR.dia + ' veces hoy. Vuelve mañana.');
    if (!dueno && tieneLibro2(L) && !gastar(L, 'rec', REC_PARTIDA[r], DONAR.cant)) { incidencia(t, db, L, uid, '', ahora, 'donar', 'Quiso donar ' + DONAR.cant + ' ' + r + ' sin tenerlos', true);
      if (aplicar) { t.set(refL, L); return { ok: false, codigo: 'sin-recursos' }; } }
    if (!dueno && aplicar && !tieneLibro2(L)) no('failed-precondition', 'Guarda tu partida y vuelve a intentarlo.');
    L.don.n++; const a = dA.data();
    t.update(refA, { xp: (+a.xp || 0) + DONAR.xp, ma: (+a.ma || 0) + DONAR.ma }); t.set(refL, L);
    return { ok: true, xp: DONAR.xp, ma: DONAR.ma };
  });
}

/* fase 5: cuántos jugadores guardan cada día con y sin App Check (uno por jugador y día, para saber cuándo se puede exigir) */
let FV = null; try { FV = require('firebase-admin').firestore.FieldValue; } catch (e) { FV = null; }
function contar(t, db, ahora, k) { if (!FV) return; t.set(db.collection('medidas').doc('ac_' + dia(ahora) + '_' + Math.floor(Math.random() * TROZOS_AC)), { [k]: FV.increment(1) }, { merge: true }); }
/* v15.21: repartido en trozos. Va dentro del guardado: si 1000 jugadores entran a la vez, un solo documento frenaría su primer guardado */
const TROZOS_AC = 20;
async function appCheckDia(db, x) { const l = [db.collection('config').doc('seguridadDia_' + x).get()]; for (let i = 0; i < TROZOS_AC; i++) l.push(db.collection('medidas').doc('ac_' + x + '_' + i).get());
  const o = {}; (await Promise.all(l)).forEach(function (d) { const y = d.exists ? d.data() : {}; ['con', 'sin'].forEach(function (k) { if (+y[k] > 0) o[k] = (o[k] || 0) + (+y[k]); }); }); return o; }

/* ===== FASE 5: PREMIOS DE LOS TORNEOS =====
   El puesto lo dice el servidor (con los puntos que él mismo escribió), una sola vez por torneo, y lo que da en gemas, oro y relojes
   entra en el libro. Así nadie se da a sí mismo el premio del 1.º ni lo cobra dos veces. */
/* v11.50: los mismos rangos, oro y aceleradores que PREMIOS_TORNEO y PREMIOS_TX de js/juego.js (los cofres de 500.000 los cubre el ritmo de recursos al abrirlos) */
const PREMIO_ORO = {
  Main: [[1, 300000, { acel_15m: 1, acel_1h: 20, acel_8h: 5, acel_24h: 2 }], [2, 200000, { acel_1h: 16, acel_8h: 4, acel_24h: 1 }], [3, 150000, { acel_1h: 12, acel_8h: 3, acel_24h: 1 }], [5, 100000, { acel_1h: 10, acel_8h: 2 }],
    [10, 70000, { acel_1h: 8, acel_8h: 1 }], [20, 40000, { acel_1h: 6 }], [50, 25000, { acel_1h: 4 }], [100, 12000, { acel_1h: 2 }], [1e9, 5000, { acel_15m: 2 }]],
  E: [[1, 200000, { acel_15m: 1, acel_1h: 12, acel_8h: 3, acel_24h: 1 }], [2, 130000, { acel_1h: 10, acel_8h: 2 }], [3, 100000, { acel_1h: 8, acel_8h: 2 }], [5, 70000, { acel_1h: 6, acel_8h: 1 }],
    [10, 50000, { acel_1h: 5 }], [20, 30000, { acel_1h: 4 }], [50, 15000, { acel_1h: 3 }], [100, 8000, { acel_1h: 2 }], [1e9, 3000, { acel_15m: 2 }]] };
PREMIO_ORO.P = PREMIO_ORO.E;
/* v12.71: podio de la Campaña semanal (el mismo oro que PREMIOS_CAMP del juego; sin gemas) */
PREMIO_ORO.Camp = [[1, 150000, { acel_24h: 1 }], [2, 100000, { acel_8h: 2 }], [3, 70000, { acel_8h: 1 }], [1e9, 0, {}]];
PREMIO_ORO.Liq = PREMIO_ORO.E; PREMIO_ORO.For = PREMIO_ORO.E; /* v15.11: Torneo de la Fortaleza, individual */ /* v12.72: torneos del dueño, sin gemas. Ali: por el puesto de tu ALIANZA (cada miembro que sumó) */
PREMIO_ORO.Ali = [[1, 150000, { acel_1h: 10, acel_8h: 2 }], [2, 100000, { acel_1h: 8, acel_8h: 1 }], [3, 80000, { acel_1h: 6, acel_8h: 1 }], [5, 50000, { acel_1h: 4 }], [10, 30000, { acel_1h: 3 }], [1e9, 3000, { acel_15m: 2 }]];
const GEMAS_PODIO = [2000, 1200, 800], MIN_GEMAS_TORNEO = 30000;
async function puesto(db, uid, correo, datos, ahora) {
  const col = String(datos.col || ''), id = String(datos.id || '');
  if (col !== 'torneos' && col !== 'temporadas') no('invalid-argument', 'Clasificación no válida.');
  const esEv = col === 'torneos' && Eventos.ID.test(id); /* v12.72 */
  if (!esEv && (col === 'temporadas' ? !/^[0-9]{3,6}$/.test(id) : !/^[ep]?[0-9]{4,6}$/.test(id))) no('invalid-argument', 'Clasificación no válida.');
  const pe = esEv ? await Eventos.periodo(db, id, ahora) : periodo(col, id, ahora); if (!pe || !(pe.fin <= ahora)) no('failed-precondition', 'Esa clasificación todavía no ha terminado.');
  const refL = db.collection('seguridad').doc(uid), puntosCol = db.collection(col).doc(id).collection('puntos');
  const eq = await require('./equipo.js').equipo(db); /* v12.34 (dueño): el equipo no cuenta en los premios */
  return db.runTransaction(async function (t) {
    const [dL, dYo, top] = await Promise.all([t.get(refL), t.get(puntosCol.doc(uid)), t.get(puntosCol.orderBy('puntos', 'desc').limit(pe.cat === 'Ali' ? 500 : 100))]);
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}); L.premios = L.premios || {};
    const k = col.slice(0, 1) + id, lista = top.docs.map(function (d) { const x = d.data(); return { uid: d.id, nombre: x.nombre, puntos: x.puntos || 0, alianza: x.alianza || null }; }).filter(function (x) { return x.uid === uid || !eq.has(x.uid) || require('./equipo.js').esNormal(x.nombre); });
    const i = lista.findIndex(function (x) { return x.uid === uid; }), yo = dYo.exists ? dYo.data() : {}; let pos = i >= 0 ? i + 1 : 101, top3 = lista.slice(0, 3);
    if (pe.cat === 'Ali') { /* v12.72: puesto de tu alianza por la suma de sus miembros */
      const por = {}; lista.forEach(function (x) { if (x.alianza && x.puntos > 0) por[x.alianza] = (por[x.alianza] || 0) + x.puntos; });
      const als = Object.keys(por).map(function (k) { return { nombre: k, puntos: por[k] }; }).sort(function (a, b) { return b.puntos - a.puntos; });
      const j = yo.alianza ? als.findIndex(function (a) { return a.nombre === yo.alianza; }) : -1; pos = j >= 0 ? j + 1 : 101; top3 = als.slice(0, 3); }
    const res = { ok: true, pos: pos, puntos: +yo.puntos || 0, liq: +yo.liq || 0, lista: top3 };
    if (L.premios[k]) return Object.assign(res, { repetida: true, pos: L.premios[k].pos }); /* ya lo cobró (en este o en otro aparato) */
    if (!(res.puntos > 0)) return Object.assign(res, { sinPuntos: true });
    const tabla = PREMIO_ORO[pe.cat]; let cr = {};
    if (tabla) { const f = tabla.find(function (q) { return pos <= q[0]; }) || tabla[tabla.length - 1]; cr = { rec: { oro: f[1] }, obj: typeof f[2] === 'string' ? { [f[2]]: 1 } : Object.assign({}, f[2] || {}) };
      if (pe.cat === 'Main' && pos <= 3 && res.puntos >= MIN_GEMAS_TORNEO) cr.gemas = GEMAS_PODIO[pos - 1];
      if (pe.ev) { const m = pe.ev.mult || 1; cr.rec.oro = cr.rec.oro * m; Object.keys(cr.obj).forEach(function (q) { cr.obj[q] = cr.obj[q] * m; }); /* v12.73: el dueño eligió el tamaño (sin gemas) */
        const exT = String(pe.ev.extra || ''), exH = /^3\|/.test(exT) ? 3 : 1; /* v13.79: varios premios especiales y, si empieza por «3|», también para el 2.º y el 3.º */
        if (pos <= exH && exT.replace(/^3\|/, '').split(',').indexOf('acel24') >= 0) cr.obj.acel_24h = (cr.obj.acel_24h || 0) + 10; delete cr.gemas;
        if (pe.ev.gemas > 0 && pos <= 3) cr.gemas = Math.round(pe.ev.gemas * [1, 0.6, 0.4][pos - 1]); /* v12.75 (dueño cambió la regla): gemas del podio que él eligió */ } }
    sumarCredito(L, cr, 'premio ' + col + ' ' + id + ' #' + pos, ahora);
    L.premios[k] = { pos: pos, t: ahora }; Object.keys(L.premios).forEach(function (q) { if (ahora - (L.premios[q].t || 0) > 60 * DIA_MS) delete L.premios[q]; });
    t.set(refL, L); return res;
  });
}

/* ===== REGALOS Y COMPENSACIONES DEL DUEÑO =====
   (sin disparadores de Firestore: se acreditan cuando el jugador los recibe, en la misma transacción, y así no se cobran dos veces) */
function premioACredito(p) { p = p || {}; const rec = {}; Object.keys(REC_PARTIDA).forEach(function (k) { const v = p[k] != null ? p[k] : (p.recursos || {})[k]; if (+v > 0) rec[k] = +v; });
  const obj = Object.assign({}, p.objetos || {}); if (typeof p.objeto === 'string') obj[p.objeto] = (obj[p.objeto] || 0) + 1;
  return { gemas: +p.gemas || 0, rec: rec, tro: p.tropas || {}, obj: obj }; }
async function regalo(db, uid, datos, ahora) {
  const id = String(datos.id || ''); if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) no('invalid-argument', 'Regalo no válido.');
  const refR = db.collection('regalos').doc(id), refL = db.collection('seguridad').doc(uid);
  return db.runTransaction(async function (t) {
    const [dR, dL] = await Promise.all([t.get(refR), t.get(refL)]);
    if (!dR.exists) return { ok: false, codigo: 'ya-recibido' }; /* otro aparato ya lo cobró: no se da dos veces */
    const g = dR.data(); if (g.para !== uid) no('permission-denied', 'Ese regalo no es tuyo.');
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}); sumarCredito(L, premioACredito(g), 'regalo ' + id, ahora);
    t.set(refL, L); t.delete(refR); return { ok: true };
  });
}
async function compensacion(db, uid, datos, ahora) {
  const id = String(datos.id || ''); if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) no('invalid-argument', 'Compensación no válida.');
  const refC = db.collection('compensaciones').doc(id), refL = db.collection('seguridad').doc(uid);
  /* v12.40 (dueño): las compensaciones «para todos» son solo de las cuentas que ya existían al mandarlas (las ♾️ son para todos) */
  let creada = 0; try { creada = Date.parse((await require('firebase-admin').auth().getUser(uid)).metadata.creationTime) || 0; } catch (e) { creada = 0; }
  return db.runTransaction(async function (t) {
    const [dC, dL] = await Promise.all([t.get(refC), t.get(refL)]);
    if (!dC.exists) return { ok: false, codigo: 'no-existe' };
    const c = dC.data(); if (c.para !== 'todos' && c.para !== uid) no('permission-denied', 'Esa compensación no es tuya.');
    if (c.vence && c.vence < ahora) return { ok: false, codigo: 'vencida' };
    if (c.para === 'todos' && c.fecha && !((+c.vence || 0) - c.fecha > 365 * DIA_MS) && creada > c.fecha + 60000) return { ok: false, codigo: 'cuenta-nueva' };
    const L = Object.assign(libroNuevo(), dL.exists ? dL.data() : {}); L.comp = Array.isArray(L.comp) ? L.comp : [];
    if (L.comp.indexOf(id) >= 0) return { ok: true, repetida: true };
    L.comp.push(id); if (L.comp.length > 300) L.comp = L.comp.slice(-300);
    sumarCredito(L, premioACredito(c.premio), 'compensación ' + id, ahora); t.set(refL, L); return { ok: true };
  });
}

/* ===== PANEL DEL DUEÑO ===== */
async function dueno(db, correo, datos, ahora) {
  if (!esDueno(correo)) no('permission-denied', 'Solo el dueño.');
  const q = String(datos.que || 'ver');
  if (q === 'ajustes') { _olvidarAjustes(); const a = aj(Object.assign({}, await leerAjustes(db, 0), datos.ajustes || {})); a.fecha = ahora; await db.collection('config').doc('seguridad').set(a); _olvidarAjustes(); return { ok: true, ajustes: a }; }
  if (q === 'visto') { const id = String(datos.id || ''); if (/^[A-Za-z0-9]{10,40}$/.test(id)) await db.collection('incidencias').doc(id).update({ visto: true }); return { ok: true }; }
  const l = await db.collection('incidencias').orderBy('t', 'desc').limit(100).get();
  let ac = null; try { const [h, a] = await Promise.all([appCheckDia(db, dia(ahora)), appCheckDia(db, dia(ahora - DIA_MS))]);
    ac = { hoy: h, ayer: a }; } catch (e) { ac = null; }
  return { ok: true, appcheck: ac, ajustes: await leerAjustes(db, ahora), lista: l.docs.map(function (d) { const x = d.data(); x.id = d.id; return x; }) };
}

module.exports = { puesto: puesto, libre: libre, regalo: regalo, compensacion: compensacion, puntos: puntos, donar: donar, poderMaximo: poderMaximo, guardar: guardar, enviar: enviar, sumarCredito: sumarCredito, dueno: dueno, acreditar: acreditar, esDueno: esDueno, Fallo: Fallo, AJUSTES: AJUSTES, ACEL: ACEL, GEMAS_HORA: GEMAS_HORA, PASA_HERIDOS: PASA_HERIDOS, REC_PARTIDA: REC_PARTIDA,
  leerAjustes: leerAjustes, libroNuevo: libroNuevo, gastar: gastar, topeTropas: topeTropas, margenHeroes: margenHeroes, topeMarcha: topeMarcha, tieneLibro2: tieneLibro2, incidencia: incidencia, sumar: sumar, _olvidarAjustes: _olvidarAjustes };
