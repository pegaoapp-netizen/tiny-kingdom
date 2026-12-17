// Brother Kingdom · v14.36: mismas reglas para atacante y defensor en ataques entre jugadores. No se publica. Uso: node pruebas/reglas-iguales.js (antes: npm install en nube/functions)
var assert = require('assert'), path = require('path'), D = path.join(__dirname, '../nube/functions/combate/'), R = require(D + 'resolver.js'), M = require(D + 'motor.js');
function juez(id, at, de, hd, mh, embA) { return R.decidir({ id: id, tropasA: at, mhA: mh || hd, embA: embA || [0.3, null], retA: 0, formA: 'equilibrada' }, { defensa: 1000, actualizado: 1, espia: { tropas: de, hd: hd, muralla: 0, emb: [0, 0, 0.3, 1e9, 0.3] } }, { form: 'equilibrada' }, null, Date.now(), null).res; }
var hd = { a: 40, v: 30, fa: 8, fv: 8, c: 60 };
if (process.argv[2] === '--ejemplo') { console.log(JSON.stringify(juez('ejemplo1', { espadachin: 1000 }, { espadachin: 1000 }, hd, null, [0.4, 1e6]))); process.exit(0); }
var X = { miliciano: 20000, espadachin: 20000, guardian: 10000, caballeria: 20000, ballestero: 20000, arquero_largo: 10000 };
[hd, { a: 7102, v: 3428, fa: 18, fv: 36, c: 900 }].forEach(function (b) { var g = 0, n = 1000; for (var i = 0; i < n; i++) g += juez('e' + i, X, X, b).gano; console.log('✓ ejércitos iguales, bono ' + b.a + ' %: gana el atacante ' + (g / n * 100).toFixed(1) + ' %'); assert.ok(g / n > 0.45 && g / n < 0.55, 'no está parejo: ' + g / n); });
var r = juez('h', X, X, hd); assert.strictEqual(r.informe.fhA, 0.3); ['atacante', 'defensor'].forEach(function (l) { var q = r.informe[l], c = q.muertos + q.heridos; assert.ok(c > 0 && Math.abs(q.heridos / c - 0.3) < 0.001, l + ': ' + q.heridos / c); }); console.log('✓ 30 % de heridos para los dos');
assert.strictEqual(juez('c', X, X, hd, null, [0.3, 500]).informe.atacante.heridos, 500); console.log('✓ nunca más heridos que camas libres del atacante');
assert.ok(juez('m', X, X, hd, { a: 40, v: 30, fa: 8, fv: 8, c: 60, he: 0.5 }).informe.fhA === 0.6); console.log('✓ el set suma, con tope del 60 %');
var s = M.simularV2({ espadachin: 1e6 }, { miliciano: 1000 }, { igual: true, fijas: { a: 1, v: 1000 }, azar: M.azarDe('w') }); assert.ok(s.gano); console.log('✓ la muralla cae antes y el daño que sobra llega a las tropas');
