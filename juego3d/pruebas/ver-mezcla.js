/* SOLO LEE: compara la partida, la copia de seguridad y los registros del servidor de una cuenta con las demás, para ver si se mezcló. No muestra correos. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
const QUIEN = (process.argv[2] || 'cristhiant').toLowerCase(), h = t => t ? new Date(+t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) : '—', sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
function res(p) { let e; try { e = JSON.parse(p); } catch (x) { return 'ilegible'; }
  const v = e.villas || {}, top = Object.entries(e.reserva || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x.join(':')).join(' ');
  return { largo: p.length, act: h(e.actualizado), sesG: e.sesG, sesT: h(e.sesT), lugar: e.lugar && e.lugar.x + ',' + e.lugar.y, cast: e.castillo, mur: e.muralla, xp: e.xp, villas: (v.lista || []).length, activa: v.activa, alianza: e.alianza, dueno: e.dueno, oroInf: e.oroInfinito, conCorreo: !!e.correo, gemas: e.gemas, oro: e.monedas, reserva: sum(e.reserva), top, tropas: sum(e.tropas), heridos: sum(e.heridos), logros: JSON.stringify(e.logros), heroes: Object.keys(e.heroes || {}).map(k => k + (e.heroes[k].nivel || '')).join(' '), cab: (e.caballeros || []).map(c => (c.id || '') + '/' + (c.n || c.nombre || '') + '/' + (c.nivel || '')).join(' ').slice(0, 300), piezas: (e.eqItems || []).length, moch: Object.keys(e.mochila || {}).length, buzon: (e.buzon || []).length, buz: (e.buzon || []).slice(0, 5).map(m => h(m.fecha || m.t) + ' ' + String(m.titulo || m.asunto || m.tipo || '').slice(0, 45)).join(' | '), regalo: e.regaloBienvenidaReclamado, mision: e.mision, vip: JSON.stringify(e.vip || null).slice(0, 80) }; }
(async () => {
  let us = [], pag; do { const r = await admin.auth().listUsers(1000, pag); us.push(...r.users); pag = r.pageToken; } while (pag);
  const nom = u => u.displayName || '(sin)', yo = us.find(u => nom(u).toLowerCase() === QUIEN); if (!yo) throw new Error('no está');
  console.log('Cuenta', nom(yo), yo.uid.slice(0, 6), 'última entrada', h(Date.parse(yo.metadata.lastSignInTime)), 'refresco', h(Date.parse(yo.metadata.lastRefreshTime)));
  us.filter(u => Date.parse(u.metadata.lastSignInTime) > Date.now() - 2 * 864e5).sort((a, b) => Date.parse(a.metadata.lastSignInTime) - Date.parse(b.metadata.lastSignInTime)).forEach(u => console.log('  entró', h(Date.parse(u.metadata.lastSignInTime)), nom(u), u.uid.slice(0, 6)));
  for (const b of ['(default)', 'reino-1']) { const db = b === '(default)' ? admin.firestore() : getFirestore(admin.app(), b); console.log('\n######## ' + b);
    const ju = (await db.collection('jugadores').get()).docs, re = {}; (await db.collection('respaldos').get()).docs.forEach(d => re[d.id] = d.data());
    const mia = ju.find(d => d.id === yo.uid);
    for (const d of ju) { const u = us.find(x => x.uid === d.id), x = d.data(), r = res(x.partida || ''); console.log((d.id === yo.uid ? '>>> ' : '- ') + (u ? nom(u) : '?') + ' ' + d.id.slice(0, 6) + ' usuario=' + String(x.usuario || '').split('@')[0] + ' act=' + h(x.actualizado) + ' escrito=' + h(d.updateTime.toMillis()) + ' ' + (d.id === yo.uid ? JSON.stringify(r, null, 1) : JSON.stringify({ s: r.sesG, l: r.lugar, c: r.cast, xp: r.xp, v: r.villas, d: r.dueno, res: r.reserva, log: r.logros, cab: String(r.cab).slice(0, 60), al: r.alianza }))); }
    if (re[yo.uid]) console.log('RESPALDO', h(re[yo.uid].actualizado), 'progreso', re[yo.uid].progreso, JSON.stringify(res(re[yo.uid].partida), null, 1)); else console.log('sin respaldo');
    const a = await db.collection('aldeas').doc(yo.uid).get(); console.log('ALDEA', a.exists ? h(a.updateTime.toMillis()) + ' ' + JSON.stringify(a.data()).slice(0, 1500) : 'no hay');
    for (const c of await db.collection('seguridad').doc(yo.uid).listCollections()) console.log('sub', c.id);
    const s = await db.collection('seguridad').doc(yo.uid).get(); if (s.exists) { const o = s.data(); console.log('LIBRO', h(s.updateTime.toMillis())); Object.keys(o).forEach(k => console.log('  ' + k + ' = ' + JSON.stringify(o[k]).slice(0, 700))); }
    const otros = await db.collection('seguridad').get(); console.log('docs seguridad:', otros.docs.filter(d => d.id.includes(yo.uid)).map(d => d.id).join(', '));
    const t = a.exists && a.data().mapa; const at = await db.collection('ataques').where('de', '==', yo.uid).get().catch(() => ({ docs: [] })); console.log('ataques suyos', at.docs.length);
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
