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
        update: function (rf, v) { cambios.push([rf, v]); }, set: function (rf, v) { cambios.push([rf, v, true]); } };
      return fn(t).then(function (res) { cambios.forEach(function (c) { if (c[2]) { datos[c[0].col] = datos[c[0].col] || {}; datos[c[0].col][c[0].id] = JSON.parse(JSON.stringify(c[1])); escrituras++; return; } var d = datos[c[0].col][c[0].id]; Object.keys(c[1]).forEach(function (k) { var p = k.split('.'), o = d; while (p.length > 1) { var q = p.shift(); o = o[q] = o[q] || {}; } o[p[0]] = c[1][k]; }); escrituras++; }); return res; }); });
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
    var a = db.datos.ataques.atq1; assert.strictEqual(a.gano, true); assert.strictEqual(a.juez, 'servidor'); assert.strictEqual(a.muertosD, 120243); assert.ok(a.muertosA < a.luchA * 0.001, "casi sin bajas (menos del 0,1 %): " + a.muertosA); /* rama combate-v2: antes «< 100» exacto del motor v1; el v2 da 201 de 403.649 (0,05 %) */ assert.strictEqual(a.botin.oro, 500);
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
    assert.strictEqual(db.escrituras(), 5, 'ataque + ficha del defensor + puntos del atacante + puntos del defensor (v14) + vigilancia, una sola vez');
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
  await prueba('los puntos de Liquidación los suma el servidor (liquidacion/{uid}) y se acumulan', async function () {
    var db = BaseFalsa({ ataques: { k1: ataque({ tropasA: { espadachin: 50000 } }), k2: ataque({ tropasA: { espadachin: 50000 } }) }, aldeas: { D: { espia: { tropas: { miliciano: 3000 } } }, A: { nombre: 'Atacante', alianza: 'ABC' } } });
    await Juez.resolverEnTransaccion(db, 'k1', AHORA, 'A'); var p1 = db.datos.liquidacion.A.kp; db.datos.aldeas.D.espia.tropas = { miliciano: 3000 };
    await Juez.resolverEnTransaccion(db, 'k2', AHORA, 'A'); var L = db.datos.liquidacion.A;
    assert.ok(p1 > 0 && L.kp === p1 + db.datos.ataques.k2.liq, 'acumula'); assert.strictEqual(L.alianza, 'ABC'); assert.strictEqual(L.kpt, L.kp, 'misma semana');
  });
  await prueba('v14: el que defiende también suma Liquidación por las tropas del atacante que mata', async function () {
    var db = BaseFalsa({ ataques: { kd: ataque({ tropasA: { miliciano: 500 } }) }, aldeas: { D: { nombre: 'Defensor', alianza: 'DEF', espia: { tropas: { guardian: 20000 } } }, A: { nombre: 'Atacante' } } });
    await Juez.resolverEnTransaccion(db, 'kd', AHORA, 'A'); var a = db.datos.ataques.kd, LD = db.datos.liquidacion.D;
    assert.ok(a.liqD > 0, 'liqD ' + a.liqD); assert.ok(LD && LD.kp === a.liqD && LD.kpt === a.liqD, 'suma al defensor'); assert.strictEqual(LD.alianza, 'DEF');
  });
  await prueba('vigilancia: una marcha 20 veces mayor que su máximo de 24 h queda anotada para el dueño (sin quitarle nada)', async function () {
    var db = BaseFalsa({ ataques: { s1: ataque({ tropasA: { espadachin: 1000 } }), s2: ataque({ tropasA: { espadachin: 20000 } }) }, aldeas: { D: { espia: { tropas: { miliciano: 10 } } } } });
    await Juez.resolverEnTransaccion(db, 's1', AHORA, 'A'); assert.ok(!db.datos.sospechas, 'la primera no es sospechosa');
    await Juez.resolverEnTransaccion(db, 's2', AHORA + 60000, 'A'); assert.ok(db.datos.sospechas && db.datos.sospechas.s2, 'anotada'); assert.strictEqual(db.datos.ataques.s2.gano, true, 'el ataque se resuelve igual');
  });
  await prueba('equilibrio: con la misma población ninguna tropa gana a más de 5 de las otras 8', function () {
    var cl = ['miliciano', 'espadachin', 'guardian', 'arquero', 'ballestero', 'caballeria', 'caballeria_pesada', 'ariete', 'catapulta'], POB = { miliciano: 2, espadachin: 4, guardian: 4, arquero: 2, ballestero: 4, caballeria: 4, caballeria_pesada: 8, ariete: 8, catapulta: 8 };
    cl.forEach(function (a) { var g = 0; cl.forEach(function (d) { if (a === d) return; var x = {}, y = {}; x[a] = 8e4 / POB[a]; y[d] = 8e4 / POB[d]; if (M.simularRondas(x, y, { azar: M.azarDe(a + d) }).gano) g++; }); assert.ok(g <= 5, a + ' gana a ' + g); });
  });
  await prueba('arietes: rompen las torres que las espadas no pueden, pero solos contra tropas pierden', function () {
    var f = { a: 2e6, v: 4e6, t: 4, m: 5, p: 100 };
    var conA = M.simularRondas({ ariete: 5000, espadachin: 20000 }, { arquero: 5000 }, { fijas: f, azar: M.azarDe('r1') }), sinA = M.simularRondas({ espadachin: 30000 }, { arquero: 5000 }, { fijas: f, azar: M.azarDe('r1') });
    assert.ok(conA.def.defensas.perdidos > 50 && sinA.def.defensas.perdidos < 10, conA.def.defensas.perdidos + ' / ' + sinA.def.defensas.perdidos);
    assert.strictEqual(M.simularRondas({ ariete: 10000 }, { espadachin: 20000 }, { azar: M.azarDe('r2') }).gano, false);
  });
  await prueba('formaciones: la que gana a la del rival hace más daño (Cuña contra Hostigamiento, Muro contra Cuña, Hostigamiento contra Muro)', function () {
    var a = { miliciano: 26000, espadachin: 13000, arquero: 26000, caballeria: 13000 }, d = { miliciano: 20000, espadachin: 10000, arquero: 20000, caballeria: 10000 };
    function neto(fa, fd) { var t = 0; for (var i = 0; i < 8; i++) { var s = M.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { formA: fa, formD: fd, azar: M.azarDe('f' + i) }); t += s.perdD - s.perdA; } return t / 8; }
    [['cuna', 'hostigamiento'], ['escudos', 'cuna'], ['hostigamiento', 'escudos']].forEach(function (p) { assert.ok(neto(p[0], p[1]) > neto('equilibrada', p[1]) + 0.1, p[0] + ' contra ' + p[1]); assert.ok(neto(p[1], p[0]) < neto('equilibrada', p[0]), p[1] + ' sufre contra ' + p[0]); });
  });
  await prueba('la puerta aguanta sin arietes y cae con ellos (brecha en el registro)', function () {
    var f = { a: 5e5, v: 4e6, t: 4, m: 5, p: 100 }, a = { miliciano: 26000, espadachin: 13000, arquero: 26000, caballeria: 13000 }, d = { miliciano: 20000, espadachin: 10000, arquero: 20000, caballeria: 10000 };
    var sin = M.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { fijas: f, registro: true, azar: M.azarDe('w') }), con = M.simularRondas(Object.assign({ ariete: 12000 }, a), JSON.parse(JSON.stringify(d)), { fijas: f, registro: true, azar: M.azarDe('w') });
    assert.strictEqual(sin.gano, false); assert.ok(con.perdD > sin.perdD, 'con arietes caen más defensores'); assert.ok(con.brecha > 0 && !sin.brecha, 'brecha ' + con.brecha); /* v10.29 (dueño): ya no se gana «por poder» en la ronda 20: hay que eliminar a todos */
  });
  await prueba('habilidades y críticos salen en el registro y suben el daño', function () {
    var a = { espadachin: 30000, arquero: 20000 }, d = { espadachin: 30000, arquero: 20000 };
    var sin = M.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { registro: true, azar: M.azarDe('h') }), con = M.simularRondas(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(d)), { registro: true, habA: 'grito', multA: { atk: 0, vida: 0, foeAtk: 0, foeVida: 0, combate: 900 }, azar: M.azarDe('h') });
    assert.ok(con.registro.some(function (x) { return x.ev.some(function (e) { return e.t === 'hab' && e.h === 'grito'; }); })); assert.ok(con.crits.A > 0); assert.ok(con.perdD > sin.perdD);
  });
  await prueba('el servidor usa la formación del defensor (formaciones/{uid}) y guarda el registro', async function () {
    var db = BaseFalsa({ ataques: { fm: ataque({ tropasA: { espadachin: 30000 }, formA: 'cuna', habA: 'grito' }) }, aldeas: { D: { espia: { tropas: { espadachin: 25000 }, hd: { a: 0, v: 0, c: 0, h: 'Prueba' } } } }, formaciones: { D: { form: 'escudos', hab: 'escudo', t: 1 } } /* v10.32: con héroe defensor (sin él no hay habilidades) */ });
    await Juez.resolverEnTransaccion(db, 'fm', AHORA, 'A'); var a = db.datos.ataques.fm;
    assert.strictEqual(a.formA, 'cuna'); assert.strictEqual(a.formD, 'escudos'); assert.strictEqual(a.habD, 'escudo'); assert.ok(a.registro.length >= 1 && a.registro.length <= 21);
    var b = Juez.decidir(ataque({ id: 'fz', tropasA: { espadachin: 10 }, formA: 'trampa', habA: 'superpoder' }), { espia: { tropas: { miliciano: 5 } } }, { form: 'xx' }).res;
    assert.strictEqual(b.formA, 'equilibrada'); assert.strictEqual(b.habA, null); assert.strictEqual(b.formD, 'equilibrada');
  });
  await prueba('3 héroes: cada habilidad sale en su ronda (2, 4 y 6) y el servidor la guarda', async function () {
    var db = BaseFalsa({ ataques: { h3: ataque({ tropasA: { espadachin: 40000, arquero: 20000 }, habA: 'grito', habsA: ['grito', 'lluvia', 'trampa', 'canon'], heroesA: ['luna', 'ancla'] }) }, aldeas: { D: { espia: { tropas: { espadachin: 40000, arquero: 20000 } } } } });
    await Juez.resolverEnTransaccion(db, 'h3', AHORA, 'A'); var a = db.datos.ataques.h3, usadas = {};
    a.registro.forEach(function (x) { x.ev.forEach(function (e) { if (e.t === 'hab' && e.l === 'A') usadas[e.h] = x.r; }); });
    assert.deepStrictEqual(a.habsA, ['grito', 'lluvia', 'canon']); assert.strictEqual(usadas.grito, 2); assert.strictEqual(usadas.lluvia, 4); assert.strictEqual(usadas.canon, 7); assert.deepStrictEqual(a.heroesA, ['luna', 'ancla']);
  });
  await prueba('3 héroes en defensa: el servidor usa las habilidades guardadas en formaciones/{uid}', async function () {
    var db = BaseFalsa({ ataques: { d3: ataque({ tropasA: { espadachin: 40000, arquero: 20000 } }) }, aldeas: { D: { espia: { tropas: { espadachin: 40000, arquero: 20000 }, hd: { a: 0, v: 0, c: 0, h: 'Prueba' } } } }, formaciones: { D: { form: 'escudos', hab: 'escudo', habs: ['escudo', 'curar', 'xx', 'lluvia'], t: 1 } } });
    await Juez.resolverEnTransaccion(db, 'd3', AHORA, 'A'); var a = db.datos.ataques.d3, usadas = {};
    a.registro.forEach(function (x) { x.ev.forEach(function (e) { if (e.t === 'hab' && e.l === 'D') usadas[e.h] = x.r; }); });
    assert.deepStrictEqual(a.habsD, ['escudo', 'curar', 'lluvia']); assert.strictEqual(usadas.escudo, 2); assert.strictEqual(usadas.curar, 5); assert.strictEqual(usadas.lluvia, 6);
  });
  await prueba('v10.32: sin héroe defensor no se usan las habilidades guardadas en formaciones/{uid}', async function () {
    var db = BaseFalsa({ ataques: { d0: ataque({ tropasA: { espadachin: 40000 } }) }, aldeas: { D: { espia: { tropas: { espadachin: 40000 } } } }, formaciones: { D: { form: 'escudos', hab: 'escudo', habs: ['escudo', 'curar'], t: 1 } } });
    await Juez.resolverEnTransaccion(db, 'd0', AHORA, 'A'); var a = db.datos.ataques.d0;
    assert.deepStrictEqual(a.habsD, []); assert.strictEqual(a.habD, null); assert.ok(!a.registro.some(function (x) { return x.ev.some(function (e) { return e.t === 'hab' && e.l === 'D'; }); }));
  });
  await prueba('v10.33: la investigación y las armaduras del defensor (espia.esc) cuentan en el servidor', function () {
    var at = ataque({ id: 'esc1', tropasA: { espadachin: 30000, arquero: 15000 }, esc: 1 }), sin = Juez.decidir(at, { espia: { tropas: { espadachin: 25000, arquero: 12000 } } }, {}).res, con = Juez.decidir(at, { espia: { tropas: { espadachin: 25000, arquero: 12000 }, esc: 3 } }, {}).res;
    assert.ok(con.muertosA > sin.muertosA, 'con escala el defensor mata más: ' + sin.muertosA + ' → ' + con.muertosA); assert.strictEqual(con.factores.D.esc, 3);
    var tope = Juez.decidir(at, { espia: { tropas: { espadachin: 25000 }, esc: 99 } }, {}).res; assert.strictEqual(tope.factores.D.esc, 4, 'tope ×4 como el atacante');
  });
  await prueba('reglas de la nube: ningún teléfono puede escribir gano/botín/bajas/liq (v10.34: la vuelta al sistema anterior está cerrada)', function () {
    var reglas = require('fs').readFileSync(path.join(__dirname, '../nube/firestore.rules'), 'utf8'), at = reglas.slice(reglas.indexOf('match /ataques/{id}'), reglas.indexOf('allow delete', reglas.indexOf('match /ataques/{id}')));
    assert.ok(/\(false && resource\.data\.get\('resuelto', true\) == false/.test(at), 'la rama del teléfono está cerrada'); assert.ok(at.indexOf("'liq'") < 0);
    assert.ok(/match \/liquidacion\/\{uid\} \{[^}]*allow write: if false/.test(reglas), 'los puntos verificados no los escribe nadie más que el servidor');
    assert.ok(/espia\.size\(\) <= 12/.test(reglas), 'la ficha admite san, esc y pd (v13.72)');
  });
  await prueba('v10.34: la ficha que se sube a la nube lleva la Defensa en OFF (san) y la escala del defensor (esc)', function () {
    var c = require('fs').readFileSync(path.join(__dirname, '../js/cuentas.js'), 'utf8');
    assert.ok(/if \(e\.san\) es\.san = 1/.test(c) && /es\.esc = /.test(c));
  });
  await prueba('v10.34: con la Defensa en OFF el servidor no pelea: gana el atacante, no muere nadie y la ficha no cambia', function () {
    var r = Juez.decidir(ataque({ id: 'off1', tropasA: { espadachin: 100 } }), { espia: { san: 1, tropas: { espadachin: 50000, arquero: 30000 } } }, {});
    assert.strictEqual(r.res.gano, true); assert.strictEqual(r.res.muertosA, 0); assert.strictEqual(r.res.muertosD, 0); assert.ok(!r.cambiosAldea['espia.tropas']);
  });
  await prueba('v10.34: el botín nunca pasa de lo que el defensor tiene ahora', function () {
    var r = Juez.decidir(ataque({ id: 'bt1', tropasA: { espadachin: 40000 }, botin: { oro: 900000, comida: 5000, madera: 0, piedra: 1e9 } }), { espia: { tropas: { miliciano: 10 }, rec: { oro: 1200, comida: 80000, madera: 0, piedra: 300 } } }, {}).res;
    assert.strictEqual(r.gano, true); assert.deepStrictEqual(r.botin, { oro: 1200, comida: 5000, madera: 0, piedra: 300 });
  });
  await prueba('v10.34: los bonos del héroe que manda el teléfono tienen un tope realista (+40.000 % desde v14.41)', function () {
    var r = Juez.decidir(ataque({ id: 'tp1', tropasA: { espadachin: 100 }, mhA: { a: 50000, v: 50000, fa: 0, fv: 0, c: 99999 } }), { espia: { tropas: { espadachin: 100 } } }, {}).res;
    assert.strictEqual(r.bonA.a, 40000); assert.strictEqual(r.bonA.v, 40000);
  });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); process.exit(mal ? 1 : 0);
})();
