/* Solo lee: cómo van los puntos de los torneos de esta semana en Génesis (reino-1). */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const ahora = Date.now(), sem = Math.floor((ahora / 86400000 + 3) / 7), min = t => Math.round((ahora - (t || 0)) / 60000);
async function paso(nombre, f) { try { await f(); } catch (e) { console.log('ERROR en ' + nombre + ': ' + e.message); } }
(async () => {
  const db = getFirestore(admin.app(), 'reino-1');
  console.log('===== reino-1 · semana ' + sem + ' · ' + new Date(ahora).toISOString());
  await paso('seguridad', async () => { const c = (await db.collection('config').doc('seguridad').get()).data() || {}; console.log('config/seguridad: ' + JSON.stringify(c).slice(0, 600)); });
  for (const id of [String(sem), 'e' + sem, 'p' + sem, String(sem - 1)]) await paso(id, async () => {
    const q = await db.collection('torneos').doc(id).collection('puntos').orderBy('puntos', 'desc').limit(300).get();
    const ds = q.docs.map(d => d.data()), ult = Math.max(0, ...ds.map(x => x.actualizado || 0));
    const horas = {}; ds.forEach(x => { const h = new Date(x.actualizado || 0).toISOString().slice(0, 13); horas[h] = (horas[h] || 0) + 1; });
    console.log('torneos/' + id + ': ' + ds.length + ' jugadores · último cambio hace ' + min(ult) + ' min');
    console.log('   top: ' + ds.slice(0, 8).map(x => x.nombre + '=' + x.puntos + '(' + min(x.actualizado) + 'm)').join(', '));
    console.log('   cambios por hora (UTC): ' + Object.keys(horas).sort().slice(-12).map(h => h.slice(5) + ':' + horas[h]).join(' '));
  });
  await paso('temporadas', async () => { const tq = await db.collection('temporadas').get(); const ids = tq.docs.map(d => d.id).sort().slice(-2);
    for (const id of ids) { const q = await db.collection('temporadas').doc(id).collection('puntos').orderBy('puntos', 'desc').limit(300).get(); const ds = q.docs.map(d => d.data());
      console.log('temporadas/' + id + ': ' + ds.length + ' · último hace ' + min(Math.max(0, ...ds.map(x => x.actualizado || 0))) + 'm · top ' + ds.slice(0, 5).map(x => x.nombre + '=' + x.puntos + '(' + min(x.actualizado) + 'm)').join(', ')); } });
  await paso('incidencias', async () => { const q = await db.collection('incidencias').orderBy('t', 'desc').limit(25).get();
    q.docs.forEach(d => { const x = d.data(); console.log('inc hace ' + min(x.t) + 'm ' + x.nombre + ' [' + x.tipo + '] ' + String(x.det).slice(0, 200)); }); });
  await paso('jugadores', async () => { const q = await db.collection('jugadores').orderBy('actualizado', 'desc').limit(8).get();
    for (const d of q.docs) { const j = d.data(); let e = {}; try { e = JSON.parse(j.partida || '{}'); } catch (x) {}
      const L = (await db.collection('seguridad').doc(d.id).get()).data() || {}; const k = 't' + sem, ke = 'te' + sem;
      console.log('jug ' + (j.usuario || '').slice(0, 20) + ' guardado hace ' + min(j.actualizado) + 'm · torneo=' + JSON.stringify(e.torneo) + ' tx.e=' + JSON.stringify((e.tx || {}).e) +
        ' · libro: ult=' + min(L.t || L.ult || 0) + 'm pt[' + k + ']=' + JSON.stringify((L.pt || {})[k] || null).slice(0, 160) + ' pt[' + ke + ']=' + JSON.stringify((L.pt || {})[ke] || null).slice(0, 120)); } });
})().catch(e => console.log('ERROR ' + e.stack));
