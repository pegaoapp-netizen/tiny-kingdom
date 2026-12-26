/* Brother Kingdom · RESTOS DE CUENTAS YA BORRADAS. Busca datos de cuentas que ya no existen, en todos los servidores.
 *   node pruebas/limpiar-cuentas-borradas.js            → solo cuenta (no borra nada)
 *   node pruebas/limpiar-cuentas-borradas.js borrar 3   → borra, SOLO si siguen siendo exactamente 3 cuentas
 * Usa el mismo borrado que «Borrar mi cuenta» (nube/functions/seguridad/borrar.js). Una cuenta se da por borrada solo si Google lo confirma una por una.
 * El registro de GitHub es público: aquí nunca salen nombres ni identificadores. */
'use strict';
const path = require('path'), FN = path.join(__dirname, '..', 'nube', 'functions'), de = function (m) { return require(require.resolve(m, { paths: [FN] })); };
const admin = de('firebase-admin'), { getFirestore } = de('firebase-admin/firestore'); admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'tiny-kingdom-pegao' });
const Servidores = require('../nube/functions/servidores/servidores.js'), B = require('../nube/functions/seguridad/borrar.js');
const POR_ID = ['jugadores', 'aldeas', 'respaldos', 'seguridad', 'defensas', 'formaciones', 'liquidacion', 'heroes2', 'caballeros2', 'iaUso', 'avisosTel', 'invitaciones', 'pedidos', 'medidas'];
const CAMPOS = { nombres: ['uid'], sitios: ['uid'], casillas: ['dueno'], soporte: ['de'], reportes: ['de', 'contra'], regalos: ['para'], compensaciones: ['para'], retiros: ['para'], incidencias: ['uid'], sospechas: ['uid'],
  envios: ['de', 'para'], refuerzos: ['de', 'para'], ataques: ['atacante', 'defensor'], alianzas: ['lider'], invitaciones: ['de', 'uid'] };
/* en lo que también es de otros, el identificador se queda sin nombre: eso ya está limpio y no se cuenta */
const NOMBRE = { ataques: { atacante: 'atacanteNombre', defensor: 'defensorNombre' }, envios: { de: 'deNombre' }, refuerzos: { para: 'paraNombre' }, invitaciones: { de: 'deNom' } };
const RE = /^(?:[ur]_)?([A-Za-z0-9]{28})(?:_[tr])?$/, limpio = function (v) { const m = RE.exec(String(v || '')); return m ? m[1] : ''; };

/* todas las cuentas que aparecen en un servidor, y en cuántos documentos */
async function cuentasEn(db) {
  const n = new Map(), suma = function (v) { const u = limpio(v); if (u) n.set(u, (n.get(u) || 0) + 1); };
  await Promise.all(POR_ID.map(async function (c) { (await db.collection(c).listDocuments()).forEach(function (r) { suma(r.id); }); }));
  await Promise.all(Object.keys(CAMPOS).map(async function (c) { const nm = NOMBRE[c] || {}, q = db.collection(c), campos = CAMPOS[c].concat(Object.values(nm));
    (await q.select.apply(q, campos).get()).forEach(function (d) { new Set(CAMPOS[c].filter(function (k) { return !(nm[k] && d.get(nm[k]) === B.SIN_NOMBRE); }).map(function (k) { return d.get(k); })).forEach(suma); }); }));
  await Promise.all((await db.collection('canales').listDocuments()).map(async function (c) { (await c.collection('mensajes').select('uid').get()).forEach(function (d) { suma(d.get('uid')); }); }));
  await Promise.all((await db.collection('privados').listDocuments()).map(async function (p) { suma(p.id); (await p.collection('conv').listDocuments()).forEach(function (r) { suma(r.id); }); }));
  for (const c of ['torneos', 'temporadas']) await Promise.all((await db.collection(c).listDocuments()).map(async function (s) { (await s.collection('puntos').listDocuments()).forEach(function (r) { suma(r.id); }); }));
  return n;
}
/* de una lista, las que Google dice que NO existen (de 100 en 100) */
async function noExisten(l) {
  const mal = []; for (let i = 0; i < l.length; i += 100) { const r = await admin.auth().getUsers(l.slice(i, i + 100).map(function (u) { return { uid: u }; })); r.notFound.forEach(function (x) { mal.push(x.uid); }); }
  return mal;
}
async function buscar() {
  const sv = await Servidores.todos(Date.now()), out = [], todas = new Set();
  for (const s of sv) { const n = await cuentasEn(s.db), mal = await noExisten(Array.from(n.keys())); let docs = 0; mal.forEach(function (u) { docs += n.get(u); todas.add(u); }); out.push({ s: s, cuentas: mal, docs: docs }); }
  return { por: out, todas: Array.from(todas) };
}
async function plaza() {
  const db = getFirestore(admin.app(), 'comunidad'), n = new Set(), v = [db.collection('posts'), db.collection('votos'), db.collectionGroup('comentarios')];
  for (const q of v) (await q.select('uid').get()).forEach(function (d) { if (limpio(d.get('uid'))) n.add(d.get('uid')); });
  (await db.collection('usuarios').listDocuments()).forEach(function (r) { if (limpio(r.id)) n.add(r.id); }); return (await noExisten(Array.from(n))).length;
}
async function principal(accion, espero) {
  const a = await buscar(); a.por.forEach(function (x) { console.log('[' + x.s.id + '] cuentas borradas con restos: ' + x.cuentas.length + ' · documentos donde salen: ' + x.docs); });
  console.log('TOTAL de cuentas borradas con restos: ' + a.todas.length); try { console.log('[Plaza] cuentas borradas con restos: ' + await plaza()); } catch (e) { console.log('[Plaza] no se pudo mirar: ' + e.message); }
  if (accion !== 'borrar') { console.log('Solo se contó: no se borró nada.'); return a.todas.length; }
  if (a.todas.length !== espero) throw new Error('Esperaba ' + espero + ' cuentas y hay ' + a.todas.length + ': no se borra nada.');
  for (const u of a.todas) { if ((await noExisten([u])).length !== 1) throw new Error('Una cuenta volvió a existir: se para aquí.'); await B.borrarEnTodos(a.por.map(function (x) { return x.s; }), u, Date.now()); }
  const d = await buscar(); console.log('DESPUÉS: ' + d.por.map(function (x) { return x.s.id + ' ' + x.docs + ' documentos'; }).join(' · ')); if (d.todas.length) throw new Error('Quedan restos de ' + d.todas.length + ' cuentas.'); return a.todas.length;
}
module.exports = { principal: principal, buscar: buscar };
if (require.main === module) principal(process.argv[2] || '', +process.argv[3]).then(function () { process.exit(0); }, function (e) { console.error('ERROR: ' + e.message); process.exit(1); });
