/* Solo lee (no cambia nada): por qué un jugador no sube en el Torneo de Entrenamiento.
   Uso (en GitHub Actions, con la cuenta de servicio): node pruebas/ver-torneo.js <nombre> */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
let db = admin.firestore();
const nombre = String(process.argv[2] || '').toLowerCase(), ahora = Date.now(), sem = Math.floor((ahora / 86400000 + 3) / 7);
const n = (x) => Math.round(+x || 0).toLocaleString('es-ES');
async function uno(base) {
  db = base === '(default)' ? admin.firestore() : getFirestore(admin.app(), base);
  console.log('===== Base ' + base + ' =====');
  const cfg = (await db.collection('config').doc('seguridad').get()).data() || {};
  console.log('Guardián: modo=' + (cfg.modo || 'observar (sin guardar)') + ' · tropasHora guardado=' + (cfg.tropasHora || '—') + ' · ptsE=' + (cfg.ptsE == null ? '—' : cfg.ptsE));
  const top = await db.collection('torneos').doc('e' + sem).collection('puntos').orderBy('puntos', 'desc').limit(100).get();
  const fila = top.docs.find(d => String(d.data().nombre || '').toLowerCase() === nombre) || top.docs.find(d => String(d.data().nombre || '').toLowerCase().includes(nombre));
  if (!fila) { console.log('No sale en torneos/e' + sem); return; }
  const uid = fila.id, f = fila.data();
  console.log('Torneo e' + sem + ': ' + f.nombre + ' (' + uid.slice(0, 6) + ') puntos=' + n(f.puntos) + ' · actualizado ' + Math.round((ahora - (f.actualizado || 0)) / 60000) + ' min');
  const j = (await db.collection('jugadores').doc(uid).get()).data() || {}; let e = {}; try { e = JSON.parse(j.partida || '{}'); } catch (er) {}
  const tx = (e.tx || {}).e || {};
  console.log('Partida (guardada hace ' + Math.round((ahora - (j.actualizado || 0)) / 60000) + ' min): tx.e semana=' + tx.semana + ' (ahora ' + sem + ') puntos=' + n(tx.puntos) + ' cobrada=' + tx.cobrada + ' · logros.tropas=' + n((e.logros || {}).tropas));
  const L = (await db.collection('seguridad').doc(uid).get()).data() || {};
  const pt = (L.pt || {})['te' + sem] || {};
  console.log('Libro: ev.tro=' + n((L.ev || {}).tro) + ' · pt.p=' + n(pt.p) + ' pt.ev.tro=' + n((pt.ev || {}).tro) + ' hace ' + Math.round((ahora - (pt.t || 0)) / 60000) + ' min · cubo tropas=' + n((L.bk && L.bk.tro || {}).tok));
  const ej = L.ej || {}; console.log('Ejército que cree el servidor: ' + n(Object.values(ej).reduce((a, b) => a + (+b || 0), 0)));
  const inc = await db.collection('incidencias').orderBy('t', 'desc').limit(300).get();
  inc.docs.map(d => d.data()).filter(x => x.uid === uid).slice(0, 8).forEach(x => console.log('Incidencia hace ' + Math.round((ahora - x.t) / 60000) + ' min [' + x.tipo + ']: ' + String(x.det || JSON.stringify(x)).slice(0, 220)));
}
(async () => { for (const b of ['(default)', 'reino-1', 'reino-2']) { try { await uno(b); } catch (e) { console.log('Base ' + b + ': ' + e.message.slice(0, 150)); } } })().catch(e => { console.error('Error:', e.message); process.exit(1); });
