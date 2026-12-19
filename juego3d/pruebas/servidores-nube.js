/* Brother Kingdom · PRUEBAS DE SERVIDORES EN EL EMULADOR DE FIREBASE (nunca toca la nube de verdad)
 * Se ejecuta en GitHub Actions (.github/workflows/servidores-pruebas.yml) con:
 *   firebase emulators:exec --only firestore,auth --project demo-bk "node ../pruebas/servidores-nube.js"
 * Comprueba:
 *   A) reglas del servidor privado (firestore.s0.rules): un jugador cualquiera no lee ni escribe NADA; solo el dueño y los socios (13-dic-2026: una cuenta autorizada tampoco).
 *   B) reglas de los reinos (firestore.reinos.rules): cerrado/preparando/mantenimiento = fuera; abierto = como siempre; nadie toca la partida de otro.
 *   C) funciones (servidores/servidores.js): registro, permisos, autorizar por nombre, interruptores, ajustes copiados, salud,
 *      y que los datos de s0 y reino-1 están en bases distintas (lo de una no aparece en la otra).
 */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const NUBE = path.join(__dirname, '..', 'nube');
const RUT = require(process.env.RUT_MOD || '@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, collection, getDocs } = require(process.env.FS_MOD || 'firebase/firestore');

const DUENO = { email: 'maikelr@jugador.tinykingdom.app' };
const res = [];
async function prueba(nombre, fn) { try { await fn(); res.push(['✅', nombre]); } catch (e) { res.push(['❌', nombre + ' → ' + (e && e.message)]); } }
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');

async function entorno(proyecto, archivo) {
  return RUT.initializeTestEnvironment({ projectId: proyecto, firestore: { rules: fs.readFileSync(path.join(NUBE, archivo), 'utf8'), host: host, port: +port } });
}
const partida = (uid) => ({ usuario: uid, partida: '{}', actualizado: Date.now(), version: '11.72' });

async function reglasS0() {
  const env = await entorno('demo-s0', 'firestore.s0.rules');
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'config/socios'), { uids: ['socio1'], nombres: ['Socio'], fecha: 1 });
    await setDoc(doc(db, 'jugadores/jugador1'), partida('jugador1'));
    await setDoc(doc(db, 'jugadores/socio1'), partida('socio1'));
    await setDoc(doc(db, 'jugadores/autor1'), partida('autor1'));
    await setDoc(doc(db, 'config/heroes'), { lanzados: [], fecha: 1 });
  });
  const jug = env.authenticatedContext('jugador1', { email: 'jugador1@jugador.tinykingdom.app' }).firestore();
  const soc = env.authenticatedContext('socio1', { email: 'socio1@jugador.tinykingdom.app' }).firestore();
  const aut = env.authenticatedContext('autor1', { email: 'autor1@jugador.tinykingdom.app' }).firestore();
  const due = env.authenticatedContext('dueno1', DUENO).firestore();
  const anon = env.unauthenticatedContext().firestore();
  await prueba('S0: un jugador del público NO puede leer su partida de antes', () => RUT.assertFails(getDoc(doc(jug, 'jugadores/jugador1'))));
  await prueba('S0: un jugador del público NO puede escribir', () => RUT.assertFails(setDoc(doc(jug, 'jugadores/jugador1'), partida('jugador1'))));
  await prueba('S0: un jugador del público NO lee la configuración', () => RUT.assertFails(getDoc(doc(jug, 'config/heroes'))));
  await prueba('S0: sin cuenta, nada', () => RUT.assertFails(getDoc(doc(anon, 'config/heroes'))));
  await prueba('S0: un jugador del público NO ve el chat', () => RUT.assertFails(getDocs(collection(jug, 'canales/mundo/mensajes'))));
  await prueba('S0: un socio del equipo SÍ lee su partida', () => RUT.assertSucceeds(getDoc(doc(soc, 'jugadores/socio1'))));
  await prueba('S0: un socio del equipo SÍ guarda su partida', () => RUT.assertSucceeds(setDoc(doc(soc, 'jugadores/socio1'), partida('socio1'))));
  await prueba('S0: el dueño SÍ lee la configuración', () => RUT.assertSucceeds(getDoc(doc(due, 'config/heroes'))));
  await prueba('S0: un socio NO lee la partida de otro (las reglas de siempre siguen)', () => RUT.assertFails(getDoc(doc(soc, 'jugadores/jugador1'))));
  await prueba('S0: cuenta aún no autorizada NO entra', () => RUT.assertFails(getDoc(doc(aut, 'jugadores/autor1'))));
  await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'config/servidor'), { id: 's0', estado: 'privado', autorizados: ['autor1'], equipo: [] }); });
  await prueba('S0: una cuenta autorizada de antes YA NO entra (13-dic-2026)', () => RUT.assertFails(getDoc(doc(aut, 'jugadores/autor1'))));
  await prueba('S0: el dueño NO puede pisar config/servidor desde el teléfono', () => RUT.assertFails(setDoc(doc(due, 'config/servidor'), { lanzados: [], fecha: 1 })));
  await prueba('S0: un jugador del público sigue fuera', () => RUT.assertFails(getDoc(doc(jug, 'jugadores/jugador1'))));
  await env.cleanup();
}

async function reglasReino() {
  const env = await entorno('demo-reino', 'firestore.reinos.rules');
  const estado = (e, extra) => env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'config/servidor'), Object.assign({ id: 'reino-1', estado: e, autorizados: [], equipo: ['socio1'] }, extra || {})); });
  const jug = env.authenticatedContext('jugador1', { email: 'jugador1@jugador.tinykingdom.app' }).firestore();
  const otro = env.authenticatedContext('jugador2', { email: 'jugador2@jugador.tinykingdom.app' }).firestore();
  const soc = env.authenticatedContext('socio1', { email: 'socio1@jugador.tinykingdom.app' }).firestore();
  const due = env.authenticatedContext('dueno1', DUENO).firestore();
  await prueba('Reino: sin config/servidor nadie del público entra', () => RUT.assertFails(setDoc(doc(jug, 'jugadores/jugador1'), partida('jugador1'))));
  await prueba('Reino: el dueño entra aunque no esté preparado', () => RUT.assertSucceeds(setDoc(doc(due, 'jugadores/dueno1'), partida('dueno1'))));
  await estado('preparando');
  await prueba('Reino «preparando»: jugador fuera', () => RUT.assertFails(setDoc(doc(jug, 'jugadores/jugador1'), partida('jugador1'))));
  await prueba('Reino «preparando»: el equipo sí entra', () => RUT.assertSucceeds(setDoc(doc(soc, 'jugadores/socio1'), partida('socio1'))));
  await estado('abierto');
  await prueba('Reino «abierto»: el jugador crea su partida', () => RUT.assertSucceeds(setDoc(doc(jug, 'jugadores/jugador1'), partida('jugador1'))));
  await prueba('Reino «abierto»: el jugador lee su partida', () => RUT.assertSucceeds(getDoc(doc(jug, 'jugadores/jugador1'))));
  await prueba('Reino «abierto»: NO lee la partida de otro', () => RUT.assertFails(getDoc(doc(otro, 'jugadores/jugador1'))));
  await prueba('Reino «abierto»: NO escribe la partida de otro', () => RUT.assertFails(setDoc(doc(otro, 'jugadores/jugador1'), partida('jugador1'))));
  /* v14.68: el ataque lleva dentro sus caballeros y héroes («marcha») */
  await env.withSecurityRulesDisabled(async (c) => { const bd = c.firestore(); for (const u of ['jugador1', 'jugador2']) await setDoc(doc(bd, 'aldeas/' + u), { nombre: u, x: 1, y: 1, escudo: 0 }); });
  const ata = (m) => Object.assign({ atacante: 'jugador1', atacanteNombre: 'Uno', defensor: 'jugador2', defensorNombre: 'Dos', gano: false, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, fuerza: 1, defensa: 1, fecha: Date.now(), llega: Date.now() + 60000, visto: false, resuelto: false, cobrado: false, bajas: 0, tropasA: { espadachin: 5 } }, m ? { marcha: m } : {});
  await prueba('Ataque sin «marcha» (teléfono viejo): vale', () => RUT.assertSucceeds(setDoc(doc(jug, 'ataques/aaaaaaaa1'), ata())));
  await prueba('Ataque con caballeros y héroes: vale', () => RUT.assertSucceeds(setDoc(doc(jug, 'ataques/aaaaaaaa2'), ata({ l: 'cb_a', x: ['cb_b', 'cb_c'], h: ['sol', 'luna'], v: 0 }))));
  await prueba('Ataque solo con héroes: vale', () => RUT.assertSucceeds(setDoc(doc(jug, 'ataques/aaaaaaaa3'), ata({ h: ['sol'], v: 0 }))));
  await prueba('Ataque con 3 comandantes o campos raros: NO vale', async () => { await RUT.assertFails(setDoc(doc(jug, 'ataques/aaaaaaaa4'), ata({ l: 'cb_a', x: ['1', '2', '3'], v: 0 }))); await RUT.assertFails(setDoc(doc(jug, 'ataques/aaaaaaaa5'), ata({ l: 'cb_a', bono: 9 }))); });
  await prueba('Reino «abierto»: NO puede escribir config/servidor', () => RUT.assertFails(setDoc(doc(jug, 'config/servidor'), { estado: 'abierto' })));
  await estado('mantenimiento');
  await prueba('Reino «mantenimiento»: jugador fuera (ni leer su partida)', () => RUT.assertFails(getDoc(doc(jug, 'jugadores/jugador1'))));
  await prueba('Reino «mantenimiento»: el equipo sí entra', () => RUT.assertSucceeds(getDoc(doc(soc, 'jugadores/socio1'))));
  await estado('cerrado', { autorizados: ['jugador2'] });
  await prueba('Reino «cerrado»: jugador fuera', () => RUT.assertFails(getDoc(doc(jug, 'jugadores/jugador1'))));
  await prueba('Reino «cerrado»: cuenta autorizada sí entra', () => RUT.assertSucceeds(setDoc(doc(otro, 'jugadores/jugador2'), partida('jugador2'))));
  await env.cleanup();
}

async function funciones() {
  process.env.GCLOUD_PROJECT = process.env.GCLOUD_PROJECT || 'demo-bk';
  const admin = require(require.resolve('firebase-admin', { paths: [path.join(NUBE, 'functions')] })); /* el mismo que usan las funciones */
  if (!admin.apps.length) admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
  const S = require('../nube/functions/servidores/servidores.js');
  const s0 = S.dbDe('s0'), r1 = S.dbDe('reino-1');
  await s0.collection('config').doc('socios').set({ uids: ['socio1'], nombres: ['Socio'], fecha: 1 });
  await s0.collection('config').doc('heroes').set({ lanzados: ['chispa'], fecha: 1 });
  await s0.collection('jugadores').doc('dueno1').set({ partida: '{"gemas":999999}', actualizado: Date.now() });
  const u = await admin.auth().createUser({ email: 'cristhiant@jugador.tinykingdom.app', password: 'secreto123', displayName: 'CristhianT' });
  const T = Date.now(), C = DUENO.email;
  const req = (uid, srv, correo) => ({ auth: { uid: uid, token: { email: correo || uid + '@jugador.tinykingdom.app' } }, data: { _srv: srv } });
  const falla = async (p, codigo) => { try { await p; } catch (e) { if (codigo && e.codigo !== codigo) throw new Error('código ' + e.codigo + ' en vez de ' + codigo); return; } throw new Error('debía fallar'); };

  await prueba('Funciones: un jugador no puede usar el panel del dueño', () => falla(S.accion('jugador1', 'jugador1@jugador.tinykingdom.app', { accion: 'preparar' }, T), 'permission-denied'));
  const pr = await S.accion('dueno1', C, { accion: 'preparar' }, T);
  await prueba('Funciones: «Preparar» crea s0 y reino-1 y copia los ajustes', async () => { assert.deepStrictEqual(pr.nuevos.sort(), ['reino-1', 's0']); assert.ok(pr.ajustesCopiados.indexOf('heroes') >= 0); });
  await prueba('Funciones: Reino 1 tiene los ajustes aprobados pero NINGUNA partida', async () => {
    assert.ok((await r1.collection('config').doc('heroes').get()).exists);
    assert.strictEqual((await r1.collection('jugadores').get()).size, 0);
    assert.strictEqual((await s0.collection('jugadores').get()).size, 1); /* s0 conserva lo suyo */
  });
  await prueba('Funciones: el espejo config/servidor de cada base está escrito', async () => {
    assert.strictEqual((await s0.collection('config').doc('servidor').get()).data().estado, 'privado');
    assert.strictEqual((await r1.collection('config').doc('servidor').get()).data().estado, 'preparando');
    assert.deepStrictEqual((await r1.collection('config').doc('servidor').get()).data().equipo, ['socio1']);
  });
  S.limpiarCache();
  await prueba('Funciones: jugador del público → s0 denegado', () => falla(S.resolver(req('jugador1', 's0'), T), 'permission-denied'));
  await prueba('Funciones: app vieja sin _srv = s0 → denegado', () => falla(S.resolver({ auth: { uid: 'jugador1', token: {} }, data: {} }, T), 'permission-denied'));
  await prueba('Funciones: jugador → reino-1 preparando denegado', () => falla(S.resolver(req('jugador1', 'reino-1'), T), 'permission-denied'));
  await prueba('Funciones: servidor inventado → no válido', () => falla(S.resolver(req('jugador1', '../x'), T), 'invalid-argument'));
  await prueba('Funciones: socio → s0 permitido y usa la base (default)', async () => { const r = await S.resolver(req('socio1', 's0'), T); assert.strictEqual(r.db, s0); });
  await prueba('Funciones: «_srv» no llega al resto del juego', async () => { const q = req('socio1', 's0'); await S.resolver(q, T); assert.ok(!('_srv' in q.data)); });
  await prueba('Funciones: la lista del público no enseña s0 ni Reino 1 en preparación', async () => { const l = await S.accion('jugador1', 'jugador1@jugador.tinykingdom.app', { accion: 'lista' }, T); assert.strictEqual(l.lista.length, 0); });
  await prueba('Funciones: s0 no se puede abrir al público', () => falla(S.accion('dueno1', C, { accion: 'estado', id: 's0', estado: 'abierto', confirmo: true }, T), 'failed-precondition'));
  await prueba('Funciones: abrir pide confirmación', () => falla(S.accion('dueno1', C, { accion: 'estado', id: 'reino-1', estado: 'abierto' }, T), 'failed-precondition'));
  await prueba('Funciones: autorizar una cuenta por su nombre', async () => { const r = await S.accion('dueno1', C, { accion: 'autorizar', id: 'reino-1', nombre: 'CristhianT' }, T); assert.deepStrictEqual(r.servidor.autorizados, [u.uid]); });
  await prueba('Funciones: la cuenta autorizada entra en Reino 1 aunque no esté abierto', async () => { S.limpiarCache(); const r = await S.resolver(req(u.uid, 'reino-1'), T); assert.strictEqual(r.id, 'reino-1'); });
  await prueba('Funciones: en s0 no se puede autorizar a nadie', () => falla(S.accion('dueno1', C, { accion: 'autorizar', id: 's0', nombre: 'CristhianT' }, T), 'failed-precondition'));
  await s0.collection('servidores').doc('s0').set({ autorizados: [u.uid], autorizadosNombres: ['CristhianT'] }, { merge: true }); S.limpiarCache();
  await prueba('Funciones: una cuenta autorizada de antes YA NO entra en s0 ni lo ve', async () => { await falla(S.resolver(req(u.uid, 's0'), T), 'permission-denied'); const l = await S.accion(u.uid, 'cristhiant@jugador.tinykingdom.app', { accion: 'lista' }, T); assert.ok(!l.lista.some((x) => x.id === 's0')); });
  await prueba('Funciones: el dueño sí entra en s0', async () => { const r = await S.resolver(req('dueno1', 's0', C), T); assert.strictEqual(r.equipo, true); });
  await prueba('Funciones: el dueño puede quitar una cuenta de la lista vieja de s0', async () => { const r = await S.accion('dueno1', C, { accion: 'quitar', id: 's0', uid: u.uid }, T); assert.deepStrictEqual(r.servidor.autorizados, []); S.limpiarCache(); });
  await prueba('Funciones: autorizar un nombre que no existe → aviso', () => falla(S.accion('dueno1', C, { accion: 'autorizar', id: 'reino-1', nombre: 'NoExisteNadie' }, T), 'not-found'));
  await S.accion('dueno1', C, { accion: 'estado', id: 'reino-1', estado: 'abierto', confirmo: true }, T); S.limpiarCache();
  await prueba('Funciones: con Reino 1 abierto el jugador entra', async () => { const r = await S.resolver(req('jugador1', 'reino-1'), T); assert.strictEqual(r.db, r1); });
  await prueba('Funciones: aislamiento: lo escrito en Reino 1 no aparece en s0', async () => {
    await r1.collection('jugadores').doc('jugador1').set({ partida: '{}', actualizado: T });
    assert.strictEqual((await s0.collection('jugadores').doc('jugador1').get()).exists, false);
    assert.strictEqual((await r1.collection('jugadores').doc('dueno1').get()).exists, false);
  });
  await S.accion('dueno1', C, { accion: 'estado', id: 'reino-1', estado: 'mantenimiento', aviso: 'Volvemos a las 18:00' }, T); S.limpiarCache();
  await prueba('Funciones: mantenimiento deja fuera al jugador', () => falla(S.resolver(req('jugador1', 'reino-1'), T), 'permission-denied'));
  await prueba('Funciones: mantenimiento deja entrar al equipo', async () => { await S.resolver(req('socio1', 'reino-1'), T); });
  await prueba('Funciones: interruptores de funciones por servidor', async () => {
    await S.accion('dueno1', C, { accion: 'funciones', id: 's0', cambios: { 'campana-nueva': true } }, T);
    const r = await S.accion('dueno1', C, { accion: 'copiar-funciones', de: 's0', id: 'reino-1' }, T);
    assert.strictEqual(r.servidor.funciones['campana-nueva'], true);
    assert.strictEqual((await r1.collection('config').doc('servidor').get()).data().funciones['campana-nueva'], true);
  });
  await prueba('Funciones: salud cuenta jugadores de cada servidor', async () => { const r = await S.accion('dueno1', C, { accion: 'salud', id: 'reino-1' }, T); assert.strictEqual(r.salud.jugadores, 1); const r0 = await S.accion('dueno1', C, { accion: 'salud', id: 's0' }, T); assert.strictEqual(r0.salud.jugadores, 1); });
  await prueba('Funciones: todos() recorre s0 y reino-1 (juez de batallas)', async () => { const l = await S.todos(Date.now() + 60000); assert.deepStrictEqual(l.map((x) => x.id).sort(), ['reino-1', 's0']); });
}

/* v12.21 (dueño): alianza «solo con permiso» (Modo reclutamiento Off) */
async function reglasReclutamiento() {
  const env = await entorno('demo-recl', 'firestore.reinos.rules');
  const { updateDoc, deleteField } = require(process.env.FS_MOD || 'firebase/firestore');
  const aldea = (n, al) => ({ nombre: n, nivel: 1, poder: 100, x: 5, y: 5, alianza: al, actualizado: Date.now() });
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'config/servidor'), { id: 'reino-1', estado: 'abierto', autorizados: [], equipo: [] });
    await setDoc(doc(db, 'alianzas/ABC'), { nombre: 'Abierta', tag: 'ABC', lider: 'lider1', liderNombre: 'L', creada: 1, rangos: { vice1: 'vice' } });
    await setDoc(doc(db, 'aldeas/lider1'), aldea('L', 'ABC'));
    await setDoc(doc(db, 'aldeas/viejo1'), aldea('Viejo', 'ABC'));
  });
  const ctx = (u) => env.authenticatedContext(u, { email: u + '@jugador.tinykingdom.app' }).firestore();
  const lid = ctx('lider1'), vice = ctx('vice1'), j1 = ctx('j1'), j2 = ctx('j2'), viejo = ctx('viejo1');
  await prueba('Recl: alianza abierta, cualquiera entra', () => RUT.assertSucceeds(setDoc(doc(j2, 'aldeas/j2'), aldea('J2', 'ABC'))));
  await prueba('Recl: solo el Canciller cierra la alianza', () => RUT.assertFails(updateDoc(doc(vice, 'alianzas/ABC'), { cerrada: true })));
  await prueba('Recl: el Canciller pone Off (solo con permiso)', () => RUT.assertSucceeds(updateDoc(doc(lid, 'alianzas/ABC'), { cerrada: true })));
  await prueba('Recl: cerrada, NO se entra sin permiso', () => RUT.assertFails(setDoc(doc(j1, 'aldeas/j1'), aldea('J1', 'ABC'))));
  await prueba('Recl: cerrada, los de dentro siguen guardando', () => RUT.assertSucceeds(setDoc(doc(viejo, 'aldeas/viejo1'), aldea('Viejo2', 'ABC'))));
  await prueba('Recl: el jugador manda su solicitud', () => RUT.assertSucceeds(updateDoc(doc(j1, 'alianzas/ABC'), { 'solicitudes.j1': { n: 'J1', p: 100, t: 1 } })));
  await prueba('Recl: NO puede mandar la solicitud de otro', () => RUT.assertFails(updateDoc(doc(j1, 'alianzas/ABC'), { 'solicitudes.zz': { n: 'Z', p: 1, t: 1 } })));
  await prueba('Recl: NO puede aceptarse a sí mismo', () => RUT.assertFails(updateDoc(doc(j1, 'alianzas/ABC'), { 'aceptados.j1': 1 })));
  await prueba('Recl: el Vicecanciller acepta', () => RUT.assertSucceeds(updateDoc(doc(vice, 'alianzas/ABC'), { 'solicitudes.j1': deleteField(), 'aceptados.j1': 5 })));
  await prueba('Recl: aceptado, ya entra', () => RUT.assertSucceeds(setDoc(doc(j1, 'aldeas/j1'), aldea('J1', 'ABC'))));
  await prueba('Recl: el Canciller rechaza una solicitud', async () => {
    await RUT.assertSucceeds(updateDoc(doc(ctx('j3'), 'alianzas/ABC'), { 'solicitudes.j3': { n: 'J3', p: 1, t: 1 } }));
    await RUT.assertSucceeds(updateDoc(doc(lid, 'alianzas/ABC'), { 'solicitudes.j3': deleteField() }));
  });
  await prueba('Recl: rechazado, NO entra', () => RUT.assertFails(setDoc(doc(ctx('j3'), 'aldeas/j3'), aldea('J3', 'ABC'))));
  await prueba('Recl: el Canciller vuelve a On y entra cualquiera', async () => { await RUT.assertSucceeds(updateDoc(doc(lid, 'alianzas/ABC'), { cerrada: false })); await RUT.assertSucceeds(setDoc(doc(ctx('j3'), 'aldeas/j3'), aldea('J3', 'ABC'))); });
  await env.cleanup();
}

(async function () {
  try { await reglasS0(); } catch (e) { res.push(['❌', 'Reglas S0: ' + e.message]); }
  try { await reglasReclutamiento(); } catch (e) { res.push(['❌', 'Reglas reclutamiento: ' + e.message]); }
  try { await reglasReino(); } catch (e) { res.push(['❌', 'Reglas reinos: ' + e.message]); }
  try { await funciones(); } catch (e) { res.push(['❌', 'Funciones: ' + (e.stack || e.message)]); }
  const txt = res.map((r) => r[0] + ' ' + r[1]).join('\n'), malos = res.filter((r) => r[0] === '❌').length;
  console.log(txt + '\n\n' + (malos ? 'FALLOS: ' + malos : 'TODO BIEN (' + res.length + ' pruebas)'));
  if (process.env.SALIDA) fs.writeFileSync(process.env.SALIDA, txt + '\n\n' + (malos ? 'FALLOS: ' + malos : 'TODO BIEN (' + res.length + ' pruebas)') + '\n');
  process.exit(malos ? 1 : 0);
})();
