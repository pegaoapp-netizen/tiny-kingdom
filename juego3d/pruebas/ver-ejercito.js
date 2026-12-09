/* Solo lee (no cambia nada): el ejército de un jugador por tipo y su poder de tropa, ahora y hace un rato (historial de 1 hora de Firestore).
   Sirve para calcular cuánto PODER entrenó en un torneo de Entrenamiento (v13.49). Uso: node pruebas/ver-ejercito.js <nombre> [base] */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const T = require('../nube/functions/seguridad/tablas.json'), Entreno = require('../nube/functions/seguridad/entreno.js');
const nombre = String(process.argv[2] || '').toLowerCase(), base = process.argv[3] || 'reino-1', ahora = Date.now(), sem = Math.floor((ahora / 86400000 + 3) / 7);
const n = (x) => Math.round(+x || 0).toLocaleString('es-ES');
(async () => {
  const db = base === '(default)' ? admin.firestore() : getFirestore(admin.app(), base);
  const top = await db.collection('torneos').doc('e' + sem).collection('puntos').get();
  const fila = top.docs.find(d => String(d.data().nombre || '').toLowerCase() === nombre); if (!fila) { console.log('No sale'); return; }
  const ref = db.collection('jugadores').doc(fila.id);
  for (const min of [59, 45, 30, 15, 0]) {
    const d = min ? await db.runTransaction(tx => tx.get(ref), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(ahora - min * 60000) }) : await ref.get();
    let e = {}; try { e = JSON.parse((d.data() || {}).partida || '{}'); } catch (er) {}
    const lis = Entreno.listas(e), ord = Entreno.ordenes(e), cola = {}; Object.keys(ord).forEach(k => { cola[ord[k].tipo] = (cola[ord[k].tipo] || 0) + ord[k].n; });
    let pw = 0, tot = 0; const l = Object.keys(Object.assign({}, lis, cola)).map(k => { const c = (lis[k] || 0) + (cola[k] || 0), p = T.poder[k] || 1; pw += c * p; tot += c; return k + ' ' + n(lis[k]) + (cola[k] ? '+' + n(cola[k]) + ' en cola' : '') + ' (×' + p + ')'; });
    console.log('hace ' + min + ' min: tropas ' + n(tot) + ' · poder de tropa ' + n(pw) + ' · logros.tropas ' + n((e.logros || {}).tropas) + ' · ' + l.join(', '));
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
