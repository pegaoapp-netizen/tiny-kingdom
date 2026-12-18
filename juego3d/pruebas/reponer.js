/* Repone el reino de un jugador en reino-1. Uso: node reponer.js <nombre> [hacer]. Sin «hacer» no escribe nada. Los registros de GitHub son públicos: aquí NUNCA se enseñan datos del jugador, solo si cada paso fue bien.
   Todo va en una sola transacción: 1) copia entera de lo que hay ahora en reposiciones/{uid}_{hora}  2) partida, copia de seguridad, libro del servidor, caballeros, defensa y mapa. */
'use strict';
async function reponer(db, uid, nombre, M, hacer, ahora) {
  const R = {}, cols = ['jugadores', 'respaldos', 'seguridad', 'caballeros2', 'defensas', 'aldeas']; cols.forEach(c => { R[c] = db.collection(c).doc(uid); });
  const vistas = {}; (await db.collection('compensaciones').where('para', '==', uid).get()).docs.forEach(d => { vistas[d.id] = 1; });
  const al = await db.collection('alianzas').doc('LR').get(); if (!al.exists || al.data().lider !== uid) throw new Error('la alianza ya no es suya');
  return db.runTransaction(async t => {
    const D = {}; for (const c of cols) { const d = await t.get(R[c]); D[c] = d.exists ? d.data() : null; }
    const st = await t.get(db.collection('sitios').doc('m800_345_461')); if (st.exists && st.data().uid !== uid) throw new Error('otra persona ocupa su casilla');
    if (!D.jugadores || !D.seguridad) throw new Error('faltan sus datos');
    const antes = JSON.parse(D.jugadores.partida); if (antes.repuesto) throw new Error('ya estaba repuesto'); if (antes.castillo !== 45) throw new Error('su partida cambió: ya no es la mezclada');
    const e = M.construir({ uid: uid, ahora: ahora, vistas: vistas }), texto = JSON.stringify(e);
    const L = Object.assign({}, D.seguridad); L.lis = M.E.listas(e); L.ej = Object.assign({}, L.lis); L.rec = {}; ['monedas', 'comida', 'madera', 'piedra', 'hierro'].forEach(k => { L.rec[k] = e[k]; }); L.mo = {}; L.cr = { rec: {}, tro: {}, obj: {} }; M.O.iniciar(L, e); L.tOb = ahora; L.ord = {}; L.gemas = L.gemasAnt = e.gemas; L.recAnt = L.rec; L.moAnt = L.mo; L.v = (L.v || 0) + 1; L.op = 'reponer' + ahora; L.resp = {}; L.t = ahora; delete L.res;
    const eq = e.eqItems.map(p => ({ i: p.i, t: p.t, r: p.r, n: p.n, s: p.s, h: p.h })), h = {}; Object.keys(e.heroes).forEach(k => { h[k] = e.heroes[k].nivel; });
    const F = M.S.fusionar(null, { k: e.caballeros.map(c => ({ id: c.id, nv: c.nivel, est: c.estN, mult: c.mult, nom: c.nom })), p: eq, h: h, def: { hd: 'sol', hx: ['luna', 'ancla'] } }, ahora).f; F.nuevas = { dia: F.nuevas.dia, n: 0 };
    if (Object.keys(F.k).length !== 3 || Object.keys(F.p).length !== eq.length || Object.values(F.p).some(p => p.n !== 15)) throw new Error('el registro de caballeros no cuadra');
    if (hacer) {
      t.set(db.collection('reposiciones').doc(uid + '_' + ahora), { fecha: ahora, motivo: 'mezcla de cuentas 17/12/2026', antes: D });
      t.set(R.jugadores, { usuario: D.jugadores.usuario, partida: texto, actualizado: ahora, version: 1 });
      t.set(R.respaldos, { partida: texto, progreso: 1700, actualizado: ahora }); t.set(R.seguridad, L); t.set(R.caballeros2, F);
      if (D.defensas) t.set(R.defensas, Object.assign({}, D.defensas, { t: ahora, disp: Object.assign({}, e.reserva) }));
      if (D.aldeas) t.set(R.aldeas, Object.assign({}, D.aldeas, { alianza: 'LR', actualizado: ahora, espia: Object.assign({}, D.aldeas.espia, { castillo: e.castillo, muralla: e.muralla, tropas: Object.assign({}, e.reserva) }) }));
    }
    return { e: e, L: L, F: F };
  });
}
module.exports = { reponer };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const db = require(N + '/node_modules/firebase-admin/lib/firestore').getFirestore(admin.app(), 'reino-1'), M = { construir: require('./construir.js').construir, O: require(N + '/seguridad/obras.js'), E: require(N + '/seguridad/entreno.js'), S: require(N + '/caballeros/servidor.js') };
  (async () => { const u = (await admin.auth().listUsers(1000)).users.filter(x => (x.displayName || '').toLowerCase() === String(process.argv[2]).toLowerCase()); if (u.length !== 1) throw new Error('no hay una sola cuenta con ese nombre');
    const hacer = process.argv[3] === 'hacer', r = await reponer(db, u[0].uid, process.argv[2], M, hacer, Date.now()); if (!hacer) { console.log('✓ Todo listo (no se cambió nada)'); return; }
    const d = JSON.parse((await db.collection('jugadores').doc(u[0].uid).get()).data().partida); console.log(d.repuesto === r.e.repuesto ? '✓ Reino repuesto y comprobado' : '✗ No coincide'); })().catch(e => { console.error('Error:', e.message); process.exit(1); }); }
