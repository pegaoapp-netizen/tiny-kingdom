/* Solo lee (no cambia nada): las dos últimas batallas entre Felix y CristhianT (Génesis) para revisar sus informes. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), F = 'xUoxrWQa6ydMcyIvmHDtL7J2y5V2', q = (await db.collection('ataques').get()).docs.map(d => Object.assign({ id: d.id }, d.data())).filter(a => a.resuelto && (a.atacante === F || a.defensor === F)).sort((a, b) => b.llega - a.llega).slice(0, 6);
  q.forEach((a, i) => { const s = JSON.stringify(a, (k, v) => k === 'rondas' && i > 1 ? undefined : v); console.log('@' + i + ' ' + (i < 2 ? s : JSON.stringify({ id: a.id, por: a.atacanteNombre, llega: a.llega, gano: a.gano, topes: a.topes, hd: a.hd, mhA: a.mhA, esc: a.esc, claves: Object.keys(a).join(',') }))); });
  for (const u of [F, q[0].atacante === F ? q[0].defensor : q[0].atacante]) { const [k, al] = await Promise.all([db.doc('caballeros2/' + u).get(), db.doc('aldeas/' + u).get()]); const f = k.data() || {}; console.log('@cab ' + u.slice(0, 5) + ' def ' + JSON.stringify(f.def) + ' marchas ' + JSON.stringify(f.marchas) + ' t ' + f.t); const e = (al.data() || {}).espia || {}; console.log('@espia hd ' + JSON.stringify(e.hd) + ' esc ' + JSON.stringify(e.esc) + ' san ' + e.san); }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
