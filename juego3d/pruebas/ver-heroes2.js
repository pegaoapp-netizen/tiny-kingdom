/* Solo lee (no cambia nada): caballeros de Felix y de los demás en Génesis, para ver si sus niveles son normales. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), al = await db.collection('aldeas').get();
  for (const a of al.docs) {
    const nom = a.data().nombre || '?'; let e = {}, act = 0;
    try { const j = await db.doc('jugadores/' + a.id).get(); e = JSON.parse((j.data() || {}).partida || '{}'); } catch (x) { continue; }
    const cs = [].concat(e.caballeros || []).filter(Boolean); if (!cs.length) continue;
    console.log('* ' + nom + ' · ' + cs.map(c => (c.nombre || c.id) + ' nv' + (c.nv != null ? c.nv : c.nivel)).join(' | '));
    if (!/f[eé]lix/i.test(nom)) continue;
    console.log('  claves: ' + Object.keys(e).filter(k => /cab|reg|diario|hist/i.test(k)).join(','));
    cs.forEach(c => console.log('  CAB ' + JSON.stringify(c).slice(0, 500)));
    console.log('  diario: ' + JSON.stringify(e.diario || e.historial || []).slice(0, 1500));
    const k = await db.doc('caballeros2/' + a.id).get(); console.log('  nube: ' + JSON.stringify((k.data() || {}).k || {}).slice(0, 2500));
    for (const min of [59, 30, 0]) { const d = await db.runTransaction(t => t.get(db.doc('jugadores/' + a.id)), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(Date.now() - min * 60000) }); const p = JSON.parse((d.data() || {}).partida || '{}'); console.log('  hace ' + min + ' min: ' + [].concat(p.caballeros || []).map(c => c.nv).join(',')); }
    for (const col of ['regalos', 'envios']) { try { const r = await db.collection(col).where('para', '==', a.id).get(); r.docs.forEach(x => console.log('  ' + col + ': ' + JSON.stringify(x.data()).slice(0, 400))); } catch (x) {} }
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
