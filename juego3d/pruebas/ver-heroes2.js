/* Solo lee (no cambia nada): Fortaleza y marcha de Felix (Génesis) alrededor de su ataque de las 22:56. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), F = 'xUoxrWQa6ydMcyIvmHDtL7J2y5V2', T = 1797717374682; let ant = '';
  const leer = async ms => { const [h, j] = await db.runTransaction(t => Promise.all(['heroes2', 'jugadores'].map(c => t.get(db.doc(c + '/' + F)))), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(ms) }); const f = h.data() || {}; let p = {}; try { p = JSON.parse((j.data() || {}).partida || '{}'); } catch (x) {} return { f, p }; };
  for (let s = -240; s <= 400; s += 8) { const ms = T + s * 1000; if (Date.now() - ms > 3590000) continue; const { f, p } = await leer(ms);
    const m = (p.marchaTropas || {}).oEoqRDHyY32KHcVFivZr; const v = JSON.stringify({ sync: f.sync, t: f.t, ciu: f.ciu, oc: f.oc, marchas: f.marchas, ult: (f.hist || []).slice(-2), form: p.formacion && { heroe: p.formacion.heroe, extra: p.formacion.extra, h2: p.formacion.h2 }, marcha: m && { heroe: m.heroe, extra: m.extra, h2: m.h2, esc: m.esc } }); if (v !== ant) console.log('@ ' + new Date(ms).toISOString().slice(11, 19) + ' ' + v); ant = v; }
  const a = (await db.doc('ataques/oEoqRDHyY32KHcVFivZr').get()).data(); console.log('@ ataque heroesA ' + JSON.stringify(a.heroesA) + ' creado ' + new Date(a.fecha).toISOString() + ' llega ' + new Date(a.llega).toISOString() + ' resuelto ' + new Date(a.resueltoEn).toISOString());
  const n = await leer(Date.now() - 3000); console.log('@ ahora ' + JSON.stringify({ h: n.f.h, ciu: n.f.ciu, oc: n.f.oc, hist: (n.f.hist || []).slice(-3) }));
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
