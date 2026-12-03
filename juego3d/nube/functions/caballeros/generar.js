// Brother Kingdom · genera caballeros/calculo.js para el servidor A PARTIR del código del juego (js/juego.js y js/datos.js).
// Así el juez calcula los bonos de los caballeros (nivel, nivel estelar, fuerza de salida, piezas, juegos, Set Dragón, Rey Noel, Nieve Eterna) con
// exactamente la misma cuenta que el teléfono, pero con los datos del registro del servidor (caballeros2/{uid}).
// Uso (desde juego3d):  node nube/functions/caballeros/generar.js            → escribe calculo.js
//                       node nube/functions/caballeros/generar.js --comprobar → falla si calculo.js no está al día
var fs = require('fs'), path = require('path');
var raiz = path.join(__dirname, '..', '..', '..');
var juego = fs.readFileSync(path.join(raiz, 'js/juego.js'), 'utf8'), datos = fs.readFileSync(path.join(raiz, 'js/datos.js'), 'utf8');
function cierre(src, i, abre, cierra) { var j = src.indexOf(abre, i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === abre) n++; else if (src[k] === cierra) { n--; if (!n) { var fin = src[k + 1] === ';' ? k + 2 : k + 1; return src.slice(i, fin); } } } throw new Error('sin cierre'); }
function bloque(src, firma, abre) { var i = src.indexOf(firma); if (i < 0) throw new Error('No encuentro en el juego: ' + firma); return cierre(src, i, abre || '{', abre === '[' ? ']' : '}'); }
function linea(src, ini) { var i = src.indexOf(ini); if (i < 0) throw new Error('No encuentro en el juego: ' + ini); return src.slice(i, src.indexOf('\n', i)); }
var cuerpo = [
  bloque(datos, 'var HEROES = [', '['), linea(datos, 'var HEROE = {}; HEROES.forEach'), linea(datos, 'var EQ_KOC = {'), bloque(datos, 'var PROG_EQ = {'), linea(datos, 'var ESTELAR_MAX ='),
  linea(juego, '  var SET_ROL = {'), linea(juego, '  var BONO_ROL = {'), linea(juego, '  function rolSet(set)'), bloque(juego, '  var SET_DRAGON = {'), bloque(juego, '  var SET_NOEL = {'), bloque(juego, '  var SET_NIEVE = {'), linea(juego, '  var SETS_TEMP = {'), linea(juego, '  function setTemp(s)'),
  bloque(juego, '  function piezas() {'), bloque(juego, '  function esCab(id) {'), bloque(juego, '  function cab(id) {'), bloque(juego, '  function multCab(c) {'), bloque(juego, '  function multCabId(id) {'),
  bloque(juego, '  function setDe(id) {'), bloque(juego, '  function liderOk(id) {'), bloque(juego, '  function nivelHeroe(id) {'), bloque(juego, '  function piezasDe(id) {'), bloque(juego, '  function factorProgPieza(p) {'),
  bloque(juego, '  function multiplicadoresHeroe(id, modo) {'), bloque(juego, '  function sumarComandantes(m, lista, modo) {')
].join('\n');
var salida = '// ARCHIVO GENERADO por caballeros/generar.js desde js/juego.js y js/datos.js. NO LO EDITES A MANO: cambia el juego y vuelve a generarlo.\n' +
  "'use strict';\n/* crear(estado): estado = { caballeros: [...], heroes: { id: { nivel } }, eqItems: [...] } sacado del registro del servidor */\n" +
  'function crear(estado) {\n' + cuerpo + '\n  return { multiplicadoresHeroe: multiplicadoresHeroe, sumarComandantes: sumarComandantes, liderOk: liderOk, esCab: esCab, HEROE: HEROE, ESTELAR_MAX: ESTELAR_MAX };\n}\nmodule.exports = { crear: crear };\n';
var destino = path.join(__dirname, 'calculo.js');
if (process.argv.indexOf('--comprobar') >= 0) { var hay = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : ''; if (hay !== salida) { console.error('✗ nube/functions/caballeros/calculo.js no está al día: corre  node nube/functions/caballeros/generar.js'); process.exit(1); } console.log('✓ cálculo de caballeros del servidor al día con el juego'); return; }
fs.writeFileSync(destino, salida); console.log('✓ calculo.js generado (' + salida.length + ' bytes)');
