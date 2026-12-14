/* Brother Kingdom · SERVIDORES (reinos) independientes (dic 2026)
 *
 * Un solo juego, un solo código y las mismas cuentas; cada servidor tiene su PROPIA base de datos de Firestore:
 *   - «s0»      → la base (default): el servidor privado de desarrollo y pruebas (conserva todo lo que había).
 *   - «reino-N» → la base con ese mismo nombre (reino-1, reino-2…): servidores de jugadores, cada uno limpio y aparte.
 * Como cada servidor es otra base de datos, las tropas, ciudades, alianzas, ataques, chat, rankings y eventos no se mezclan nunca.
 *
 * Registro (solo el servidor lo lee y escribe): servidores/{id} en la base (default).
 *   { nombre, estado: 'privado'|'preparando'|'cerrado'|'mantenimiento'|'abierto', visible, autorizados: [uid],
 *     autorizadosNombres: [nombre], funciones: { clave: bool }, eventos: { clave: bool }, aviso, creado, abierto, orden }
 * Cada base guarda una copia en config/servidor (estado, autorizados, equipo) para que sus reglas de Firestore
 * (firestore.s0.rules / firestore.reinos.rules, generadas por nube/servidores-reglas.js) dejen entrar solo a quien toca.
 *
 * El teléfono manda «_srv» en cada llamada a las funciones (lo pone js/tk-servidores.js). Sin «_srv» = s0 (apps viejas): privado.
 */
'use strict';
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');
const Guardian = require('../seguridad/guardian.js');

const ESTADOS = ['privado', 'preparando', 'cerrado', 'mantenimiento', 'abierto'];
const ID_OK = /^(s0|reino-[1-9][0-9]{0,2})$/;
const DOMINIO = 'jugador.tinykingdom.app';
/* lo que se crea la primera vez (botón «Preparar» del panel o la primera llamada del dueño) */
const INICIALES = {
  s0: { nombre: 'Servidor de pruebas', estado: 'privado', visible: false, orden: 0, funciones: {}, eventos: {} },
  'reino-1': { nombre: 'Reino 1', estado: 'preparando', visible: true, orden: 1, funciones: {}, eventos: {} }
};

class Fallo extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
function no(c, m) { throw new Fallo(c, m); }

function baseDe(id) { return id === 's0' ? '(default)' : id; }
const bases = new Map();
/* la base de datos de un servidor (se reutiliza la conexión) */
function dbDe(id) {
  if (!ID_OK.test(String(id))) no('invalid-argument', 'Servidor no válido');
  if (!bases.has(id)) bases.set(id, id === 's0' ? admin.firestore() : getFirestore(admin.app(), baseDe(id)));
  return bases.get(id);
}
function registro() { return dbDe('s0').collection('servidores'); }

/* caché corta para no leer el registro en cada guardado (20 s: abrir/cerrar se nota casi al momento) */
let cache = { t: 0, lista: null, socios: [] };
async function cargar(ahora, forzar) {
  if (!forzar && cache.lista && ahora - cache.t < 20000) return cache;
  const [q, so] = await Promise.all([registro().get(), dbDe('s0').collection('config').doc('socios').get()]);
  const lista = {}; q.docs.forEach(function (d) { lista[d.id] = d.data(); });
  const socios = so.exists && Array.isArray(so.data().uids) ? so.data().uids.map(String) : [];
  cache = { t: ahora, lista: lista, socios: socios };
  return cache;
}
function limpiarCache() { cache = { t: 0, lista: null, socios: [] }; }

/* dueño (correo) o socio del equipo (config/socios de s0): pueden entrar en cualquier servidor, también cerrado o en mantenimiento */
function esEquipo(c, uid, correo) { return Guardian.esDueno(correo) || c.socios.indexOf(String(uid)) >= 0; }

/* ¿puede este jugador jugar en este servidor? */
function puedeEntrar(c, id, uid, correo) {
  const s = c.lista[id] || (id === 's0' ? INICIALES.s0 : null);
  if (!s) return { ok: false, motivo: 'no-existe' };
  if (esEquipo(c, uid, correo)) return { ok: true, s: s, equipo: true };
  if (id === 's0') return { ok: false, motivo: 'privado', s: s }; /* 13-dic-2026 (dueño): en el de pruebas solo el dueño y sus socios; las cuentas autorizadas no valen aquí */
  if ((s.autorizados || []).indexOf(String(uid)) >= 0) return { ok: true, s: s };
  if (s.estado === 'abierto') return { ok: true, s: s };
  return { ok: false, motivo: s.estado || 'cerrado', s: s };
}

/* Para cada función del juego: qué base usar. Lanza permission-denied si este jugador no puede estar en ese servidor. */
async function resolver(req, ahora) {
  const id = String((req.data && req.data._srv) || 's0');
  if (!ID_OK.test(id)) no('invalid-argument', 'Servidor no válido');
  if (!req.auth) no('unauthenticated', 'Necesitas una cuenta');
  const c = await cargar(ahora || Date.now());
  const p = puedeEntrar(c, id, req.auth.uid, (req.auth.token || {}).email || '');
  if (!p.ok) no('permission-denied', p.motivo === 'mantenimiento' ? 'El servidor está en mantenimiento. Vuelve en un rato.' : 'No tienes acceso a este servidor.');
  try { delete req.data._srv; } catch (e) {} /* el resto del juego no ve «_srv» */
  return { id: id, db: dbDe(id), equipo: !!p.equipo };
}

/* los servidores que hay que recorrer en tareas automáticas (juez de batallas…): todos los que existen; s0 siempre */
async function todos(ahora) {
  const c = await cargar(ahora || Date.now());
  const ids = Object.keys(c.lista).filter(function (k) { return ID_OK.test(k); });
  if (ids.indexOf('s0') < 0) ids.unshift('s0');
  return ids.map(function (k) { return { id: k, db: dbDe(k), estado: (c.lista[k] || {}).estado || 'privado' }; });
}

/* copia del estado en la base del propio servidor (la leen sus reglas de Firestore) */
async function espejo(id, s, socios) {
  await dbDe(id).collection('config').doc('servidor').set({
    id: id, estado: s.estado, autorizados: (s.autorizados || []).slice(0, 50), equipo: socios.slice(0, 20),
    funciones: s.funciones || {}, eventos: s.eventos || {}, aviso: String(s.aviso || '').slice(0, 300), fecha: Date.now()
  });
}

/* aforo de cada servidor (cuántos jugadores tiene frente a su capacidad); se recuenta como mucho cada 10 minutos */
const aforos = new Map();
async function aforo(id, s, ahora) {
  const a = aforos.get(id);
  if (a && ahora - a.t < 600000) return a.v;
  let n = null; try { n = (await dbDe(id).collection('jugadores').count().get()).data().count; } catch (e) {}
  const cap = Math.max(100, +s.capacidad || 5000), r = n == null ? 0 : n / cap;
  const v = n == null ? null : r < 0.3 ? 'bajo' : r < 0.7 ? 'medio' : r < 1 ? 'alto' : 'lleno';
  aforos.set(id, { t: ahora, v: v });
  return v;
}
/* tu castillo en ese servidor (nombre, nivel, poder, sitio), si ya jugaste allí */
async function miCastillo(id, uid) {
  if (!uid) return null;
  try { const d = await dbDe(id).collection('aldeas').doc(String(uid)).get(); if (!d.exists) return null; const x = d.data();
    return { nombre: String(x.nombre || '').slice(0, 40), nivel: +x.nivel || 0, poder: +x.poder || 0, x: x.x, y: x.y }; } catch (e) { return null; }
}

function publico(id, s, uid, c, correo) {
  const p = puedeEntrar(c, id, uid, correo);
  return { id: id, nombre: s.nombre, descripcion: s.descripcion || '', estado: s.estado, aviso: s.aviso || '', inicio: s.abierto || s.creado || null, puedes: !!p.ok, funciones: s.funciones || {}, eventos: s.eventos || {}, orden: s.orden || 0 };
}

/* ===== callable servidoresV2 ===== */
async function accion(uid, correo, d, ahora) {
  d = d || {};
  const que = String(d.accion || 'lista');
  /* ---- para todos ---- */
  if (que === 'lista' || que === 'entrar') {
    const c = await cargar(ahora);
    const lista = Object.keys(c.lista).filter(function (k) {
      const s = c.lista[k]; if (!ID_OK.test(k)) return false;
      return (s.visible && s.estado !== 'preparando') || puedeEntrar(c, k, uid, correo).ok;
    }).map(function (k) { return publico(k, c.lista[k], uid, c, correo); }).sort(function (a, b) { return a.orden - b.orden; });
    const equipo = !!uid && esEquipo(c, uid, correo);
    if (que === 'lista') { /* con el aforo y tu castillo en cada servidor (pantalla «Dominio») */
      await Promise.all(lista.map(async function (x) {
        x.aforo = await aforo(x.id, c.lista[x.id], ahora);
        if (x.puedes) x.mio = await miCastillo(x.id, uid);
      }));
      return { lista: lista, equipo: equipo, ahora: ahora };
    }
    const id = String(d.srv || 's0'); if (!ID_OK.test(id)) no('invalid-argument', 'Servidor no válido');
    const p = puedeEntrar(c, id, uid, correo), s = c.lista[id] || {};
    return { ok: !!p.ok, motivo: p.ok ? null : p.motivo, id: id, nombre: s.nombre || id, descripcion: s.descripcion || '', estado: s.estado || (id === 's0' ? 'privado' : 'no-existe'), aviso: s.aviso || '', funciones: s.funciones || {}, eventos: s.eventos || {}, equipo: equipo, lista: lista, ahora: ahora };
  }
  /* ---- solo el dueño ---- */
  if (!Guardian.esDueno(correo)) no('permission-denied', 'Solo el dueño.');
  const c = await cargar(ahora, true);
  const ref = function (id) { return registro().doc(id); };
  async function guardar(id, cambios) {
    const s = Object.assign({}, c.lista[id] || INICIALES[id] || {}, cambios, { cambiado: ahora });
    await ref(id).set(s);
    await espejo(id, s, c.socios);
    c.lista[id] = s; limpiarCache();
    return s;
  }
  function existe(id) { if (!c.lista[id]) no('not-found', 'Ese servidor no existe.'); return c.lista[id]; }

  if (que === 'preparar') { /* crea el registro de s0 y reino-1 si faltan (no toca ningún dato del juego de s0) */
    const nuevos = [];
    for (const id of Object.keys(INICIALES)) if (!c.lista[id]) { await guardar(id, Object.assign({ creado: ahora }, INICIALES[id])); nuevos.push(id); }
    const copiado = nuevos.indexOf('reino-1') >= 0 ? await copiarConfig('s0', 'reino-1') : [];
    return { ok: true, lista: Object.keys(c.lista), nuevos: nuevos, ajustesCopiados: copiado };
  }
  if (que === 'ver') {
    return { lista: Object.keys(c.lista).filter(function (k) { return ID_OK.test(k); }).map(function (k) { return Object.assign({ id: k }, c.lista[k]); }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); }), socios: c.socios.length };
  }
  if (que === 'crear') {
    const n = Object.keys(c.lista).filter(function (k) { return /^reino-/.test(k); }).map(function (k) { return +k.slice(6); });
    const num = n.length ? Math.max.apply(null, n) + 1 : 1, id = 'reino-' + num;
    if (num > 999) no('resource-exhausted', 'Demasiados servidores.');
    const nombre = String(d.nombre || ('Reino ' + num)).trim().slice(0, 30) || ('Reino ' + num);
    const base = await require('./bases.js').crearBase(id); /* crea la base de Firestore y le copia las reglas e índices de reino-1 */
    const copiado = await copiarConfig('s0', id); /* los ajustes aprobados del juego (héroes lanzados, armaduras, seguridad, equipo…), nunca el progreso */
    const s = await guardar(id, { nombre: nombre, estado: 'preparando', visible: true, orden: num, funciones: {}, eventos: {}, autorizados: [], autorizadosNombres: [], creado: ahora, base: base });
    return { ok: true, id: id, servidor: s, ajustesCopiados: copiado };
  }
  const id = String(d.id || ''); if (!ID_OK.test(id)) no('invalid-argument', 'Servidor no válido');
  if (que === 'estado') {
    const s = existe(id), est = String(d.estado || '');
    if (ESTADOS.indexOf(est) < 0) no('invalid-argument', 'Estado no válido');
    if (id === 's0' && est === 'abierto') no('failed-precondition', 'El servidor de pruebas no se abre al público.');
    if (est === 'abierto' && !d.confirmo) no('failed-precondition', 'Falta confirmar la apertura.');
    const cambios = { estado: est, aviso: String(d.aviso == null ? (s.aviso || '') : d.aviso).slice(0, 300) };
    if (est === 'abierto' && !s.abierto) cambios.abierto = ahora;
    return { ok: true, servidor: await guardar(id, cambios) };
  }
  if (que === 'nombre') { /* nombre y descripción (la que ven los jugadores en la lista) · v11.84 */
    const s = existe(id), o = { nombre: String(d.nombre || '').trim().slice(0, 30) || s.nombre || id, visible: id === 's0' ? false : d.visible !== false };
    if (d.descripcion != null) o.descripcion = String(d.descripcion).trim().slice(0, 300);
    return { ok: true, servidor: await guardar(id, o) };
  }
  if (que === 'autorizar' || que === 'quitar') {
    const s = existe(id);
    if (id === 's0' && que === 'autorizar') no('failed-precondition', 'En el servidor de pruebas solo entran el dueño y sus socios.');
    let u = String(d.uid || '');
    let nombre = String(d.nombre || '').trim();
    if (!u) { /* por nombre de usuario de la cuenta */
      if (!/^[A-Za-z0-9_.-]{2,40}$/.test(nombre)) no('invalid-argument', 'Nombre de cuenta no válido');
      try { const r = await admin.auth().getUserByEmail(nombre.toLowerCase() + '@' + DOMINIO); u = r.uid; nombre = r.displayName || nombre; }
      catch (e) { no('not-found', 'No existe ninguna cuenta con ese nombre.'); }
    }
    const lu = (s.autorizados || []).slice(), ln = (s.autorizadosNombres || []).slice(), i = lu.indexOf(u);
    if (que === 'autorizar' && i < 0) { if (lu.length >= 50) no('resource-exhausted', 'Máximo 50 cuentas autorizadas.'); lu.push(u); ln.push(nombre.slice(0, 30)); }
    if (que === 'quitar' && i >= 0) { lu.splice(i, 1); ln.splice(i, 1); }
    return { ok: true, servidor: await guardar(id, { autorizados: lu, autorizadosNombres: ln }) };
  }
  if (que === 'funciones' || que === 'eventos') { /* interruptores independientes por servidor */
    const s = existe(id), m = Object.assign({}, s[que] || {}), x = d.cambios || {};
    Object.keys(x).slice(0, 40).forEach(function (k) { if (/^[a-z0-9_-]{1,30}$/i.test(k)) { if (x[k] === null) delete m[k]; else m[k] = !!x[k]; } });
    if (Object.keys(m).length > 60) no('resource-exhausted', 'Demasiados interruptores.');
    const o = {}; o[que] = m; return { ok: true, servidor: await guardar(id, o) };
  }
  if (que === 'copiar-funciones') { /* «pasar a producción»: copia los interruptores de un servidor (p. ej. s0 probado) a otro */
    const de = existe(String(d.de || 's0')); existe(id);
    const cambios = {}; (Array.isArray(d.claves) ? d.claves : Object.keys(de.funciones || {})).slice(0, 40).forEach(function (k) { if (de.funciones && k in de.funciones) cambios[k] = !!de.funciones[k]; });
    const s = c.lista[id], m = Object.assign({}, s.funciones || {}, cambios);
    return { ok: true, copiadas: Object.keys(cambios), servidor: await guardar(id, { funciones: m }) };
  }
  if (que === 'copiar-ajustes') { existe(id); if (id === 's0') no('invalid-argument', 'Elige otro servidor.'); return { ok: true, copiados: await copiarConfig(String(d.de || 's0'), id, Array.isArray(d.docs) ? d.docs : null) }; }
  if (que === 'salud') return { id: id, salud: await salud(id, ahora) };
  no('invalid-argument', 'Acción desconocida');
}

/* Ajustes del JUEGO (colección config: héroes/armaduras/tropas/villas lanzados, modo del guardián, equipo…) de un servidor a otro.
   Son ajustes, no progreso: ningún jugador recibe tropas, recursos ni nada de las pruebas. config/servidor no se copia (es de cada uno). */
async function copiarConfig(de, a, solo) {
  if (de === a) return [];
  const q = await dbDe(de).collection('config').get(), hechos = [];
  const lote = dbDe(a).batch();
  q.docs.forEach(function (d) { if (d.id === 'servidor' || (solo && solo.indexOf(d.id) < 0)) return; lote.set(dbDe(a).collection('config').doc(d.id), d.data()); hechos.push(d.id); });
  if (hechos.length) await lote.commit();
  return hechos;
}

/* ===== rendimiento y problemas de un servidor (solo lecturas de recuento, baratas) ===== */
async function contar(q) { try { return (await q.count().get()).data().count; } catch (e) { return null; } }
async function salud(id, ahora) {
  const db = dbDe(id), dia = ahora - 86400000, hora = ahora - 3600000;
  const [jug, act24, act1, pend, atr, inc, sop, cfg] = await Promise.all([
    contar(db.collection('jugadores')),
    contar(db.collection('jugadores').where('actualizado', '>=', dia)),
    contar(db.collection('jugadores').where('actualizado', '>=', hora)),
    contar(db.collection('ataques').where('resuelto', '==', false)),
    contar(db.collection('ataques').where('resuelto', '==', false).where('llega', '<=', ahora - 300000)),
    contar(db.collection('incidencias').where('t', '>=', dia)),
    contar(db.collection('soporte').where('fecha', '>=', dia)),
    db.collection('config').doc('servidor').get().then(function (d) { return d.exists ? d.data() : {}; }, function () { return {}; })
  ]);
  const juez = cfg.juez || {}, problemas = [];
  if (atr) problemas.push(atr + ' ataques llevan más de 5 minutos sin resolver');
  if (juez.t && ahora - juez.t > 10 * 60000) problemas.push('El juez de batallas no pasa desde hace ' + Math.round((ahora - juez.t) / 60000) + ' min');
  if (juez.ms && juez.ms > 40000) problemas.push('El juez tarda mucho (' + Math.round(juez.ms / 1000) + ' s por pasada)');
  if (juez.fallos) problemas.push(juez.fallos + ' batallas fallaron en la última pasada');
  if (inc && inc > 50) problemas.push(inc + ' incidencias de seguridad en 24 h');
  return { jugadores: jug, activos24h: act24, activos1h: act1, ataquesPendientes: pend, ataquesAtrasados: atr, incidencias24h: inc, soporte24h: sop, juez: juez, problemas: problemas, t: ahora };
}

/* el juez de batallas apunta cuánto tardó en cada servidor (lo enseña «salud») */
async function anotarJuez(id, r, ms, ahora) {
  try { await dbDe(id).collection('config').doc('servidor').set({ juez: { t: ahora, ms: ms, resueltos: r.resueltos || 0, fallos: r.fallos || 0, leidos: r.leidos || 0 } }, { merge: true }); } catch (e) {}
}

module.exports = { resolver: resolver, todos: todos, accion: accion, dbDe: dbDe, baseDe: baseDe, salud: salud, anotarJuez: anotarJuez, puedeEntrar: puedeEntrar, cargar: cargar, limpiarCache: limpiarCache, Fallo: Fallo, ID_OK: ID_OK, INICIALES: INICIALES };
