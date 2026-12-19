/* Solo lee (no cambia nada): de dónde salen los niveles de los héroes de Felix (Génesis): última hora, respaldo, compensaciones, regalos y copias. */
const path = require('path'), zlib = require('zlib'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const H = t => { let e = {}; try { e = JSON.parse(t || '{}'); } catch (x) {} return Object.keys(e.heroes || {}).map(k => k + ' nv' + e.heroes[k].nivel + ' g' + (e.heroes[k].guias || 0) + ' est' + (e.heroes[k].estN || 0)).join(', ') + ' · codices/guias: ' + JSON.stringify(Object.fromEntries(Object.entries(e.mochila || {}).filter(x => /guia|codice|emblema|luna|estelar|sello/.test(x[0])))); };
(async () => {
  const s0 = admin.firestore(), g = getFirestore(admin.app(), 'reino-1');
  for (const [n, db] of [['s0', s0], ['reino-1', g]]) {
    const al = (await db.collection('aldeas').get()).docs.filter(d => /f[eé]lix/i.test(d.data().nombre || ''));
    for (const a of al) {
      const u = a.id, ref = db.doc('jugadores/' + u); console.log('@ ' + n + ' ' + a.data().nombre + ' ' + u.slice(0, 6));
      for (const m of n === 's0' ? [0] : [58, 50, 40, 30, 20, 10, 0]) { try { const d = await db.runTransaction(t => t.get(ref), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(Date.now() - m * 60000 - 5000) }); console.log('@  hace ' + m + ' min: ' + H((d.data() || {}).partida)); } catch (x) { console.log('@  hace ' + m + ': ' + x.message.slice(0, 80)); } }
      const r = await db.doc('respaldos/' + u).get(); if (r.exists) console.log('@  respaldo ' + new Date(r.data().actualizado).toISOString() + ': ' + H(r.data().partida));
      const i = await db.collection('incidencias').where('uid', '==', u).get().catch(() => ({ docs: [] })); i.docs.filter(d => /h[eé]roe|nivel|guia/i.test(JSON.stringify(d.data()))).slice(0, 8).forEach(d => console.log('@  incidencia ' + JSON.stringify(d.data()).slice(0, 400)));
      for (const c of ['compensaciones', 'regalos', 'retiros']) { const q = await db.collection(c).get(); q.docs.map(d => d.data()).filter(d => d.para === u || /heroe|guia_|codice/i.test(JSON.stringify(d)) && d.para === 'todos').forEach(d => console.log('@  ' + c + ': ' + JSON.stringify(d).slice(0, 450))); }
    }
    const cp = await db.collection('copias_seguridad').get().catch(() => ({ docs: [] })); console.log('@ ' + n + ' copias: ' + cp.docs.map(d => d.id).join(', '));
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
