/* SOLO LEE: rastros de una cuenta en el servidor para poder reconstruir su reino. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin')); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore')), db = getFirestore(admin.app(), 'reino-1');
const h = t => t ? new Date(+t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) : '—', J = (o, n) => JSON.stringify(o).slice(0, n || 900);
(async () => {
  const us = (await admin.auth().listUsers(1000)).users, yo = us.find(u => (u.displayName || '').toLowerCase() === process.argv[2].toLowerCase()).uid;
  const mod = us.find(u => u.displayName === 'ModeradorCaribe').uid, dm = JSON.parse((await db.collection('jugadores').doc(mod).get()).data().partida), dc = JSON.parse((await db.collection('jugadores').doc(yo).get()).data().partida);
  console.log('campos distintos entre CristhianT y ModeradorCaribe:', Object.keys(Object.assign({}, dm, dc)).filter(k => JSON.stringify(dm[k]) !== JSON.stringify(dc[k])).join(' '));
  const cols = (await db.listCollections()).map(c => c.id); console.log('colecciones', cols.join(' '));
  for (const c of cols) { try { const col = db.collection(c), d = await col.doc(yo).get(); if (d.exists && !['jugadores', 'respaldos', 'seguridad', 'aldeas'].includes(c)) console.log('\n[' + c + '/uid] ' + h(d.updateTime.toMillis()) + ' ' + J(d.data(), 3500));
      for (const f of ['uid', 'de', 'para', 'dueno', 'atacante', 'defensor', 'a']) { const q = await col.where(f, '==', yo).get(); if (q.size) { console.log('\n[' + c + '.' + f + '] ' + q.size); q.docs.sort((a, b) => b.updateTime.toMillis() - a.updateTime.toMillis()).slice(0, c === 'ataques' ? 4 : c === 'incidencias' || c === 'sospechas' ? 8 : 25).forEach(x => console.log('  ' + x.id.slice(0, 22) + ' ' + h(x.updateTime.toMillis()) + ' ' + J(x.data(), c === 'ataques' ? 2500 : 420))); } } } catch (e) { console.log(c, e.message.slice(0, 80)); } }
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
