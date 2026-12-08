/* Pone a 0 los puntos de Entrenamiento de un jugador esta semana (torneo semanal «e» y torneos de Entrenamiento que saca el dueño),
   en el servidor de pruebas y en los reinos. Sin «hacer» solo enseña lo que haría.
   Uso (GitHub Actions, cuenta de servicio): node pruebas/corregir-torneo.js <nombre exacto> [hacer]
   v13.28 (dueño): CristhianT sumó puntos solo poniendo colas, sin sacar tropas. */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const NOMBRE = String(process.argv[2] || '').toLowerCase(), HACER = process.argv[3] === 'hacer', DEV = /^([a-z0-9]+)=([0-9]+)$/.exec(String(process.argv[4] || '')) /* devolver: «e2971=173946» pone esos puntos en ese torneo (y solo en ese) */, ahora = Date.now(), sem = Math.floor((ahora / 86400000 + 3) / 7);
if (!NOMBRE) { console.error('Falta el nombre'); process.exit(1); }
async function uno(base) {
  const db = base === '(default)' ? admin.firestore() : getFirestore(admin.app(), base);
  console.log('===== Base ' + base + ' =====');
  const ids = ['e' + sem];
  const ce = await db.collection('config').doc('eventos').get(); ((ce.exists && ce.data().lista) || []).forEach(e => { if (e.tipo === 'ent' && +e.fin > ahora - 86400000 && +e.ini <= ahora) ids.push(String(e.id)); });
  for (const id of (DEV ? [DEV[1]] : ids)) { const vale = DEV ? +DEV[2] : 0;
    const q = await db.collection('torneos').doc(id).collection('puntos').get();
    const fila = q.docs.find(d => String(d.data().nombre || '').toLowerCase() === NOMBRE);
    if (!fila) { console.log(id + ': no sale'); continue; }
    const uid = fila.id; console.log(id + ': ' + fila.data().nombre + ' (' + uid.slice(0, 6) + ') tiene ' + fila.data().puntos + ' puntos → ' + vale);
    if (!HACER) continue;
    await db.runTransaction(async t => {
      const refL = db.collection('seguridad').doc(uid), refJ = db.collection('jugadores').doc(uid), [dL, dJ] = await Promise.all([t.get(refL), t.get(refJ)]);
      const L = dL.exists ? dL.data() : {}; L.pt = L.pt || {};
      L.pt['t' + id] = { p: vale, ev: Object.assign({}, L.ev || {}), pm: L.poderMax || 0, t: ahora }; if (!DEV) L.pt['t' + id].fijo = 1; /* desde ahora solo cuentan las tropas que salgan */
      t.set(refL, L, { merge: true });
      t.set(fila.ref, Object.assign({}, fila.data(), { puntos: vale, actualizado: ahora }));
      if (dJ.exists) { let e = null; try { e = JSON.parse(dJ.data().partida || '{}'); } catch (er) {}
        if (e) { if (id[0] === 'e' && id[1] !== 'v' && e.tx && e.tx.e) e.tx.e.puntos = vale;
          Object.keys(e).forEach(k => { const v = e[k]; if (v && typeof v === 'object' && v[id] && typeof v[id] === 'object' && 'p' in v[id]) { v[id].p = vale; delete v[id].pub; } });
          t.set(refJ, { partida: JSON.stringify(e) }, { merge: true }); } }
    });
    console.log('  ✓ corregido');
  }
}
(async () => { for (const b of ['(default)', 'reino-1', 'reino-2']) { try { await uno(b); } catch (e) { console.log('Base ' + b + ': ' + String(e.message).slice(0, 150)); } } if (!HACER) console.log('(solo mirar: no se cambió nada)'); })().catch(e => { console.error('Error:', e.message); process.exit(1); });
