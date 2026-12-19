/* Solo lee (no cambia nada): héroes de Felix (Génesis) ahora y en la última hora, en la partida, el respaldo y la Fortaleza. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const R = t => { let e = {}; try { e = JSON.parse(t || '{}'); } catch (x) { return 'ILEGIBLE'; } return JSON.stringify({ heroes: e.heroes, equipo: e.equipo, cabs: (e.caballeros || []).map(c => c.id + ':' + c.nivel), castillo: e.castillo, xp: e.xp, tam: (t || '').length, correo: (e.correo || e.correos || []).slice(0, 4).map(c => [c.titulo || c.t, c.fecha || c.f]) }).slice(0, 1300); };
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), al = (await db.collection('aldeas').get()).docs.filter(d => /f[eé]lix|janier/i.test(d.data().nombre || ''));
  for (const a of al) { const u = a.id; console.log('@ ' + a.data().nombre + ' ' + u.slice(0, 6));
    for (const m of [58, 50, 40, 30, 20, 15, 10, 5, 0]) { try { const [d, h] = await db.runTransaction(t => Promise.all([t.get(db.doc('jugadores/' + u)), t.get(db.doc('heroes2/' + u))]), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(Date.now() - m * 60000 - 5000) }); const x = d.data() || {}, f = h.data() || {}; console.log('@ hace ' + m + ' act ' + new Date(x.actualizado || 0).toISOString() + ' v' + x.version + ' ' + R(x.partida)); console.log('@   h2 ' + JSON.stringify({ h: f.h, ciu: f.ciu, oc: f.oc, hist: (f.hist || []).slice(-5) })); } catch (x) { console.log('@ hace ' + m + ': ' + x.message.slice(0, 90)); } }
    const r = await db.doc('respaldos/' + u).get(); if (r.exists) console.log('@ respaldo ' + new Date(r.data().actualizado).toISOString() + ' ' + R(r.data().partida));
    for (const c of ['retiros', 'compensaciones']) (await db.collection(c).where('para', '==', u).get()).docs.map(d => d.data()).filter(d => c === 'retiros' || d.fecha > Date.now() - 6 * 3600000).forEach(d => console.log('@ ' + c + ' ' + JSON.stringify(d).slice(0, 500))); }
  const c = await db.doc('config/heroes').get(); console.log('@ lanzados ' + JSON.stringify(c.data()));
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
