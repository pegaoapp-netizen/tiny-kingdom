/* v10.48: escudo por Tier (T1 → T2 → T3 → T4) en los dos bandos: mientras quede una T1 viva, las T2–T4 no tienen bajas. */
const M = require('../nube/functions/combate/motor.js');
let bien = 0, mal = 0;
function ok(c, t) { console.log((c ? '✓ ' : '✗ ') + t); c ? bien++ : mal++; }
function sim(a, d, s) { return M.simularV2(a, d, { semilla: s || 7, registro: true }); }
function perd(r, lado, k) { const x = (lado === 'A' ? r.atk : r.def)[k]; return x ? Math.round(x.perdidos) : 0; }
for (const s of [1, 2, 3, 4, 5]) {
  const r = sim({ espadachin: 3000, catapulta: 500, ballestero: 2000 }, { miliciano: 60000, guardian: 2000, tirador_elite: 1000 }, s);
  const t1 = perd(r, 'D', 'miliciano') < 60000;
  ok(!t1 || (perd(r, 'D', 'guardian') === 0 && perd(r, 'D', 'tirador_elite') === 0), 'semilla ' + s + ': quedan milicianos del defensor (' + (60000 - perd(r, 'D', 'miliciano')) + ') → guardianes y tiradores sin bajas (' + perd(r, 'D', 'guardian') + ', ' + perd(r, 'D', 'tirador_elite') + ')');
  const r2 = sim({ miliciano: 50000, arquero: 20000, caballeria_pesada: 3000 }, { espadachin: 4000, ballestero: 4000 }, s);
  const vivosT1A = 70000 - perd(r2, 'A', 'miliciano') - perd(r2, 'A', 'arquero');
  ok(vivosT1A <= 0 || perd(r2, 'A', 'caballeria_pesada') === 0, 'semilla ' + s + ': al atacante le quedan T1 (' + vivosT1A + ') → su caballería pesada sin bajas (' + perd(r2, 'A', 'caballeria_pesada') + ')');
}
/* cuando las T1 se acaban, el daño sí pasa a la T2 */
{ const r = M.simularV2({ caballeria_pesada: 20000, arquero_largo: 8000 }, { explorador: 500, espadachin: 3000 }, { semilla: 3 });
  ok(perd(r, 'D', 'explorador') === 500 && perd(r, 'D', 'espadachin') > 0, 'sin T1 vivas el daño sobrante cae en la T2 (exploradores ' + perd(r, 'D', 'explorador') + '/500, espadachines ' + perd(r, 'D', 'espadachin') + ')'); }
console.log('\n' + bien + ' bien, ' + mal + ' mal'); process.exit(mal ? 1 : 0);
