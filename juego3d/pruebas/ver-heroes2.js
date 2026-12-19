/* Solo lee (no cambia nada): nivel de los héroes en la partida y en la nube (Génesis). */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), al = await db.collection('aldeas').get();
  for (const a of al.docs) {
    const nom = a.data().nombre || '?'; if (!/f[eé]lix|cristhiant|black_death/i.test(nom)) continue;
    const [j, h, k] = await Promise.all(['jugadores', 'heroes2', 'caballeros2'].map(c => db.doc(c + '/' + a.id).get()));
    const e = JSON.parse((j.data() || {}).partida || '{}'), f = h.data() || {};
    console.log('* ' + nom + ' nivelJugador=' + e.nivel + ' PARTIDA ' + JSON.stringify(e.heroes || {}).slice(0, 900));
    console.log('* ' + nom + ' HEROES2 ' + JSON.stringify(f.h || {}).slice(0, 900));
    console.log('* ' + nom + ' CAB2.h ' + JSON.stringify((k.data() || {}).h || {}));
    console.log('* ' + nom + ' HIST ' + JSON.stringify(f.hist || []).slice(0, 2500));
    const es = a.data().espia || {}; console.log('* ' + nom + ' ESPIA ' + Object.keys(es).join(',') + ' ' + JSON.stringify(es.heroes || es.h2 || es.heroe || null).slice(0, 500));
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
