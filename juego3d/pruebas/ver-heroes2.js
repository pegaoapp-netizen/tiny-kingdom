/* Solo lee (no cambia nada): defensa de Felix (Génesis) minuto a minuto alrededor de la batalla de las 22:59. */
const path = require('path'), admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const { getFirestore } = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore'));
(async () => {
  const db = getFirestore(admin.app(), 'reino-1'), F = 'xUoxrWQa6ydMcyIvmHDtL7J2y5V2', T = 1797717594362; let ant = '';
  for (let s = -1500; s <= 900; s += 30) { const ms = T + s * 1000 - 1500; if (Date.now() - ms > 3590000) continue; if (ms > Date.now() - 2000) break;
    const [k, a, j] = await db.runTransaction(t => Promise.all(['caballeros2', 'aldeas', 'jugadores'].map(c => t.get(db.doc(c + '/' + F)))), { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(ms) });
    const f = k.data() || {}, e = (a.data() || {}).espia || {}; let p = {}; try { p = JSON.parse((j.data() || {}).partida || '{}'); } catch (x) {}
    const v = JSON.stringify({ srvDef: f.def, srvT: f.t, hd: e.hd || null, partida: { hd: p.heroeDefensor, cargos: p.cargosCab, hx: p.heroesDef, villa: (p.villas || {}).activa }, act: (j.data() || {}).actualizado });
    if (v !== ant) console.log('@ ' + new Date(ms).toISOString().slice(11, 19) + ' ' + v); ant = v; }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
