// Brother Kingdom · PRUEBAS DE LOS CABALLEROS EN EL SERVIDOR (v11.06). No se publica.
// Uso: node pruebas/caballeros-v2-pruebas.js   → sale con 1 si algo falla
'use strict';
var assert = require('assert'), cp = require('child_process'), path = require('path');
var BaseFalsa = require('./servidor-combate-v2.js').BaseFalsa, CAB = require('../nube/functions/caballeros/servidor.js'), Juez = require('../nube/functions/combate/resolver.js'), C = require('../nube/functions/caballeros/calculo.js');
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + e.message); }); }
var AHORA = 1764950000000;
function falla(p, txt) { return p.then(function () { throw new Error('tenía que fallar: ' + txt); }, function (e) { if (!(e instanceof CAB.Fallo)) throw e; }); }
function salon(extra) { return Object.assign({ k: [{ id: 'cb_titan', nv: 255, est: 125, mult: 1 }, { id: 'cb_x1', nv: 200, est: 0, mult: 1.15 }],
  p: [{ i: 'a1', t: 'arma', r: 'mitico', n: 12, s: 'titan', h: 'cb_titan' }, { i: 'c1', t: 'casco', r: 'legendario', n: 5, h: 'cb_titan' }, { i: 'b1', t: 'botas', r: 'raro', n: 3, h: null }],
  h: { sol: 40, roble: 30 }, def: { hd: 'roble', hx: ['sol'], cd: 'cb_x1' } }, extra || {}); }
function ataque(extra) { return Object.assign({ atacante: 'A', atacanteNombre: 'Ana', defensor: 'B', defensorNombre: 'Beto', fuerza: 1000, defensa: 1000, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, llega: AHORA + 60000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, fecha: AHORA, tropasA: { espadachin: 50000, arquero: 20000 } }, extra || {}); }
function base() { return BaseFalsa({ config: {}, ataques: {}, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 50000, arquero: 20000 }, hd: { h: 'Roble', n: 999, a: 50000, v: 50000, fa: 95, fv: 95, c: 3000, s: 6 } } } }, caballeros2: {}, heroes2: {} }); }

(async function () {
  await prueba('el cálculo del servidor es copia exacta del juego (multiplicadoresHeroe y compañía)', function () {
    cp.execFileSync('node', [path.join(__dirname, '../nube/functions/caballeros/generar.js'), '--comprobar'], { stdio: 'pipe' }); });
  await prueba('primera vez: se acepta el Salón tal cual (con topes)', async function () {
    var db = base(); var r = await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon({ k: [{ id: 'cb_titan', nv: 9999, est: 999, mult: 1 }] })), AHORA);
    var f = db.datos.caballeros2.A; assert.strictEqual(f.k.cb_titan.nv, 255); assert.strictEqual(f.k.cb_titan.est, 125); assert.strictEqual(r.piezas, 3); });
  await prueba('después: no se cambia la calidad ni el juego de una pieza, la forja sube como mucho 5 de golpe, no se duplican piezas', async function () {
    var db = base(); await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    var s2 = salon(); s2.p = [{ i: 'a1', t: 'arma', r: 'mitico', n: 20, s: 'titan', h: 'cb_titan' }, { i: 'c1', t: 'casco', r: 'mitico', n: 5, s: 'dragon', h: 'cb_titan' }, { i: 'b1', t: 'botas', r: 'raro', n: 3 }, { i: 'b1', t: 'botas', r: 'mitico', n: 20 }];
    await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, s2), AHORA + 20000); var f = db.datos.caballeros2.A;
    assert.strictEqual(f.p.a1.n, 17, 'de 12 a 20 de golpe → 17'); assert.strictEqual(f.p.c1.r, 'legendario'); assert.strictEqual(f.p.c1.s, null); assert.strictEqual(f.p.b1.r, 'raro');
    assert.ok(Object.keys(db.datos.sospechas || {}).length >= 1, 'queda apuntado para el dueño'); });
  await prueba('un caballero nuevo no puede ser más de un 15 % más fuerte que el mejor; la fuerza de uno viejo no cambia', async function () {
    var db = base(); await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    var s2 = salon(); s2.k = s2.k.concat([{ id: 'cb_nuevo', nv: 50, mult: 9 }]); s2.k[1].mult = 5;
    await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, s2), AHORA + 20000); var f = db.datos.caballeros2.A;
    assert.ok(f.k.cb_nuevo.mult <= 1.15 * 1.15 + 0.01, 'nuevo ×' + f.k.cb_nuevo.mult); assert.strictEqual(f.k.cb_x1.mult, 1.15); });
  await prueba('piezas: una por hueco y caballero; si el caballero no existe, la pieza queda libre; como mucho 120 nuevas al día', async function () {
    var db = base(); await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    var s2 = salon(); s2.p = s2.p.concat([{ i: 'a2', t: 'arma', r: 'comun', n: 1, h: 'cb_titan' }, { i: 'z1', t: 'casco', r: 'comun', n: 1, h: 'cb_falso' }]);
    for (var i = 0; i < 150; i++) s2.p.push({ i: 'nn' + i, t: 'botas', r: 'comun', n: 1, h: null });
    await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, s2), AHORA + 20000); var f = db.datos.caballeros2.A;
    assert.strictEqual(f.p.a2.h, null, 'el titán ya tenía arma'); assert.strictEqual(f.p.z1.h, null); assert.ok(Object.keys(f.p).length <= 3 + 120); });
  await prueba('no se puede mandar el Salón cada segundo (espera de 15 s)', async function () {
    var db = base(); await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA); var r = await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA + 1000); assert.ok(r.espera); });
  await prueba('marcha: solo caballeros de su Salón, no en dos marchas a la vez; al cancelar vuelven', async function () {
    var db = base(); db.datos.ataques = { m1aaaa: ataque(), m2aaaa: ataque(), ajenoo: ataque({ atacante: 'Z' }) }; await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    await falla(CAB.accion(db, 'A', { accion: 'marcha', ataque: 'ajenoo', l: 'cb_titan' }, AHORA), 'ajena');
    await falla(CAB.accion(db, 'A', { accion: 'marcha', ataque: 'm1aaaa', l: 'cb_inventado' }, AHORA), 'no existe');
    await CAB.accion(db, 'A', { accion: 'marcha', ataque: 'm1aaaa', l: 'cb_titan', x: ['cb_x1'] }, AHORA);
    await falla(CAB.accion(db, 'A', { accion: 'marcha', ataque: 'm2aaaa', l: 'cb_x1' }, AHORA), 'cb_x1 ya marcha');
    db.datos.ataques.m1aaaa.cancelado = true; await CAB.accion(db, 'A', { accion: 'liberar', ataque: 'm1aaaa' }, AHORA); await CAB.accion(db, 'A', { accion: 'marcha', ataque: 'm2aaaa', l: 'cb_x1' }, AHORA); });
  await prueba('juez: con registro, un teléfono trucado (+50.000 %) no sirve: usa los bonos del servidor', async function () {
    var db = base(); db.datos.ataques = { b1aaaa: ataque({ mhA: { a: 50000, v: 50000, fa: 95, fv: 95, c: 3000 } }) }; await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    await CAB.accion(db, 'A', { accion: 'marcha', ataque: 'b1aaaa', l: 'cb_titan' }, AHORA);
    await Juez.resolverEnTransaccion(db, 'b1aaaa', AHORA + 70000, null); var r = db.datos.ataques.b1aaaa;
    var K = C.crear(CAB.estadoDe(db.datos.caballeros2.A)), esp = CAB.bonosMarcha(K, 'cb_titan', []);
    assert.strictEqual(r.cabJuez.A, 'servidor'); assert.ok(Math.abs(r.bonA.a - esp.a) < 0.2, r.bonA.a + ' vs ' + esp.a); assert.ok(r.bonA.a < 5000); });
  await prueba('juez: sin aviso de marcha (teléfono viejo) lo que diga el teléfono se recorta a lo mejor que podría llevar', async function () {
    var db = base(); db.datos.ataques = { b2aaaa: ataque({ mhA: { a: 50000, v: 50000, fa: 95, fv: 95, c: 3000 } }) }; await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    await Juez.resolverEnTransaccion(db, 'b2aaaa', AHORA + 70000, null); var r = db.datos.ataques.b2aaaa;
    var K = C.crear(CAB.estadoDe(db.datos.caballeros2.A)), tope = CAB.bonosMarcha(K, 'cb_titan', ['cb_x1']); assert.strictEqual(r.cabJuez.A, 'tope-servidor'); assert.ok(r.bonA.a <= tope.a + 0.2); });
  await prueba('v14.68: sin aviso, los caballeros salen del propio ataque; si no son suyos o van de camino en otra, se recorta como antes', async function () {
    var db = base(), mh = { a: 50000, v: 50000, fa: 95, fv: 95, c: 3000 }; await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA);
    db.datos.ataques = { q1aaaa: ataque({ mhA: mh, marcha: { l: 'cb_titan', x: ['cb_x1'], v: 0 } }), q2aaaa: ataque({ mhA: mh, marcha: { l: 'cb_falso', x: [] } }), q3aaaa: ataque({ mhA: mh, marcha: { l: 'cb_x1', x: 'zz' } }), largaa: ataque({ llega: AHORA + 600000 }) };
    await Juez.resolverEnTransaccion(db, 'q1aaaa', AHORA + 70000, null); var r = db.datos.ataques.q1aaaa, f = db.datos.caballeros2.A, esp = CAB.bonosMarcha(C.crear(CAB.estadoDe(f)), 'cb_titan', ['cb_x1']);
    assert.strictEqual(r.cabJuez.A, 'servidor'); assert.ok(Math.abs(r.bonA.a - esp.a) < 0.2); assert.ok(f.marchas.q1aaaa.peleo, 'queda apuntada'); assert.ok(!('_nueva' in f));
    await Juez.resolverEnTransaccion(db, 'q2aaaa', AHORA + 70000, null); assert.strictEqual(db.datos.ataques.q2aaaa.cabJuez.A, 'tope-servidor', 'caballero inventado');
    db.datos.caballeros2.A.marchas.largaa = { l: 'cb_x1', x: [], llega: AHORA + 600000, vuelve: AHORA + 2400000 };
    await Juez.resolverEnTransaccion(db, 'q3aaaa', AHORA + 70000, null); assert.strictEqual(db.datos.ataques.q3aaaa.cabJuez.A, 'tope-servidor', 'va de camino en otra'); });
  await prueba('v14.68: cambiar el Comandante llega al momento (sin esperar 15 s), cuenta en la batalla y sale su nombre; uno desconocido no', async function () {
    var db = base(); db.datos.ataques = { w1aaaa: ataque({ atacante: 'N' }) }; var s = salon({ def: { hd: null, hx: [], cd: null } }); s.k[1].nom = 'Sir Bruno'; await CAB.accion(db, 'B', Object.assign({ accion: 'sync' }, s), AHORA);
    assert.ok((await CAB.accion(db, 'B', { accion: 'defensa', def: { hd: 'roble', hx: ['sol', 'zzz'], cd: 'cb_x1' } }, AHORA + 1000)).ok); assert.deepStrictEqual(db.datos.caballeros2.B.def, { hd: 'roble', hx: ['sol'], cd: 'cb_x1' }); assert.ok(db.datos.caballeros2.B.k.cb_x1);
    assert.ok((await CAB.accion(db, 'B', { accion: 'defensa', def: { cd: 'cb_falso' } }, AHORA + 1100)).falta); assert.strictEqual(db.datos.caballeros2.B.def.cd, 'cb_x1');
    await Juez.resolverEnTransaccion(db, 'w1aaaa', AHORA + 70000, null); var r = db.datos.ataques.w1aaaa; assert.ok(r.bonD && r.bonD.a > 0); assert.strictEqual(r.heroeD, 'Sir Bruno'); assert.strictEqual(r.informe.heroes ? r.informe.heroes.D.nivel : 200, 200); });
  await prueba('juez: la defensa usa el registro del defensor, no lo que publicó su teléfono', async function () {
    var db = base(); db.datos.ataques = { d1aaaa: ataque({ atacante: 'N' }) }; await CAB.accion(db, 'B', Object.assign({ accion: 'sync' }, salon()), AHORA);
    await Juez.resolverEnTransaccion(db, 'd1aaaa', AHORA + 70000, null); var r = db.datos.ataques.d1aaaa;
    assert.strictEqual(r.cabJuez.D, 'servidor'); assert.ok(r.bonD && r.bonD.a < 5000, 'antes publicaba +50.000 %: ' + (r.bonD && r.bonD.a)); });
  await prueba('v15.01: el informe guarda la armadura, los % y los acompañantes de los dos caballeros; sin caballero sale null y sin registro no cambia nada', async function () {
    var db = base(); db.datos.ataques = { i1aaaa: ataque({ marcha: { l: 'cb_titan', x: ['cb_x1'], v: 0 } }), i2aaaa: ataque({ atacante: 'N' }) }; var s = salon(); s.k[1].nom = 'Sir Bruno'; s.p[2].h = 'cb_x1';
    await CAB.accion(db, 'A', Object.assign({ accion: 'sync' }, salon()), AHORA); await CAB.accion(db, 'B', Object.assign({ accion: 'sync' }, s), AHORA);
    await Juez.resolverEnTransaccion(db, 'i1aaaa', AHORA + 70000, null); var c = db.datos.ataques.i1aaaa.informe.cab;
    assert.strictEqual(c.A.nv, 505); assert.deepStrictEqual(c.A.p.map(function (p) { return p.t + p.n; }).sort(), ['arma12', 'casco5']); assert.strictEqual(c.A.x.length, 1); assert.ok(c.A.eq.a > 0 && c.A.eq.a < c.A.b.a);
    assert.strictEqual(c.D.nom, 'Sir Bruno'); assert.deepStrictEqual(c.D.p, [{ t: 'botas', r: 'raro', s: null, n: 3 }]); assert.ok(JSON.stringify(c).length < 1500, 'pesa poco');
    await Juez.resolverEnTransaccion(db, 'i2aaaa', AHORA + 70000, null); var r2 = db.datos.ataques.i2aaaa; assert.ok(r2.resuelto); assert.strictEqual(r2.informe.cab.A, null); });
  await prueba('defensa: de camino el caballero falta; en cuanto pelea vuelve a contar (también si la marcha se aceleró)', async function () {
    var db = base(); db.datos.ataques = { v1aaaa: ataque({ atacante: 'B', defensor: 'C', defensorNombre: 'Ceci', llega: AHORA + 600000 }), e1aaaa: ataque({ atacante: 'N', llega: AHORA + 30000 }), e2aaaa: ataque({ atacante: 'N', llega: AHORA + 100000 }) };
    db.datos.aldeas.C = { defensa: 10, espia: { tropas: { miliciano: 10 } } }; await CAB.accion(db, 'B', Object.assign({ accion: 'sync' }, salon()), AHORA);
    var lleno = CAB.bonosDefensa(C.crear(CAB.estadoDe(db.datos.caballeros2.B)), db.datos.caballeros2.B, AHORA).a;
    await CAB.accion(db, 'B', { accion: 'marcha', ataque: 'v1aaaa', l: 'cb_x1' }, AHORA);
    await Juez.resolverEnTransaccion(db, 'e1aaaa', AHORA + 40000, null); assert.ok(db.datos.ataques.e1aaaa.bonD.a < lleno - 1, 'de camino no defiende');
    db.datos.ataques.v1aaaa.llega = AHORA + 60000; await Juez.resolverEnTransaccion(db, 'v1aaaa', AHORA + 70000, null); assert.ok(db.datos.ataques.v1aaaa.resuelto);
    await Juez.resolverEnTransaccion(db, 'e2aaaa', AHORA + 110000, null); assert.strictEqual(db.datos.ataques.e2aaaa.bonD.a, lleno, 'ya peleó: defiende entero'); });
  await prueba('sin registro todo sigue como antes (nadie se queda sin batalla)', async function () {
    var db = base(); db.datos.ataques = { s1aaaa: ataque({ mhA: { a: 100, v: 100 } }) }; await Juez.resolverEnTransaccion(db, 's1aaaa', AHORA + 70000, null);
    var r = db.datos.ataques.s1aaaa; assert.ok(r.resuelto); assert.strictEqual(r.cabJuez.A, 'telefono'); assert.strictEqual(r.bonA.a, 100); });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
