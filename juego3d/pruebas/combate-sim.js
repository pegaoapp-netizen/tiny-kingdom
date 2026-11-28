// Brother Kingdom · Simulador del motor de combate (auditoría nov 2026). No se publica (carpeta pruebas/).
// Saca del juego las funciones reales de combate y las ejecuta en Node con distintos ejércitos.
// Uso: node pruebas/combate-sim.js
var fs = require('fs'), vm = require('vm'), path = require('path');
var raiz = path.join(__dirname, '..');
var juego = fs.readFileSync(path.join(raiz, 'js/juego.js'), 'utf8'), datos = fs.readFileSync(path.join(raiz, 'js/datos.js'), 'utf8');
function sacar(src, firma) { var i = src.indexOf(firma); if (i < 0) throw new Error('no está: ' + firma); var j = src.indexOf('{', i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(i, k + 1); } } }
function linea(src, ini) { var i = src.indexOf(ini); if (i < 0) throw new Error('no está: ' + ini); return src.slice(i, src.indexOf('\n', i)); }
var ctx = { Math: Math, console: console, JSON: JSON, Object: Object };
ctx.window = ctx; ctx.navigator = { language: 'es' }; ctx.document = { createElement: function () { return {}; } }; ctx.localStorage = { getItem: function () { return null; } };
vm.createContext(ctx);
try { vm.runInContext(datos, ctx); } catch (e) { /* datos.js puede tocar cosas del navegador al final; lo que importa ya está */ }
var codigo = [linea(juego, 'var ultimaBatalla = null, FACTOR_DANO_KOC'), linea(juego, 'var ASEDIO_KOC ='), linea(juego, 'var CLASE_KOC ='), linea(juego, 'var GANA_A ='), sacar(juego, 'function multContra('), linea(juego, 'var CAPA_KOC ='), sacar(juego, 'function simularRondas(')].join('\n');
// si existen las funciones nuevas de la auditoría, también se prueban
['function puntosLiqTropa(', 'function liqDeBajas(', 'function azarDe('].forEach(function (f) { if (juego.indexOf(f) >= 0) codigo += '\n' + sacar(juego, f); });
codigo += '\nthis.simularRondas = simularRondas; this.multContra = multContra;' + (juego.indexOf('function liqDeBajas(') >= 0 ? ' this.liqDeBajas = liqDeBajas; this.puntosLiqTropa = puntosLiqTropa;' : '') + (juego.indexOf('function azarDe(') >= 0 ? ' this.azarDe = azarDe;' : '');
vm.runInContext(codigo, ctx);
module.exports = ctx;
if (require.main !== module) return;

var S = ctx.simularRondas, K = ctx.COMBATE_KOC, T = ctx.TROPAS;
function suma(l) { var t = 0; for (var k in l) if (k !== 'defensas') t += l[k].ini; return t; }
function perd(l) { var t = 0; for (var k in l) if (k !== 'defensas') t += l[k].perdidos; return t; }
function correr(nom, atk, def, op, veces) {
  veces = veces || 40; var g = 0, pa = 0, pd = 0, r = 0;
  for (var i = 0; i < veces; i++) { var s = S(JSON.parse(JSON.stringify(atk)), JSON.parse(JSON.stringify(def)), op || {}); if (s.gano) g++; pa += s.perdA; pd += s.perdD; r += s.rondas; }
  var fila = { prueba: nom, ganaAtacante: Math.round(100 * g / veces) + ' %', bajasAtac: Math.round(100 * pa / veces) + ' %', bajasDef: Math.round(100 * pd / veces) + ' %', rondas: (r / veces).toFixed(1) };
  console.log(JSON.stringify(fila)); return fila;
}
var heroeFuerte = { atk: 300, vida: 150, foeAtk: 0, foeVida: 0, combate: 300 };
console.log('--- 1) Ejércitos iguales, distintos, con y sin héroe ---');
correr('100k espadachín vs 100k espadachín', { espadachin: 1e5 }, { espadachin: 1e5 });
correr('100k arquero vs 100k espadachín', { arquero: 1e5 }, { espadachin: 1e5 });
correr('200k espadachín vs 100k (superior x2)', { espadachin: 2e5 }, { espadachin: 1e5 });
correr('50k espadachín vs 100k (inferior x0,5)', { espadachin: 5e4 }, { espadachin: 1e5 });
correr('mixto vs mixto igual', { miliciano: 3e4, espadachin: 3e4, arquero: 3e4, caballeria: 1e4 }, { miliciano: 3e4, espadachin: 3e4, arquero: 3e4, caballeria: 1e4 });
correr('igual, atacante con héroe fuerte', { espadachin: 1e5 }, { espadachin: 1e5 }, { multA: heroeFuerte });
correr('50k + héroe fuerte vs 100k sin héroe', { espadachin: 5e4 }, { espadachin: 1e5 }, { multA: heroeFuerte });
correr('10k + héroe fuerte vs 100k sin héroe', { espadachin: 1e4 }, { espadachin: 1e5 }, { multA: heroeFuerte });
console.log('--- 2) Arietes contra cada clase (mismo ORO gastado: 1,5 M) ---');
var oro = 1.5e6;
['miliciano', 'espadachin', 'guardian', 'arquero', 'ballestero', 'caballeria', 'caballeria_pesada', 'jinete', 'catapulta'].forEach(function (k) {
  var a = {}, d = {}; a.ariete = Math.round(oro / T.ariete.costo); d[k] = Math.round(oro / T[k].costo);
  correr('ariete ' + a.ariete + ' vs ' + k + ' ' + d[k], a, d, {}, 20);
});
console.log('--- 3) Arietes contra cada clase (mismo NÚMERO de tropas: 10.000) ---');
['miliciano', 'espadachin', 'guardian', 'arquero', 'caballeria', 'caballeria_pesada', 'catapulta'].forEach(function (k) { var d = {}; d[k] = 1e4; correr('ariete 10000 vs ' + k + ' 10000', { ariete: 1e4 }, d, {}, 20); });
console.log('--- 3b) Arietes contra cada clase (misma POBLACIÓN: 80.000) ---');
['miliciano', 'espadachin', 'guardian', 'arquero', 'ballestero', 'caballeria', 'caballeria_pesada', 'jinete', 'catapulta'].forEach(function (k) { var d = {}; d[k] = Math.round(8e4 / ctx.POB_TROPA[k]); correr('ariete 10000 vs ' + k + ' ' + d[k], { ariete: 1e4 }, d, {}, 20); });
console.log('--- 3c) Cada clase contra el resto con la misma población (¿alguna gana a todas?) ---');
var cl = ['miliciano', 'espadachin', 'guardian', 'arquero', 'ballestero', 'caballeria', 'caballeria_pesada', 'ariete', 'catapulta'], tabla = {};
cl.forEach(function (a) { var gana = 0; cl.forEach(function (d) { if (a === d) return; var x = {}, y = {}; x[a] = Math.round(8e4 / ctx.POB_TROPA[a]); y[d] = Math.round(8e4 / ctx.POB_TROPA[d]); var g = 0; for (var i = 0; i < 6; i++) if (S(x, y, {}).gano) g++; if (g >= 3) gana++; }); tabla[a] = gana + ' de ' + (cl.length - 1); });
console.log(JSON.stringify({ prueba: 'atacando, a cuántas clases gana con la misma población', tabla: tabla }));
console.log('--- 4) Caso de la captura 1: 403.649 arietes + héroe vs 120.243 mixtos ---');
var defC = { miliciano: 51360, espadachin: 20110, arquero: 31430, caballeria: 10300, guardian: 7043 };
correr('captura 1, con héroe (lo que simula el atacante)', { ariete: 403649 }, defC, { multA: { atk: 153, vida: 93, foeAtk: 0, foeVida: 0, combate: 200 }, escalaA: 4 });
correr('captura 1, sin héroe y sin escala (lo que simula el defensor)', { ariete: 403649 }, defC, {});
correr('captura 1 con torres fuertes (defensor)', { ariete: 403649 }, defC, { fijas: { a: 5e9, v: 5e9 } });
console.log('--- 5) Captura 2: 310.500 arietes vs 1.107 ---');
correr('captura 2', { ariete: 310500 }, { miliciano: 473, espadachin: 185, arquero: 289, caballeria: 95, guardian: 65 }, {});
console.log('--- 6) ¿Da lo mismo dos veces? (las dos partes deben llegar al mismo resultado) ---');
var dif = 0; for (var i = 0; i < 200; i++) { var a = S({ espadachin: 1e5 }, { espadachin: 1e5 }, {}), b = S({ espadachin: 1e5 }, { espadachin: 1e5 }, {}); if (a.gano !== b.gano || a.atk.espadachin.perdidos !== b.atk.espadachin.perdidos) dif++; }
console.log(JSON.stringify({ prueba: 'misma batalla simulada 2 veces sin semilla', resultadosDistintos: dif + ' de 200' }));
if (ctx.azarDe) { var dif2 = 0; for (var j = 0; j < 200; j++) { var sem = 'atq' + j, a2 = S({ espadachin: 1e5 }, { espadachin: 1e5 }, { azar: ctx.azarDe(sem) }), b2 = S({ espadachin: 1e5 }, { espadachin: 1e5 }, { azar: ctx.azarDe(sem) }); if (a2.gano !== b2.gano || a2.atk.espadachin.perdidos !== b2.atk.espadachin.perdidos) dif2++; } console.log(JSON.stringify({ prueba: 'misma batalla con la semilla del ataque', resultadosDistintos: dif2 + ' de 200' })); }
if (ctx.liqDeBajas) {
  console.log('--- 7) Puntos de liquidación nuevos ---');
  var s1 = S({ ariete: 403649 }, defC, {}); console.log(JSON.stringify({ prueba: 'captura 1: matar 120.243', liq: ctx.liqDeBajas(s1.def), antes: 133143931206 }));
  var s2 = S({ ariete: 310500 }, { miliciano: 473, espadachin: 185, arquero: 289, caballeria: 95, guardian: 65 }, {}); console.log(JSON.stringify({ prueba: 'captura 2: matar 1.107', liq: ctx.liqDeBajas(s2.def) }));
  console.log(JSON.stringify({ prueba: 'puntos por tropa', tabla: Object.keys(K).reduce(function (o, k) { o[k] = ctx.puntosLiqTropa(k); return o; }, {}) }));
}
