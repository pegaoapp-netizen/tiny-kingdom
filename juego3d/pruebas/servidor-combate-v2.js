// Brother Kingdom · Pruebas del JUEZ DEL SERVIDOR con el motor v2 y el reloj nuevo (rama combate-v2). No se publica.
// Base de datos de mentira en memoria con transacciones (una detrás de otra, como un bloqueo por documento) y consultas where/orderBy/limit.
// Uso: node pruebas/servidor-combate-v2.js   → sale con 1 si algo falla
'use strict';
var assert = require('assert'), Juez = require('../nube/functions/combate/resolver.js');
function BaseFalsa(datos, op) {
  op = op || {}; var cola = Promise.resolve(), escrituras = 0, lat = op.latencia || 0;
  function espera() { return lat ? new Promise(function (r) { setTimeout(r, lat); }) : Promise.resolve(); }
  function ref(col, id) { return { col: col, id: id }; }
  function consulta(col, filtros, orden, lim) {
    return { where: function (c, o, v) { return consulta(col, filtros.concat([[c, o, v]]), orden, lim); }, orderBy: function (c) { return consulta(col, filtros, c, lim); }, limit: function (n) { return consulta(col, filtros, orden, n); },
      get: function () { var ds = Object.keys(datos[col] || {}).map(function (id) { return { id: id, d: datos[col][id] }; }).filter(function (x) { return filtros.every(function (f) { var v = x.d[f[0]]; return f[1] === '==' ? v === f[2] : f[1] === '<=' ? v <= f[2] : true; }); });
        if (orden) ds.sort(function (a, b) { return a.d[orden] - b.d[orden]; }); if (lim) ds = ds.slice(0, lim);
        return espera().then(function () { return { docs: ds.map(function (x) { return { id: x.id, data: function () { return JSON.parse(JSON.stringify(x.d)); } }; }) }; }); } };
  }
  return { datos: datos, escrituras: function () { return escrituras; },
    collection: function (c) { var q = consulta(c, [], null, 0); q.doc = function (id) { return ref(c, id); }; return q; },
    runTransaction: function (fn) { var r = cola.then(function () { var cambios = []; var t = {
        get: function (rf) { var d = (datos[rf.col] || {})[rf.id]; return espera().then(function () { return { exists: !!d, data: function () { return JSON.parse(JSON.stringify(d)); } }; }); },
        update: function (rf, v) { cambios.push([rf, v]); }, set: function (rf, v) { cambios.push([rf, v, true]); } };
      return fn(t).then(function (res) { cambios.forEach(function (c) { if (c[2]) { datos[c[0].col] = datos[c[0].col] || {}; datos[c[0].col][c[0].id] = JSON.parse(JSON.stringify(c[1])); escrituras++; return; } var d = datos[c[0].col][c[0].id]; Object.keys(c[1]).forEach(function (k) { var p = k.split('.'), o = d; while (p.length > 1) { var q = p.shift(); o = o[q] = o[q] || {}; } o[p[0]] = c[1][k]; }); escrituras++; }); return res; }); });
      if (!op.paralelo) cola = r.catch(function () {}); return r; } };
}
module.exports = { BaseFalsa: BaseFalsa };
if (require.main !== module) return;
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + e.message); }); }
var AHORA = 1764360000000;
function ataque(extra) { return Object.assign({ atacante: 'A', defensor: 'D', fuerza: 1000, defensa: 1000, botin: { oro: 500, comida: 400, madera: 300, piedra: 200 }, llega: AHORA - 1000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false }, extra); }
(async function () {
  await prueba('el servidor usa el motor v2 y guarda resultado y motivo', function () { assert.strictEqual(Juez.MOTOR_V2, true); var r = Juez.decidir(ataque({ id: 'm1', tropasA: { espadachin: 1e5 } }), { espia: { tropas: { espadachin: 1e5 } } }).res; assert.strictEqual(r.motor, 2); assert.ok(['empate', 'retirada'].indexOf(r.resultado) >= 0, r.resultado); assert.ok(r.motivo && r.motivo.c); });
  await prueba('retirada: el atacante conserva a los supervivientes (antes perdía toda la marcha) y no hay botín', function () { var r = Juez.decidir(ataque({ id: 'ret1', tropasA: { espadachin: 5e4 }, retA: 50 }), { espia: { tropas: { espadachin: 1e5 } } }).res; assert.strictEqual(r.resultado, 'retirada'); assert.ok(r.supervivA > 0 && r.muertosA < r.luchA); assert.strictEqual(r.botin.oro, 0); assert.strictEqual(r.gano, false); });
  await prueba('«hasta el final» (retA 0): pelea hasta caer', function () { var r = Juez.decidir(ataque({ id: 'ret2', tropasA: { espadachin: 5e4 }, retA: 0 }), { espia: { tropas: { espadachin: 1e5 } } }).res; assert.strictEqual(r.resultado, 'derrota'); assert.strictEqual(r.supervivA, 0); });
  await prueba('retA trucado (500, -3, «x») se recorta a 0–100', function () { [500, -3, 'x'].forEach(function (v) { var r = Juez.decidir(ataque({ id: 'ret3', tropasA: { espadachin: 5e4 }, retA: v }), { espia: { tropas: { espadachin: 1e5 } } }).res; assert.ok(['retirada', 'derrota'].indexOf(r.resultado) >= 0); }); });
  await prueba('los topes de bonos quedan en el informe (entre jugadores, ×4 como mucho · v14.65)', function () { var r = Juez.decidir(ataque({ id: 'tp', tropasA: { espadachin: 1e4 }, mhA: { a: 99999, v: 99999, c: 3000 }, esc: 4 }), { espia: { tropas: { espadachin: 1e5 } } }).res; assert.strictEqual(r.topes.A.atk, 4); assert.strictEqual(r.topes.A.vida, 4); });
  await prueba('dos ataques a la misma ciudad: se resuelven en orden de llegada y el 2.º pelea contra lo que dejó el 1.º', async function () {
    var db = BaseFalsa({ ataques: { b: ataque({ atacante: 'B', llega: AHORA - 1000, tropasA: { espadachin: 8e4 } }), a: ataque({ atacante: 'A', llega: AHORA - 5000, tropasA: { espadachin: 8e4 } }) }, aldeas: { D: { defensa: 1e6, espia: { tropas: { espadachin: 1e5 } } } } });
    var r = await Juez.resolverPendientes(db, AHORA); assert.strictEqual(r.resueltos, 2);
    var A = db.datos.ataques.a, B = db.datos.ataques.b; assert.ok(A.resueltoEn && B.resueltoEn); assert.strictEqual(A.iniD.espadachin, 1e5, 'el primero (A, llegó antes) pelea contra los 100.000');
    assert.strictEqual(B.iniD.espadachin, 1e5 - A.perdD.espadachin, 'el segundo pelea contra los que quedaron'); });
  await prueba('reloj: con 2.500 marchas en camino, las que ya llegaron se resuelven igual (antes: limit 500 sin orden las podía dejar fuera)', async function () {
    var at = {}; for (var i = 0; i < 2500; i++) at['futuro' + i] = ataque({ atacante: 'F' + i, defensor: 'X' + i, llega: AHORA + 600000, tropasA: { espadachin: 10 } });
    for (var j = 0; j < 30; j++) at['llego' + j] = ataque({ atacante: 'L' + j, defensor: 'Y' + j, llega: AHORA - 1000 - j, tropasA: { espadachin: 10 } });
    var al = {}; for (var k = 0; k < 30; k++) al['Y' + k] = { espia: { tropas: { miliciano: 5 } } };
    var db = BaseFalsa({ ataques: at, aldeas: al }), r = await Juez.resolverPendientes(db, AHORA); assert.strictEqual(r.resueltos, 30); assert.strictEqual(db.datos.ataques.futuro0.resuelto, false); });
  await prueba('reloj y botón a la vez: cada ataque se resuelve una sola vez', async function () {
    var db = BaseFalsa({ ataques: { x: ataque({ tropasA: { espadachin: 5e4 } }) }, aldeas: { D: { espia: { tropas: { arquero: 3e4 } } } } });
    var rs = await Promise.all([Juez.resolverPendientes(db, AHORA), Juez.resolverEnTransaccion(db, 'x', AHORA, 'A'), Juez.resolverEnTransaccion(db, 'x', AHORA, 'D')]);
    var veces = (rs[0].resueltos) + (rs[1].estado === 'resuelto' ? 1 : 0) + (rs[2].estado === 'resuelto' ? 1 : 0); assert.strictEqual(veces, 1); });
  await prueba('un ataque cancelado no se resuelve', async function () { var db = BaseFalsa({ ataques: { c: ataque({ cancelado: true, tropasA: { espadachin: 10 } }) }, aldeas: { D: {} } }); var r = await Juez.resolverPendientes(db, AHORA); assert.strictEqual(r.resueltos, 0); assert.strictEqual(db.datos.ataques.c.resuelto, false); });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
