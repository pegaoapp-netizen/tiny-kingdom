// Brother Kingdom · Pruebas de «un reino por casilla» (v10.36). No se publica (carpeta pruebas/).
// Nube de mentira con la misma regla que firestore.rules: sitios/{x_y} solo se CREA si no existe y solo lo borra su dueño.
// Saca del juego las funciones reales (asegurarSitios, buscarSitioLibre) y js/tk-sitios.js, y las ejecuta con varios jugadores.
// Uso: node pruebas/sitios.js
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
var RAIZ = path.join(__dirname, '..'), juego = fs.readFileSync(path.join(RAIZ, 'js/juego.js'), 'utf8'), sitiosJS = fs.readFileSync(path.join(RAIZ, 'js/tk-sitios.js'), 'utf8');
function sacar(src, firma) { var i = src.indexOf(firma); if (i < 0) throw new Error('no está: ' + firma); var j = src.indexOf('{', i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(i, k + 1); } } }
function nube() {
  var docs = {}, cola = Promise.resolve();
  function espera() { return new Promise(function (r) { setTimeout(r, Math.random() * 6); }); }
  function ref(id) { return { id: id,
    get: function () { return espera().then(function () { var d = docs[id]; return { exists: !!d, data: function () { return Object.assign({}, d); } }; }); },
    delete: function () { var yo = nube.yo; return espera().then(function () { if (docs[id] && docs[id].uid !== yo) throw new Error('permission-denied'); delete docs[id]; }); } }; }
  var api = { docs: docs, collection: function () { return { doc: ref }; },
    /* como Firestore: lee, y al confirmar comprueba la regla (crear solo si no existe) */
    runTransaction: function (fn) { var yo = nube.yo, esc = []; var t = { get: function (r) { return r.get(); }, set: function (r, v) { esc.push([r.id, v]); } };
      return fn(t).then(function (res) { return espera().then(function () { esc.forEach(function (e) { if (docs[e[0]]) throw new Error('permission-denied'); if (e[1].uid !== yo) throw new Error('permission-denied'); docs[e[0]] = e[1]; }); return res; }); }); } };
  return api;
}
var NUBE = nube();
function jugador(uid, lugar, extra) {
  /* cada jugador tiene su propio juego (su «estado») y su propio TkSitios, pero comparten la nube */
  var ctx = { Math: Math, Date: Date, Promise: Promise, console: console, avisos: [] };
  ctx.window = ctx;
  ctx.firebase = { apps: [1], firestore: function () { /* cada jugador habla con la nube como él mismo, aunque otro haya hablado en medio */ return { runTransaction: function (fn) { nube.yo = uid; return NUBE.runTransaction(fn); }, collection: function (c) { return { doc: function (i) { var r = NUBE.collection(c).doc(i), q = r.delete; r.delete = function () { nube.yo = uid; return q(); }; return r; } }; } }; }, auth: function () { nube.yo = uid; return { currentUser: { uid: uid } }; } };
  vm.createContext(ctx); vm.runInContext(sitiosJS, ctx);
  var real = ctx.TkSitios; ctx.TkSitios = { reservar: function (x, y, t) { nube.yo = uid; return real.reservar(x, y, t); }, soltar: function (x, y) { nube.yo = uid; return real.soltar(x, y); }, dueno: real.dueno };
  vm.runInContext([
    'var TAM_MUNDO = 800, aldeasCache = [], estado = ' + JSON.stringify(Object.assign({ lugar: lugar, villas: { activa: 0, lista: [{ nombre: "" }] } }, extra || {})) + ';',
    'function hayCuenta() { return true; } var Cuentas = { usuario: function () { return { uid: "' + uid + '" }; }, lugar: function () { return ' + JSON.stringify(lugar || { x: 143, y: 89 }) + '; } };',
    'function villaActiva() { return 0; } function misVillas() { return estado.villas; } function nombreVilla(i) { return "Villa " + (i + 1); } function guardar() {} function L(a) { return a; } function consejoTemporal(t) { avisos.push(t); }',
    'function celdaLibre(x, y) { return x > 0 && y > 0 && x < 799 && y < 799; }',
    sacar(juego, 'function celdaDe('), sacar(juego, 'function aCoord('), sacar(juego, 'function miLugar('), sacar(juego, 'function buscarSitioLibre('), sacar(juego, 'function asegurarSitios('),
    'this.asegurar = function () { return new Promise(function (ok) { asegurarSitios(ok); }); }; this.estado = estado;'].join('\n'), ctx);
  return ctx;
}
function igual(a, b, m) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); } function distinto(a, b) { assert.notStrictEqual(JSON.stringify(a), JSON.stringify(b)); }
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + (e && e.message)); }); }
(async function () {
  await prueba('el caso del dueño: dos reinos en 143-89 → el primero se queda, el segundo se muda solo y gratis', async function () {
    var a = jugador('A', { x: 143, y: 89 }), b = jugador('B', { x: 143, y: 89 });
    await a.asegurar(); await b.asegurar();
    igual(a.estado.lugar, { x: 143, y: 89 }); distinto(b.estado.lugar, { x: 143, y: 89 });
    assert.strictEqual(NUBE.docs['m800_143_89'].uid, 'A'); var k = b.estado.lugar.x + '_' + b.estado.lugar.y; assert.strictEqual(NUBE.docs['m800_' + k].uid, 'B');
    assert.ok(Math.max(Math.abs(b.estado.lugar.x - 143), Math.abs(b.estado.lugar.y - 89)) === 1, 'a la casilla de al lado'); assert.ok(/misma casilla/.test(b.avisos[0]));
  });
  await prueba('50 jugadores entran A LA VEZ en la misma casilla: al final cada uno en una distinta', async function () {
    var js = []; for (var i = 0; i < 50; i++) js.push(jugador('P' + i, { x: 60, y: 60 }));
    await Promise.all(js.map(function (j) { return j.asegurar(); }));
    var vistas = {}; js.forEach(function (j) { var k = j.estado.lugar.x + '_' + j.estado.lugar.y; assert.ok(!vistas[k], 'repetida ' + k); vistas[k] = 1; assert.strictEqual(NUBE.docs['m800_' + k].uid, j.Cuentas.usuario().uid); });
  });
  await prueba('nadie puede quitarte la casilla: crear encima de una ajena falla y borrar una ajena también', async function () {
    var c = jugador('C', { x: 10, y: 10 }); assert.strictEqual(await c.TkSitios.reservar(143, 89, 'castillo'), false); await c.TkSitios.soltar(143, 89); assert.strictEqual(NUBE.docs['m800_143_89'].uid, 'A');
  });
  await prueba('volver a entrar en tu casilla no te mueve', async function () { var a = jugador('A', { x: 143, y: 89 }); await a.asegurar(); igual(a.estado.lugar, { x: 143, y: 89 }); assert.strictEqual(a.avisos.length, 0); });
  await prueba('si te mudas, la casilla vieja queda libre para otro', async function () {
    var d = jugador('D', { x: 200, y: 200 }); await d.asegurar(); d.estado.lugar = { x: 201, y: 205 }; await d.asegurar(); await new Promise(function (r) { setTimeout(r, 100); }); /* soltar va por detrás */
    assert.ok(!NUBE.docs['m800_200_200'], 'la vieja se soltó'); assert.strictEqual(NUBE.docs['m800_201_205'].uid, 'D');
  });
  await prueba('las villas también: una villa encima de otro reino se muda gratis', async function () {
    var e = jugador('E', { x: 120, y: 120 }, { villas: { activa: 0, lista: [{ nombre: '' }, { nombre: '', x: 143, y: 89, datos: { lugar: { x: 143, y: 89 } } }] } });
    await e.asegurar(); var v = e.estado.villas.lista[1]; assert.ok(!(v.x === 143 && v.y === 89)); igual(v.datos.lugar, { x: v.x, y: v.y }); assert.strictEqual(NUBE.docs['m800_' + v.x + '_' + v.y].uid, 'E');
  });
  await prueba('el dueño no se mueve nunca: solo recibe un aviso', async function () { var o = jugador('O', { x: 143, y: 89 }, { dueno: true }); await o.asegurar(); igual(o.estado.lugar, { x: 143, y: 89 }); assert.ok(/dueño/.test(o.avisos[0])); });
  await prueba('mapa de 800: la reserva vieja guarda el sitio hasta que su dueño entra; al entrar pasa a la nueva', async function () {
    NUBE.docs['40_50'] = { uid: 'V', tipo: 'castillo', t: 1 }; var z = jugador('Z', { x: 500, y: 500 });
    assert.strictEqual(await z.TkSitios.reservar(290, 300, 'castillo'), false); assert.strictEqual(await z.TkSitios.dueno(290, 300), 'V');
    var v = jugador('V', { x: 290, y: 300 }); await v.asegurar(); igual(v.estado.lugar, { x: 290, y: 300 });
    assert.strictEqual(NUBE.docs['m800_290_300'].uid, 'V'); assert.ok(!NUBE.docs['40_50']); assert.strictEqual(await z.TkSitios.reservar(290, 300, 'castillo'), false);
    assert.strictEqual(await z.TkSitios.reservar(40, 50, 'castillo'), true, 'la tierra nueva no se confunde con las coordenadas viejas');
  });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
