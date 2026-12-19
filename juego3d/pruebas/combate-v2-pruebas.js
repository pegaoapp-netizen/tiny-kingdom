// Brother Kingdom · PRUEBAS DEL MOTOR DE COMBATE v2 (rama combate-v2). No se publica (carpeta pruebas/).
// Compara el motor v1 (simularRondas de juego.js) con el v2 (js/tk-combate2.js) usando el motor del servidor (nube/functions/combate/motor.js).
// Uso:  node pruebas/combate-v2-pruebas.js            → pruebas + resumen (sale con 1 si algo falla)
//       node pruebas/combate-v2-pruebas.js --json F   → además guarda todas las cifras en el archivo F
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var M = require('../nube/functions/combate/motor.js'), V2 = M.TkCombate2;
var POB = { explorador: 1, miliciano: 2, arquero: 2, jinete: 2, espadachin: 4, ballestero: 4, guardian: 4, caballeria: 4, balista: 4, arquero_largo: 8, caballeria_pesada: 8, ariete: 8, catapulta: 8, torre_asedio: 8, tirador_elite: 16 };
var CLASES = ['miliciano', 'espadachin', 'guardian', 'arquero', 'ballestero', 'arquero_largo', 'tirador_elite', 'caballeria', 'caballeria_pesada', 'jinete', 'catapulta', 'ariete', 'balista'];
function c(x) { return JSON.parse(JSON.stringify(x)); }
function dePob(k, p) { var o = {}; o[k] = Math.round(p / POB[k]); return o; }
function v1(a, d, op) { var s = M.simularRondas(c(a), c(d), op); if (!s.gano) { Object.keys(s.atk).forEach(function (k) { s.atk[k].perdidos = s.atk[k].ini; s.atk[k].quedan = 0; }); s.perdA = Object.keys(s.atk).length ? 1 : 0; } s.resultado = s.gano ? 'victoria' : 'derrota'; return s; } /* como lo aplica el juez v1: perder = cae toda la marcha */
function v2(a, d, op) { return V2.simular(c(a), c(d), op); }
function serie(fn, a, d, op, n, sem) {
  n = n || 20; var o = { gana: 0, perdA: 0, perdD: 0, rondas: 0, res: {} };
  for (var i = 0; i < n; i++) { var x = Object.assign({}, op || {}); x.azar = M.azarDe((sem || 'serie') + i); var s = fn(a, d, x); o.gana += s.gano ? 1 : 0; o.perdA += s.perdA; o.perdD += s.perdD; o.rondas += s.rondas; o.res[s.resultado] = (o.res[s.resultado] || 0) + 1; }
  return { gana: Math.round(100 * o.gana / n), bajasA: Math.round(100 * o.perdA / n), bajasD: Math.round(100 * o.perdD / n), rondas: Math.round(10 * o.rondas / n) / 10, res: o.res };
}
var informe = { comparacion: [], matriz: {}, aleatorias: {}, rendimiento: {} }, ok = 0, mal = 0;
function prueba(nom, fn) { try { fn(); ok++; console.log('✓ ' + nom); } catch (e) { mal++; console.log('✗ ' + nom + ' → ' + e.message); } }
function comparar(nom, a, d, op) { var f = { prueba: nom, v1: serie(v1, a, d, op, 20, nom), v2: serie(v2, a, d, op, 20, nom) }; informe.comparacion.push(f); return f; }

console.log('=== 1) Comparación v1 / v2 (20 batallas con semilla cada una) ===');
var H = function (a, v, cmb) { return { atk: a, vida: v, foeAtk: 0, foeVida: 0, combate: cmb || 300 }; };
[
  ['100k espadachín vs 100k espadachín (iguales)', { espadachin: 1e5 }, { espadachin: 1e5 }],
  ['mixto vs mixto igual', { miliciano: 3e4, espadachin: 3e4, arquero: 3e4, caballeria: 1e4 }, { miliciano: 3e4, espadachin: 3e4, arquero: 3e4, caballeria: 1e4 }],
  ['130k vs 100k espadachín', { espadachin: 13e4 }, { espadachin: 1e5 }],
  ['200k vs 100k espadachín', { espadachin: 2e5 }, { espadachin: 1e5 }],
  ['150k caballería vs 100k infantería (su contra; ×2 población)', { caballeria: 15e4 }, { miliciano: 5e4, espadachin: 5e4 }],
  ['112.500 caballería vs 100k infantería (su contra; ×1,5 población)', { caballeria: 112500 }, { miliciano: 5e4, espadachin: 5e4 }],
  ['150k tiradores vs 100k caballería (su contra)', { arquero: 15e4 }, { caballeria: 1e5 }],
  ['10k + héroe +1.000 % vs 100k sin héroe', { espadachin: 1e4 }, { espadachin: 1e5 }, { multA: H(1000, 1000) }],
  ['10k + héroe +9.100 % (máximo de hoy) vs 100k', { espadachin: 1e4 }, { espadachin: 1e5 }, { multA: H(9100, 8300, 3000) }],
  ['30k + héroe +9.100 % vs 100k', { espadachin: 3e4 }, { espadachin: 1e5 }, { multA: H(9100, 8300, 3000) }],
  ['100k + héroe +9.100 % vs 100k + héroe +3.000 %', { espadachin: 1e5 }, { espadachin: 1e5 }, { multA: H(9100, 8300, 3000), multD: H(3000, 3000, 1000) }],
  ['403.649 arietes vs 120.243 mixtos (captura 1)', { ariete: 403649 }, { miliciano: 51360, espadachin: 20110, arquero: 31430, caballeria: 10300, guardian: 7043 }],
  ['20k arietes + 100k espadas vs muralla 20 y torres', { ariete: 2e4, espadachin: 1e5 }, { espadachin: 5e4, arquero: 5e4 }, { muralla: 20, fijas: { a: 2e6, v: 3e7 } }],
  ['120k espadas sin arietes vs muralla 20 y torres', { espadachin: 12e4 }, { espadachin: 5e4, arquero: 5e4 }, { muralla: 20, fijas: { a: 2e6, v: 3e7 } }]
].forEach(function (x) { var f = comparar(x[0], x[1], x[2], x[3]); console.log(JSON.stringify(f)); });

console.log('=== 2) Matriz: cada tropa contra cada otra con la MISMA población (400.000), a muerte, 4 semillas ===');
['v1', 'v2'].forEach(function (mot) {
  var fn = mot === 'v1' ? v1 : function (a, d, op) { op.retirada = 0; return v2(a, d, op); }, gana = {}, emp = 0, tot = 0;
  CLASES.forEach(function (a) { var w = 0; CLASES.forEach(function (d) { if (a === d) return; var s = serie(fn, dePob(a, 4e5), dePob(d, 4e5), {}, 4, a + d); if (s.gana >= 50) w++; emp += s.res.empate || 0; tot += 4; }); gana[a] = w; });
  informe.matriz[mot] = { ganaA_de: CLASES.length - 1, gana: gana, empates: Math.round(100 * emp / tot) };
  console.log(mot, JSON.stringify(informe.matriz[mot]));
});

console.log('=== 3) 10.000 batallas aleatorias: invariantes (nada negativo, nada inventado, nada NaN, misma semilla = mismo resultado) ===');
var rnd = M.azarDe('aleatorias'), cuentaRes = {}, errores = [], t0 = Date.now();
function ejercito() { var o = {}, n = 1 + Math.floor(rnd() * 4); for (var i = 0; i < n; i++) { var k = CLASES[Math.floor(rnd() * CLASES.length)]; o[k] = (o[k] || 0) + Math.floor(Math.pow(10, 1 + rnd() * 5)); } return o; }
for (var i = 0; i < 10000; i++) {
  var a = ejercito(), d = ejercito(), op = { muralla: Math.floor(rnd() * 21), formA: ['equilibrada', 'cuna', 'escudos', 'hostigamiento', 'asedio'][Math.floor(rnd() * 5)], formD: ['equilibrada', 'cuna', 'escudos', 'hostigamiento'][Math.floor(rnd() * 4)],
    habsA: rnd() < 0.5 ? ['grito', 'lluvia', 'curar'] : null, habsD: rnd() < 0.5 ? ['escudo', 'canon'] : null, multA: rnd() < 0.5 ? H(rnd() * 9000, rnd() * 9000, rnd() * 3000) : null, multD: rnd() < 0.5 ? H(rnd() * 9000, rnd() * 9000, rnd() * 3000) : null,
    escalaA: 0.5 + rnd() * 3.5, escalaD: 0.5 + rnd() * 3.5, fijas: rnd() < 0.3 ? { a: rnd() * 1e7, v: rnd() * 1e8 } : null, retirada: rnd() < 0.3 ? 0 : null, registro: true };
  op.azar = M.azarDe('b' + i); var s = v2(a, d, op); op.azar = M.azarDe('b' + i); var s2 = v2(a, d, op);
  cuentaRes[s.resultado] = (cuentaRes[s.resultado] || 0) + 1;
  if (JSON.stringify(s) !== JSON.stringify(s2)) errores.push(i + ': misma semilla, resultado distinto');
  [['atk', a], ['def', d]].forEach(function (p) { Object.keys(s[p[0]]).forEach(function (k) { if (k === 'defensas') return; var x = s[p[0]][k]; if (!(x.ini >= 0 && x.perdidos >= 0 && x.quedan >= 0) || x.quedan > x.ini || x.perdidos > x.ini || Math.abs(x.ini - x.perdidos - x.quedan) > 1) errores.push(i + ': cuentas raras en ' + k + ' ' + JSON.stringify(x)); if (Math.abs(x.ini - Math.round(p[1][k] || 0)) > 1) errores.push(i + ': aparecieron tropas ' + k); }); });
  if (!(s.perdA >= 0 && s.perdA <= 1 && s.perdD >= 0 && s.perdD <= 1) || !isFinite(s.rondas)) errores.push(i + ': porcentajes fuera de 0–1');
  if (s.resultado === 'victoria' && Object.keys(s.def).some(function (k) { return s.def[k].quedan > 0; })) errores.push(i + ': victoria con defensores en pie');
  if (s.resultado === 'derrota' && Object.keys(s.atk).some(function (k) { return s.atk[k].quedan > 0; })) errores.push(i + ': derrota con atacantes en pie');
  if (s.topes.A.atk > V2.REGLAS.topeStat + 1e-9 || s.topes.A.vida > V2.REGLAS.topeStat + 1e-9 || s.topes.D.atk > V2.REGLAS.topeStat + 1e-9) errores.push(i + ': pasó el tope de bonos');
}
informe.aleatorias = { batallas: 10000, resultados: cuentaRes, errores: errores.length, ms: Date.now() - t0 };
console.log(JSON.stringify(informe.aleatorias)); if (errores.length) console.log(errores.slice(0, 10));

console.log('=== 4) Rendimiento: 5.000 batallas grandes con registro ===');
['v1', 'v2'].forEach(function (mot) {
  var fn = mot === 'v1' ? M.simularRondas : V2.simular, t = process.hrtime.bigint();
  for (var j = 0; j < 5000; j++) fn({ espadachin: 1e5 + j, arquero: 5e4, caballeria: 3e4, ariete: 1e3 }, { miliciano: 5e4, guardian: 4e4, arquero: 6e4 }, { azar: M.azarDe('p' + j), registro: true, muralla: 10, fijas: { a: 1e6, v: 1e7 }, habsA: ['grito', 'lluvia'] });
  var ms = Number(process.hrtime.bigint() - t) / 1e6; informe.rendimiento[mot] = { batallas: 5000, msTotal: Math.round(ms), msPorBatalla: Math.round(ms / 5000 * 1000) / 1000 }; console.log(mot, JSON.stringify(informe.rendimiento[mot]));
});

console.log('=== 5) Pruebas ===');
prueba('cada resultado tiene un motivo exacto', function () { ['victoria', 'derrota', 'retirada', 'empate'].forEach(function (r) { assert.ok(cuentaRes[r] > 0, 'nunca salió ' + r); }); var s = v2({ espadachin: 1e5 }, { espadachin: 1e5 }, { azar: M.azarDe('m'), retirada: 0 }); assert.strictEqual(s.resultado, 'empate'); assert.strictEqual(s.motivo.c, 'rondas_agotadas'); assert.ok(s.motivo.quedanA > 0 && s.motivo.quedanD > 0); });
prueba('10.000 batallas aleatorias sin un solo error de cuentas ni de semilla', function () { assert.strictEqual(errores.length, 0, errores[0]); });
prueba('v14.65: entre jugadores el tope es ×4 para los dos; contra bárbaros sigue en ×8; por debajo de ×4 no cambia nada', function () {
  var op = { multA: H(1e6, 1e6), multD: H(1e6, 1e6), igual: true, azar: M.azarDe('j') }, s = v2({ espadachin: 10 }, { espadachin: 10 }, op); ['A', 'D'].forEach(function (l) { assert.strictEqual(s.topes[l].atk, 4); assert.strictEqual(s.topes[l].vida, 4); assert.ok(s.topes[l].tocado); });
  assert.strictEqual(v2({ espadachin: 10 }, { espadachin: 10 }, { multA: H(1e6, 1e6), escalaA: 4, azar: M.azarDe('j') }).topes.A.atk, 8);
  var b = v2({ espadachin: 10 }, { espadachin: 10 }, { multA: H(500, 90), igual: true, azar: M.azarDe('j') }).topes.A; assert.strictEqual(b.atk, 3.61); assert.strictEqual(b.vida, 1.9); assert.ok(!b.tocado); });
prueba('ningún bono pasa del tope (×8): +1.000.000 % da ×8, no ×10.001', function () { var s = v2({ espadachin: 10 }, { espadachin: 10 }, { multA: H(1e6, 1e6), escalaA: 4, azar: M.azarDe('t') }); assert.ok(s.topes.A.atk <= 8 && s.topes.A.tocado); });
prueba('rendimiento decreciente: +100 % cuenta entero; +9.100 % vale ×6,5 (v1: ×92)', function () { assert.ok(Math.abs(1 + V2.suave(100) - 2) < 1e-9); assert.ok(Math.abs(1 + V2.suave(9100) - 6.51) < 0.01); });
prueba('el héroe más caro ya no hace invencible: 10k con +9.100 % pierden contra 100k (v1: ganaban sin bajas)', function () { var f = informe.comparacion.filter(function (x) { return /10k \+ héroe \+9\.100/.test(x.prueba); })[0]; assert.strictEqual(f.v1.gana, 100); assert.ok(f.v2.gana === 0, JSON.stringify(f.v2)); });
prueba('pero el héroe sigue contando mucho: 30k con +9.100 % ganan a 100k sin héroe', function () { var f = informe.comparacion.filter(function (x) { return /30k \+ héroe/.test(x.prueba); })[0]; assert.ok(f.v2.gana >= 90, JSON.stringify(f.v2)); });
prueba('composición > cantidad: con ×1,5 de población la caballería NO gana a la infantería (su contra) (v1: 5 %)', function () { var f = informe.comparacion.filter(function (x) { return /112\.500 caballería/.test(x.prueba); })[0]; assert.strictEqual(f.v2.gana, 0, JSON.stringify(f.v2)); });
prueba('con ×2 de población la caballería casi nunca gana a su contra (≤ 20 %; v1: 100 %)', function () { var f = informe.comparacion.filter(function (x) { return /150k caballería/.test(x.prueba); })[0]; assert.ok(f.v2.gana <= 20, JSON.stringify(f.v2)); });
prueba('composición > cantidad: 150k tiradores NO ganan a 100k caballería', function () { var f = informe.comparacion.filter(function (x) { return /150k tiradores/.test(x.prueba); })[0]; assert.ok(f.v2.gana === 0); });
prueba('pero el doble de tropas iguales sí gana', function () { var f = informe.comparacion.filter(function (x) { return /200k vs/.test(x.prueba); })[0]; assert.strictEqual(f.v2.gana, 100); });
prueba('ninguna tropa de combate gana a más de 2/3 de las otras de combate con la misma población (sin contar las máquinas de asedio, que no son para pelear en campo)', function () {
  var CB = CLASES.filter(function (k) { return ['catapulta', 'ariete', 'balista'].indexOf(k) < 0; }), tope = Math.floor((CB.length - 1) * 2 / 3); informe.matrizCombate = {};
  CB.forEach(function (a) { var w = 0; CB.forEach(function (d) { if (a !== d && serie(function (x, y, op) { op.retirada = 0; return v2(x, y, op); }, dePob(a, 4e5), dePob(d, 4e5), {}, 4, a + d).gana >= 50) w++; }); informe.matrizCombate[a] = w; assert.ok(w <= tope, a + ' gana a ' + w + ' de ' + (CB.length - 1)); });
});
prueba('ninguna combinación invencible: cada tropa tiene al menos una contra que la vence en las 4 batallas', function () { CLASES.forEach(function (a) { var tiene = CLASES.some(function (d) { if (a === d) return false; var s = serie(function (x, y, op) { op.retirada = 0; return v2(x, y, op); }, dePob(d, 4e5), dePob(a, 4e5), {}, 4, 'contra' + d + a); return s.gana === 100; }); assert.ok(tiene, a + ' no tiene contra'); }); });
prueba('ninguna mezcla invencible: 6 ejércitos «de moda» tienen todos una contra distinta de la MISMA población que los vence 4 de 4', function () {
  function pob(x) { var t = 0; for (var k in x) t += x[k] * POB[k]; return t; }
  function contra(meta, igual) { var pp = pob(meta), K = CLASES.filter(function (k) { return k !== 'ariete'; });
    for (var a = 0; a < K.length; a++) for (var b = a; b < K.length; b++) for (var f = 0; f < 3; f++) { var fr = [0.5, 0.7, 1][f], d = {}; d[K[a]] = pp * fr / POB[K[a]]; if (fr < 1) d[K[b]] = (d[K[b]] || 0) + pp * (1 - fr) / POB[K[b]];
      if (JSON.stringify(Object.keys(d).sort()) === JSON.stringify(Object.keys(meta).sort())) continue;
      var w = 0; for (var i = 0; i < 4; i++) if (v2(meta, d, { azar: M.azarDe('c' + i), retirada: 0, igual: igual }).resultado === 'derrota') w++; if (w === 4) return d; }
    return null; }
  [{ espadachin: 5e4, caballeria_pesada: 2.5e4, ballestero: 5e4 }, { caballeria_pesada: 5e4 }, { miliciano: 5e4, espadachin: 5e4, arquero: 5e4, caballeria: 5e4 }, { tirador_elite: 2e4, guardian: 5e4 }, { ballestero: 1e5 }, { miliciano: 15e4, tirador_elite: 18750 }]
    .forEach(function (m) { var d = contra(m); informe.contras = informe.contras || []; informe.contras.push({ moda: m, contra: d }); assert.ok(d, JSON.stringify(m) + ' no tiene contra'); assert.ok(contra(m, true), JSON.stringify(m) + ' no tiene contra con las reglas de hoy entre jugadores'); }); /* v14.62: también con las reglas «iguales para los dos» */
});
prueba('cada tropa normal gana al menos a 2 (ninguna sobra)', function () { CLASES.filter(function (k) { return ['catapulta', 'ariete', 'balista'].indexOf(k) < 0; }).forEach(function (k) { assert.ok(informe.matriz.v2.gana[k] >= 2, k + ' gana solo a ' + informe.matriz.v2.gana[k]); }); });
prueba('retirada: al llegar al umbral el atacante se va y conserva a los supervivientes (v1: los perdía todos)', function () { var s = v2({ espadachin: 5e4 }, { espadachin: 1e5 }, { azar: M.azarDe('r'), retirada: 50 }); assert.strictEqual(s.resultado, 'retirada'); assert.ok(s.perdA >= 0.5 && s.perdA < 1); assert.ok(s.atk.espadachin.quedan > 0); });
prueba('retirada: «hasta el final» (0) nunca se retira', function () { var s = v2({ espadachin: 5e4 }, { espadachin: 1e5 }, { azar: M.azarDe('r'), retirada: 0 }); assert.strictEqual(s.resultado, 'derrota'); });
prueba('retirada: no se puede pedir menos del 30 % (para no salir corriendo en la ronda 1 sin pelear)', function () { var s = v2({ espadachin: 5e4 }, { espadachin: 1e5 }, { azar: M.azarDe('r'), retirada: 1, registro: true }); assert.ok(s.motivo.umbral >= 30); });
prueba('la defensa (armadura) nunca deja el daño en 0 y la penetración la atraviesa', function () { assert.ok(V2.armadura('ariete', 'espadachin') > 0.5); assert.ok(V2.armadura('guardian', 'balista') > V2.armadura('guardian', 'arquero')); });
prueba('el defensor sigue disparando primero en la ronda 1 (regla del dueño)', function () { var s = v2({ explorador: 1 }, { arquero: 1e5 }, { azar: M.azarDe('p1'), registro: true }); assert.ok(s.resultado === 'derrota' && s.rondas === 1); });
prueba('la puerta: sin arietes aguanta, con arietes cae (brecha)', function () { var con = v2({ ariete: 2e4, espadachin: 1e5 }, { espadachin: 5e4 }, { muralla: 20, fijas: { a: 2e6, v: 3e7 }, azar: M.azarDe('b'), registro: true }), sin = v2({ espadachin: 12e4 }, { espadachin: 5e4 }, { muralla: 20, fijas: { a: 2e6, v: 3e7 }, azar: M.azarDe('b'), registro: true }); assert.ok(con.brecha > 0); assert.ok(!sin.brecha); });
prueba('el v2 no es más lento que el v1 (más de ×1,5)', function () { assert.ok(informe.rendimiento.v2.msPorBatalla <= informe.rendimiento.v1.msPorBatalla * 1.5 + 0.02, JSON.stringify(informe.rendimiento)); });
var iJ = process.argv.indexOf('--json'); if (iJ > 0 && process.argv[iJ + 1]) fs.writeFileSync(process.argv[iJ + 1], JSON.stringify(informe, null, 1));
console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
