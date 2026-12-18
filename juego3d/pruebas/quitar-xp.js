/* Resta a un jugador de reino-1 la EXP de jugador que le dieron unos ataques. Uso: node quitar-xp.js <nombre> <liq1,liq2> [hacer]
   Registros públicos: solo enseña nivel, EXP y liquidación (ya se ven en el juego). Antes guarda copia en reposiciones/. */
'use strict';
const ACUM = [0, 0]; const para = n => { while (ACUM.length <= n) { const k = ACUM.length - 1; ACUM.push(ACUM[k] + Math.floor(100 * Math.pow(k, 2.2))); } return ACUM[n]; };
const nivel = x => { let n = 1; while (n < 5000 && x >= para(n + 1)) n++; return n; };
async function quitar(db, uid, liqs, hacer, ahora) {
  const X = liqs.reduce((a, p) => a + p * 0.05 * 5, 0); if (!(X > 0)) throw new Error('sin puntos');
  const cols = ['jugadores', 'respaldos', 'seguridad', 'aldeas'], R = {}; cols.forEach(c => { R[c] = db.collection(c).doc(uid); });
  return db.runTransaction(async t => {
    const D = {}; for (const c of cols) { const d = await t.get(R[c]); D[c] = d.exists ? d.data() : null; }
    const e = JSON.parse(D.jugadores.partida), i = { xp: Math.round(e.xp || 0), nivel: nivel(e.xp || 0), liqTotal: e.kpTotal || 0, resta: Math.round(X), xpDespues: Math.round((e.xp || 0) - X), nivelDespues: nivel((e.xp || 0) - X), corregido: !!(e.ajusteXP), min: Math.round((ahora - (+D.jugadores.actualizado || 0)) / 60000), camposNivelMapa: Object.keys(D.aldeas || {}).filter(k => D.aldeas[k] === nivel(e.xp || 0)).join(',') };
    if (!hacer) return i;
    if (i.corregido) throw new Error('ya estaba corregido'); if (i.min < 3) throw new Error('está jugando ahora mismo: no se toca'); if (i.xpDespues < 0) throw new Error('la resta no cuadra');
    e.xp = (e.xp || 0) - X; e.ajusteXP = ahora; e.repuesto = ahora; e.actualizado = ahora; e.sesG = 'equipo' + ahora.toString(36); e.sesT = ahora; const texto = JSON.stringify(e);
    t.set(db.collection('reposiciones').doc(uid + '_' + ahora), { fecha: ahora, motivo: 'exp de ataques -' + i.resta, antes: { jugadores: D.jugadores, respaldos: D.respaldos, seguridad: D.seguridad } });
    t.set(R.jugadores, Object.assign({}, D.jugadores, { partida: texto, actualizado: ahora })); if (D.respaldos) t.set(R.respaldos, Object.assign({}, D.respaldos, { partida: texto, actualizado: ahora }));
    if (D.seguridad) t.set(R.seguridad, Object.assign({}, D.seguridad, { v: (D.seguridad.v || 0) + 1, op: 'xp' + ahora, resp: {} }));
    if (process.env.CAMPO && D.aldeas && D.aldeas[process.env.CAMPO] === i.nivel) t.update(R.aldeas, { [process.env.CAMPO]: i.nivelDespues });
    return i;
  });
}
module.exports = { quitar, nivel };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const db = require(N + '/node_modules/firebase-admin/lib/firestore').getFirestore(admin.app(), 'reino-1');
  (async () => { const u = (await admin.auth().listUsers(1000)).users.filter(x => (x.displayName || '').toLowerCase() === String(process.argv[2]).toLowerCase()); if (u.length !== 1) throw new Error('no hay una sola cuenta con ese nombre');
    const hacer = process.argv[4] === 'hacer', i = await quitar(db, u[0].uid, String(process.argv[3]).split(',').map(Number), hacer, Date.now()); Object.keys(i).forEach(k => console.log('✓ ' + k + ': ' + i[k]));
    if (hacer) { const x = JSON.parse((await db.collection('jugadores').doc(u[0].uid).get()).data().partida).xp; console.log(nivel(x) === i.nivelDespues ? '✓ Comprobado: nivel ' + nivel(x) : '✗ No coincide'); } else console.log('✓ Solo mirar: no se cambió nada'); })().catch(e => { console.error('Error: ' + e.message); process.exit(1); }); }
