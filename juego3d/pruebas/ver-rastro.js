/* SOLO LEE: niveles pagados (libro del servidor) y batallas de una cuenta. No muestra mensajes ni correos. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin')); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore')), db = getFirestore(admin.app(), 'reino-1');
const O = require(path.join(__dirname, '../nube/functions/seguridad/obras.js'));
const h = t => t ? new Date(+t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) : '—', J = (o, n) => (JSON.stringify(o) || '-').slice(0, n || 900).replace(/\{/g, '(').replace(/\}/g, ')');
(async () => {
  const us = (await admin.auth().listUsers(1000)).users, yo = us.find(u => (u.displayName || '').toLowerCase() === process.argv[2].toLowerCase()).uid;
  const L = (await db.collection('seguridad').doc(yo).get()).data(), j = (await db.collection('jugadores').doc(yo).get()).data(), e = JSON.parse(j.partida), S = O.todas(e);
  console.log('guardado ' + h(j.actualizado) + ' · clave: tipo libro/pagado/partida');
  Object.keys(L.ob || {}).forEach(c => console.log('CIUDAD ' + c + ' :: ' + Object.keys(L.ob[c]).map(k => { const x = L.ob[c][k], s = (S[c] || {})[k] || {}; return k + ':' + x.tipo + ' ' + x.n + '/' + x.pg + '/' + (s.n == null ? '-' : s.n); }).join(' | ')));
  console.log('PT'); Object.keys(L.pt || {}).forEach(k => console.log('  ' + k + ' ' + h(L.pt[k].t) + ' p=' + L.pt[k].p + ' pm=' + L.pt[k].pm + ' ' + J(L.pt[k].ev, 200)));
  const at = []; for (const [c, l] of [['atacante', 'A'], ['defensor', 'D']]) (await db.collection('ataques').where(c, '==', yo).get()).docs.forEach(d => at.push([l, d.data(), d.id]));
  at.sort((a, b) => a[1].fecha - b[1].fecha).forEach(([l, x, id]) => { console.log('\n' + l + ' ' + id + ' ' + h(x.fecha) + ' gano=' + x.gano + ' campos=' + Object.keys(x).join(',')); Object.keys(x).filter(k => l === 'A' ? /A$|hero|cab|estado|envi/i.test(k) : /D$|espia|def|mur|cast|info/i.test(k)).filter(k => !/nombre|uid/i.test(k)).forEach(k => console.log('   ' + k + ' ' + J(x[k], 700))); });
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
