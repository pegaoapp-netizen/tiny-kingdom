/* Torneo de Poder: resta los puntos de unas tropas dadas por error a un jugador de reino-1. Uso: node corregir-poder.js <nombre> <tropa=n,tropa=n> [hacer]
   Registros públicos: solo enseña puntos del torneo (ya se ven en el juego) y las cantidades de ESAS tropas. Antes guarda copia en reposiciones/. */
'use strict';
const PODER = { tirador_elite: 72, ariete: 24 };
async function corregir(db, uid, lista, hacer, ahora) {
  const sem = Math.floor((ahora / 86400000 + 3) / 7), id = 'p' + sem, ks = Object.keys(lista), X = ks.reduce((a, k) => a + lista[k] * PODER[k], 0); if (!(X > 0)) throw new Error('tropas no válidas');
  const ini = (sem * 7 - 3) * 86400000, info = {};
  const cs = (await db.collection('compensaciones').where('para', '==', uid).get()).docs.map(d => Object.assign({ id: d.id }, d.data())).filter(c => +c.fecha >= ini && c.premio && c.premio.tropas);
  info.regalos = cs.map(c => ks.map(k => k + '=' + (c.premio.tropas[k] || 0)).join(' ') + ' ' + new Date(+c.fecha).toISOString().slice(5, 16));
  const pend = (await db.collection('retiros').where('para', '==', uid).get()).docs.map(d => d.data()).filter(r => r.quitar && r.quitar.tropas); info.porQuitar = pend.map(r => ks.map(k => k + '=' + (r.quitar.tropas[k] || 0)).join(' '));
  const tabla = db.collection('torneos').doc(id).collection('puntos'), refs = { tor: tabla.doc(uid), jug: db.collection('jugadores').doc(uid), res: db.collection('respaldos').doc(uid), seg: db.collection('seguridad').doc(uid) };
  const todos = (await tabla.get()).docs.map(d => [d.id, +d.data().puntos || 0]).sort((a, b) => b[1] - a[1]); info.puesto = todos.findIndex(x => x[0] === uid) + 1; info.de = todos.length; info.puestoDespues = todos.filter(x => x[0] !== uid && x[1] > (todos.find(y => y[0] === uid) || [0, 0])[1] - X).length + 1;
  return db.runTransaction(async t => {
    const D = {}; for (const k of Object.keys(refs)) { const d = await t.get(refs[k]); D[k] = d.exists ? d.data() : null; }
    if (!D.tor || !D.jug) throw new Error('no sale en el torneo de esta semana');
    const e = JSON.parse(D.jug.partida), tx = (e.tx || {}).p; if (!tx || tx.semana !== sem) throw new Error('su partida no tiene el torneo de esta semana');
    const tiene = k => (+(e.reserva || {})[k] || 0) + (+(e.tropas || {})[k] || 0) + Object.keys(e.marchaTropas || {}).reduce((a, m) => a + (+(((e.marchaTropas[m] || {}).tropas) || {})[k] || 0), 0);
    info.tiene = ks.map(k => k + '=' + Math.round(tiene(k))).join(' '); const q = { tirador_elite: 0, ariete: 0 }; (e.buzon || []).filter(m => /Se quitó|Taken back/.test(m.cuerpo || '')).forEach(m => { [['tirador_elite', /(?:Tirador Élite|Elite Marksman) ×([\d.,\s]+)/], ['ariete', /(?:Ariete|Battering ram) ×([\d.,\s]+)/]].forEach(p => { const z = p[1].exec(m.cuerpo); if (z) q[p[0]] += +z[1].replace(/\D/g, ''); }); });
    info.quitadas = ks.map(k => k + '=' + q[k]).join(' '); const sinTropas = ks.every(k => q[k] >= lista[k]), conTropas = ks.every(k => !q[k]); info.modo = sinTropas ? 'ya quitadas' : conTropas ? 'las conserva' : 'a medias';
    const R = ks.reduce((b, k) => b + Math.max(0, lista[k] - q[k]) * PODER[k], 0); /* poder de las que aún conserva: solo eso sube la base */
    info.antes = +D.tor.puntos || 0; info.enPartida = Math.round(tx.puntos || 0); info.hueco = null; info.resta = X; info.despues = Math.max(0, Math.max(info.antes, info.enPartida) - X); info.corregido = !!(e.ajusteTX && e.ajusteTX[id]); info.jugando = ahora - (+D.jug.actualizado || 0) < 180000; info.min = Math.round((ahora - (+D.jug.actualizado || 0)) / 60000);
    if (!hacer) return info;
    if (info.corregido) throw new Error('ya estaba corregido'); if (info.jugando) throw new Error('está jugando ahora mismo: no se toca');
    tx.puntos = info.despues; tx.base = (+tx.base || 0) + R; e.ajusteTX = Object.assign({}, e.ajusteTX); e.ajusteTX[id] = X; e.actualizado = ahora; e.sesG = 'equipo' + ahora.toString(36); e.sesT = ahora;
    const texto = JSON.stringify(e), L = JSON.parse(JSON.stringify(D.seg || {})); L.pt = L.pt || {}; L.pt['t' + id] = { p: info.despues, ev: Object.assign({}, L.ev || {}), pm: L.poderMax || 0, t: ahora }; L.v = (L.v || 0) + 1; L.op = 'torneo' + ahora; L.resp = {};
    t.set(db.collection('reposiciones').doc(uid + '_' + ahora), { fecha: ahora, motivo: 'torneo de poder -' + X, antes: { jugadores: D.jug, respaldos: D.res, seguridad: D.seg, torneo: D.tor } });
    t.set(refs.jug, Object.assign({}, D.jug, { partida: texto, actualizado: ahora })); if (D.res) t.set(refs.res, Object.assign({}, D.res, { partida: texto, actualizado: ahora })); if (D.seg) t.set(refs.seg, L);
    t.set(refs.tor, Object.assign({}, D.tor, { puntos: info.despues, actualizado: ahora })); return info;
  });
}
module.exports = { corregir };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const db = require(N + '/node_modules/firebase-admin/lib/firestore').getFirestore(admin.app(), 'reino-1');
  (async () => { const l = {}; String(process.argv[3]).split(',').forEach(x => { const [k, n] = x.split('='); if (PODER[k]) l[k] = Math.floor(+n); }); const u = (await admin.auth().listUsers(1000)).users.filter(x => (x.displayName || '').toLowerCase() === String(process.argv[2]).toLowerCase()); if (u.length !== 1) throw new Error('no hay una sola cuenta con ese nombre');
    const hacer = process.argv[4] === 'hacer', i = await corregir(db, u[0].uid, l, hacer, Date.now()); Object.keys(i).forEach(k => console.log('✓ ' + k + ': ' + [].concat(i[k]).join(' | '))); console.log(hacer ? '✓ Corregido' : '✓ Solo mirar: no se cambió nada'); })().catch(e => { console.error('Error: ' + e.message); process.exit(1); }); }
