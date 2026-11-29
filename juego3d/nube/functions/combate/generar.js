// Brother Kingdom · genera combate/motor.js para el servidor A PARTIR del código del juego (js/juego.js y js/datos.js).
// Así el servidor y el móvil usan exactamente las mismas reglas: nunca hay dos versiones distintas.
// Uso (desde juego3d):  node nube/functions/combate/generar.js          → escribe motor.js
//                       node nube/functions/combate/generar.js --comprobar → falla si motor.js no está al día
var fs = require('fs'), path = require('path');
var raiz = path.join(__dirname, '..', '..', '..');
var juego = fs.readFileSync(path.join(raiz, 'js/juego.js'), 'utf8'), datos = fs.readFileSync(path.join(raiz, 'js/datos.js'), 'utf8');
function bloque(src, firma) { var i = src.indexOf(firma); if (i < 0) throw new Error('No encuentro en el juego: ' + firma); var j = src.indexOf('{', i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) { var fin = src[k + 1] === ';' ? k + 2 : k + 1; return src.slice(i, fin); } } } }
function linea(src, ini) { var i = src.indexOf(ini); if (i < 0) throw new Error('No encuentro en el juego: ' + ini); return src.slice(i, src.indexOf('\n', i)); }
var partes = [
  '// ARCHIVO GENERADO por combate/generar.js desde js/juego.js y js/datos.js. NO LO EDITES A MANO: cambia el juego y vuelve a generarlo.',
  "'use strict';",
  bloque(datos, 'var COMBATE_KOC = {'),
  bloque(datos, 'var TROPAS = {'),
  linea(juego, 'var ultimaBatalla = null, FACTOR_DANO_KOC'),
  linea(juego, 'var ASEDIO_KOC ='), linea(juego, 'var PERD_OFF ='), linea(juego, 'var CLASE_KOC ='), linea(juego, 'var GANA_A ='),
  bloque(juego, 'function multContra('), linea(juego, 'var CAPA_KOC ='),
  bloque(juego, 'function azarDe('), bloque(juego, 'function puntosLiqTropa('), bloque(juego, 'function liqDeBajas('),
  bloque(juego, 'function simularRondas('), bloque(juego, 'function ejercitoDePoder('), bloque(juego, 'function multDeDatos('),
  '// en el servidor no hay bonos de armadura del jugador: el valor de una tropa es el base (vida × 0,5 + daño × 5)',
  'function valorUnidadTipo(k) { var t = TROPAS[k]; return t ? t.vida * 0.5 + t.dano * 5 : 1; }',
  '// v2 (rama combate-v2): el motor nuevo, copiado tal cual de js/tk-combate2.js',
  fs.readFileSync(path.join(raiz, 'js/tk-combate2.js'), 'utf8').trim(),
  'module.exports = { TkCombate2: TkCombate2, simularV2: TkCombate2.simular, COMBATE_KOC: COMBATE_KOC, TROPAS: TROPAS, simularRondas: simularRondas, azarDe: azarDe, liqDeBajas: liqDeBajas, puntosLiqTropa: puntosLiqTropa, ejercitoDePoder: ejercitoDePoder, multDeDatos: multDeDatos, valorUnidadTipo: valorUnidadTipo, PERD_OFF: PERD_OFF };'
];
var salida = partes.join('\n\n') + '\n', destino = path.join(__dirname, 'motor.js');
if (process.argv.indexOf('--comprobar') >= 0) {
  var hay = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
  if (hay !== salida) { console.error('✗ nube/functions/combate/motor.js no está al día con el juego: corre  node nube/functions/combate/generar.js'); process.exit(1); }
  console.log('✓ motor del servidor al día con el juego'); return;
}
fs.writeFileSync(destino, salida); console.log('✓ motor.js generado (' + salida.length + ' bytes)');
