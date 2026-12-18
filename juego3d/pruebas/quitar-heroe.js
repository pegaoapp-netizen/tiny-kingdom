/* Quita un héroe que todavía no ha salido a un jugador de reino-1. Uso: node quitar-heroe.js <nombre> <heroe> [hacer]. Registros públicos: no enseña datos del jugador. Antes guarda una copia en reposiciones/. */
'use strict';
async function quitar(db, uid, H, hacer, ahora) {
  const cols = ['jugadores', 'respaldos', 'seguridad', 'caballeros2', 'heroes2'], R = {}; cols.forEach(c => { R[c] = db.collection(c).doc(uid); });
  return db.runTransaction(async t => {
    const D = {}; for (const c of cols) { const d = await t.get(R[c]); D[c] = d.exists ? d.data() : null; }
    const cf = await t.get(db.collection('config').doc('heroes')); if (cf.exists && (cf.data().lanzados || []).indexOf(H) >= 0) throw new Error('ese héroe ya ha salido en este servidor');
    const e = JSON.parse(D.jugadores.partida); if (!e.heroes || !e.heroes[H]) throw new Error('no lo tiene');
    if (ahora - (+D.jugadores.actualizado || 0) < 180000) throw new Error('está jugando ahora mismo: no se toca');
    const f = D.heroes2 && JSON.parse(JSON.stringify(D.heroes2)); if (f && f.oc && f.oc[H] && f.oc[H].hasta > ahora && f.oc[H].q !== 'rec') throw new Error('el héroe está fuera de casa');
    const sin = l => (Array.isArray(l) ? l.filter(x => x !== H) : l), n0 = Object.keys(e.heroes).length;
    delete e.heroes[H]; ['equipo', 'heroesDef'].forEach(k => { if (e[k]) e[k] = sin(e[k]); }); if (e.heroeDefensor === H) e.heroeDefensor = e.equipo[0] || null;
    ((e.villas || {}).lista || []).forEach(v => { if (v && v.datos && v.datos.heroeDefensor === H) v.datos.heroeDefensor = null; });
    e.actualizado = ahora; e.sesG = 'equipo' + ahora.toString(36); e.sesT = ahora;
    if (f) { ['h', 'oc'].forEach(k => { if (f[k]) delete f[k][H]; }); ['ciu', 'def', 'gob'].forEach(k => Object.keys(f[k] || {}).forEach(v => { f[k][v] = sin(f[k][v]); if (Array.isArray(f[k][v]) && !f[k][v].length) delete f[k][v]; })); f.v = (f.v || 0) + 1; }
    const c2 = D.caballeros2 && JSON.parse(JSON.stringify(D.caballeros2)); if (c2) { if (c2.h) delete c2.h[H]; if (c2.def) { if (c2.def.hd === H) c2.def.hd = e.heroeDefensor || null; c2.def.hx = sin(c2.def.hx); } }
    if (hacer) { const texto = JSON.stringify(e); t.set(db.collection('reposiciones').doc(uid + '_' + ahora), { fecha: ahora, motivo: 'quitar heroe ' + H, antes: D });
      t.set(R.jugadores, Object.assign({}, D.jugadores, { partida: texto, actualizado: ahora })); if (D.respaldos) t.set(R.respaldos, Object.assign({}, D.respaldos, { partida: texto, actualizado: ahora }));
      if (D.seguridad) t.set(R.seguridad, Object.assign({}, D.seguridad, { v: (D.seguridad.v || 0) + 1, op: 'quitar' + ahora, resp: {} })); if (f) t.set(R.heroes2, f); if (c2) t.set(R.caballeros2, c2); }
    return n0 - Object.keys(e.heroes).length;
  });
}
module.exports = { quitar };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const db = require(N + '/node_modules/firebase-admin/lib/firestore').getFirestore(admin.app(), 'reino-1');
  (async () => { const H = process.argv[3], hacer = process.argv[4] === 'hacer', u = (await admin.auth().listUsers(1000)).users.filter(x => (x.displayName || '').toLowerCase() === String(process.argv[2]).toLowerCase()); if (u.length !== 1) throw new Error('no hay una sola cuenta con ese nombre');
    await quitar(db, u[0].uid, H, hacer, Date.now()); if (!hacer) return console.log('✓ Todo listo (no se cambió nada)');
    const d = JSON.parse((await db.collection('jugadores').doc(u[0].uid).get()).data().partida), h = await db.collection('heroes2').doc(u[0].uid).get(); console.log(!d.heroes[H] && (d.equipo || []).indexOf(H) < 0 && !(h.exists && (h.data().h || {})[H]) ? '✓ Héroe quitado y comprobado' : '✗ No coincide'); })().catch(e => { console.error('Error: ' + e.message); process.exit(1); }); }
