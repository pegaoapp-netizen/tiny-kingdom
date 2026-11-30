/* Solo lee: cómo estaba la partida guardada de una cuenta hace unos minutos (Firestore guarda 1 hora de historial). */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const db = admin.firestore(), UID_INI = process.argv[2] || 'ZMCd5X';
(async () => {
  let uid = null; let pag; do { const r = await admin.auth().listUsers(1000, pag); const u = r.users.find(x => x.uid.startsWith(UID_INI)); if (u) uid = u.uid; pag = r.pageToken; } while (pag && !uid);
  const ref = db.collection('jugadores').doc(uid);
  for (const min of [58, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 0]) {
    const t = admin.firestore.Timestamp.fromMillis(Date.now() - min * 60000 - 5000);
    try {
      const d = await db.runTransaction(tx => tx.get(ref), { readOnly: true, readTime: t });
      const x = d.data() || {}; let e = {}; try { e = JSON.parse(x.partida || '{}'); } catch (er) {}
      console.log('hace ' + min + ' min: guardada ' + new Date(x.actualizado || 0).toLocaleTimeString('es-ES', { timeZone: 'America/New_York' }) + ' · castillo ' + e.castillo + ' · xp ' + e.xp + ' · villas ' + (((e.villas || {}).lista || []).length) + ' · lugar ' + (e.lugar ? e.lugar.x + '-' + e.lugar.y : '?') + ' · tamaño ' + String(x.partida || '').length);
    } catch (er) { console.log('hace ' + min + ' min: ' + er.message.slice(0, 120)); }
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
