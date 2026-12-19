// Brother Kingdom · PRUEBAS DE LOS HÉROES v2 (rama mejora-heroes-v2). No se publica.
// Servidor (ficha heroes2, marchas, defensa, gobierno, expediciones, premios, formaciones, dueño), juez de batallas con héroes,
// topes de equilibrio y simulaciones. Base de datos de mentira con transacciones (la de pruebas/servidor-combate-v2.js).
// Uso: node pruebas/heroes-v2-pruebas.js   → sale con 1 si algo falla
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var BaseFalsa = require('./servidor-combate-v2.js').BaseFalsa;
var H2 = require('../nube/functions/heroes/servidor.js'), D = require('../nube/functions/heroes/datos.js'), Juez = require('../nube/functions/combate/resolver.js'), M = require('../nube/functions/combate/motor.js');
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + e.message); }); }
var AHORA = 1764900000000, DUENO = 'maikelr@jugador.tinykingdom.app';
function partida(h) { var e = { heroes: {} }; Object.keys(h).forEach(function (k) { e.heroes[k] = { nivel: h[k] }; }); return JSON.stringify(e); }
function base(extra) {
  var d = { config: { heroes: { lanzados: ['sol', 'roble', 'brisa', 'pluma', 'luna', 'leon', 'ancla'] }, heroes2: { activo: true }, socios: { uids: ['P'], duenos: [] } },
    jugadores: { A: { partida: partida({ sol: 50, roble: 30, brisa: 20, pluma: 60, luna: 40, trueno: 50 }) }, B: { partida: partida({ roble: 50, sol: 10 }) }, N: { partida: partida({ sol: 5 }) } },
    ataques: {}, aldeas: {}, heroes2: {} };
  Object.keys(extra || {}).forEach(function (k) { d[k] = Object.assign(d[k] || {}, extra[k]); });
  return BaseFalsa(d);
}
function falla(p, txt) { return p.then(function () { throw new Error('tenía que fallar: ' + txt); }, function (e) { if (!(e instanceof H2.Fallo)) throw e; }); }
function ataque(extra) { return Object.assign({ atacante: 'A', atacanteNombre: 'Ana', defensor: 'B', defensorNombre: 'Beto', fuerza: 1000, defensa: 1000, botin: { oro: 100, comida: 0, madera: 0, piedra: 0 }, llega: AHORA + 60000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, fecha: AHORA, tropasA: { espadachin: 50000, arquero: 20000 } }, extra || {}); }

(async function () {
  await prueba('los datos del servidor son copia exacta de js/tk-heroes-datos.js', function () {
    assert.strictEqual(fs.readFileSync(path.join(__dirname, '../nube/functions/heroes/datos.js'), 'utf8'), fs.readFileSync(path.join(__dirname, '../js/tk-heroes-datos.js'), 'utf8'), 'copia js/tk-heroes-datos.js a nube/functions/heroes/datos.js'); });
  await prueba('todos los héroes del juego tienen especialidad, habilidad que conoce el motor y 3 pasivas', function () {
    var src = fs.readFileSync(path.join(__dirname, '../js/datos.js'), 'utf8'), habs = ['grito', 'golpe', 'escudo', 'curar', 'lluvia', 'rayo', 'canon', 'bomba'];
    (src.match(/\{ id: '(\w+)', rareza:/g) || []).map(function (x) { return x.match(/'(\w+)'/)[1]; }).forEach(function (id) { var h = D.H[id]; assert.ok(h, 'falta ' + id); assert.ok(D.ESPEC[h.esp]); assert.ok(habs.indexOf(h.hab) >= 0); assert.strictEqual(h.pas.length, 3); });
    Object.keys(D.ESPEC).forEach(function (e) { assert.ok(Object.keys(D.H).some(function (k) { return D.H[k].esp === e; }), 'ninguna ' + e); }); });
  await prueba('estado: copia SOLO los héroes lanzados que tiene, y un nivel sin estrellas que lo permitan no sube', async function () {
    var db = base(), v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA);
    var ids = v.heroes.map(function (h) { return h.id; }).sort(); assert.deepStrictEqual(ids, ['brisa', 'luna', 'pluma', 'roble', 'sol'], 'trueno no está lanzado');
    assert.strictEqual(v.heroes.filter(function (h) { return h.id === 'sol'; })[0].nv, 30);
    db.datos.jugadores.A.partida = partida({ sol: 999, roble: 999 }); v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA + 1);
    assert.strictEqual(v.heroes.filter(function (h) { return h.id === 'sol'; })[0].nv, 30, 'un teléfono trucado no sube el nivel'); });
  await prueba('v14.66: el nivel de las marchas sigue al del juego al momento, con tope de estrellas, guías y 60; nunca baja y queda en el historial', async function () {
    var db = base(), pon = function (o) { db.datos.jugadores.A.partida = JSON.stringify({ heroes: { sol: o } }); }, t = AHORA, ve = async function () { var v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, ++t); return v.heroes.filter(function (h) { return h.id === 'sol'; })[0].nv; };
    pon({ nivel: 40, estrellas: 5 }); assert.strictEqual(await ve(), 40, 'nuevo: 40 = 40');
    db.datos.heroes2.A.h.sol = { nv: 27, exp: 100, desde: AHORA }; assert.strictEqual(await ve(), 40, 'ficha vieja a 27 → 40'); assert.ok(db.datos.heroes2.A.hist.some(function (x) { return x.tipo === 'nivel' && x.txt === 'sol 27 → 40'; }));
    pon({ nivel: 48, estrellas: 5 }); assert.strictEqual(await ve(), 48); pon({ nivel: 10, estrellas: 5 }); assert.strictEqual(await ve(), 48, 'nunca baja');
    pon({ nivel: 255, estrellas: 5 }); assert.strictEqual(await ve(), 50, 'sin guías, 50'); pon({ nivel: 255, estrellas: 5, guias: 9 }); assert.strictEqual(await ve(), 60, 'máximo 60');
    db.datos.heroes2.A.h.sol.nv = 5; pon({ nivel: 60, estrellas: 2 }); assert.strictEqual(await ve(), 20, '2 estrellas: 20'); pon({ nivel: 'x', estrellas: 'y' }); assert.strictEqual(await ve(), 20); });
  await prueba('v14.67: «Bajar nivel de héroe» del dueño baja la Fortaleza nueva una vez por bajada; sin «bajado» nunca baja', async function () {
    var db = base(), pon = function (o) { db.datos.jugadores.A.partida = JSON.stringify({ heroes: { sol: o } }); }, t = AHORA, ve = async function () { var v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, ++t); return v.heroes.filter(function (h) { return h.id === 'sol'; })[0].nv; };
    pon({ nivel: 255, estrellas: 5, guias: 9 }); assert.strictEqual(await ve(), 60);
    pon({ nivel: 40, estrellas: 5, guias: 9 }); assert.strictEqual(await ve(), 60, 'sin bajado no baja');
    pon({ nivel: 40, estrellas: 5, guias: 9, bajado: AHORA }); assert.strictEqual(await ve(), 40, 'con bajado queda en 40'); assert.ok(db.datos.heroes2.A.hist.some(function (x) { return x.tipo === 'bajada' && x.txt === 'sol 60 → 40'; }));
    db.datos.heroes2.A.h.sol.nv = 45; assert.strictEqual(await ve(), 45, 'la misma bajada no se aplica dos veces');
    pon({ nivel: 50, estrellas: 5, guias: 9, bajado: AHORA + 5 }); assert.strictEqual(await ve(), 50, 'una bajada nunca sube... pero el nivel del juego sí sube como siempre'); });
  await prueba('v14.68: una marcha que llega sin aviso lleva los héroes que dice el ataque, si están en la Fortaleza y libres', async function () {
    var db = base({ ataques: { r1aaaa: ataque({ marcha: { h: ['sol', 'brisa', 'trueno', 'zz'], v: 0 } }), r2aaaa: ataque({ fecha: AHORA + 70500, marcha: { h: ['sol'], v: 0 }, llega: AHORA + 71000 }) }, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 50000 } } } } });
    await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['sol'] }, AHORA);
    await Juez.resolverEnTransaccion(db, 'r1aaaa', AHORA + 70000, null); var r = db.datos.ataques.r1aaaa, f = db.datos.heroes2.A;
    assert.deepStrictEqual(r.heroes2.A.heroes.map(function (h) { return h.id; }), ['sol'], 'brisa no está en la Fortaleza; trueno no está lanzado'); assert.ok(r.heroes2.exp.A.sol.exp > 0); assert.strictEqual(f.oc.sol.q, 'rec'); assert.ok(!f.marchas.r1aaaa);
    await Juez.resolverEnTransaccion(db, 'r2aaaa', AHORA + 72000, null); assert.ok(!db.datos.ataques.r2aaaa.heroes2 || !db.datos.ataques.r2aaaa.heroes2.A, 'descansando: no va'); });
  await prueba('socios (probadores): usan todos los héroes que tienen aunque no estén lanzados; un jugador normal, solo los lanzados', async function () {
    var db = base(); db.datos.jugadores.P = { partida: partida({ sol: 50, trueno: 50, fenix: 50, roble: 40 }) };
    var vp = await H2.accion(db, 'P', 'p@x', { accion: 'estado' }, AHORA), va = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA);
    assert.deepStrictEqual(vp.heroes.map(function (h) { return h.id; }).sort(), ['fenix', 'roble', 'sol', 'trueno'], 'el socio tiene sus 4');
    assert.ok(va.heroes.every(function (h) { return h.id !== 'trueno'; }), 'el jugador normal no tiene trueno (no lanzado)');
    var v = await H2.accion(db, 'P', 'p@x', { accion: 'asignar', villa: 0, heroes: ['sol', 'trueno', 'fenix'] }, AHORA); assert.deepStrictEqual(v.ciu['0'], ['sol', 'trueno', 'fenix'], 'el socio llena los 3 huecos'); });
  await prueba('apagado: un jugador normal no puede usarlo; el dueño y los socios sí (y el dueño tiene todos los héroes)', async function () {
    var db = base({ config: { heroes2: { activo: false } } });
    assert.ok((await H2.accion(db, 'N', 'n@x', { accion: 'estado' }, AHORA)).apagado);
    assert.ok(!(await H2.accion(db, 'P', 'p@x', { accion: 'estado' }, AHORA)).apagado);
    var v = await H2.accion(db, 'Z', DUENO, { accion: 'estado' }, AHORA); assert.strictEqual(v.heroes.length, Object.keys(D.H).length); });
  await prueba('marchar: solo con una marcha propia en camino; el mismo héroe no va a dos marchas ni a una expedición', async function () {
    var db = base({ ataques: { m1aaaa: ataque(), m2aaaa: ataque(), ajenoo: ataque({ atacante: 'B' }) } });
    await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['sol', 'brisa', 'roble'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'marchar', ataque: 'ajenoo', heroes: ['sol'] }, AHORA), 'marcha ajena');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'marchar', ataque: 'm1aaaa', heroes: ['luna'] }, AHORA), 'luna no está en la Fortaleza de la ciudad');
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'marchar', ataque: 'm1aaaa', heroes: ['sol', 'brisa', 'trueno', 'sol'] }, AHORA);
    assert.deepStrictEqual(db.datos.heroes2.A.marchas.m1aaaa.h, ['sol', 'brisa'], 'trueno (no lanzado) y el repetido fuera');
    assert.strictEqual(v.heroes.filter(function (h) { return h.id === 'sol'; })[0].estado, 'marchando');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'marchar', ataque: 'm2aaaa', heroes: ['sol'] }, AHORA), 'sol ya marcha');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['brisa'] }, AHORA), 'brisa ya marcha');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'marchar', ataque: 'm2aaaa', heroes: ['roble', 'brisa'] }, AHORA), 'brisa ocupada');
    db.datos.ataques.m1aaaa.cancelado = true; await H2.accion(db, 'A', 'a@x', { accion: 'liberar', ataque: 'm1aaaa' }, AHORA);
    assert.ok(!db.datos.heroes2.A.oc.sol, 'al cancelar, el héroe vuelve'); });
  await prueba('juez: los héroes del atacante suben su daño de verdad (menos bajas propias) y salen en el informe con lo que aportaron', async function () {
    var con = base({ ataques: { b1aaaa: ataque() }, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 50000, arquero: 20000 } } } } });
    var sin = base({ ataques: { b1aaaa: ataque() }, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 50000, arquero: 20000 } } } } });
    await H2.accion(con, 'A', 'a@x', { accion: 'estado' }, AHORA); await H2.accion(con, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['sol', 'brisa'] }, AHORA); await H2.accion(con, 'A', 'a@x', { accion: 'marchar', ataque: 'b1aaaa', heroes: ['sol', 'brisa'] }, AHORA);
    await Juez.resolverEnTransaccion(con, 'b1aaaa', AHORA + 70000, null); await Juez.resolverEnTransaccion(sin, 'b1aaaa', AHORA + 70000, null);
    var rc = con.datos.ataques.b1aaaa, rs = sin.datos.ataques.b1aaaa;
    assert.ok(rc.heroes2 && rc.heroes2.A.heroes.length === 2, 'informe con héroes'); assert.ok(!rs.heroes2, 'sin héroes no hay sección');
    assert.ok(rc.muertosD > rs.muertosD || rc.muertosA < rs.muertosA, 'los héroes cambian la batalla: ' + rc.muertosD + ' vs ' + rs.muertosD);
    assert.ok(rc.heroes2.A.cls.inf.atk > 0 && rc.heroes2.A.cls.dist.atk > 0);
    var f = con.datos.heroes2.A; assert.ok(!f.marchas.b1aaaa, 'la marcha se borra'); assert.strictEqual(f.oc.sol.q, 'rec', 'se recupera');
    assert.ok(rc.heroes2.exp.A.sol.exp > 0, 'gana experiencia'); assert.ok(f.h.sol.exp > 0 || f.h.sol.nv > 30); });
  await prueba('juez: los defensores de la ciudad aplican su vida; uno que está explorando no defiende', async function () {
    function prep(explora) { var db = base({ ataques: { d1aaaa: ataque({ atacante: 'N', atacanteNombre: 'Nico' }) }, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 50000, arquero: 20000 } } } } }); return db; }
    var db = prep(); await H2.accion(db, 'B', 'b@x', { accion: 'estado' }, AHORA); await H2.accion(db, 'B', 'b@x', { accion: 'asignar', villa: 0, heroes: ['roble', 'sol'] }, AHORA);
    await Juez.resolverEnTransaccion(db, 'd1aaaa', AHORA + 70000, null); var r = db.datos.ataques.d1aaaa;
    assert.ok(r.heroes2 && r.heroes2.D.heroes.length === 2 && r.heroes2.D.cls.inf.vida > 0, 'defienden');
    assert.ok(r.heroes2.D.sin.indexOf('muro_hierro') >= 0, 'sinergia infantería + defensa');
    var db2 = prep(); await H2.accion(db2, 'B', 'b@x', { accion: 'estado' }, AHORA); await H2.accion(db2, 'B', 'b@x', { accion: 'asignar', villa: 0, heroes: ['roble', 'sol'] }, AHORA);
    await H2.accion(db2, 'B', 'b@x', { accion: 'explorar', cual: 'bosque', heroes: ['roble'] }, AHORA);
    await Juez.resolverEnTransaccion(db2, 'd1aaaa', AHORA + 70000, null); var r2 = db2.datos.ataques.d1aaaa;
    assert.deepStrictEqual(r2.heroes2.D.heroes.map(function (h) { return h.id; }), ['sol'], 'roble está fuera'); });
  await prueba('expediciones: nivel mínimo, máximo 2 a la vez, no se cobra antes de tiempo ni dos veces; premio igual siempre (semilla)', async function () {
    var db = base(); await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['luna', 'sol', 'brisa'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['roble'] }, AHORA), 'roble no está asignado');
    await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 1, heroes: ['roble'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'paso', heroes: ['brisa'] }, AHORA), 'paso no lanzado');
    db.datos.config.heroes2.exped = ['bosque', 'ruinas', 'paso', 'cripta'];
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'cripta', heroes: ['brisa'] }, AHORA), 'brisa nv 12 < 40');
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'ruinas', heroes: ['luna', 'sol'] }, AHORA);
    await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['brisa'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['roble'] }, AHORA), 'máximo 2');
    var x = v.exps[0]; assert.ok(x.fin - x.ini < 120 * 60000, 'la exploradora acorta el tiempo');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'cobrar', id: x.id }, AHORA + 60000), 'antes de tiempo');
    var esperado = D.premioExp('ruinas', [{ id: 'luna', nv: 24 }, { id: 'sol', nv: 30 }], x.id);
    v = await H2.accion(db, 'A', 'a@x', { accion: 'cobrar', id: x.id }, x.fin + 1);
    assert.deepStrictEqual(v.pend[x.id].rec, esperado.rec, 'premio decidido por la semilla');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'cobrar', id: x.id }, x.fin + 2), 'dos veces');
    assert.strictEqual(v.heroes.filter(function (h) { return h.id === 'luna'; })[0].estado, 'defendiendo', 'al volver, sigue en su ciudad defendiendo');
    v = await H2.accion(db, 'A', 'a@x', { accion: 'confirmar', ids: [x.id] }, x.fin + 3); assert.ok(!v.pend[x.id], 'confirmado'); });
  await prueba('Fortaleza de Héroes (edificio): nivel 5 da una 3.ª expedición a la vez; se lee de la partida y el teléfono no puede inventar más', async function () {
    var db = base(); var e = JSON.parse(db.datos.jugadores.A.partida); e.edificios = [{ tipo: 'fortaleza', nivel: 6 }, null]; db.datos.jugadores.A.partida = JSON.stringify(e);
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['brisa', 'sol', 'roble'] }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 1, heroes: ['luna'] }, AHORA); assert.strictEqual(v.nfort, 6); assert.strictEqual(v.maxExp, 3);
    await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['brisa'] }, AHORA); await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['sol'] }, AHORA);
    await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['roble'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['luna'] }, AHORA), 'cuarta'); });
  await prueba('Fortaleza de la ciudad: como mucho 3 héroes; un héroe en una sola ciudad; economía gobierna y los demás defienden; fuera no se mueve', async function () {
    var db = base(); await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA);
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['pluma', 'sol', 'roble', 'brisa'] }, AHORA);
    assert.deepStrictEqual(v.ciu['0'], ['pluma', 'sol', 'roble'], 'el 4.º no entra'); assert.deepStrictEqual(v.gob['0'], ['pluma']); assert.deepStrictEqual(v.def['0'], ['sol', 'roble']);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 1, heroes: ['sol'] }, AHORA), 'sol ya está en la ciudad 1');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'defender', villa: 0, heroes: ['luna'] }, AHORA), 'lo de antes ya no se usa');
    await H2.accion(db, 'A', 'a@x', { accion: 'explorar', cual: 'bosque', heroes: ['sol'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['pluma', 'roble'] }, AHORA), 'sol está explorando: no se puede retirar');
    v = await H2.accion(db, 'A', 'a@x', { accion: 'asignar', villa: 0, heroes: ['pluma', 'sol'] }, AHORA); assert.deepStrictEqual(v.ciu['0'], ['pluma', 'sol'], 'roble (en casa) sí se retira');
    var g = D.bonosGrupo([{ id: 'pluma', nv: 60 }, { id: 'chispa', nv: 60 }], 'E'); Object.keys(g.eco).forEach(function (k) { assert.ok(g.eco[k] <= 20); }); });
  await prueba('fichas viejas: la defensa y el gobierno de antes pasan a los 3 héroes de la ciudad', async function () {
    var db = base(); await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA); var f = db.datos.heroes2.A; f.ciu = {}; f.def = { '0': ['sol', 'roble'] }; f.gob = { '0': ['pluma'], '1': ['brisa'] };
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA + 1); assert.deepStrictEqual(v.ciu['0'].sort(), ['pluma', 'roble', 'sol']); });
  await prueba('formaciones guardadas (máx. 5) y panel del dueño solo para el dueño', async function () {
    var db = base(); await H2.accion(db, 'A', 'a@x', { accion: 'estado' }, AHORA);
    var v = await H2.accion(db, 'A', 'a@x', { accion: 'formacion', nombre: 'Asalto', heroes: ['sol', 'brisa'], form: 'cuna', tropas: { espadachin: 100, 'x$': 5 } }, AHORA);
    assert.deepStrictEqual(v.form.Asalto.tropas, { espadachin: 100 }); for (var i = 0; i < 4; i++) await H2.accion(db, 'A', 'a@x', { accion: 'formacion', nombre: 'F' + i, heroes: ['sol'] }, AHORA);
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'formacion', nombre: 'F9', heroes: ['sol'] }, AHORA), 'sexta');
    await falla(H2.accion(db, 'A', 'a@x', { accion: 'dueno', activo: false }, AHORA), 'no es el dueño');
    await H2.accion(db, 'Z', DUENO, { accion: 'dueno', activo: false, exped: ['bosque', 'cripta', 'trampa'] }, AHORA);
    assert.strictEqual(db.datos.config.heroes2.activo, false); assert.deepStrictEqual(db.datos.config.heroes2.exped, ['bosque', 'cripta']);
    await falla(H2.accion(db, 'P', 'p@x', { accion: 'dueno', cabObligatorio: true }, AHORA), 'un socio no lo cambia');
    var vd = await H2.accion(db, 'Z', DUENO, { accion: 'dueno', cabObligatorio: true }, AHORA); assert.strictEqual(vd.cabObligatorio, true); assert.strictEqual(db.datos.config.heroes2.cabObligatorio, true); });
  await prueba('equilibrio: ningún grupo de héroes pasa del +40 % por clase; el 2.º y 3.º de la misma especialidad cuentan menos', function () {
    var todos = Object.keys(D.H); for (var i = 0; i < todos.length; i++) for (var j = i + 1; j < todos.length; j++) for (var k = j + 1; k < todos.length; k++) ['A', 'D'].forEach(function (m) {
      var g = D.bonosGrupo([todos[i], todos[j], todos[k]].map(function (id) { return { id: id, nv: 60 }; }), m); D.CLASES.forEach(function (c) { assert.ok(g.cls[c].atk <= 40 && g.cls[c].vida <= 40 && g.cls[c].atk >= -15, todos[i] + todos[j] + todos[k]); }); });
    var uno = D.bonosGrupo([{ id: 'roble', nv: 60 }], 'D').cls.inf.vida, dos = D.bonosGrupo([{ id: 'roble', nv: 60 }, { id: 'titan', nv: 60 }], 'D').cls.inf.vida;
    assert.ok(dos < uno * 2.2, 'apilan con rendimiento decreciente'); });
  await prueba('simulación: 3 héroes nivel 60 NO ganan a un ejército un 50 % más grande (las tropas mandan); a igualdad sí deciden', function () {
    var g = D.bonosGrupo([{ id: 'sol', nv: 60 }, { id: 'trueno', nv: 60 }, { id: 'brisa', nv: 60 }], 'A'), hA = { cls: g.cls, muro: g.muro };
    function pelea(nA, nD, conH, s) { return M.simularV2({ espadachin: nA, arquero: nA * 0.4 }, { espadachin: nD, arquero: nD * 0.4 }, { heroesA: conH ? hA : null, azar: M.azarDe('s' + s) }); }
    var ganaIgual = 0, ganaChico = 0, base0 = 0, gana20 = 0; for (var s = 0; s < 20; s++) { if (pelea(50000, 50000, true, s).gano) ganaIgual++; if (pelea(50000, 75000, true, s).gano) ganaChico++; if (pelea(50000, 60000, true, s).gano) gana20++; if (pelea(50000, 50000, false, s).gano) base0++; }
    console.log('   · a igualdad: sin héroes ' + base0 + '/20, con 3 héroes ' + ganaIgual + '/20 · con 3 héroes contra +20 %: ' + gana20 + '/20, contra +50 %: ' + ganaChico + '/20');
    assert.ok(ganaIgual > base0, 'los héroes ayudan'); assert.ok(ganaChico <= 4, 'pero no sustituyen a las tropas'); });
  await prueba('un jugador nuevo con héroes nivel 1 no queda aplastado por bonos: la diferencia nv 1 → nv 60 está acotada', function () {
    var b1 = D.bonosGrupo([{ id: 'sol', nv: 1 }], 'A').cls.inf.atk, b60 = D.bonosGrupo([{ id: 'sol', nv: 60 }], 'A').cls.inf.atk; assert.ok(b60 - b1 <= 30, b1 + ' → ' + b60); });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
