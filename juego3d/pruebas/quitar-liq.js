/* (rama temporal) Quita los puntos de Liquidación de unos ataques concretos, a los dos lados.
   Uso: node quitar-liq.js <n.º informe,n.º informe> [hacer]. Sin «hacer» solo enseña. Registros públicos: solo puntos que ya se ven en el juego. */
'use strict';
const SEM = ms => Math.floor((ms / 86400000 + 3) / 7), n = x => Math.round(+x || 0).toLocaleString('es-ES');
async function quitar(db, uid, nombre, partes, evs, hacer, ahora) {
  const sem = SEM(ahora), X = partes.reduce((a, p) => a + p.p, 0);
  const cols = ['liquidacion', 'aldeas', 'jugadores', 'respaldos', 'seguridad'], R = {}; cols.forEach(c => { R[c] = db.collection(c).doc(uid); });
  const rE = evs.map(e => db.collection('torneos').doc(e.id).collection('puntos').doc(uid)), rM = db.collection('reposiciones').doc('liq_' + uid + '_' + partes.map(p => p.id.slice(-6)).join('_'));
  return db.runTransaction(async t => {
    const D = {}; for (const c of cols) { const d = await t.get(R[c]); D[c] = d.exists ? d.data() : null; }
    const DE = []; for (const r of rE) { const d = await t.get(r); DE.push(d.exists ? d.data() : null); }
    const hecho = (await t.get(rM)).exists, e = D.jugadores && D.jugadores.partida ? JSON.parse(D.jugadores.partida) : null, L = D.liquidacion;
    const enPartida = partes.filter(p => p.enPartida(e)), Y = enPartida.reduce((a, p) => a + p.p, 0);
    const min = D.jugadores ? Math.round((ahora - (+D.jugadores.actualizado || 0)) / 60000) : null;
    console.log('— ' + nombre + ': quitar ' + n(X) + (hecho ? ' · YA CORREGIDO' : '') + ' · partida guardada hace ' + min + ' min');
    console.log('   tabla general ' + n(L && L.kp) + ' → ' + n((L && L.kp || 0) - X) + ' · semana ' + n(L && L.kpt) + ' → ' + n((L && L.kpt || 0) - X) + (L && L.sem !== sem ? ' (otra semana)' : ''));
    evs.forEach((v, i) => { const q = partes.filter(p => p.t >= v.ini && p.t < v.fin).reduce((a, p) => a + p.p, 0); console.log('   torneo ' + v.id + ' ' + n(DE[i] && DE[i].puntos) + ' → ' + n((DE[i] && DE[i].puntos || 0) - q)); });
    console.log('   perfil (partida) ' + n(e && e.kpTotal) + ' semana ' + n(e && e.kpTemp) + ' · ya cobrados en la partida ' + enPartida.length + '/' + partes.length + ' → quitar ' + n(Y) + ' · mapa ' + n(D.aldeas && D.aldeas.kp));
    if (!hacer) return;
    if (hecho) throw new Error('ya estaba corregido'); if (!L || L.kp < X || (L.sem === sem && L.kpt < X)) throw new Error('la resta no cuadra');
    if (enPartida.length < partes.length) throw new Error('su teléfono aún no cobró algún informe: los sumaría después');
    if (min < 3) throw new Error('está jugando ahora mismo: no se toca');
    t.set(rM, { fecha: ahora, motivo: 'liquidacion -' + X, antes: { liquidacion: L, torneos: DE, jugadores: D.jugadores, respaldos: D.respaldos, seguridad: D.seguridad, kpAldea: (D.aldeas || {}).kp || 0, kptAldea: (D.aldeas || {}).kpt || 0 } });
    const nt = { kp: L.kp - X }; if (L.sem === sem) nt.kpt = L.kpt - X; t.update(R.liquidacion, nt);
    evs.forEach((v, i) => { const q = partes.filter(p => p.t >= v.ini && p.t < v.fin).reduce((a, p) => a + p.p, 0); if (DE[i] && q) t.update(rE[i], { puntos: Math.max(0, DE[i].puntos - q) }); });
    if (e) { e.kpTotal = Math.max(0, (e.kpTotal || 0) - Y); if (e.kpSem === sem) e.kpTemp = Math.max(0, (e.kpTemp || 0) - Y);
      e.ajusteLiq = ahora; e.repuesto = ahora; e.actualizado = ahora; e.sesG = 'equipo' + ahora.toString(36); e.sesT = ahora; const texto = JSON.stringify(e);
      t.set(R.jugadores, Object.assign({}, D.jugadores, { partida: texto, actualizado: ahora })); if (D.respaldos) t.set(R.respaldos, Object.assign({}, D.respaldos, { partida: texto, actualizado: ahora }));
      if (D.seguridad) t.set(R.seguridad, Object.assign({}, D.seguridad, { v: (D.seguridad.v || 0) + 1, op: 'liq' + ahora, resp: {} })); }
    if (D.aldeas && D.aldeas.kp != null) t.update(R.aldeas, { kp: Math.max(0, D.aldeas.kp - Y), kpt: Math.max(0, (D.aldeas.kpt || 0) - Y) });
    console.log('   ✓ corregido');
  });
}
module.exports = { quitar };
if (require.main === module) { const path = require('path'), N = path.join(__dirname, '../nube/functions'), admin = require(N + '/node_modules/firebase-admin'); admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
  const { getFirestore } = require(N + '/node_modules/firebase-admin/lib/firestore'), ids = String(process.argv[2]).toUpperCase().split(','), hacer = process.argv[3] === 'hacer';
  (async () => { for (const b of ['(default)', 'reino-1']) { const db = b === '(default)' ? admin.firestore() : getFirestore(admin.app(), b), ahora = Date.now();
    const l = (await db.collection('ataques').where('llega', '>', ahora - 8 * 3600000).get()).docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, c) => a.llega - c.llega);
    const par = l.filter(a => ids.indexOf(a.id.slice(-6).toUpperCase()) >= 0 || ids.indexOf(a.id.slice(0, 6).toUpperCase()) >= 0);
    console.log('== ' + b + ': ' + par.length + ' de esos ataques'); if (!par.length) continue;
    const us = new Set(par.flatMap(a => [a.atacante, a.defensor]));
    l.filter(a => us.has(a.atacante) && us.has(a.defensor)).forEach(a => console.log((par.indexOf(a) >= 0 ? ' * ' : '   ') + a.id.slice(0, 6) + '…' + a.id.slice(-6) + ' ' + new Date(a.llega).toISOString() + ' ' + a.atacanteNombre + ' → ' + a.defensorNombre + ' ' + a.resultado + ' · atacante +' + n(a.liq) + ' · defensor +' + n(a.liqD) + ' · lucharon ' + n(a.luchA) + '/' + n(a.luchD) + ' · bono def ' + (a.bonD ? a.bonD.a : '—') + ' cobrado ' + a.cobrado + ' visto ' + a.visto));
    if (par.length !== ids.length) { console.log('faltan ataques: no se toca'); continue; }
    const ce = await db.collection('config').doc('eventos').get(), evs = ((ce.exists && ce.data().lista) || []).filter(e => (e.tipo === 'liq' || (e.tipo === 'ali' && e.modo === 'liq')) && par.some(a => a.resueltoEn >= e.ini && a.resueltoEn < e.fin));
    console.log('torneos de Liquidación activos entonces: ' + (evs.map(e => e.id).join(', ') || 'ninguno'));
    for (const u of us) { const nom = par.map(a => a.atacante === u ? a.atacanteNombre : a.defensorNombre)[0];
      const partes = par.map(a => a.atacante === u ? { id: a.id, t: a.resueltoEn, p: +a.liq || 0, enPartida: () => !!a.cobrado } : { id: a.id, t: a.resueltoEn, p: +a.liqD || 0, enPartida: e => !!(e && (e.defensasVistas || {})[a.id]) }).filter(p => p.p > 0);
      if (partes.length) try { await quitar(db, u, nom, partes, evs, hacer, ahora); } catch (er) { console.log('   ✗ ' + er.message); process.exitCode = 1; } } }
    if (!hacer) console.log('(solo mirar: no se cambió nada)'); })().catch(e => { console.error('Error: ' + e.message); process.exit(1); }); }
