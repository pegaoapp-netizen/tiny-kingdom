// Brother Kingdom · Pruebas del JUEZ DEL SERVIDOR (combate fase 1). No se publica (carpeta pruebas/).
// Usa una base de datos de mentira en memoria (con transacciones de verdad: una detrás de otra) y el resolver real.
// Uso: node pruebas/servidor-combate.js   → sale con código 1 si falla algo
var path = require('path'), assert = require('assert');
var Juez = require('../nube/functions/combate/resolver.js'), M = require('../nube/functions/combate/motor.js'), Cliente = require('./combate-sim.js');
function BaseFalsa(datos) {
  var cola = Promise.resolve(), escrituras = 0;
  function ref(col, id) { return { col: col, id: id }; }
  var db = { datos: datos, escrituras: function () { return escrituras; },
    collection: function (c) { return { doc: function (id) { return ref(c, id); } }; },
    runTransaction: function (fn) { var r = cola.then(function () { var cambios = []; var t = {
        get: function (rf) { var d = (datos[rf.col] || {})[rf.id]; return Promise.resolve({ exists: !!d, data: function () { return JSON.parse(JSON.stringify(d)); } }); },
        update: function (rf, v) { cambios.push([rf, v]); } };
      return fn(t).then(function (res) { cambios.forEach(function (c) { var d = datos[c[0].col][c[0].id]; Object.keys(c[1]).forEach(function (k) { var p = k.split('.'), o = d; while (p.length > 1) { var q = p.shift(); o = o[q] = o[q] || {}; } o[p[0]] = c[1][k]; }); escrituras++; }); return res; }); });
      cola = r.catch(function () {}); return r; } };
  return db;
}
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + e.message); }); }
var AHORA = 1764360000000;
function ataque(extra) { return Object.assign({ atacante: 'A', defensor: 'D', fuerza: 1000, defensa: 1000, botin: { oro: 500, comida: 400, madera: 300, piedra: 200 }, llega: AHORA - 1000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false }, extra); }
var defCaptura1 = { miliciano: 51360, espadachin: 20110, arquero: 31430, caballeria: 10300, guardian: 7043 };

(async function () {
  await prueba('el motor del servidor es el mismo que el del juego (misma semilla → mismo resultado)', function () {
    for (var i = 0; i < 50; i++) { var sem = 'paridad' + i, a = { espadachin: 1000 + i * 937, arquero: 500 + i * 211 }, d = { guardian: 800 + i * 401, caballeria: 300 + i * 97 };
      var s1 = M.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { azar: M.azarDe(sem) }), s2 = Cliente.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { azar: Cliente.azarDe(sem) });
      assert.strictEqual(JSON.stringify(s1), JSON.stringify(s2)); }
  });
  await prueba('captura 1: 403.649 arietes contra 120.243 → victoria, el defensor a cero, botín completo, puntos por bajas', async function () {
    var db = BaseFalsa({ ataques: { atq1: ataque({ tropasA: { ariete: 403649 }, mhA: { a: 153, v: 93, fa: 0, fv: 0, c: 200 }, esc: 4 }) }, aldeas: { D: { defensa: 1e8, espia: { tropas: JSON.parse(JSON.stringify(defCaptura1)) } } } });
    var r = await Juez.resolverEnTransaccion(db, 'atq1', AHORA, 'A'); assert.strictEqual(r.estado, 'resuelto');
    var a = db.datos.ataques.atq1; assert.strictEqual(a.gano, true); assert.strictEqual(a.juez, 'servidor'); assert.strictEqual(a.muertosD, 120243); assert.ok(a.muertosA < 100, "casi sin bajas: " + a.muertosA); assert.strictEqual(a.botin.oro, 500);
    assert.ok(a.liq > 500000 && a.liq < 2000000, 'liq ' + a.liq); assert.strictEqual(db.datos.aldeas.D.espia.tropas.miliciano, 0, 'la ficha pública del defensor se queda sin las tropas muertas');
  });
  await prueba('captura 2: 310.500 arietes contra 1.107 → victoria', async function () {
    var db = BaseFalsa({ ataques: { atq2: ataque({ tropasA: { ariete: 310500 } }) }, aldeas: { D: { defensa: 920630, espia: { tropas: { miliciano: 473, espadachin: 185, arquero: 289, caballeria: 95, guardian: 65 } } } } });
    await Juez.resolverEnTransaccion(db, 'atq2', AHORA, 'D'); var a = db.datos.ataques.atq2; assert.strictEqual(a.gano, true); assert.strictEqual(a.muertosD, 1107);
  });
  await prueba('se resuelve UNA sola vez aunque lo pidan atacante, defensor y el reloj a la vez', async function () {
    var db = BaseFalsa({ ataques: { x: ataque({ tropasA: { espadachin: 50000 } }) }, aldeas: { D: { defensa: 5000, espia: { tropas: { arquero: 30000 } } } } });
    var rs = await Promise.all([Juez.resolverEnTransaccion(db, 'x', AHORA, 'A'), Juez.resolverEnTransaccion(db, 'x', AHORA, 'D'), Juez.resolverEnTransaccion(db, 'x', AHORA, null)]);
    assert.strictEqual(rs.filter(function (r) { return r.estado === 'resuelto'; }).length, 1); assert.strictEqual(rs.filter(function (r) { return r.estado === 'ya-resuelto'; }).length, 2);
    assert.strictEqual(db.escrituras(), 2, 'una escritura del ataque y una de la ficha del defensor');
  });
  await prueba('el mismo ataque decidido dos veces da exactamente lo mismo (semilla del ataque)', function () {
    var a = ataque({ id: 'semilla1', tropasA: { espadachin: 100000 } }), al = { espia: { tropas: { espadachin: 100000 } } };
    assert.deepStrictEqual(Juez.decidir(a, al), Juez.decidir(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(al))));
  });
  await prueba('no se resuelve antes de que llegue la marcha', async function () {
    var db = BaseFalsa({ ataques: { y: ataque({ llega: AHORA + 60000, tropasA: { espadachin: 10 } }) }, aldeas: { D: {} } });
    assert.strictEqual((await Juez.resolverEnTransaccion(db, 'y', AHORA, 'A')).estado, 'aun-no-llega'); assert.strictEqual(db.datos.ataques.y.resuelto, false);
  });
  await prueba('un jugador que no es ni atacante ni defensor no puede resolverlo', async function () {
    var db = BaseFalsa({ ataques: { z: ataque({ tropasA: { espadachin: 10 } }) }, aldeas: { D: {} } });
    assert.strictEqual((await Juez.resolverEnTransaccion(db, 'z', AHORA, 'OTRO')).estado, 'no-es-tuyo'); assert.strictEqual(db.datos.ataques.z.resuelto, false);
  });
  await prueba('datos trucados del teléfono se recortan: tropas negativas/NaN, escala ×1000, héroe ×1.000.000', function () {
    var r = Juez.decidir(ataque({ id: 't1', tropasA: { espadachin: -5, arquero: 'NaN', caballeria: 1e30, inventada: 99 }, esc: 1000, mhA: { a: 1e9, v: 1e9, fa: 500, fv: 500, c: 1e9 } }), { espia: { tropas: { guardian: 1000 } } }).res;
    assert.ok(r.luchA <= 1e12, 'tope de tropas'); assert.ok(!('inventada' in r.perdA) && !('espadachin' in r.perdA) && !('arquero' in r.perdA));
    [r.liq, r.luchA, r.luchD, r.muertosA, r.muertosD, r.botin.oro].forEach(function (v) { assert.ok(Number.isFinite(v) && v >= 0); });
  });
  await prueba('sin tropas ni torres el defensor no pelea: victoria sin bajas', function () {
    var r = Juez.decidir(ataque({ id: 'v', tropasA: { espadachin: 10 } }), { espia: { tropas: {} } }).res; assert.strictEqual(r.gano, true); assert.strictEqual(r.muertosA, 0); assert.strictEqual(r.botin.oro, 500);
  });
  await prueba('si no lo dejas a cero no te llevas botín; si pierdes cae toda la marcha', function () {
    var r = Juez.decidir(ataque({ id: 'w', tropasA: { miliciano: 100 } }), { espia: { tropas: { guardian: 100000 } } }).res;
    assert.strictEqual(r.gano, false); assert.strictEqual(r.botin.oro, 0); assert.strictEqual(r.muertosA, 100); assert.strictEqual(r.bajas, 1); assert.strictEqual(r.liq >= 0, true);
  });
  await prueba('las torres participan y quedan rotas en la ficha del defensor', async function () {
    var db = BaseFalsa({ ataques: { tw: ataque({ tropasA: { catapulta: 20000, espadachin: 20000 } }) }, aldeas: { D: { espia: { tropas: { arquero: 2000 }, fd: { a: 2e6, v: 4e6, t: 4, m: 5, p: 100 }, muralla: 5 } } } });
    await Juez.resolverEnTransaccion(db, 'tw', AHORA, 'A'); var a = db.datos.ataques.tw, fd = db.datos.aldeas.D.espia.fd;
    assert.ok(a.torresRotas > 0, 'se rompen torres'); assert.ok(fd.p < 100, 'quedan dañadas: ' + fd.p);
  });
  await prueba('puntos: nunca del «poder» que escribe el rival (10,6 billones ya no dan 133.000 millones)', function () {
    var r = Juez.decidir(ataque({ id: 'p', defensa: 10651514000000, tropasA: { ariete: 403649 } }), { defensa: 10651514000000, espia: { tropas: JSON.parse(JSON.stringify(defCaptura1)) } }).res;
    assert.ok(r.liq < 2e6, 'liq ' + r.liq);
  });
  await prueba('reglas de la nube: ningún teléfono puede escribir gano/botín/bajas/liq', function () {
    var reglas = require('fs').readFileSync(path.join(__dirname, '../nube/firestore.rules'), 'utf8'), at = reglas.slice(reglas.indexOf('match /ataques/{id}'), reglas.indexOf('allow delete', reglas.indexOf('match /ataques/{id}')));
    assert.ok(/false \/\/ v10\.25/.test(at)); assert.ok(at.indexOf("'muertosD'") < 0 && at.indexOf("'luchA'") < 0, 'ya no hay rama de resolver desde el teléfono');
  });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); process.exit(mal ? 1 : 0);
})();
