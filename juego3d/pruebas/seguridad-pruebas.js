// Brother Kingdom · PRUEBAS DE SEGURIDAD del guardián de la partida (rama mejora-seguridad). No se publica.
// Simula tramposos contra el MISMO código del servidor (nube/functions/seguridad/guardian.js) con una base de datos en memoria.
// Uso: node juego3d/pruebas/seguridad-pruebas.js   (sale con 1 si algo falla)
'use strict';
var assert = require('assert'), G = require('../nube/functions/seguridad/guardian.js');
var DUENO = 'maikelr@jugador.tinykingdom.app', JUG = 'pepe@jugador.tinykingdom.app';
var DIA = 86400000, T0 = Date.UTC(2026, 11, 3, 10, 0, 0);

/* base de datos de mentira: transacciones en fila (como Firestore, que las serializa), docs con id automático, orderBy y limit */
function Base(datos) {
  datos = datos || {}; var cola = Promise.resolve(), auto = 0;
  function copia(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function ref(col, id) { if (!id) id = 'auto' + (++auto) + 'xxxxxxxx'; return { col: col, id: id,
    get: function () { var d = (datos[col] || {})[id]; return Promise.resolve({ exists: !!d, data: function () { return copia(d); } }); },
    set: function (v) { (datos[col] = datos[col] || {})[id] = copia(v); return Promise.resolve(); },
    update: function (v) { Object.assign(datos[col][id], copia(v)); return Promise.resolve(); },
    delete: function () { if (datos[col]) delete datos[col][id]; return Promise.resolve(); },
    collection: function (c) { var sub = col + '/' + id + '/' + c, q = consulta(sub); q.doc = function (i2) { return ref(sub, i2); }; return q; } }; }
  function consulta(col, orden, dir, lim) { return { orderBy: function (c, d) { return consulta(col, c, d, lim); }, limit: function (n) { return consulta(col, orden, dir, n); },
    get: function () { var l = Object.keys(datos[col] || {}).map(function (id) { return { id: id, d: datos[col][id] }; }); if (orden) l.sort(function (a, b) { return (a.d[orden] - b.d[orden]) * (dir === 'desc' ? -1 : 1); }); if (lim) l = l.slice(0, lim);
      return Promise.resolve({ docs: l.map(function (x) { return { id: x.id, data: function () { return copia(x.d); } }; }) }); } }; }
  return { datos: datos,
    collection: function (c) { var q = consulta(c); q.doc = function (id) { return ref(c, id); }; return q; },
    runTransaction: function (fn) { var r = cola.then(function () { var cambios = [];
      var t = { delete: function (rf) { cambios.push([rf, null, 2]); }, get: function (rf) { if (cambios.length) return Promise.reject(new Error('Firestore: lectura después de escribir en la transacción')); return rf.get(); }, set: function (rf, v) { cambios.push([rf, v]); }, update: function (rf, v) { cambios.push([rf, v, 1]); } };
      return fn(t).then(function (res) { cambios.forEach(function (c) { if (c[2] === 2) c[0].delete(); else if (c[2]) c[0].update(c[1]); else c[0].set(c[1]); }); return res; }); });
      cola = r.catch(function () {}); return r; } };
}
function partida(x) { return JSON.stringify(Object.assign({ gemas: 100, monedas: 5000, comida: 3000, madera: 3000, piedra: 1000, mochila: { acel_15m: 2 }, tropas: { espadachin: 50 }, actualizado: T0, dueno: false, oroInfinito: false, gemasInfinitas: false }, x || {})); }
function nube(db, uid) { return JSON.parse(db.datos.jugadores[uid].partida); }
function incid(db, tipo) { return Object.keys(db.datos.incidencias || {}).map(function (k) { return db.datos.incidencias[k]; }).filter(function (x) { return !tipo || x.tipo === tipo; }); }
function base(modo, extra) { G._olvidarAjustes(); return Base(Object.assign({ config: { seguridad: { modo: modo || 'aplicar' } }, jugadores: { A: { partida: partida(), actualizado: T0 - 60000 } } }, extra || {})); }
var n = 0; function op() { return 'op' + (++n) + 'abcdefgh'; }
function guardar(db, x, ahora, opts) { opts = opts || {}; return G.guardar(db, opts.uid || 'A', opts.correo || JUG, { accion: 'guardar', partida: partida(x), op: opts.op || op(), v: opts.v, usuario: 'Pepe' }, ahora || T0); }

module.exports = { Base: Base, partida: partida };
if (require.main !== module) return;
var ok = 0, mal = 0;
function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + (e && e.stack || e)); }); }

(async function () {
  await prueba('teléfono trucado: 999.999 gemas → el servidor deja solo lo posible y avisa al teléfono', async function () {
    var db = base(); var r = await guardar(db, { gemas: 999999 });
    assert.ok(r.ok); assert.strictEqual(r.fix.gemas, 100 + 600, 'base 100 + 600 del día'); assert.strictEqual(nube(db, 'A').gemas, 700);
    assert.ok(incid(db, 'gemas').length === 1 && incid(db, 'gemas')[0].grave);
    var r2 = await guardar(db, { gemas: 999999 }, T0 + 60000); assert.strictEqual(r2.fix.gemas, 700, 'el tope del día ya se gastó'); });
  await prueba('marcas de dueño (gemasInfinitas, oroInfinito, dueno) en una cuenta normal → se quitan', async function () {
    var db = base(); var r = await guardar(db, { gemasInfinitas: true, oroInfinito: true, dueno: true });
    var p = nube(db, 'A'); assert.ok(!p.gemasInfinitas && !p.oroInfinito && !p.dueno); assert.strictEqual(r.fix.gemasInfinitas, false); assert.ok(incid(db, 'dueno')[0].grave); });
  await prueba('el dueño de verdad (por su correo) conserva sus marcas y sus gemas', async function () {
    var db = base(); var r = await guardar(db, { gemasInfinitas: true, dueno: true, gemas: 5e6 }, T0, { correo: DUENO });
    assert.ok(!r.fix); var p = nube(db, 'A'); assert.ok(p.gemasInfinitas && p.dueno); assert.strictEqual(p.gemas, 5e6); assert.strictEqual(incid(db).length, 0); });
  await prueba('compra verificada de 300 gemas: entran enteras; repetir el truco de sumar otras 300 no cuela', async function () {
    var db = base(); await db.runTransaction(function (t) { return G.acreditar(t, db, 'A', 300, 'compra', T0); });
    var r = await guardar(db, { gemas: 400 }); assert.ok(!r.fix); assert.strictEqual(nube(db, 'A').gemas, 400);
    assert.strictEqual(db.datos.seguridad.A.cred, 0, 'el crédito se gastó');
    var r2 = await guardar(db, { gemas: 1300 + 400 }, T0 + 1000); assert.strictEqual(r2.fix.gemas, 400 + 600, 'solo el tope de juego del día'); });
  await prueba('tope diario de gemas jugando: se renueva con la HORA DEL SERVIDOR, no la del teléfono', async function () {
    var db = base(); await guardar(db, { gemas: 700 });
    var r = await guardar(db, { gemas: 800, actualizado: T0 + 5 * DIA }, T0 + 2000); assert.strictEqual(r.fix.gemas, 700, 'el teléfono dice que pasaron 5 días: no cuenta');
    var r2 = await guardar(db, { gemas: 800 }, T0 + DIA); assert.ok(!r2.fix, 'al día siguiente (hora del servidor) sí'); });
  await prueba('reloj del teléfono adelantado: se apunta y la partida queda con la hora del servidor', async function () {
    var db = base(); await guardar(db, { actualizado: T0 + 3 * DIA }); assert.strictEqual(nube(db, 'A').actualizado, T0); assert.strictEqual(incid(db, 'hora').length, 1); });
  await prueba('gastar gemas y luego subir una copia vieja con más gemas → no se recuperan', async function () {
    var db = base(); await guardar(db, { gemas: 700 }); await guardar(db, { gemas: 100 }, T0 + 1000); /* gastó 600 */
    var r = await guardar(db, { gemas: 700 }, T0 + 2000); assert.strictEqual(r.fix.gemas, 100, 'el tope del día ya se usó: no vuelven'); });
  await prueba('petición repetida (se cortó internet y se reintenta): cuenta UNA vez', async function () {
    var db = base(); await db.runTransaction(function (t) { return G.acreditar(t, db, 'A', 300, 'compra', T0); });
    var o = op(), r1 = await guardar(db, { gemas: 400 }, T0, { op: o }), r2 = await guardar(db, { gemas: 400 }, T0 + 500, { op: o });
    assert.ok(r1.ok && r2.ok && r2.repetida); assert.strictEqual(db.datos.seguridad.A.v, 1); assert.strictEqual(db.datos.seguridad.A.cred, 0); });
  await prueba('petición vieja reenviada (otra versión) → rechazada sin escribir', async function () {
    var db = base(); var r1 = await guardar(db, {}, T0, { v: 0 }); var antes = db.datos.jugadores.A.partida;
    var r2 = await guardar(db, { gemas: 50 }, T0 + 1000, { v: 0 }); assert.strictEqual(r2.ok, false); assert.strictEqual(r2.codigo, 'conflicto'); assert.strictEqual(r2.v, r1.v);
    assert.strictEqual(db.datos.jugadores.A.partida, antes); });
  await prueba('20 guardados a la vez (dos aparatos, la misma compra): las gemas no se duplican', async function () {
    var db = base(); await db.runTransaction(function (t) { return G.acreditar(t, db, 'A', 1000, 'compra', T0); });
    var rs = await Promise.all(Array.from({ length: 20 }, function () { return guardar(db, { gemas: 1100 }, T0, { v: 0 }); }));
    assert.strictEqual(rs.filter(function (r) { return r.ok; }).length, 1, 'solo uno entra'); assert.strictEqual(db.datos.seguridad.A.v, 1);
    var r = await guardar(db, { gemas: 2100 }, T0 + 1000, { v: 1 }); assert.strictEqual(r.fix.gemas, 1100 + 600, 'la compra no se cobra dos veces'); });
  await prueba('números rotos (NaN, negativos, gigantes) → a 0 y aviso para arreglar el teléfono', async function () {
    var db = base(); var x = JSON.parse(partida()); x.monedas = -5; x.comida = 1e300; x.mochila.acel_1h = -3; var txt = JSON.stringify(x).replace('-5', 'NaN');
    try { await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: txt, op: op(), usuario: 'P' }, T0); assert.fail('JSON con NaN no es válido'); } catch (e) { assert.ok(/rota/.test(e.message)); }
    var r = await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: JSON.stringify(x), op: op(), usuario: 'P' }, T0);
    var p = nube(db, 'A'); assert.ok(r.fix.recargar); assert.strictEqual(p.monedas, 0); assert.strictEqual(p.comida, 0); assert.strictEqual(p.mochila.acel_1h, 0); });
  await prueba('partida rota o gigante → se rechaza y la de la nube NO se pisa', async function () {
    var db = base(), antes = db.datos.jugadores.A.partida;
    for (var txt of ['{roto', 'x'.repeat(900001), '[1,2]']) { try { await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: txt, op: op() }, T0); assert.fail('debía fallar'); } catch (e) { assert.ok(e instanceof G.Fallo); } }
    assert.strictEqual(db.datos.jugadores.A.partida, antes); });
  await prueba('sin id de operación → rechazado (no se aceptan peticiones sin marca)', async function () {
    var db = base(); try { await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: partida() }, T0); assert.fail(); } catch (e) { assert.ok(/id de la operación/.test(e.message)); } });
  await prueba('demasiadas peticiones: más de 30 por minuto → «despacio» y una sola incidencia', async function () {
    var db = base(); var rs = []; for (var i = 0; i < 35; i++) rs.push(await guardar(db, {}, T0 + i));
    assert.strictEqual(rs.filter(function (r) { return r.codigo === 'despacio'; }).length, 5); assert.strictEqual(incid(db, 'ritmo').length, 1);
    assert.ok((await guardar(db, {}, T0 + 61000)).ok, 'al minuto siguiente vuelve a guardar'); });
  await prueba('migración: el punto de partida de las gemas sale de la NUBE, no de lo que manda el teléfono', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ gemas: 250 }) } } });
    var r = await guardar(db, { gemas: 90000 }); assert.strictEqual(r.fix.gemas, 250 + 600); assert.strictEqual(db.datos.seguridad.A.gemas, 850); });
  await prueba('migración: un saldo enorme ya guardado queda apuntado para revisar (no se borra sin pruebas)', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ gemas: 5e6 }) } } }); var r = await guardar(db, { gemas: 5e6 });
    assert.ok(!r.fix); assert.strictEqual(incid(db, 'revisar').length, 1); });
  await prueba('subidas imposibles de recursos, objetos o tropas → incidencia para el dueño (no se toca la partida)', async function () {
    var db = base(); await guardar(db, {}); var r = await guardar(db, { monedas: 9e9, mochila: { acel_15m: 99999 }, tropas: { espadachin: 9e6 } }, T0 + 60000);
    assert.ok(!r.fix); var s = incid(db, 'sospecha'); assert.strictEqual(s.length, 1); assert.ok(/monedas/.test(s[0].det) && /relojes/.test(s[0].det)); assert.ok(!/tropas/.test(s[0].det), 'v13.05 (dueño): entrenar no tiene tope'); });
  await prueba('modo observar: guarda TODO como antes (no corrige) pero apunta y el libro solo cuenta lo posible', async function () {
    var db = base('observar'); var r = await guardar(db, { gemas: 999999, gemasInfinitas: true });
    assert.ok(!r.fix); assert.strictEqual(nube(db, 'A').gemas, 999999); assert.strictEqual(db.datos.seguridad.A.gemas, 700); assert.strictEqual(incid(db, 'gemas').length, 1);
    G._olvidarAjustes(); db.datos.config.seguridad.modo = 'aplicar';
    var r2 = await guardar(db, { gemas: 999999 }, T0 + 1000); assert.strictEqual(r2.fix.gemas, 700, 'al pasar a «aplicar» el tramposo no conserva lo de «observar»'); });
  await prueba('incidencias: como mucho 20 por jugador y día (no se llena la base de datos)', async function () {
    var db = base(); for (var i = 0; i < 40; i++) await guardar(db, { gemas: 1e7, dueno: true }, T0 + i * 61000);
    assert.strictEqual(incid(db).length, 20); });
  await prueba('panel del dueño: un jugador normal no puede ver incidencias ni cambiar el modo', async function () {
    var db = base(); for (var q of ['ver', 'ajustes']) { try { await G.dueno(db, JUG, { que: q, ajustes: { modo: 'observar' } }, T0); assert.fail(); } catch (e) { assert.strictEqual(e.codigo, 'permission-denied'); } }
    assert.strictEqual(db.datos.config.seguridad.modo, 'aplicar'); });
  await prueba('panel del dueño: ve las incidencias (la más nueva primero), cambia el modo y el tope', async function () {
    var db = base(); await guardar(db, { gemas: 1e7 }); await guardar(db, { dueno: true }, T0 + 5000);
    var v = await G.dueno(db, DUENO, { que: 'ver' }, T0 + 9000); assert.strictEqual(v.lista[0].tipo, 'dueno');
    await G.dueno(db, DUENO, { que: 'ajustes', ajustes: { modo: 'observar', topeGemasDia: 50, raro: 1 } }, T0); var c = db.datos.config.seguridad;
    assert.strictEqual(c.modo, 'observar'); assert.strictEqual(c.topeGemasDia, 50); assert.ok(!('raro' in c));
    await G.dueno(db, DUENO, { que: 'ajustes', ajustes: { modo: 'borrarTodo' } }, T0); assert.strictEqual(db.datos.config.seguridad.modo, 'observar', 'modo raro → se ignora'); });
  await prueba('«hora»: el teléfono recibe la hora del servidor, su versión y el modo', async function () {
    var db = base(); await guardar(db, {}); var r = await G.guardar(db, 'A', JUG, { accion: 'hora' }, T0 + 777); assert.strictEqual(r.ahora, T0 + 777); assert.strictEqual(r.v, 1); assert.strictEqual(r.modo, 'aplicar'); });
  await prueba('cada jugador tiene su libro: las compras de uno no le valen a otro', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida() }, B: { partida: partida() } } }); await db.runTransaction(function (t) { return G.acreditar(t, db, 'A', 5000, 'compra', T0); });
    var r = await guardar(db, { gemas: 5100 }, T0, { uid: 'B' }); assert.strictEqual(r.fix.gemas, 700); });
  /* ===================== FASE 2 ===================== */
  var Juez = require('../nube/functions/combate/resolver.js'), H2 = require('../nube/functions/heroes/servidor.js');
  function ataque(x) { return Object.assign({ atacante: 'A', atacanteNombre: 'Pepe', defensor: 'D', defensorNombre: 'Def', fuerza: 1, defensa: 1, botin: { oro: 3000, comida: 0, madera: 0, piedra: 0 }, llega: T0 - 1000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, fecha: T0 - 60000, tropasA: { espadachin: 1e9 } }, x || {}); }
  await prueba('v13.05 (dueño: «quítalo completo») · entrenar 9 millones de tropas de golpe no tiene tope ni aviso', async function () {
    var db = base(); await guardar(db, {}); await guardar(db, { tropas: { espadachin: 9e6 } }, T0 + 60000);
    var L = db.datos.seguridad.A; assert.strictEqual(L.ej.espadachin, 9e6); assert.strictEqual(incid(db, 'sospecha').length, 0); });
  await prueba('fase 2 · atacar con 1.000 millones de tropas que no tienes → el juez pelea solo con las tuyas', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ tropas: { espadachin: 1000 } }) }, D: { partida: partida({ tropas: { arquero: 500 } }) } }, ataques: { x1: ataque() }, aldeas: { D: { espia: { tropas: { arquero: 500 } } }, A: {} } });
    await guardar(db, { tropas: { espadachin: 1000 } }); await guardar(db, { tropas: { arquero: 500 } }, T0, { uid: 'D' });
    var r = await Juez.resolverEnTransaccion(db, 'x1', T0, 'A'); assert.strictEqual(r.estado, 'resuelto');
    var at = db.datos.ataques.x1; assert.ok(at.segTope && at.segTope.aplicado); assert.ok((at.iniA ? at.iniA.espadachin : 1000) <= 1000);
    assert.ok(incid(db, 'tropas').length >= 1); assert.ok(db.datos.seguridad.A.ej.espadachin <= 1000, 'y las bajas se descuentan del libro'); });
  await prueba('fase 2 · defensor que publica 10 millones de arqueros que no tiene → se recorta a los suyos', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ tropas: { espadachin: 5000 } }) }, D: { partida: partida({ tropas: { arquero: 100 } }) } }, ataques: { x2: ataque({ tropasA: { espadachin: 5000 } }) }, aldeas: { D: { espia: { tropas: { arquero: 1e7 } } }, A: {} } });
    await guardar(db, { tropas: { espadachin: 5000 } }); await guardar(db, { tropas: { arquero: 100 } }, T0, { uid: 'D' });
    await Juez.resolverEnTransaccion(db, 'x2', T0, 'A'); var at = db.datos.ataques.x2; assert.ok(at.segTope.D.length); assert.ok(/arquero 10000000→100/.test(at.segTope.D[0])); });
  await prueba('fase 2 · modo observar: la batalla no cambia, pero se apunta', async function () {
    var db = base('observar', { jugadores: { A: { partida: partida({ tropas: { espadachin: 10 } }) } }, ataques: { x3: ataque({ tropasA: { espadachin: 9e5 } }) }, aldeas: { D: {}, A: {} } });
    await guardar(db, { tropas: { espadachin: 10 } }); await Juez.resolverEnTransaccion(db, 'x3', T0, 'A');
    assert.strictEqual(db.datos.ataques.x3.segTope.aplicado, false); assert.strictEqual(incid(db, 'tropas').length, 1); });
  await prueba('v14.61 · las tropas que llevan los héroes unidos no son trampa; lo que pase de ahí, sí', async function () {
    var G2 = require('../nube/functions/seguridad/guardian.js'), m = G2.margenHeroes(2); assert.strictEqual(m.guardian, 2 * 4500); assert.strictEqual(m.carro_hierro, 25000); assert.deepStrictEqual(G2.margenHeroes(0), {});
    async function pelea(nEsp, heroes) {
      var db = base('aplicar', { jugadores: { A: { partida: partida({ tropas: { espadachin: 5000 } }) }, D: { partida: partida({ tropas: { arquero: 100 } }) } }, config: { seguridad: { modo: 'aplicar' }, heroes2: { activo: true } }, heroes2: heroes ? { A: { h: { sol: { nv: 5, exp: 0 } }, oc: {}, def: {}, gob: {}, exps: {}, pend: {}, form: {}, ciu: {}, marchas: { x9: { h: ['sol'], llega: T0 - 1000 } } } } : {}, ataques: { x9: ataque({ tropasA: { espadachin: nEsp } }) }, aldeas: { D: { espia: { tropas: { arquero: 100 } } }, A: {} } });
      await guardar(db, { tropas: { espadachin: 5000 } }); await Juez.resolverEnTransaccion(db, 'x9', T0, 'A'); return { db: db, at: db.datos.ataques.x9 }; }
    var r = await pelea(7000, true); assert.strictEqual(incid(r.db, 'tropas').length, 0, 'con héroe: 5.000 propias + 2.000 suyas'); assert.ok(!r.at.segTope || !r.at.segTope.A.length);
    r = await pelea(7000, false); assert.ok(incid(r.db, 'tropas').length >= 1, 'sin héroe apuntado, sigue siendo trampa');
    r = await pelea(50000, true); assert.ok(incid(r.db, 'tropas').length >= 1 && r.at.iniA.espadachin <= 7000, 'más de lo que lleva el héroe: se recorta'); });
  await prueba('v14.63 · máximo de la marcha: el doble del Punto de reunión (+ tropas de héroes); aplicar recorta, observar solo apunta, el equipo no se vigila', async function () {
    var ED = [{ tipo: 'relevo', nivel: 10 }], MUCHAS = { espadachin: 3e5, arquero: 1e5 }, T1 = Date.UTC(2026, 11, 21); /* tope 200.000 */
    assert.strictEqual(G.topeMarcha(null), null); assert.strictEqual(G.topeMarcha({ ob: { 0: {} } }), 10000); assert.strictEqual(G.topeMarcha({ ob: { 0: { s0: { tipo: 'relevo', n: 20, o: null } }, 1: { s0: { tipo: 'relevo', n: 30, o: null } } } }), 600000);
    async function pelea(modo, tro, x) { x = x || {}; var p = { tropas: MUCHAS, edificios: ED };
      var db = base(modo, Object.assign({ config: { seguridad: { modo: modo }, socios: { uids: x.socios || [] } }, jugadores: { A: { partida: partida(p) }, D: { partida: partida({ tropas: { arquero: 100 } }) } }, ataques: { m1: ataque({ tropasA: tro, fecha: x.fecha || T1 - 60000, llega: T1 - 1000 }) }, aldeas: { D: { espia: { tropas: { arquero: 100 } } }, A: {} } }));
      await guardar(db, p, T1 - 120000); await Juez.resolverEnTransaccion(db, 'm1', T1, 'A'); var a = db.datos.ataques.m1; return { n: incid(db, 'marcha').length, luchan: a.luchA }; }
    var r = await pelea('aplicar', { espadachin: 15e4, arquero: 5e4 }); assert.strictEqual(r.n, 0); assert.strictEqual(r.luchan, 2e5, 'justo en el máximo: pelean todas');
    r = await pelea('aplicar', MUCHAS); assert.strictEqual(r.n, 1); assert.strictEqual(r.luchan, 2e5, 'pasada: se recorta al máximo');
    r = await pelea('observar', MUCHAS); assert.strictEqual(r.n, 1); assert.strictEqual(r.luchan, 4e5);
    r = await pelea('aplicar', MUCHAS, { socios: ['A'] }); assert.strictEqual(r.n, 0); assert.strictEqual(r.luchan, 4e5);
    r = await pelea('aplicar', MUCHAS, { fecha: Date.UTC(2026, 11, 19) }); assert.strictEqual(r.n, 0, 'las que salieron antes del cambio no se tocan'); });
  function conAlianza(db) { db.datos.aldeas = { A: { alianza: 'ROJO' }, B: { alianza: 'ROJO' }, C: { alianza: 'AZUL' } }; return db; }
  function envio(db, rec, opts) { opts = opts || {}; return G.enviar(db, 'A', JUG, { envio: { para: opts.para || 'Bxxxxxxxxxxx', recursos: rec, deNombre: 'Pepe', llega: T0 + 60000 }, op: opts.op || op() }, T0); }
  function basEnvio(modo) { var db = base(modo, { jugadores: { A: { partida: partida({ monedas: 5000 }) } } }); db.datos.aldeas = { A: { alianza: 'ROJO' }, Bxxxxxxxxxxx: { alianza: 'ROJO' }, Cxxxxxxxxxxx: { alianza: 'AZUL' } }; return db; }
  await prueba('fase 2 · envío a un aliado: lo crea el servidor, sale del libro del que envía y le cuenta al que recibe', async function () {
    var db = basEnvio(); await guardar(db, {}); var r = await envio(db, { oro: 4000 }); assert.ok(r.ok);
    var e = db.datos.envios[r.id]; assert.strictEqual(e.de, 'A'); assert.strictEqual(e.recursos.oro, 4000); assert.strictEqual(e.alianza, 'ROJO');
    assert.strictEqual(db.datos.seguridad.A.rec.monedas, 1000); assert.strictEqual(db.datos.seguridad.Bxxxxxxxxxxx.cr.rec.monedas, 4000); });
  await prueba('fase 2 · enviar lo que no tienes (o lo mismo dos veces) → rechazado y apuntado', async function () {
    var db = basEnvio(); await guardar(db, {}); assert.ok((await envio(db, { oro: 4000 })).ok);
    var r = await envio(db, { oro: 4000 }); assert.strictEqual(r.ok, false); assert.strictEqual(r.codigo, 'sin-recursos'); assert.strictEqual(incid(db, 'envio').length, 1);
    var r2 = await envio(db, { oro: 1e8 }); assert.strictEqual(r2.ok, false); assert.strictEqual(Object.keys(db.datos.envios).length, 1); });
  await prueba('fase 2 · el mismo envío repetido (se cortó internet) se crea UNA vez', async function () {
    var db = basEnvio(); await guardar(db, {}); var o = op(); var a = await envio(db, { oro: 1000 }, { op: o }), b = await envio(db, { oro: 1000 }, { op: o });
    assert.ok(a.ok && b.repetida); assert.strictEqual(Object.keys(db.datos.envios).length, 1); assert.strictEqual(db.datos.seguridad.A.rec.monedas, 4000); });
  await prueba('fase 2 · 5 envíos a la vez por más de lo que hay → solo pasan los que caben', async function () {
    var db = basEnvio(); await guardar(db, {}); var rs = await Promise.all([1, 2, 3, 4, 5].map(function () { return envio(db, { oro: 2000 }); }));
    assert.strictEqual(rs.filter(function (r) { return r.ok; }).length, 2); assert.strictEqual(db.datos.seguridad.A.rec.monedas, 1000); });
  await prueba('fase 2 · jugador honrado: descuenta, guarda y luego envía → no se le rechaza', async function () {
    var db = basEnvio(); await guardar(db, {}); await guardar(db, { monedas: 1000 }, T0 + 1000); assert.ok((await envio(db, { oro: 4000 })).ok); });
  await prueba('fase 2 · enviar fuera de tu alianza → no', async function () {
    var db = basEnvio(); await guardar(db, {}); try { await envio(db, { oro: 10 }, { para: 'Cxxxxxxxxxxx' }); assert.fail(); } catch (e) { assert.ok(/alianza/.test(e.message)); } });
  await prueba('fase 2 · el que recibe el envío puede sumarlo entero aunque pase del ritmo por hora', async function () {
    var db = basEnvio(); db.datos.jugadores.Bxxxxxxxxxxx = { partida: partida() }; G._olvidarAjustes(); db.datos.config.seguridad.recHora = 1; await guardar(db, {}); await guardar(db, {}, T0, { uid: 'Bxxxxxxxxxxx' });
    await envio(db, { oro: 4000 }); await guardar(db, { monedas: 5000 + 4000 }, T0 + 1000, { uid: 'Bxxxxxxxxxxx' }); assert.strictEqual(db.datos.seguridad.Bxxxxxxxxxxx.rec.monedas, 9000); assert.strictEqual(incid(db, 'sospecha').length, 0); });
  /* héroe descansando que se acelera (v11.30) */
  function conHeroe(db, min) { var id = Object.keys(require('../nube/functions/heroes/datos.js').H)[0]; db.datos.config.heroes2 = { activo: true }; db.datos.heroes2 = { A: { v: 1, sync: T0, t: T0, h: { [id]: { nv: 5, exp: 0 } }, oc: { [id]: { q: 'rec', ref: 'a', hasta: T0 + min * 60000 } }, ciu: {}, def: {}, gob: {}, marchas: {}, exps: {}, pend: {}, hist: [], form: {} } }; return id; }
  function acel(db, id, pago, correo) { return H2.accion(db, 'A', correo || JUG, { accion: 'acelerar', heroe: id, seg: 99999, pago: pago }, T0); }
  await prueba('fase 2 · acelerar un héroe con un reloj: el servidor lo cobra; sin reloj, no', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ mochila: { acel_5m: 1 } }) } } }); var id = conHeroe(db, 14); await guardar(db, { mochila: { acel_5m: 1 } });
    var v = await acel(db, id, { obj: 'acel_5m' }); var h = v.heroes.filter(function (x) { return x.id === id; })[0]; assert.strictEqual(Math.round((h.hasta - T0) / 60000), 9, 'quita 5 min, no lo que diga el teléfono');
    assert.strictEqual(db.datos.seguridad.A.mo.acel_5m || 0, 0); try { await acel(db, id, { obj: 'acel_5m' }); assert.fail(); } catch (e) { assert.ok(/pagar/.test(e.message)); } });
  await prueba('fase 2 · «Finalizar ahora» cobra las gemas que tocan; sin gemas, no', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ gemas: 4 }) } } }); var id = conHeroe(db, 45) /* v11.44: ningún descanso pasa de 15 min */; await guardar(db, { gemas: 4 });
    try { await acel(db, id, { gemas: 15 }); assert.fail(); } catch (e) { assert.ok(/pagar/.test(e.message)); }
    db.datos.seguridad.A.gemas = 100; var v = await acel(db, id, { gemas: 15 }); assert.strictEqual(v.heroes.filter(function (x) { return x.id === id; })[0].estado, 'disponible'); assert.strictEqual(db.datos.seguridad.A.gemas, 95, '15 min = 5 gemas'); });
  await prueba('fase 2 · teléfono viejo (sin pago): en «aplicar» no acelera; en «observar» sí y se apunta', async function () {
    var db = base('aplicar'); var id = conHeroe(db, 30); await guardar(db, {}); try { await acel(db, id, null); assert.fail(); } catch (e) { assert.ok(/pagar/.test(e.message)); }
    G._olvidarAjustes(); db.datos.config.seguridad.modo = 'observar'; var v = await acel(db, id, { obj: 'acel_1h' }); assert.ok(v.heroes.length); assert.strictEqual(incid(db, 'acelerar').length, 1); });
  await prueba('fase 2 · regalo del dueño con tropas y recursos: entra entero en el libro', async function () {
    var db = base(); await guardar(db, {}); await db.runTransaction(function (t) { return G.acreditar(t, db, 'A', { tro: { espadachin: 5e6 }, rec: { oro: 9e9 } }, 'regalo', T0); });
    await guardar(db, { tropas: { espadachin: 50 + 5e6 }, monedas: 5000 + 9e9 }, T0 + 1000); var L = db.datos.seguridad.A; assert.strictEqual(L.ej.espadachin, 50 + 5e6); assert.strictEqual(L.rec.monedas, 5000 + 9e9); assert.strictEqual(incid(db, 'sospecha').length, 0); });
  await prueba('fase 2 · el dueño de verdad no tiene topes', async function () {
    var db = base(); await guardar(db, {}, T0, { correo: DUENO }); await guardar(db, { tropas: { espadachin: 1e12 } }, T0 + 1000, { correo: DUENO }); assert.strictEqual(db.datos.seguridad.A.ej.espadachin, 1e12); });
  /* ===================== FASE 3: OBRAS E INVESTIGACIÓN ===================== */
  var MIN = 60000;
  function base3(x, modo) { return base(modo || 'aplicar', { jugadores: { A: { partida: partida(x) } } }); }
  await prueba('fase 3 · subir el castillo de 6 a 8 en un minuto sin pagar → no cuela (vuelve al 6 y el teléfono recarga)', async function () {
    var db = base3({ castillo: 6 }); await guardar(db, { castillo: 6 }); var r = await guardar(db, { castillo: 8 }, T0 + MIN);
    assert.ok(r.fix && r.fix.recargarNube); assert.strictEqual(nube(db, 'A').castillo, 6); assert.ok(/castillo/.test(incid(db, 'obras')[0].det)); });
  await prueba('fase 3 · lo mismo pagado con un reloj de 8 horas → vale', async function () {
    var db = base3({ castillo: 6, mochila: { acel_8h: 1 } }); await guardar(db, { castillo: 6, mochila: { acel_8h: 1 } });
    var r = await guardar(db, { castillo: 8, mochila: {} }, T0 + MIN); assert.ok(!r.fix, JSON.stringify(r)); assert.strictEqual(nube(db, 'A').castillo, 8); assert.strictEqual(incid(db, 'obras').length, 0); });
  await prueba('fase 3 · «Finalizar ahora» con gemas: el tiempo se paga con las gemas gastadas; sin gastarlas, no', async function () {
    var db = base3({ castillo: 6, gemas: 100 }); await guardar(db, { castillo: 6, gemas: 100 });
    assert.ok((await guardar(db, { castillo: 7, gemas: 100 }, T0 + 1000)).fix, 'nivel 7: 4320 s - 30 min VIP = 2520 s sin pagar');
    assert.ok(!(await guardar(db, { castillo: 7, gemas: 100 - 14 }, T0 + 2000)).fix, '14 gemas = 2520 s'); });
  await prueba('fase 3 · jugador honrado: empieza la granja, espera de verdad (hora del servidor) y termina → sin incidencias', async function () {
    var db = base3({ edificios: [{ tipo: 'granja', nivel: 1 }] }); await guardar(db, { edificios: [{ tipo: 'granja', nivel: 1 }] });
    await guardar(db, { edificios: [{ tipo: 'granja', nivel: 1 }], obras: [{ tipo: 'granja', nivel: 2, t: 0, total: 108 }], monedas: 5000 - 96 }, T0 + 1000);
    await guardar(db, { edificios: [{ tipo: 'granja', nivel: 1 }], obras: [{ tipo: 'granja', nivel: 2, t: 60, total: 108 }], monedas: 5000 - 96 }, T0 + 61000);
    var r = await guardar(db, { edificios: [{ tipo: 'granja', nivel: 2 }], obras: [null], monedas: 5000 - 96 }, T0 + 120000);
    assert.ok(!r.fix); assert.strictEqual(incid(db).length, 0); assert.strictEqual(db.datos.seguridad.A.ob['0'].s0.n, 2); });
  await prueba('fase 3 · obra trucada que dura 1 segundo → incidencia', async function () {
    var db = base3({ edificios: [{ tipo: 'granja', nivel: 5 }] }); await guardar(db, { edificios: [{ tipo: 'granja', nivel: 5 }] });
    var r = await guardar(db, { edificios: [{ tipo: 'granja', nivel: 5 }], obras: [{ tipo: 'granja', nivel: 6, t: 0, total: 1 }] }, T0 + 1000);
    assert.ok(r.fix.recargarNube); assert.ok(/mínimo/.test(incid(db, 'obras')[0].det)); assert.strictEqual(nube(db, 'A').obras[0], null); });
  await prueba('fase 3 · cambiar la hora del teléfono 5 días no termina la obra (cuenta la del servidor)', async function () {
    var db = base3({ castillo: 6, obraCastillo: { nivel: 7, t: 0, total: 14400 } }); await guardar(db, { castillo: 6, obraCastillo: { nivel: 7, t: 0, total: 14400 } });
    var r = await guardar(db, { castillo: 7, obraCastillo: null, actualizado: T0 + 5 * DIA }, T0 + 2 * MIN); assert.ok(r.fix.recargarNube); assert.strictEqual(nube(db, 'A').castillo, 6); });
  await prueba('fase 3 · con el juego cerrado de verdad 2 días, la obra sí termina', async function () {
    var db = base3({ castillo: 6, obraCastillo: { nivel: 7, t: 0, total: 14400 } }); await guardar(db, { castillo: 6, obraCastillo: { nivel: 7, t: 0, total: 14400 } });
    var r = await guardar(db, { castillo: 7, obraCastillo: null }, T0 + 2 * DIA); assert.ok(!r.fix); assert.strictEqual(nube(db, 'A').castillo, 7); });
  await prueba('fase 3 · investigación a toda velocidad sin pagar → no; con relojes de investigación → sí', async function () {
    var db = base3({ invest: { agricultura: 3 }, investigando: { id: 'agricultura', nivel: 4, t: 0, total: 3600 } }); await guardar(db, { invest: { agricultura: 3 }, investigando: { id: 'agricultura', nivel: 4, t: 0, total: 3600 } });
    var r = await guardar(db, { invest: { agricultura: 4 }, investigando: null }, T0 + MIN); assert.ok(r.fix.recargarNube); assert.strictEqual(nube(db, 'A').invest.agricultura, 3);
    var db2 = base('aplicar', { jugadores: { A: { partida: partida({ mochila: { inv_1h: 1 }, invest: { agricultura: 3 }, investigando: { id: 'agricultura', nivel: 4, t: 0, total: 3600 } }) } } }); await guardar(db2, { mochila: { inv_1h: 1 }, invest: { agricultura: 3 }, investigando: { id: 'agricultura', nivel: 4, t: 0, total: 3600 } });
    assert.ok(!(await guardar(db2, { mochila: {}, invest: { agricultura: 4 }, investigando: null }, T0 + MIN)).fix); });
  await prueba('fase 3 · subir 10 niveles de golpe → incidencia aunque tenga relojes', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ mochila: { acel_24h: 50 }, edificios: [{ tipo: 'granja', nivel: 1 }] }) } } }); await guardar(db, { mochila: { acel_24h: 50 }, edificios: [{ tipo: 'granja', nivel: 1 }] });
    var r = await guardar(db, { mochila: {}, edificios: [{ tipo: 'granja', nivel: 11 }] }, T0 + MIN); assert.ok(/de golpe/.test(incid(db, 'obras')[0].det)); });
  await prueba('fase 3 · construir sin pagar los recursos: el libro se los descuenta (solo lo cubre el ritmo de producción)', async function () {
    var db = base3({ edificios: [{ tipo: 'granja', nivel: 1 }] }); G._olvidarAjustes(); db.datos.config.seguridad.recHora = 1; await guardar(db, { edificios: [{ tipo: 'granja', nivel: 1 }] });
    await guardar(db, { edificios: [{ tipo: 'granja', nivel: 1 }], obras: [{ tipo: 'granja', nivel: 2, t: 0, total: 108 }] }, T0 + 1000); /* no bajó el oro */
    assert.ok(db.datos.seguridad.A.rec.monedas <= 4933 + 6, 'el libro cuenta ~67 de oro menos (v12.58: obras −30 %): ' + db.datos.seguridad.A.rec.monedas); });
  await prueba('fase 3 · modo observar: la partida se guarda tal cual, se apunta y el libro no se lo cree', async function () {
    var db = base3({ castillo: 6 }, 'observar'); await guardar(db, { castillo: 6 }); var r = await guardar(db, { castillo: 8 }, T0 + MIN);
    assert.ok(!r.fix); assert.strictEqual(nube(db, 'A').castillo, 8); assert.strictEqual(db.datos.seguridad.A.ob['0'].cas.n, 6); assert.strictEqual(incid(db, 'obras').length, 1); });
  await prueba('fase 3 · las tablas del servidor son las mismas que las del juego (js/datos.js)', function () { require('child_process').execFileSync('node', [require('path').join(__dirname, 'tablas-seguridad.js'), '--ver']); });
  await prueba('fase 3 · el dueño construye lo que quiera', async function () {
    var db = base(); await guardar(db, {}, T0, { correo: DUENO }); var r = await guardar(db, { castillo: 25 }, T0 + 1000, { correo: DUENO }); assert.ok(!r.fix); assert.strictEqual(incid(db).length, 0); });
  await prueba('fase 3 · las otras ciudades también se vigilan', async function () {
    var vl = function (c) { return { activa: 0, lista: [{ datos: null }, { datos: { castillo: c } }] }; };
    var db = base3({ villas: vl(6) }); await guardar(db, { villas: vl(6) }); var r = await guardar(db, { villas: vl(8) }, T0 + MIN); assert.ok(r.fix.recargarNube); assert.strictEqual(nube(db, 'A').villas.lista[1].datos.castillo, 6); });
  /* ===================== FASE 4: TORNEOS, TEMPORADAS, PODER Y ALIANZAS ===================== */
  var SEM = Math.floor((T0 / DIA + 3) / 7), INI = (SEM * 7 - 3) * DIA, H = 3600000;
  function pts(db, col, id, p, ahora, correo, x) { return G.puntos(db, 'A', correo || JUG, { col: col, id: String(id), datos: Object.assign({ nombre: 'Pepe', puntos: p, alianza: null }, x || {}) }, ahora); }
  function docPts(db, col, id) { return ((((db.datos[col + '/' + id + '/puntos'] || {})))); }
  await prueba('fase 4 · torneo semanal: 1.000 millones de puntos inventados → solo lo posible, y lo escribe el servidor', async function () {
    var db = base(); await guardar(db, {}); var r = await pts(db, 'torneos', SEM, 1e9, T0);
    var hs = (T0 - INI) / H; assert.ok(r.recortado); assert.ok(r.puntos <= 20000 * hs + 1, r.puntos + ' > ' + 20000 * hs); assert.strictEqual(db.datos['torneos/' + SEM + '/puntos'].A.puntos, r.puntos, 'el documento del ranking lo escribe el servidor con lo posible');
    assert.strictEqual(incid(db, 'puntos').length, 1); });
  await prueba('fase 4 · lo que el servidor VE que hiciste cuenta entero (10.000 tropas entrenadas = 20.000 puntos)', async function () {
    var db = base(); G._olvidarAjustes(); db.datos.config.seguridad.ptsMain = 1; await guardar(db, {}); await pts(db, 'torneos', SEM, 0, T0);
    await guardar(db, { tropas: { espadachin: 50 + 10000 } }, T0 + 60000); var r = await pts(db, 'torneos', SEM, 20000, T0 + 61000); assert.ok(!r.recortado, JSON.stringify(r)); assert.strictEqual(r.puntos, 20000); });
  await prueba('fase 4 · torneo de entrenamiento: no más puntos que el PODER de las tropas entrenadas (v13.49)', async function () {
    var db = base(); await guardar(db, {}); await pts(db, 'torneos', 'e' + SEM, 0, T0); await guardar(db, { tropas: { espadachin: 50 + 300 } }, T0 + 60000);
    var r = await pts(db, 'torneos', 'e' + SEM, 1e6, T0 + 61000); assert.strictEqual(r.puntos, 300 * require('../nube/functions/seguridad/tablas.json').poder.espadachin); });
  await prueba('v15.04 · Torneo de Alianza «De todo»: entrenar vale el PODER de las tropas; los que ya habían empezado siguen con 2 por tropa', async function () {
    var Ev = require('../nube/functions/seguridad/eventos.js'), PW = require('../nube/functions/seguridad/tablas.json').poder.espadachin, D = Ev.ALI_PODER_DESDE;
    async function caso(ini) { Ev._limpiar(); G._olvidarAjustes(); var db = conAlianza(base()), id = 'evali20000001'; db.datos.config.seguridad.ptsMain = 1; db.datos.config.eventos = { lista: [{ id: id, tipo: 'ali', ini: ini, fin: ini + 5 * DIA }] };
      var t = D + 3600000; await guardar(db, {}, t); await pts(db, 'torneos', id, 0, t); await guardar(db, { tropas: { espadachin: 50 + 300 } }, t + 60000); return (await pts(db, 'torneos', id, 1e6, t + 61000)).puntos; }
    assert.strictEqual(await caso(D), 300 * PW); assert.strictEqual(await caso(D - 60000), 600); Ev._limpiar(); });
  await prueba('fase 4 · pedir puntos muchas veces no suma el ritmo dos veces', async function () {
    var db = base(); G._olvidarAjustes(); db.datos.config.seguridad.ptsMain = 3600; await guardar(db, {}); await pts(db, 'torneos', SEM, 0, T0);
    var a = await pts(db, 'torneos', SEM, 1e6, T0 + 10000), b = await pts(db, 'torneos', SEM, 1e6, T0 + 20000); assert.ok(a.puntos <= 10 && b.puntos <= 20, a.puntos + ' ' + b.puntos); });
  await prueba('fase 4 · temporada: la liquidación nunca pasa de los puntos; un torneo que ya terminó no se toca', async function () {
    var db = base(); await guardar(db, {}); var tid = Math.floor((T0 / DIA + 3) / 14), r = await pts(db, 'temporadas', tid, 100, T0, null, { liq: 900 });
    assert.ok(r.ok); try { await pts(db, 'torneos', SEM - 3, 5, T0); assert.fail(); } catch (e) { assert.ok(/terminó/.test(e.message)); } });
  await prueba('fase 4 · un ataque resuelto por el juez suma 120 puntos de torneo', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ tropas: { espadachin: 1000 } }) } }, ataques: { y1: ataque({ tropasA: { espadachin: 1000 } }) }, aldeas: { D: {}, A: {} } });
    G._olvidarAjustes(); db.datos.config.seguridad.ptsMain = 1; await guardar(db, { tropas: { espadachin: 1000 } }); await pts(db, 'torneos', SEM, 0, T0);
    await Juez.resolverEnTransaccion(db, 'y1', T0, 'A'); var r = await pts(db, 'torneos', SEM, 120, T0 + 1000); assert.ok(!r.recortado, JSON.stringify(r)); });
  await prueba('fase 4 · el dueño pone los puntos que quiera', async function () { var db = base(); await guardar(db, {}, T0, { correo: DUENO }); var r = await pts(db, 'torneos', SEM, 9e12, T0, DUENO); assert.strictEqual(r.puntos, 9e12); });
  await prueba('fase 4 · el servidor calcula el poder máximo y avisa si el del mapa pasa de él', async function () {
    var db = base('aplicar', { aldeas: { A: { poder: 9e12 } } }); await guardar(db, {}); var L = db.datos.seguridad.A;
    assert.ok(L.poderMax > 0 && L.poderMax < 1e8, String(L.poderMax)); assert.strictEqual(incid(db, 'poder').length, 1); });
  function baseDon() { var db = base(); db.datos.aldeas = { A: { alianza: 'ROJO' } }; db.datos.alianzas = { ROJO: { xp: 0, ma: 0 } }; db.datos.jugadores.A.partida = partida({ monedas: 2e6 }); return db; }
  function don(db) { return G.donar(db, 'A', JUG, { tag: 'ROJO', r: 'oro' }, T0); }
  await prueba('fase 4 · donar a la alianza: sale del libro, sube la alianza y como mucho 10 al día', async function () {
    var db = baseDon(); await guardar(db, { monedas: 2e6 }); for (var i = 0; i < 10; i++) assert.ok((await don(db)).ok);
    assert.strictEqual(db.datos.alianzas.ROJO.xp, 1000); assert.strictEqual(db.datos.seguridad.A.rec.monedas, 1e6); try { await don(db); assert.fail(); } catch (e) { assert.ok(/10 veces/.test(e.message)); } });
  await prueba('fase 4 · donar sin recursos o fuera de tu alianza → no; 15 a la vez → solo las que caben', async function () {
    var db = baseDon(); db.datos.jugadores.A.partida = partida({ monedas: 250000 }); await guardar(db, { monedas: 250000 });
    var rs = await Promise.all(Array.from({ length: 15 }, function () { return don(db); })); assert.strictEqual(rs.filter(function (r) { return r.ok; }).length, 2); assert.strictEqual(db.datos.alianzas.ROJO.xp, 200);
    try { await G.donar(db, 'A', JUG, { tag: 'AZUL', r: 'oro' }, T0); assert.fail(); } catch (e) { assert.ok(/alianza/.test(e.message)); } });
  await prueba('v15.11 · Torneo de la Fortaleza: el jugador no puede ponerse puntos y cobra los premios que escogió el dueño', async function () {
    var Ev = require('../nube/functions/seguridad/eventos.js'), id = 'evfor20000001'; function con(db) { Ev._limpiar(); G._olvidarAjustes(); db.datos.config.eventos = { lista: [{ id: id, tipo: 'for', ini: T0 - DIA, fin: T0 + DIA, mult: 3, extra: '', gemas: 500 }] }; return db; }
    var db = con(base()); await guardar(db, {}); try { await pts(db, 'torneos', id, 1e6, T0); assert.fail('dejó'); } catch (e) { assert.ok(/los suma el servidor/.test(e.message), e.message); }
    db = con(conRanking(base(), id, [['A', 90000], ['X', 50]])); await guardar(db, {}); var r = await G.puesto(db, 'A', JUG, { col: 'torneos', id: id }, T0 + DIA + 1000); assert.strictEqual(r.pos, 1); var S = db.datos.seguridad.A;
    assert.strictEqual(S.cred, 500); assert.ok(S.cr.rec.monedas > 0 && S.cr.rec.monedas % 3 === 0, JSON.stringify(S.cr));
    assert.ok((await G.puesto(db, 'A', JUG, { col: 'torneos', id: id }, T0 + DIA + 2000)).repetida, 'una sola vez'); Ev._limpiar(); });
  await prueba('regalo del dueño: el servidor lo cobra UNA vez (dos aparatos a la vez) y lo apunta en el libro', async function () {
    var db = base(); await guardar(db, {}); db.datos.regalos = { rg123456: { de: 'D', para: 'A', gemas: 5000, recursos: { oro: 1e7 }, tropas: { espadachin: 1e6 }, piezas: [] } };
    var rs = await Promise.all([G.regalo(db, 'A', { id: 'rg123456' }, T0), G.regalo(db, 'A', { id: 'rg123456' }, T0)]); assert.strictEqual(rs.filter(function (r) { return r.ok; }).length, 1);
    assert.ok(!db.datos.regalos.rg123456); var r = await guardar(db, { gemas: 5100, monedas: 5000 + 1e7, tropas: { espadachin: 50 + 1e6 } }, T0 + 1000); assert.ok(!r.fix); assert.strictEqual(incid(db).length, 0);
    db.datos.regalos.otro12345 = { para: 'B', gemas: 1 }; try { await G.regalo(db, 'A', { id: 'otro12345' }, T0); assert.fail(); } catch (e) { assert.ok(/no es tuyo/.test(e.message)); } });
  await prueba('compensación para todos: cada jugador la cobra una vez y entra en su libro', async function () {
    var db = base(); await guardar(db, {}); db.datos.compensaciones = { cp123456: { para: 'todos', premio: { gemas: 2000, objetos: { acel_1h: 3 } }, vence: T0 + DIA } };
    await G.compensacion(db, 'A', { id: 'cp123456' }, T0); var r2 = await G.compensacion(db, 'A', { id: 'cp123456' }, T0); assert.ok(r2.repetida);
    assert.strictEqual(db.datos.seguridad.A.cred, 2000); var r = await guardar(db, { gemas: 2100 }, T0 + 1000); assert.ok(!r.fix); });
  await prueba('los socios del equipo (config/socios) no se vigilan, igual que el dueño; los demás sí', async function () {
    var db = base(); db.datos.config.socios = { uids: ['A'], duenos: [] }; G._olvidarAjustes(); await guardar(db, {});
    var r = await guardar(db, { gemas: 9e6, gemasInfinitas: true, castillo: 20, tropas: { espadachin: 1e9 } }, T0 + 1000); assert.ok(!r.fix); assert.strictEqual(incid(db).length, 0);
    assert.strictEqual((await pts(db, 'torneos', SEM, 9e9, T0 + 2000)).puntos, 9e9);
    var r2 = await guardar(db, { gemas: 9e6 }, T0, { uid: 'B' }); assert.ok(r2.fix, 'un jugador normal sí'); });
  await prueba('un socio no puede abrir el panel de seguridad (solo el dueño)', async function () {
    var db = base(); db.datos.config.socios = { uids: ['A'] }; G._olvidarAjustes(); try { await G.dueno(db, JUG, { que: 'ver' }, T0); assert.fail(); } catch (e) { assert.strictEqual(e.codigo, 'permission-denied'); } });
  /* ===================== FASE 5: PREMIOS DE TORNEOS Y APP CHECK ===================== */
  function conRanking(db, id, lista) { var c = {}; lista.forEach(function (x) { c[x[0]] = { nombre: x[0], puntos: x[1] }; }); db.datos['torneos/' + id + '/puntos'] = c; return db; }
  var FIN = (SEM * 7 + 4) * DIA;
  await prueba('fase 5 · premio del torneo: el puesto lo dice el servidor y las gemas del podio entran en el libro', async function () {
    var db = conRanking(base(), SEM, [['X', 90000], ['A', 50000], ['Y', 100]]); var r = await G.puesto(db, 'A', JUG, { col: 'torneos', id: String(SEM) }, FIN + 1000);
    assert.strictEqual(r.pos, 2); assert.strictEqual(r.puntos, 50000); assert.strictEqual(r.lista[0].uid, 'X'); assert.strictEqual(db.datos.seguridad.A.cred, 1200); assert.strictEqual(db.datos.seguridad.A.cr.rec.monedas, 200000); assert.strictEqual(db.datos.seguridad.A.cr.obj.acel_1h, 16); /* v11.50 */ });
  await prueba('fase 5 · el premio se cobra UNA vez (otro aparato, o pedirlo otra vez)', async function () {
    var db = conRanking(base(), SEM, [['A', 50000]]); await G.puesto(db, 'A', JUG, { col: 'torneos', id: String(SEM) }, FIN + 1000); var r = await G.puesto(db, 'A', JUG, { col: 'torneos', id: String(SEM) }, FIN + 2000);
    assert.ok(r.repetida); assert.strictEqual(db.datos.seguridad.A.cred, 2000, 'las gemas del 1.º solo una vez'); });
  await prueba('fase 5 · sin el mínimo de 30.000 puntos el podio no da gemas; antes de que acabe, no hay premio', async function () {
    var db = conRanking(base(), SEM, [['A', 900]]); await G.puesto(db, 'A', JUG, { col: 'torneos', id: String(SEM) }, FIN + 1000); assert.ok(!db.datos.seguridad.A.cred);
    try { await G.puesto(conRanking(base(), SEM, [['A', 1]]), 'A', JUG, { col: 'torneos', id: String(SEM) }, FIN - 1000); assert.fail(); } catch (e) { assert.ok(/no ha terminado/.test(e.message)); } });
  await prueba('fase 5 · con App Check obligatorio: sin él no se guarda; con él, sí; el dueño siempre', async function () {
    var db = base(); db.datos.config.seguridad.exigirAppCheck = true; G._olvidarAjustes();
    var r = await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: partida(), op: op(), usuario: 'P' }, T0, { sinAppCheck: true }); assert.strictEqual(r.codigo, 'appcheck'); assert.strictEqual(incid(db, 'appcheck').length, 1);
    assert.ok((await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: partida(), op: op(), usuario: 'P' }, T0, { sinAppCheck: false })).ok);
    assert.ok((await G.guardar(db, 'B', DUENO, { accion: 'guardar', partida: partida(), op: op(), usuario: 'P' }, T0, { sinAppCheck: true })).ok); });
  await prueba('fase 5 · sin encenderlo, App Check no se exige (las apps aún no lo tienen)', async function () {
    var db = base(); assert.ok((await G.guardar(db, 'A', JUG, { accion: 'guardar', partida: partida(), op: op(), usuario: 'P' }, T0, { sinAppCheck: true })).ok); });
  /* ===================== ENTRENAMIENTO ===================== */
  var COLA = [['espadachin', 1000, 0, 7]];
  await prueba('v13.05 (dueño) · 1.000 espadachines que salen del cuartel en 1 minuto: entran sin aviso', async function () {
    var db = base(); await guardar(db, {}); await guardar(db, { colaEntreno: COLA }, T0 + 1000);
    assert.strictEqual(incid(db, 'entreno').length, 0, 'meterlos en la cola es normal');
    await guardar(db, { tropas: { espadachin: 1050 }, colaEntreno: [] }, T0 + 61000); var L = db.datos.seguridad.A;
    assert.strictEqual(incid(db, 'entreno').length, 0); assert.strictEqual(L.lis.espadachin, 1050); assert.strictEqual(L.ej.espadachin, 1050); });
  await prueba('entrenamiento · esperando de verdad (2 horas del servidor) salen todos sin avisos', async function () {
    var db = base(); await guardar(db, {}); await guardar(db, { colaEntreno: COLA }, T0 + 1000); await guardar(db, { tropas: { espadachin: 1050 }, colaEntreno: [] }, T0 + 2 * H);
    assert.strictEqual(incid(db, 'entreno').length, 0); assert.strictEqual(db.datos.seguridad.A.lis.espadachin, 1050); });
  await prueba('entrenamiento · con relojes gastados la cola se adelanta y vale', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ mochila: { acel_1h: 2 } }) } } }); await guardar(db, { mochila: { acel_1h: 2 } }); await guardar(db, { mochila: { acel_1h: 2 }, colaEntreno: COLA }, T0 + 1000);
    await guardar(db, { mochila: {}, tropas: { espadachin: 1050 }, colaEntreno: [] }, T0 + 61000); assert.strictEqual(incid(db, 'entreno').length, 0); assert.strictEqual(db.datos.seguridad.A.lis.espadachin, 1050); });
  await prueba('entrenamiento · el juez deja pelear a las que ya salieron, pero no a las que siguen en la cola', async function () {
    var db = base('aplicar', { ataques: { z1: ataque({ tropasA: { espadachin: 1050 } }) }, aldeas: { D: {}, A: {} } }); await guardar(db, {}); await guardar(db, { colaEntreno: COLA }, T0 + 1000);
    await guardar(db, { tropas: { espadachin: 1050 }, colaEntreno: [] }, T0 + 61000); await Juez.resolverEnTransaccion(db, 'z1', T0 + 62000, 'A');
    assert.strictEqual(db.datos.ataques.z1.luchA, 1050);
    db = base('aplicar', { ataques: { z2: ataque({ tropasA: { espadachin: 1050 } }) }, aldeas: { D: {}, A: {} } }); await guardar(db, {}); await guardar(db, { colaEntreno: COLA }, T0 + 1000);
    await Juez.resolverEnTransaccion(db, 'z2', T0 + 62000, 'A'); assert.ok(db.datos.ataques.z2.luchA <= 50, 'lucharon ' + db.datos.ataques.z2.luchA); });
  await prueba('entrenamiento · las colas que ya existían antes del guardián no se bloquean', async function () {
    var db = base('aplicar', { jugadores: { A: { partida: partida({ colaEntreno: COLA }) } } }); await guardar(db, { colaEntreno: COLA }); await guardar(db, { tropas: { espadachin: 1050 }, colaEntreno: [] }, T0 + 1000);
    assert.strictEqual(incid(db, 'entreno').length, 0); });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
