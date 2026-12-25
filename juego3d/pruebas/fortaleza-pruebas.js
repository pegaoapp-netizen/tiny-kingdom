// Brother Kingdom · Pruebas de la FORTALEZA DEL TORNEO en el juez del servidor. No se publica.
// Uso: node pruebas/fortaleza-pruebas.js   → sale con 1 si algo falla
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
var Juez = require('../nube/functions/combate/resolver.js'), F = require('../nube/functions/combate/fortaleza.js'), EVS = require('../nube/functions/seguridad/eventos.js'), Base = require('./servidor-combate-v2.js').BaseFalsa;
var T = 1798300000000, ok = 0, mal = 0;
/* la base de mentira guarda FieldValue.increment como { operand }: se lee aquí */
function pts(x) { return x == null ? 0 : typeof x === 'number' ? x : +(x.operand != null ? x.operand : x._operand || 0); }
function ataque(e) { return Object.assign({ atacante: 'A', atacanteNombre: 'Ana', defensor: 'fortaleza', defensorNombre: 'Fortaleza', fuerza: 1, defensa: 1, botin: { oro: 9999, comida: 9999, madera: 9999, piedra: 9999 }, fecha: T - 60000, llega: T - 1000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, retA: 0, tropasA: { espadachin: 60000, arquero: 60000, caballeria: 30000 }, mhA: { a: 500, v: 500 }, esc: 1 }, e); }
function mundo(at, fort) { EVS._limpiar(); var b = Base({ ataques: at, aldeas: { A: { nombre: 'Ana', alianza: 'AAA' }, B: { nombre: 'Beto' } }, config: { eventos: { lista: [{ id: 'evliq29971000', tipo: 'liq', ini: T - 3600000, fin: T + 3600000 }] } }, liquidacion: { A: { kp: 77, kpt: 7, sem: 1 } } });
  if (fort) b.datos.aldeas.fortaleza = Object.assign({ nombre: 'F', x: 1, y: 1, fuerza: 1, desde: T - 1000, hasta: T + 3600000 }, fort);
  var col = b.collection; b.collection = function (c) { var q = col(c), d0 = q.doc; q.doc = function (id) { var r = d0(id); r.collection = function (s) { return { doc: function (i) { return { col: c + '/' + id + '/' + s, id: i }; } }; }; r.get = function () { var d = (b.datos[c] || {})[id]; return Promise.resolve({ exists: !!d, data: function () { return JSON.parse(JSON.stringify(d)); } }); }; return r; }; return q; }; return b; }
function prueba(n, f) { return Promise.resolve().then(f).then(function () { ok++; console.log('✓ ' + n); }, function (e) { mal++; console.log('✗ ' + n + ' → ' + (e && e.stack || e)); }); }
(async function () {
  await prueba('tropas sin fin: 6 ataques seguidos pelean todos contra la guarnición completa', async function () {
    var at = {}; for (var i = 0; i < 6; i++) at['f' + i] = ataque({ atacante: i % 2 ? 'A' : 'B', llega: T - 6000 + i * 1000 }); var b = mundo(at, {}), antes = JSON.stringify(b.datos.aldeas.fortaleza);
    var r = await Juez.resolverPendientes(b, T); assert.strictEqual(r.resueltos, 6); assert.strictEqual(r.fallos, 0);
    Object.keys(at).forEach(function (k) { assert.deepStrictEqual(b.datos.ataques[k].iniD, F.GUARNICION[1]); }); assert.strictEqual(JSON.stringify(b.datos.aldeas.fortaleza), antes, 'la fortaleza no cambia'); });
  await prueba('gana: sin recursos, con bajas de verdad, puntos solo en el torneo', async function () {
    var b = mundo({ f: ataque() }, {}); await Juez.resolverEnTransaccion(b, 'f', T, 'A'); var a = b.datos.ataques.f;
    assert.ok(a.gano); assert.deepStrictEqual(a.botin, { oro: 0, comida: 0, madera: 0, piedra: 0 }); assert.ok(a.muertosA > 0); assert.ok(a.liqEv > 0); assert.strictEqual(a.liq, 0);
    assert.strictEqual(b.datos.liquidacion.A.kp, 77, 'la Clasificación de siempre no sube'); assert.ok(!b.datos.liquidacion.fortaleza);
    var t = b.datos['torneos/evliq29971000/puntos']; assert.ok(t && t.A, 'suma en el torneo'); assert.ok(!t.fortaleza); var p = pts(t.A.puntos); if (p) assert.strictEqual(p, a.liqEv); });
  await prueba('pierde: también suma lo que mató', async function () { var b = mundo({ f: ataque({ tropasA: { espadachin: 10000, arquero: 10000 }, mhA: { a: 100, v: 100 } }) }, {}); await Juez.resolverEnTransaccion(b, 'f', T, 'A'); var a = b.datos.ataques.f; assert.ok(!a.gano); assert.ok(a.liqEv > 0); assert.ok(b.datos['torneos/evliq29971000/puntos'].A); });
  await prueba('las tres fuerzas usan su guarnición', async function () { for (var f = 1; f <= 3; f++) { var b = mundo({ f: ataque() }, { fuerza: f, espia: { tropas: { espadachin: 1 } } }); await Juez.resolverEnTransaccion(b, 'f', T, 'A'); assert.deepStrictEqual(b.datos.ataques.f.iniD, F.GUARNICION[f]); } });
  await prueba('cerrada (borrada) o con el tiempo acabado: la marcha vuelve sin pelear y sin puntos', async function () { for (var fo of [null, { hasta: T - 5000 }]) { var b = mundo({ f: ataque() }, fo), r = await Juez.resolverEnTransaccion(b, 'f', T, 'A'); assert.strictEqual(r.estado, 'cancelado'); assert.strictEqual(b.datos.ataques.f.motivoCancel, 'fortaleza'); assert.strictEqual(b.datos.ataques.f.bajas, 0); assert.ok(!b.datos['torneos/evliq29971000/puntos']); } });
  await prueba('si llegó antes de cerrar por tiempo, vale aunque el reloj la resuelva después', async function () { var b = mundo({ f: ataque({ llega: T - 40000 }) }, { hasta: T - 20000 }); assert.strictEqual((await Juez.resolverEnTransaccion(b, 'f', T, 'A')).estado, 'resuelto'); });
  await prueba('un reino normal sigue igual: puntos de siempre y sus tropas bajan', async function () { var b = mundo({ f: ataque({ defensor: 'B' }) }, {}); b.datos.aldeas.B.espia = { tropas: { espadachin: 9000 } }; await Juez.resolverEnTransaccion(b, 'f', T, 'A'); var a = b.datos.ataques.f; assert.ok(a.liq > 0); assert.strictEqual(a.liqEv, undefined); assert.strictEqual(b.datos.liquidacion.A.kp, 77 + a.liq); assert.ok(b.datos.aldeas.B.espia.tropas.espadachin < 9000 || JSON.stringify(b.datos.aldeas.B).indexOf('"espadachin":0') > 0); });
  await prueba('Torneo de la Fortaleza: suma lo de la Fortaleza y no lo de atacar a otros jugadores', async function () {
    var FO = 'evfor29971000', conFor = function (b) { b.datos.config.eventos.lista.push({ id: FO, tipo: 'for', ini: T - 3600000, fin: T + 3600000 }); return b; };
    var b = conFor(mundo({ f: ataque() }, {})); await Juez.resolverEnTransaccion(b, 'f', T, 'A'); assert.ok(b.datos['torneos/' + FO + '/puntos'].A, 'suma en el suyo'); assert.ok(b.datos['torneos/evliq29971000/puntos'].A, 'y en Liquidación');
    b = conFor(mundo({ f: ataque({ defensor: 'B' }) }, {})); b.datos.aldeas.B.espia = { tropas: { espadachin: 9000 } }; await Juez.resolverEnTransaccion(b, 'f', T, 'A'); assert.ok(!b.datos['torneos/' + FO + '/puntos'], 'un ataque normal no suma'); assert.ok(b.datos['torneos/evliq29971000/puntos'].A); });
  await prueba('el juego enseña las mismas tropas que usa el servidor', function () { var s = fs.readFileSync(path.join(__dirname, '../js/tk-fortaleza.js'), 'utf8'), m = s.match(/var FUERZAS = (\{[\s\S]*?\n  \});/); var j = vm.runInNewContext('(' + m[1] + ')'); [1, 2, 3].forEach(function (k) { assert.strictEqual(JSON.stringify(j[k].tropas), JSON.stringify(F.GUARNICION[k])); }); });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
