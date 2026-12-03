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
function esDueno(correo) { const c = String(correo || '').toLowerCase(); return !!c && (CORREOS_DUENO.indexOf(c) >= 0 || HUELLAS_DUENO.indexOf(huella(c)) >= 0); }

const TOPE_PARTIDA = 900000, MAX_MIN = 30, MAX_INC_DIA = 20, RELOJ_ADELANTADO = 120000, MAX_NUM = 1e15;
const AJUSTES = { modo: 'observar', topeGemasDia: 600, topeRecMin: 2e7, topeObjMin: 2000, topeTropasMin: 2e5 };
const RECS = ['monedas', 'comida', 'madera', 'piedra', 'hierro'];
const MARCAS = ['dueno', 'oroInfinito', 'gemasInfinitas'];

class Fallo extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
function no(codigo, msg) { throw new Fallo(codigo, msg); }
function dia(ms) { return new Date(ms).toISOString().slice(0, 10); }
function num(v) { v = +v; return isFinite(v) ? v : NaN; }
function aj(x) { const o = Object.assign({}, AJUSTES); x = x || {}; if (x.modo === 'aplicar' || x.modo === 'observar') o.modo = x.modo;
  ['topeGemasDia', 'topeRecMin', 'topeObjMin', 'topeTropasMin'].forEach(function (k) { const n = Math.floor(+x[k]); if (n > 0 && n < MAX_NUM) o[k] = n; }); return o; }

/* config/seguridad se lee como mucho una vez por minuto por servidor (ahorra una lectura en cada guardado) */
let cache = null;
async function leerAjustes(db, ahora) {
  if (cache && ahora - cache.t < 60000) return cache.a;
  const d = await db.collection('config').doc('seguridad').get(); cache = { t: ahora, a: aj(d.exists ? d.data() : null) }; return cache.a;
}
function _olvidarAjustes() { cache = null; }

/* resumen de lo que importa vigilar (se guarda en el libro, no la partida entera) */
function suma(o) { let s = 0; Object.keys(o || {}).forEach(function (k) { const n = num(o[k]); if (n > 0) s += n; }); return s; }
function resumen(e) {
  const r = { gemas: Math.max(0, num(e.gemas) || 0), obj: suma(e.mochila), tro: suma(e.tropas) };
  RECS.forEach(function (k) { r[k] = Math.max(0, num(e[k]) || 0); }); return r;
}
/* números rotos (NaN, negativos o gigantes) en lo importante */
function numerosRotos(e) {
  const malos = [];
  ['gemas'].concat(RECS).forEach(function (k) { if (k in e) { const n = num(e[k]); if (!(n >= 0 && n <= MAX_NUM)) malos.push(k); } });
  ['mochila', 'tropas'].forEach(function (g) { Object.keys(e[g] || {}).forEach(function (k) { const n = num(e[g][k]); if (!(n >= 0 && n <= MAX_NUM)) malos.push(g + '.' + k); }); });
  return malos;
}
function arreglarNumeros(e, malos) { malos.forEach(function (k) { const p = k.split('.'); if (p.length === 2) e[p[0]][p[1]] = 0; else e[k] = 0; }); }

function libroNuevo() { return { v: 0, op: '', gemas: null, cred: 0, credTot: 0, dia: '', jHoy: 0, t: 0, res: null, rl: { m: 0, n: 0 }, inc: { dia: '', n: 0 }, avisoReloj: 0 }; }

/* apunta una incidencia (como mucho MAX_INC_DIA por jugador y día, para no llenar la base de datos) */
function incidencia(t, db, L, uid, nombre, ahora, tipo, det, grave) {
  const d = dia(ahora); if (L.inc.dia !== d) L.inc = { dia: d, n: 0 }; if (L.inc.n >= MAX_INC_DIA) return; L.inc.n++;
  t.set(db.collection('incidencias').doc(), { uid: uid, nombre: String(nombre || '').slice(0, 40), tipo: tipo, det: String(det).slice(0, 300), grave: !!grave, t: ahora, visto: false });
}

/* sumar gemas que el servidor sabe que entraron (compras verificadas, regalos del dueño). Se usa dentro de otra transacción. */
async function acreditar(t, db, uid, gemas, motivo, ahora) {
  gemas = Math.max(0, Math.floor(+gemas || 0)); if (!gemas || !uid) return;
  const ref = db.collection('seguridad').doc(String(uid)), d = await t.get(ref), L = Object.assign(libroNuevo(), d.exists ? d.data() : {});
  L.cred = (L.cred || 0) + gemas; L.credTot = (L.credTot || 0) + gemas; L.ultCred = { g: gemas, m: String(motivo || '').slice(0, 60), t: ahora };
  t.set(ref, L);
}

/* ===== GUARDAR ===== datos: { accion, partida (texto), op (id único), v (versión que tiene el teléfono), usuario } */
async function guardar(db, uid, correo, datos, ahora, extra) {
  extra = extra || {};
  const A = await leerAjustes(db, ahora), aplicar = A.modo === 'aplicar', dueno = esDueno(correo);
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

    /* primera vez con el guardián: el punto de partida de las gemas sale de la NUBE (lo último guardado), nunca de lo que manda el teléfono */
    if (L.gemas == null) {
      const dJ = await t.get(refJ); let ant = null; try { ant = dJ.exists ? JSON.parse(dJ.data().partida || '') : null; } catch (x) { ant = null; }
      const r0 = ant ? resumen(ant) : resumen({ gemas: 20 }); L.gemas = r0.gemas; L.res = r0;
      if (r0.gemas > 20000 && !dueno) incidencia(t, db, L, uid, nombre, ahora, 'revisar', 'Empieza con ' + r0.gemas + ' gemas guardadas (compras verificadas: ' + (L.credTot || 0) + ')', false);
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
    const r = resumen(e), base = L.gemas || 0, juego = Math.max(0, A.topeGemasDia - L.jHoy), permitido = base + (L.cred || 0) + juego;
    if (!dueno && r.gemas > permitido) {
      incidencia(t, db, L, uid, nombre, ahora, 'gemas', 'Gemas ' + base + ' → ' + r.gemas + ' (lo posible: ' + permitido + ')', r.gemas > permitido + 100);
      if (aplicar) { e.gemas = permitido; r.gemas = permitido; fix.gemas = permitido; corregido = true; }
    }
    const sube = r.gemas - base;
    if (sube > 0 && !dueno) { const deCred = Math.min(L.cred || 0, sube); L.cred = (L.cred || 0) - deCred; L.jHoy += Math.min(sube - deCred, Math.max(0, A.topeGemasDia - L.jHoy)); }
    L.gemas = dueno ? r.gemas : Math.min(r.gemas, permitido); /* en «observar» la partida se guarda tal cual, pero el libro solo cuenta lo posible */
    /* 5) vigilancia (solo se apunta): subidas imposibles de recursos, objetos o tropas en poco tiempo */
    if (L.res && !dueno) {
      const min = Math.max(1, (ahora - (L.t || ahora)) / 60000), raros = [];
      RECS.forEach(function (k) { const d = r[k] - (L.res[k] || 0); if (d > A.topeRecMin * min && d > 3 * (L.res[k] || 0)) raros.push(k + ' +' + Math.round(d)); });
      if (r.obj - (L.res.obj || 0) > A.topeObjMin * min) raros.push('objetos +' + Math.round(r.obj - L.res.obj));
      if (r.tro - (L.res.tro || 0) > A.topeTropasMin * min) raros.push('tropas +' + Math.round(r.tro - L.res.tro));
      if (raros.length) incidencia(t, db, L, uid, nombre, ahora, 'sospecha', 'En ' + Math.round(min) + ' min: ' + raros.join(', '), false);
    }
    if (extra.sinAppCheck && ahora - (L.avisoAC || 0) > 86400000) { L.avisoAC = ahora; L.sinAC = (L.sinAC || 0) + 1; }
    L.res = r; L.t = ahora; L.v = (L.v || 0) + 1; L.op = op; L.resp = corregido ? { fix: fix } : {};
    t.set(refJ, { usuario: nombre, partida: JSON.stringify(e), actualizado: ahora, version: 1 });
    t.set(refL, L);
    return Object.assign({ ok: true, v: L.v, ahora: ahora, nuevo: nuevo }, L.resp);
  });
}

/* ===== PANEL DEL DUEÑO ===== */
async function dueno(db, correo, datos, ahora) {
  if (!esDueno(correo)) no('permission-denied', 'Solo el dueño.');
  const q = String(datos.que || 'ver');
  if (q === 'ajustes') { _olvidarAjustes(); const a = aj(Object.assign({}, await leerAjustes(db, 0), datos.ajustes || {})); a.fecha = ahora; await db.collection('config').doc('seguridad').set(a); _olvidarAjustes(); return { ok: true, ajustes: a }; }
  if (q === 'visto') { const id = String(datos.id || ''); if (/^[A-Za-z0-9]{10,40}$/.test(id)) await db.collection('incidencias').doc(id).update({ visto: true }); return { ok: true }; }
  const l = await db.collection('incidencias').orderBy('t', 'desc').limit(100).get();
  return { ok: true, ajustes: await leerAjustes(db, ahora), lista: l.docs.map(function (d) { const x = d.data(); x.id = d.id; return x; }) };
}

module.exports = { guardar: guardar, dueno: dueno, acreditar: acreditar, esDueno: esDueno, Fallo: Fallo, AJUSTES: AJUSTES, _olvidarAjustes: _olvidarAjustes };
