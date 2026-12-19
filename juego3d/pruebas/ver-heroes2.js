/* Solo lee (no cambia nada): busca un jugador por nombre en los dos servidores y el nivel de sus héroes. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  for (const base of ['(default)', 'reino-1']) {
    const db = base === '(default)' ? admin.firestore() : getFirestore(admin.app(), base), al = await db.collection('aldeas').get();
    console.log('@ ' + base + ' jugadores: ' + al.docs.map(a => a.data().nombre || '?').join(' | '));
    for (const a of al.docs) {
      const nom = a.data().nombre || '?', j = await db.doc('jugadores/' + a.id).get(); let e = {}; try { e = JSON.parse((j.data() || {}).partida || '{}'); } catch (x) {}
      const hs = Object.keys(e.heroes || {}).map(k => k + ' nv' + e.heroes[k].nivel + (e.heroes[k].estN ? '+' + e.heroes[k].estN : '')); const busca = /[jy]a[ck]o/i.test(nom + JSON.stringify([e.nombre, e.nombreReino, e.alias] || ''));
      if (busca || hs.some(h => +h.replace(/.*nv(\d+).*/, '$1') >= 40)) console.log('@ ' + (busca ? '*** ' : '') + nom + ' · ' + hs.join(', '));
    }
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
