/* Pone todos los héroes (no los caballeros) de un jugador de reino-1 a un nivel. Uso: node nivel-heroes.js <nombre> <nivel> [hacer]. Registros públicos: no enseña datos del jugador. Antes guarda una copia en reposiciones/. */
'use strict';
async function nivelar(db, uid, H, hacer, ahora) {
  const cols = ['jugadores', 'respaldos', 'seguridad', 'caballeros2', 'heroes2'], R = {}; cols.forEach(c => { R[c] = db.collection(c).doc(uid); });
  return db.runTransaction(async t => {
    const D = {}; for (const c of cols) { const d = await t.get(R[c]); D[c] = d.exists ? d.data() : null; }
    const n = Math.floor(+H); if (!(n >= 1 && n <= 50)) throw new Error('nivel de 1 a 50');
    const e = JSON.parse(D.jugadores.partida); if (!e.heroes || !Object.keys(e.heroes).length) throw new Error('no tiene héroes');
    if (ahora - (+D.jugadores.actualizado || 0) < 180000) throw new Error('está jugando ahora mismo: no se toca');
    const ks = Object.keys(e.heroes); ks.forEach(k => { const h = e.heroes[k]; h.nivel = n; h.exp = 0; h.topeObj = 0; h.guias = 0; h.estrellas = Math.max(+h.estrellas || 1, Math.ceil(n / 10)); });
    e.actualizado = ahora; e.sesG = 'equipo' + ahora.toString(36); e.sesT = ahora;
    const f = D.heroes2 && JSON.parse(JSON.stringify(D.heroes2)); if (f) { Object.keys(f.h || {}).forEach(k => { f.h[k].nv = n; f.h[k].exp = 0; }); f.v = (f.v || 0) + 1; }
    const c2 = D.caballeros2 && JSON.parse(JSON.stringify(D.caballeros2)); if (c2 && c2.h) Object.keys(c2.h).forEach(k => { if (e.heroes[k]) c2.h[k] = n; });
    if (hacer) { const texto = JSON.stringify(e); t.set(db.collection('reposiciones').doc(uid + '_' + ahora), { fecha: ahora, motivo: 'heroes a nivel ' + H, antes: D });
      t.set(R.jugadores, Object.assign({}, D.jugadores, { partida: texto, actualizado: ahora })); if (D.respaldos) t.set(R.respaldos, Object.assign({}, D.respaldos, { partida: texto, actualizado: ahora }));
      if (D.seguridad) t.set(R.seguridad, Object.assign({}, D.seguridad, { v: (D.seguridad.v || 0) + 1, op: 'nivel' + ahora, resp: {} })); if (f) t.set(R.heroes2, f); if (c2) t.set(R.caballeros2, c2); }
    return ks.length;
  });
}
module.exports = { nivelar };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const db = require(N + '/node_modules/firebase-admin/lib/firestore').getFirestore(admin.app(), 'reino-1');
  (async () => { const H = process.argv[3], hacer = process.argv[4] === 'hacer', u = (await admin.auth().listUsers(1000)).users.filter(x => (x.displayName || '').toLowerCase() === String(process.argv[2]).toLowerCase()); if (u.length !== 1) throw new Error('no hay una sola cuenta con ese nombre');
    await nivelar(db, u[0].uid, H, hacer, Date.now()); if (!hacer) return console.log('✓ Todo listo (no se cambió nada)');
    const d = JSON.parse((await db.collection('jugadores').doc(u[0].uid).get()).data().partida), h = await db.collection('heroes2').doc(u[0].uid).get(); const v = Object.keys(d.heroes).map(k => d.heroes[k].nivel).concat(h.exists ? Object.keys(h.data().h || {}).map(k => h.data().h[k].nv) : []); console.log(v.length && v.every(x => x === +H) ? '✓ Héroes a nivel ' + H + ' y comprobado' : '✗ No coincide'); })().catch(e => { console.error('Error: ' + e.message); process.exit(1); }); }
