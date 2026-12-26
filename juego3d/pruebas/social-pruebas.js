// Brother Kingdom · v14.95: ayuda de alianza, medidas y aviso «te atacan», contra el MISMO código del servidor. Uso: node juego3d/pruebas/social-pruebas.js
'use strict';
const assert = require('assert'), Y = require('../nube/functions/social/ayuda.js'), M = require('../nube/functions/social/medidas.js'), V = require('../nube/functions/social/avisos.js');
const G = require('../nube/functions/seguridad/guardian.js'), O = require('../nube/functions/seguridad/obras.js'), { Base } = require('./seguridad-pruebas.js');
const J = 'x@jugador.tinykingdom.app', DUENO = 'maikelr@jugador.tinykingdom.app', H = 3600000, DIA = 24 * H, T0 = Date.UTC(2026, 11, 23, 10);
let mal = 0; async function prueba(n, f) { try { await f(); console.log('✓ ' + n); } catch (e) { mal++; console.log('✗ ' + n + ' → ' + (e && e.stack || e)); } }
function mundo() { G._olvidarAjustes(); const al = {}, seg = {}; ['a', 'b', 'c'].forEach(u => { al[u] = { nombre: u.toUpperCase(), alianza: 'REY' }; seg[u] = { ob: { 0: { cas: { tipo: 'castillo', n: 9, o: null } } }, bkObra: 0, bkInv: 0 }; }); al.z = { nombre: 'Z', alianza: 'OTR' }; al.solo = { nombre: 'S', alianza: null };
  seg.a.ob[0].cas.o = { nivel: 10, t: 0, total: 50000 }; seg.a.ob[0]['i:obras'] = { tipo: 'obras', n: 2, o: { nivel: 3, t: 0, total: 1200 } };
  return Base({ config: { seguridad: { modo: 'aplicar' } }, aldeas: al, seguridad: seg }); }
const pide = (db, u, d, t, c) => Y.accion(db, u, c || J, d, t || T0);
const CAS = { que: 'pedir', c: 0, k: 'cas', tipo: 'castillo', nv: 10 };
(async () => {
  await prueba('pedir y ayudar: cuenta una vez por compañero y suma tiempo en el libro del servidor', async () => {
    const db = mundo(); let r = await pide(db, 'a', CAS); assert.strictEqual(r.mias.length, 1); assert.strictEqual(r.mias[0].seg, Math.round(Math.min(900, 56160 * 0.01)));
    r = await pide(db, 'b', { que: 'ver' }); assert.strictEqual(r.otras.length, 1); assert.strictEqual(r.otras[0].n, 'A');
    r = await pide(db, 'b', { que: 'ayudar' }); assert.strictEqual(r.hechas, 1); assert.strictEqual(r.otras.length, 0);
    r = await pide(db, 'b', { que: 'ayudar', id: Object.keys(db.datos.ayudas.REY.p)[0] }); assert.strictEqual(r.hechas, 0);
    assert.strictEqual((await pide(db, 'a', { que: 'ver' })).mias[0].n, 1); assert.strictEqual(db.datos.seguridad.a.bkObra, 562 * 5); });
  await prueba('trampas: ayudarse a sí mismo, otra alianza, sin alianza, obra inventada, borrar la de otro', async () => {
    const db = mundo(); await pide(db, 'a', CAS); assert.strictEqual((await pide(db, 'a', { que: 'ayudar' })).hechas, 0);
    assert.strictEqual((await pide(db, 'z', { que: 'ver' })).otras.length, 0); assert.strictEqual((await pide(db, 'solo', { que: 'ver' })).codigo, 'sin-alianza');
    assert.strictEqual((await pide(db, 'b', CAS)).codigo, 'aun-no'); assert.strictEqual((await pide(db, 'a', Object.assign({}, CAS, { nv: 11 }))).codigo, 'aun-no');
    await pide(db, 'b', { que: 'quitar', id: Object.keys(db.datos.ayudas.REY.p)[0] }); assert.strictEqual(Object.keys(db.datos.ayudas.REY.p).length, 1);
    await assert.rejects(pide(db, 'a', { que: 'pedir', c: 0, k: '__proto__', tipo: 'x', nv: 1 })); });
  await prueba('pedir dos veces no reinicia; máximo 10 ayudas; caduca al día; investigación a su propio cubo', async () => {
    const db = mundo(); await pide(db, 'a', CAS); for (let i = 0; i < 12; i++) { db.datos.aldeas['m' + i] = { nombre: 'M', alianza: 'REY' }; await pide(db, 'm' + i, { que: 'ayudar' }); }
    assert.strictEqual((await pide(db, 'a', CAS)).mias[0].n, 10);
    await pide(db, 'a', { que: 'pedir', c: 0, k: 'i:obras', tipo: 'obras', nv: 3 }); await pide(db, 'b', { que: 'ayudar' }); assert.strictEqual(db.datos.seguridad.a.bkInv, 60 * 3);
    assert.strictEqual((await pide(db, 'a', { que: 'ver' }, T0 + DIA + 1)).mias.length, 0); });
  await prueba('el guardián acepta el tiempo regalado (y sin ayuda lo rechaza)', async () => {
    const A = Object.assign({}, G.AJUSTES), antes = { castillo: 9, obraCastillo: { nivel: 10, t: 0, total: 56160 }, edificios: [], obras: [] }, despues = { castillo: 9, obraCastillo: { nivel: 10, t: 562, total: 56160 }, edificios: [], obras: [] };
    const L = {}; O.iniciar(L, antes); L.tOb = T0; assert.strictEqual(O.revisar(L, despues, T0 + 1000, A, {}, false).malas.length, 1);
    const L2 = {}; O.iniciar(L2, antes); L2.tOb = T0; L2.bkObra = 562 * A.obrasVel; assert.strictEqual(O.revisar(L2, despues, T0 + 1000, A, {}, false).malas.length, 0); });
  await prueba('medidas: nuevos, vuelven al día 1, tutorial, y el equipo no cuenta', async () => {
    const db = mundo(), nace = async () => T0 - H, e = (u, paso, t, c) => M.accion(db, u, c || J, { que: 'entrar', paso }, t, nace);
    await e('a', 'hola', T0); await e('a', 'casa', T0 + H); await e('b', 'fin', T0); await M.accion(db, 'viejo', J, { que: 'entrar' }, T0, async () => T0 - 90 * DIA); await e('due', 'hola', T0, DUENO);
    const dd = x => M._delDia(db, x), d = await dd('2026-12-23'); assert.strictEqual(d.act, 3); assert.strictEqual(d.nuevos, 2); assert.deepStrictEqual(d.tut, { hola: 0, casa: 1, fin: 1 });
    await e('a', 'casa', T0 + DIA); await e('a', 'casa', T0 + DIA + H); assert.strictEqual((await dd('2026-12-23')).d1, 1); assert.strictEqual((await dd('2026-12-24')).act, 1); db.datos.medidas['d_2026-12-23'] = { act: 5, tut: { mundo: 1 } }; const j = await dd('2026-12-23'); assert.strictEqual(j.act, 8, 'suma también el contador de antes'); assert.strictEqual(j.tut.mundo, 1);
    await assert.rejects(M.accion(db, 'a', J, { que: 'ver' }, T0)); });
  await prueba('errores: se agrupan y no guardan datos de nadie', async () => {
    const db = mundo(); for (const u of ['a', 'b']) await M.accion(db, u, J, { que: 'errores', lista: ['x is null — juego.js:12'], ver: '14.95', ap: 'iphone' }, T0);
    const k = Object.keys(db.datos.medidas); assert.strictEqual(k.length, 1); assert.strictEqual(db.datos.medidas[k[0]].n, 2); assert.strictEqual(db.datos.medidas[k[0]].ap.iphone, 2);
    assert.ok(!/ana@|abcdefghijklmnopqrstuvwxyz|<b/.test(M._sinDatos('<b>ana@x.com</b> abcdefghijklmnopqrstuvwxyz1234'))); });
  await prueba('te atacan: solo el atacante de verdad avisa, una vez, y con pausa de 5 min', async () => {
    const db = mundo(), env = [], mandar = async m => { env.push(m); }, tel = 'tel' + 'x'.repeat(30); db.datos.ataques = { ataque01: { atacante: 'a', atacanteNombre: 'A', defensor: 'b', llega: T0 + 5 * 60000, resuelto: false }, ataque02: { atacante: 'a', atacanteNombre: 'A', defensor: 'b', llega: T0 + 9 * 60000, resuelto: false } };
    await V.accion(db, 'b', { que: 'alta', tel }, T0, mandar); await V.accion(db, 'c', { que: 'ataque', id: 'ataque01' }, T0, mandar); assert.strictEqual(env.length, 0);
    await V.accion(db, 'a', { que: 'ataque', id: 'ataque01' }, T0, mandar); await V.accion(db, 'a', { que: 'ataque', id: 'ataque01' }, T0, mandar); await V.accion(db, 'a', { que: 'ataque', id: 'ataque02' }, T0 + 1000, mandar); assert.strictEqual(env.length, 1); assert.ok(/llega en 5 min/.test(env[0].notification.body));
    await V.accion(db, 'a', { que: 'ataque', id: 'ataque02' }, T0 + 301000, async () => { const e = new Error('x'); e.code = 'messaging/registration-token-not-registered'; throw e; }); assert.strictEqual(db.datos.avisosTel.b.l.length, 0); });
  console.log(mal ? '✗ ' + mal + ' fallo(s)' : '✓ todo bien'); process.exit(mal ? 1 : 0);
})();
