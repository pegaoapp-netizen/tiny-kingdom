// Genera el informe de batalla REAL (función htmlInformeBatalla del juego) con los datos de la captura 1, para verlo a 390 px.
var fs = require('fs'), vm = require('vm'), path = require('path'), raiz = path.join(__dirname, '..');
var juego = fs.readFileSync(path.join(raiz, 'js/juego.js'), 'utf8');
function sacar(src, firma) { var i = src.indexOf(firma), j = src.indexOf('{', i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(i, k + 1); } } }
var ctx = { Math: Math, Date: Date, JSON: JSON, Object: Object, console: console }; ctx.window = ctx; ctx.navigator = { language: 'es' }; ctx.document = { createElement: function () { return {}; } }; ctx.localStorage = { getItem: function () { return null; } };
vm.createContext(ctx); try { vm.runInContext(fs.readFileSync(path.join(raiz, 'js/datos.js'), 'utf8'), ctx); } catch (e) {}
vm.runInContext('function L(a){return a} function N(k){return ({miliciano:"Miliciano",espadachin:"Espadachín",arquero:"Arquero",caballeria:"Caballería",guardian:"Guardián",ariete:"Ariete"})[k]||k} function formatoNumero(n){return Math.round(n).toLocaleString("es-ES")} function escaparHTML(s){return String(s)} function fotoHTML(){return "🦸"} var HEROE={titan:1}; function NH(){return "Titán"} var estado={}; function piezasDragonDe(){return 0} function etiquetaDragon(){return ""} function textoBotin(){return ""} function fmtTiempo(){return ""}\n' + sacar(juego, 'function htmlInformeBatalla(') + '\nthis.f=htmlInformeBatalla;', ctx);
var def = { miliciano: [51360, 35950], espadachin: [20110, 14077], arquero: [31430, 22001], caballeria: [10300, 7210], guardian: [7043, 4932] }, tD = {}; Object.keys(def).forEach(function (k) { tD[k] = { ini: def[k][0], perdidos: def[k][0] }; });
var html = ctx.f({ gano: true, fecha: Date.now(), lugar: { x: 142, y: 94 }, rondas: 2, liq: 887856,
  atacante: { nombre: 'CristhianT (Tú)', heroe: 'titan', poder: 701066961, lucharon: 403649, muertos: 0, heridos: 0, revivir: 0, sobreviven: 403649, tropas: { ariete: { ini: 403649, perdidos: 0 } } },
  defensor: { nombre: 'Guardiadelreino', poder: 10651514000000, lucharon: 120243, sobreviven: 0, muertos: 120243, heridos: null, revivir: null, tropas: tD }, mejoras: { at: { ataque: 1.53, vida: 0.93, vel: 0, carga: 1.5, limite: 0 } } });
fs.writeFileSync('/tmp/prueba/informe.html', html);
