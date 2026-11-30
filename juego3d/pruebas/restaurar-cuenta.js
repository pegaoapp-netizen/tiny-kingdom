/* Devuelve la partida guardada (y su reino del mapa) de una cuenta a como estaba en un momento de la última hora.
   Uso: node pruebas/restaurar-cuenta.js <inicio del uid> <ISO de la hora> [hacer]  — sin «hacer» solo enseña lo que haría. */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const db = admin.firestore(), [UID_INI, CUANDO, HACER] = process.argv.slice(2);
(async () => {
  let uid = null, pag; do { const r = await admin.auth().listUsers(1000, pag); const u = r.users.find(x => x.uid.startsWith(UID_INI)); if (u) uid = u.uid; pag = r.pageToken; } while (pag && !uid);
  if (!uid) throw new Error('no encontré la cuenta');
  const t = admin.firestore.Timestamp.fromDate(new Date(CUANDO));
  const refJ = db.collection('jugadores').doc(uid), refA = db.collection('aldeas').doc(uid), refR = db.collection('respaldos').doc(uid);
  const [viejoJ, viejoA, viejoR] = await db.runTransaction(tx => Promise.all([tx.get(refJ), tx.get(refA), tx.get(refR)]), { readOnly: true, readTime: t });
  const x = viejoJ.data(); const e = JSON.parse(x.partida);
  console.log('En ' + CUANDO + ': guardada ' + new Date(x.actualizado).toISOString() + ' · castillo ' + e.castillo + ' · xp ' + e.xp + ' · villas ' + (((e.villas || {}).lista || []).length) + ' · lugar ' + (e.lugar ? e.lugar.x + '-' + e.lugar.y : '?'));
  const a = viejoA.exists ? viejoA.data() : null; if (a) console.log('Reino del mapa entonces: ' + a.x + ',' + a.y + ' · nivel ' + a.nivel + ' · poder ' + a.poder);
  if (HACER !== 'hacer') { console.log('(solo mirar: no se cambió nada)'); return; }
  const ahora = Date.now();
  await refJ.set(Object.assign({}, x, { actualizado: ahora }));
  if (viejoR.exists) await refR.set(Object.assign({}, viejoR.data(), { actualizado: ahora }));
  if (a) await refA.set(Object.assign({}, a, { actualizado: ahora }));
  console.log('✓ Devuelta la partida y el reino del mapa.');
})().catch(er => { console.error('Error:', er.message); process.exit(1); });
