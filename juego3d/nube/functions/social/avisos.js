/* Brother Kingdom · AVISO AL TELÉFONO «TE ATACAN» (dic 2026)
 *   avisosTel/{uid}: { l: [{ k: token, t, en }] }  teléfonos que quieren el aviso (máx. 4)     avisosTel/a_{id}: ese ataque ya se avisó
 *   avisosTel/r_{uid}: { t } último aviso a ese jugador (como mucho uno cada 5 minutos)
 * El teléfono del atacante avisa al servidor al mandar la marcha; el servidor lee el ataque de verdad y él decide si avisa. No cambia nada del ataque. */
'use strict';
const G = require('../seguridad/guardian.js');
const CADA = 300000, MAX_TEL = 4;
function no(c, m) { throw new G.Fallo(c, m); }
function limpio(n) { return String(n || '').replace(/[<>&"]/g, '').slice(0, 30); }
async function accion(db, uid, datos, ahora, mandar) {
  const col = db.collection('avisosTel'), q = String(datos.que || '');
  if (q === 'alta' || q === 'baja') {
    const k = String(datos.tel || ''); if (!/^[A-Za-z0-9_:.-]{20,400}$/.test(k)) no('invalid-argument', 'Teléfono no válido.');
    return db.runTransaction(async function (t) { const d = await t.get(col.doc(uid)); let l = ((d.exists && d.data().l) || []).filter(function (x) { return x.k !== k; });
      if (q === 'alta') l = l.concat({ k: k, t: ahora, en: !!datos.en }).slice(-MAX_TEL); t.set(col.doc(uid), { l: l }); return { ok: true, n: l.length }; });
  }
  if (q !== 'ataque') no('invalid-argument', 'Acción desconocida.');
  const id = String(datos.id || ''); if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) no('invalid-argument', 'Ataque no válido.');
  const r = await db.runTransaction(async function (t) {
    const dA = await t.get(db.collection('ataques').doc(id)), a = dA.exists ? dA.data() : null;
    if (!a || a.atacante !== uid || a.resuelto || a.cancelado || !(a.llega > ahora)) return null;
    const [ya, ult, tel] = await Promise.all([t.get(col.doc('a_' + id)), t.get(col.doc('r_' + a.defensor)), t.get(col.doc(a.defensor))]);
    if (ya.exists || (ult.exists && ahora - ult.data().t < CADA)) return null;
    const l = (tel.exists && tel.data().l) || []; if (!l.length) return null;
    t.set(col.doc('a_' + id), { t: ahora }); t.set(col.doc('r_' + a.defensor), { t: ahora });
    return { def: a.defensor, l: l, n: limpio(a.atacanteNombre), min: Math.max(1, Math.ceil((a.llega - ahora) / 60000)) };
  });
  if (!r) return { ok: true, avisado: false };
  const malos = [];
  await Promise.all(r.l.map(function (x) {
    const m = { token: x.k, notification: x.en ? { title: '⚔️ You are under attack!', body: r.n + ' arrives in ' + r.min + ' min.' } : { title: '⚔️ ¡Te atacan!', body: r.n + ' llega en ' + r.min + ' min.' }, android: { priority: 'high', ttl: Math.max(60000, r.min * 60000), notification: { channelId: 'ataques' } } };
    return mandar(m).catch(function (e) { if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test((e && e.code) || '')) malos.push(x.k); else console.error('aviso', e && e.message); });
  }));
  if (malos.length) await db.runTransaction(async function (t) { const d = await t.get(col.doc(r.def)); t.set(col.doc(r.def), { l: ((d.exists && d.data().l) || []).filter(function (x) { return malos.indexOf(x.k) < 0; }) }); });
  return { ok: true, avisado: true }; /* al atacante no se le dice cuántos teléfonos hay */
}
module.exports = { accion: accion };
