/* (rama temporal) Solo lee: a quién no se le guarda la partida en la nube aunque está jugando, y por qué. */
'use strict';
const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(N + '/node_modules/firebase-admin/lib/firestore'), ahora = Date.now(), h = t => t ? ((ahora - t) / 3600000).toFixed(1) + 'h' : '—';
(async () => { for (const b of ['(default)', 'reino-1']) { const db = b === '(default)' ? admin.firestore() : getFirestore(admin.app(), b);
  const A = (await db.collection('aldeas').get()).docs, J = new Map(), S = new Map(), RS = new Map();
  for (const a of A) { const [j, s, r] = await Promise.all([db.collection('jugadores').doc(a.id).get(), db.collection('seguridad').doc(a.id).get(), db.collection('respaldos').doc(a.id).get()]); J.set(a.id, j.data()); S.set(a.id, s.data()); RS.set(a.id, r.data()); }
  const modo = ((await db.collection('config').doc('seguridad').get()).data() || {});
  console.log('== ' + b + ' · reinos ' + A.length + ' · guardián ' + (modo.modo || 'observar') + ' · exigirAppCheck ' + !!modo.exigirAppCheck);
  for (const a of A) { const x = a.data(), j = J.get(a.id), s = S.get(a.id) || {}, r = RS.get(a.id) || {}; if (!(x.actualizado > ahora - 7 * 86400000)) continue;
    const tj = j && +j.actualizado || 0, atraso = (x.actualizado - tj) / 3600000; const mal = atraso > 1; if (!mal && String(x.nombre).toLowerCase() !== 'felix') continue;
    let e = {}; try { e = JSON.parse(j.partida); } catch (er) {}
    const v = (((e.villas || {}).lista) || []);
    console.log('— ' + x.nombre + ' · mapa hace ' + h(x.actualizado) + ' · partida hace ' + h(tj) + ' · copia hace ' + h(+r.actualizado) + ' · guardián hace ' + h(s.t) + ' v' + (s.v || 0) + ' op ' + String(s.op || '').slice(0, 3) + ' · creado ' + h(s.creado));
    console.log('   nube: castillo ' + e.castillo + ' villas ' + v.length + ' activa ' + (e.villas || {}).activa + ' c.principal ' + (((v[0] || {}).datos || {}).castillo) + ' nivelPub ' + x.nivel + ' xp ' + Math.round(e.xp || 0) + ' tam ' + (j ? Math.round(Buffer.byteLength(j.partida) / 1024) : 0) + ' KB · libro ' + Math.round(Buffer.byteLength(JSON.stringify(s)) / 1024) + ' KB');
    console.log('   mapa: castillo ' + ((x.espia || {}).castillo) + ' muralla ' + ((x.espia || {}).muralla) + ' nivel ' + x.nivel + ' nivelJ ' + ((x.espia || {}).nivelJ) + ' · repuesto ' + h(e.repuesto));
    const inc = (await db.collection('incidencias').orderBy('t', 'desc').limit(300).get()).docs.map(d => d.data()).filter(q => q.uid === a.id).slice(0, 4); inc.forEach(q => console.log('   incidencia hace ' + h(q.t) + ' ' + q.tipo + ': ' + String(q.det).slice(0, 110)));
  } } })().catch(e => { console.error('Error: ' + e.message); process.exit(1); });
