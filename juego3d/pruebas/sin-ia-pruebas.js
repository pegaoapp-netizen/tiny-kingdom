/* Brother Kingdom · SIN IA, COPIAS QUE CADUCAN Y RESTOS DE CUENTAS BORRADAS, en el EMULADOR (todo inventado). Desde juego3d/nube:
 *   firebase emulators:exec --only functions,firestore,auth --project demo-bk "node ../pruebas/sin-ia-pruebas.js" */
'use strict';
const path = require('path'), assert = require('assert'), fs = require('fs'), RAIZ = path.join(__dirname, '..'), FN = path.join(RAIZ, 'nube', 'functions');
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) { console.error('Solo en el emulador.'); process.exit(1); }
process.env.GCLOUD_PROJECT = 'demo-bk';
const L = require('./limpiar-cuentas-borradas.js'), de = function (m) { return require(require.resolve(m, { paths: [FN] })); }, admin = de('firebase-admin'), { getFirestore } = de('firebase-admin/firestore');
const C = require('../nube/functions/seguridad/copias.js'), S0 = admin.firestore(), R1 = getFirestore(admin.app(), 'reino-1'), DIA = 86400000, T = Date.now();
let mal = 0; async function ok(n, f) { try { await f(); console.log('✓ ' + n); } catch (e) { mal++; console.log('✗ ' + n + ' → ' + e.message); } }

(async function () {
  /* 1) ninguna llamada a una IA en el juego ni en el servidor */
  await ok('no queda ninguna dirección ni clave de Gemini en el juego ni en el servidor', function () {
    const re = /generativelanguage|firebase-ai\.js|GoogleAIBackend|getGenerativeModel|GEMINI_KEY|gemini-\d/;
    [path.join(RAIZ, 'js'), FN, path.join(FN, 'seguridad'), path.join(FN, 'servidores')].forEach(function (d) { fs.readdirSync(d).filter(function (f) { return /\.js$/.test(f) && f !== 'firebase-app-compat.js'; }).forEach(function (f) { assert.ok(!re.test(fs.readFileSync(path.join(d, f), 'utf8')), f); }); });
  });
  /* 2) las apps viejas siguen recibiendo una contestación sin IA */
  const r = await fetch('http://' + process.env.FIREBASE_AUTH_EMULATOR_HOST + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'vivo@jugador.tinykingdom.app', password: 'inventada1', returnSecureToken: true }) }), j = await r.json(), vivo = j.localId;
  const pide = async function (d) { const x = await fetch('http://' + (process.env.FUNCIONES_EMULADOR || '127.0.0.1:5001') + '/demo-bk/us-central1/soporteIA', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j.idToken }, body: JSON.stringify({ data: d }) }); return (await x.json()).result; };
  await ok('Soporte contesta con el texto fijo, en español y en inglés', async function () { assert.match((await pide({ modo: 'soporte', texto: 'No me deja atacar' })).respuesta, /Gracias por escribir/); assert.match((await pide({ modo: 'soporte', texto: 'How can I attack the castle?' })).respuesta, /Thanks for writing/); });
  await ok('Soporte sigue mirando las compras para el equipo', async function () { await S0.doc('compras/rc_9').set({ uid: vivo, producto: 'tk_gemas_100', gemas: 100, fecha: T, cobrada: true }); const x = await pide({ modo: 'soporte', texto: 'Pagué y no me llegó', tipo: 'pago' }); assert.match(x.motivoPremio, /tk_gemas_100/); assert.strictEqual(x.necesitaPremio, false); });
  await ok('El Sabio no publica nada y el traductor viejo devuelve el mismo texto', async function () { assert.strictEqual((await pide({ modo: 'chat', texto: '@Sabio hola', jugador: 'V' })).publicado, false); assert.strictEqual((await S0.collection('canales/global/mensajes').get()).size, 0); assert.match((await pide({ modo: 'traducir', texto: 'hello friend', a: 'es' })).texto, /hello friend$/); });

  /* 3) copias de seguridad: a los 25 días fuera, con sus partes; las recientes se quedan */
  for (const x of [['vieja', T - 26 * DIA], ['nueva', T - 24 * DIA]]) { await S0.doc('copias_seguridad/' + x[0]).set({ fecha: x[1] }); for (let i = 0; i < 3; i++) await S0.doc('copias_seguridad/' + x[0] + '/partes/000' + i).set({ i: i, datos: 'x' }); }
  await S0.doc('copias_seguridad/antes-servidores-20200101-1200/partes/0000').set({ i: 0, datos: 'x' }); /* sin ficha, solo partes: vale la fecha del nombre */
  await S0.doc('copias_seguridad/rara').set({ a: 1 }); await S0.doc('respaldos/' + vivo).set({ x: 1 });
  await ok('se borran las copias de 25 días o más y sus partes; las recientes y las partidas no', async function () {
    assert.deepStrictEqual(await C.borrarCopiasViejas(S0, T), { borradas: 2, quedan: 1, sinFecha: 1 });
    assert.deepStrictEqual((await S0.collection('copias_seguridad').listDocuments()).map(function (d) { return d.id; }).sort(), ['nueva', 'rara']); assert.strictEqual((await S0.collectionGroup('partes').get()).size, 3); assert.ok((await S0.doc('respaldos/' + vivo).get()).exists); });
  await ok('ninguna copia llega a 30 días', function () { assert.ok(C.DIAS + 2 < 30); });

  /* 4) restos de cuentas que ya no existen (28 letras, como las de verdad) */
  const m1 = 'Muerta1AAAAAAAAAAAAAAAAAAAAA', m2 = 'Muerta2BBBBBBBBBBBBBBBBBBBBB'; assert.strictEqual(m1.length, 28); assert.strictEqual(vivo.length, 28);
  await S0.doc('servidores/s0').set({ estado: 'privado' }); await S0.doc('servidores/reino-1').set({ estado: 'abierto' });
  for (const u of [m1, m2, vivo]) for (const c of ['respaldos', 'seguridad', 'defensas', 'formaciones', 'heroes2', 'caballeros2']) await R1.doc(c + '/' + u).set({ x: 1 });
  await R1.doc('nombres/muerta').set({ uid: m1, nombre: 'Muerta' }); await R1.doc('ataques/k1').set({ atacante: m1, atacanteNombre: 'Muerta', defensor: vivo, defensorNombre: 'Vivo', resuelto: true });
  await R1.doc('privados/' + m1 + '/conv/' + vivo).set({ n: 'Vivo' }); await R1.doc('canales/global/mensajes/q').set({ uid: m2, nombre: 'Otra', texto: 'hola' }); await R1.doc('canales/global/mensajes/w').set({ uid: 'ia-reino', texto: 'x' }); await R1.doc('compras/rc_7').set({ uid: m1, producto: 'p' });
  await ok('contar no borra nada y encuentra solo las 2 que no existen', async function () { assert.strictEqual(await L.principal('', 0), 2); assert.ok((await R1.doc('respaldos/' + m1).get()).exists); });
  await ok('si el número no coincide, no borra nada', async function () { await assert.rejects(L.principal('borrar', 3)); assert.ok((await R1.doc('respaldos/' + m1).get()).exists); });
  await ok('borra las 2; la cuenta viva, la compra y el informe del otro siguen', async function () { await L.principal('borrar', 2); assert.strictEqual((await L.buscar()).todas.length, 0);
    assert.ok(!(await R1.doc('respaldos/' + m1).get()).exists); assert.ok(!(await R1.doc('canales/global/mensajes/q').get()).exists); assert.ok((await R1.doc('canales/global/mensajes/w').get()).exists); assert.ok((await R1.doc('caballeros2/' + vivo).get()).exists); assert.ok((await R1.doc('compras/rc_7').get()).exists);
    const a = (await R1.doc('ataques/k1').get()).data(); assert.strictEqual(a.atacanteNombre, 'Cuenta borrada'); assert.strictEqual(a.defensorNombre, 'Vivo'); });
  console.log(mal ? '\n' + mal + ' FALLOS' : '\ntodo bien'); process.exit(mal ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
