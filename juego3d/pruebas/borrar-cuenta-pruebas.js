/* Brother Kingdom · BORRADO COMPLETO DE UNA CUENTA, en el EMULADOR (cuentas inventadas; no toca la nube de verdad). Desde juego3d/nube:
 *   firebase emulators:exec --only functions,firestore,auth --project demo-bk "node ../pruebas/borrar-cuenta-pruebas.js"
 * Crea la cuenta de Ana, la borra como hace el juego y mira que no quede nada suyo en ningún servidor y que los demás no pierdan nada. */
'use strict';
const path = require('path'), assert = require('assert'), FN = path.join(__dirname, '..', 'nube', 'functions'), de = function (m) { return require(require.resolve(m, { paths: [FN] })); };
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) { console.error('Solo en el emulador.'); process.exit(1); }
const admin = de('firebase-admin'), { getFirestore } = de('firebase-admin/firestore'); admin.initializeApp({ projectId: 'demo-bk' });
const B = require('../nube/functions/seguridad/borrar.js'), S0 = admin.firestore(), R1 = getFirestore(admin.app(), 'reino-1');
const T = Date.now(), NOM = 'Ana Pérez', bot = { oro: 5, comida: 0, madera: 0, piedra: 0 }, espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
let mal = 0; function ok(n, f) { try { f(); console.log('✓ ' + n); } catch (e) { mal++; console.log('✗ ' + n + ' → ' + e.message); } }

function semilla(a) { const o = {}, p = function (r, x) { o[r] = x; };
  p('config/seguridad', { modo: 'aplicar' });
  p('aldeas/' + a, { nombre: NOM, alianza: 'REY', poder: 900 }); p('aldeas/beto', { nombre: 'Beto', alianza: 'REY', poder: 50 }); p('aldeas/caro', { nombre: 'Caro', alianza: 'REY', poder: 500 }); p('aldeas/dani', { nombre: 'Dani', alianza: 'SOL', poder: 9 });
  ['jugadores', 'respaldos', 'seguridad', 'defensas', 'formaciones', 'liquidacion', 'heroes2', 'caballeros2', 'iaUso', 'vigilancia'].forEach(function (c) { p(c + '/' + a, { x: 1, nombre: NOM }); p(c + '/beto', { x: 2 }); });
  p('nombres/ana perez', { uid: a, nombre: NOM, fecha: T }); p('nombres/beto', { uid: 'beto', nombre: 'Beto', fecha: T });
  p('sitios/1_1', { uid: a, tipo: 'castillo', t: T }); p('sitios/2_2', { uid: 'beto', tipo: 'castillo', t: T }); p('casillas/3_3', { dueno: a, nombre: NOM }); p('casillas/4_4', { dueno: 'beto', nombre: 'Beto' });
  p('alianzas/REY', { nombre: 'Reyes', tag: 'REY', lider: a, liderNombre: NOM, rangos: { beto: 'vice', caro: 'oficial' }, aceptados: { [a]: 1, caro: 2 }, muro: [{ u: a, n: NOM, t: 'hola', f: 1 }, { u: 'beto', n: 'Beto', t: 'aquí', f: 2 }], ma: 77, xp: 8 });
  p('alianzas/SOL', { nombre: 'Soles', tag: 'SOL', lider: 'dani', liderNombre: 'Dani', solicitudes: { [a]: { n: NOM, p: 1, t: 1 }, caro: { n: 'Caro', p: 2, t: 2 } }, expulsados: { [a]: 5 } }); p('alianzas/ANA', { nombre: 'Sola', tag: 'ANA', lider: a, liderNombre: NOM });
  p('ayudas/REY', { t: T, p: { uno: { u: a, n: NOM, t: T, q: ['beto'] }, dos: { u: 'beto', n: 'Beto', t: T, q: [a, 'caro'] } } });
  p('pedidos/' + a, { uid: a, nombre: NOM, donantes: [] }); p('pedidos/' + a + '_t', { uid: a, nombre: NOM }); p('pedidos/beto_r', { uid: 'beto', nombre: 'Beto', donantes: [NOM + '|5|1', 'Caro|3|2'], recibido: 8 });
  p('ataques/at1', { atacante: a, atacanteNombre: NOM, defensor: 'beto', defensorNombre: 'Beto', resuelto: true, gano: true, bajas: 0.2, botin: bot }); p('ataques/at2', { atacante: 'beto', atacanteNombre: 'Beto', defensor: a, defensorNombre: NOM, resuelto: false, llega: T + 3600000, botin: bot }); p('ataques/at3', { atacante: 'beto', atacanteNombre: 'Beto', defensor: 'caro', defensorNombre: 'Caro', resuelto: false, llega: T + 3600000, botin: bot });
  p('avisosTel/' + a, { l: [] }); p('avisosTel/r_' + a, { t: T }); p('avisosTel/a_at1', { t: T }); p('avisosTel/beto', { l: [] }); p('medidas/u_' + a, { n: '' }); p('medidas/d_2026-12-26', { act: 5 });
  p('envios/e1', { de: a, deNombre: NOM, para: 'beto', recursos: { oro: 5 } }); p('envios/e2', { de: 'beto', deNombre: 'Beto', para: a }); p('refuerzos/r1', { de: a, deNombre: NOM, para: 'beto', devuelto: false }); p('refuerzos/r2', { de: 'beto', deNombre: 'Beto', para: a, paraNombre: NOM, devuelto: false, tropas: { arquero: 4 } });
  p('canales/global/mensajes/m1', { uid: a, nombre: NOM, texto: 'hola' }); p('canales/global/mensajes/m2', { uid: 'beto', nombre: 'Beto', texto: 'hey' }); p('canales/global/mensajes/m3', { uid: 'ia-reino', texto: 'respuesta', para: a }); p('canales/al_REY/mensajes/m4', { uid: a, nombre: NOM, texto: 'x' }); p('canales/mando_REY/mensajes/m5', { uid: a, nombre: NOM, texto: 'x' });
  p('canales/pv_' + a + '_beto/mensajes/m6', { uid: a, nombre: NOM, texto: 'secreto' }); p('canales/pv_beto_caro/mensajes/m7', { uid: 'beto', nombre: 'Beto', texto: 'otro' }); p('privados/' + a + '/conv/beto', { nombre: 'Beto', texto: 'secreto' }); p('privados/beto/conv/' + a, { nombre: NOM, texto: 'secreto' }); p('privados/beto/conv/caro', { nombre: 'Caro', texto: 'otro' });
  p('soporte/s1', { de: a, nombre: NOM, texto: 'ayuda' }); p('soporte/s2', { de: 'beto', nombre: 'Beto', texto: 'ayuda' }); p('reportes/q1', { de: a, contra: 'beto' }); p('reportes/q2', { de: 'beto', contra: a, contraNombre: NOM }); p('reportes/q3', { de: 'beto', contra: 'caro' });
  p('regalos/g1', { para: a, paraNombre: NOM }); p('compensaciones/k1', { para: a, paraNombre: NOM }); p('compensaciones/k2', { para: 'todos' }); p('compensaciones/inv6y_' + a, { para: 'beto', titulo: 'Premio por invitar a ' + NOM, texto: NOM + ' llegó', premio: { objetos: { acel_1h: 5 } } }); p('retiros/t1', { para: a, paraNombre: NOM });
  p('incidencias/i1', { uid: a, nombre: NOM }); p('incidencias/i2', { uid: 'beto', nombre: 'Beto' }); p('sospechas/z1', { uid: a, nombre: NOM });
  p('vigilancia/1766700000000', { resumen: NOM + ' (' + a + ') y Beto suben raro. Anabel no.', sospechosos: [{ uid: a, nombre: NOM }, { uid: 'beto', nombre: 'Beto' }] }); p('ideasChat/1766700000000', { resumen: NOM + ' pide más.', n: 4, puntos: [{ tipo: 'idea', titulo: 'Más', detalle: 'Lo dice ' + NOM, quien: [NOM, 'Beto'], veces: 2 }] });
  ['torneos/2700', 'torneos/e2700', 'temporadas/300'].forEach(function (c) { p(c + '/puntos/' + a, { nombre: NOM, puntos: 9 }); p(c + '/puntos/beto', { nombre: 'Beto', puntos: 7 }); });
  p('invitaciones/' + a, { cod: 'ABCDEFG', de: 'beto', deNom: 'Beto', lista: [] }); p('invitaciones/c_ABCDEFG', { uid: a }); p('invitaciones/a_huella1', { uid: a, t: 1 }); p('invitaciones/beto', { cod: 'BBBBBBB', lista: [{ u: a, n: NOM, c: 6, h: [6] }, { u: 'caro', n: 'Caro' }], pag: [] }); p('invitaciones/caro', { de: a, deNom: NOM, h: {} }); p('invitaciones/c_BBBBBBB', { uid: 'beto' });
  p('compras/rc_1', { uid: a, producto: 'tk_gemas_100', cobrada: true });
  return o; }
async function foto(db) { const o = {}; async function va(c) { for (const r of await c.listDocuments()) { const d = await r.get(); if (d.exists) o[r.path] = d.data(); for (const s of await r.listCollections()) await va(s); } } for (const c of await db.listCollections()) await va(c); return o; }

(async function () {
  const u = await admin.auth().createUser({ email: 'ana@jugador.tinykingdom.app', password: 'inventada1' }), a = u.uid, sem = semilla(a);
  await S0.collection('servidores').doc('s0').set({ estado: 'privado' }); await S0.collection('servidores').doc('reino-1').set({ estado: 'abierto' });
  for (const db of [S0, R1]) { const b = db.batch(); Object.keys(sem).forEach(function (r) { b.set(db.doc(r), sem[r]); }); await b.commit(); }
  /* más de una tanda de escrituras: 900 mensajes suyos en el chat */
  for (let k = 0; k < 3; k++) { const b = R1.batch(); for (let i = 0; i < 300; i++) b.set(R1.collection('canales').doc('global').collection('mensajes').doc('mm' + k + '_' + i), { uid: a, nombre: NOM, texto: 'x' }); await b.commit(); }
  /* como el juego: aldea y partida de su servidor, y después la cuenta. Lo demás lo hace la nube sola */
  await R1.doc('aldeas/' + a).delete(); await R1.doc('jugadores/' + a).delete(); await admin.auth().deleteUser(a);
  const t0 = Date.now(); for (;;) { const q = await Promise.all([S0, R1].map(function (db) { return db.doc('nombres/ana perez').get(); })); if (!q[0].exists && !q[1].exists) break; if (Date.now() - t0 > 60000) { console.log('✗ la nube no borró la cuenta en 60 s'); process.exit(1); } await espera(500); }
  console.log('Borrada por la nube en ' + Math.round((Date.now() - t0) / 100) / 10 + ' s'); await espera(500);

  for (const s of [['s0', S0], ['reino-1', R1]]) { const f = await foto(s[1]), n = '[' + s[0] + '] ';
    ok(n + 'no queda su cuenta ni su nombre (salvo compras y los identificadores de informes y premios de otros)', function () {
      const q = Object.keys(f).filter(function (r) { return JSON.stringify(f[r]).indexOf(NOM) >= 0 || (r + JSON.stringify(f[r])).indexOf(a) >= 0; }).filter(function (r) { return r !== 'compras/rc_1'; }).sort();
      const con = q.filter(function (r) { return JSON.stringify(f[r]).indexOf(NOM) >= 0; }); assert.deepStrictEqual(con, []);
      assert.deepStrictEqual(q, ['ataques/at1', 'ataques/at2', 'compensaciones/inv6y_' + a, 'envios/e1', 'invitaciones/beto', 'invitaciones/caro', 'refuerzos/r2']); });
    ok(n + 'la compra se guarda', function () { assert.strictEqual(f['compras/rc_1'].producto, 'tk_gemas_100'); });
    ok(n + 'la alianza pasa al Vicecanciller y no pierde nada; la vacía desaparece', function () { const r = f['alianzas/REY']; assert.strictEqual(r.lider, 'beto'); assert.strictEqual(r.liderNombre, 'Beto'); assert.deepStrictEqual(r.rangos, { caro: 'oficial' }); assert.strictEqual(r.ma, 77); assert.strictEqual(r.muro.length, 1); assert.deepStrictEqual(Object.keys(f['alianzas/SOL'].solicitudes), ['caro']); assert.ok(!f['alianzas/ANA']); });
    ok(n + 'la marcha contra ella se cancela y la de otros sigue', function () { assert.strictEqual(f['ataques/at2'].cancelado, true); assert.strictEqual(f['ataques/at2'].resuelto, true); assert.deepStrictEqual(f['ataques/at3'], sem['ataques/at3']); assert.strictEqual(f['ataques/at1'].gano, true); assert.ok(!f['ataques/at1'].cancelado); });
    ok(n + 'los refuerzos de Beto vuelven, con sus tropas', function () { assert.strictEqual(f['refuerzos/r2'].devuelto, true); assert.strictEqual(f['refuerzos/r2'].tropas.arquero, 4); });
    ok(n + 'el premio de Beto por invitar sigue y la huella del teléfono también', function () { assert.strictEqual(f['compensaciones/inv6y_' + a].premio.objetos.acel_1h, 5); assert.strictEqual(f['invitaciones/a_huella1'].uid, 'borrada'); });
    ok(n + 'todo lo que es solo de otros queda idéntico', function () { const tocables = ['alianzas/REY', 'alianzas/SOL', 'ayudas/REY', 'pedidos/beto_r', 'ataques/at1', 'ataques/at2', 'refuerzos/r2', 'envios/e1', 'invitaciones/beto', 'invitaciones/caro', 'invitaciones/a_huella1', 'compensaciones/inv6y_' + a, 'vigilancia/1766700000000', 'ideasChat/1766700000000', 'alianzas/ANA', 'envios/e2', 'reportes/q2', 'canales/global/mensajes/m3', 'privados/beto/conv/' + a, 'avisosTel/a_at1'];
      Object.keys(sem).filter(function (r) { const x = JSON.stringify(sem[r]); return tocables.indexOf(r) < 0 && r.indexOf(a) < 0 && x.indexOf(a) < 0 && x.indexOf(NOM) < 0; }).forEach(function (r) { assert.deepStrictEqual(f[r], sem[r], r); });
      assert.strictEqual(f['vigilancia/1766700000000'].resumen, 'Cuenta borrada ((borrada)) y Beto suben raro. Anabel no.'); assert.deepStrictEqual(f['ideasChat/1766700000000'].puntos[0].quien, ['Beto']); });
    await B.borrarEnServidor(s[1], a, T); const g = await foto(s[1]); ok(n + 'repetirlo no cambia nada más', function () { Object.keys(f).forEach(function (r) { if (r.indexOf('ataques/') === 0) return; assert.deepStrictEqual(g[r], f[r], r); }); assert.strictEqual(Object.keys(g).length, Object.keys(f).length); });
  }
  console.log(mal ? '\n' + mal + ' FALLOS' : '\ntodo bien'); process.exit(mal ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
