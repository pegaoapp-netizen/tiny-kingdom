// Brother Kingdom · PRUEBA DE CARGA del juez de batallas (rama combate-v2). No se publica (carpeta pruebas/).
// No toca Firebase: usa la base de mentira de servidor-combate-v2.js con una espera por lectura que imita a Firestore.
// Para 100, 1.000, 10.000 y 50.000 jugadores simulados separa:
//   - conectados (20 %): solo cuentan para el informe; el juez no trabaja por estar conectado
//   - batallas que llegan en el mismo minuto: normal (2 % de los jugadores) y pico de guerra (10 %), más 200 contra una misma ciudad
// y compara el reloj de main (uno detrás de otro, limit 500 sin orden) con el nuevo (por ciudad y en paralelo).
// Uso: node pruebas/carga-combate.js [--lat 8] [--json archivo]
'use strict';
var fs = require('fs'), Juez = require('../nube/functions/combate/resolver.js'), BaseFalsa = require('./servidor-combate-v2.js').BaseFalsa;
var arg = function (n, d) { var i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
var LAT = +arg('--lat', 8), AHORA = 1764360000000, MEZCLAS = [{ espadachin: 1, arquero: 1 }, { caballeria: 1, guardian: 1 }, { miliciano: 2, ballestero: 1 }, { ariete: 0.1, espadachin: 1, arquero_largo: 0.5 }];
function rnd(s) { var h = 2166136261; return function () { h = Math.imul(h ^ (s++), 16777619) >>> 0; return (h % 100000) / 100000; }; }
function montar(jugadores, batallas, enUnaCiudad, r) {
  var aldeas = {}, ataques = {};
  for (var j = 0; j < jugadores; j++) { var m = MEZCLAS[j % 4], t = {}; Object.keys(m).forEach(function (k) { t[k] = Math.round(m[k] * (1e3 + r() * 1e5)); }); aldeas['u' + j] = { defensa: 1e6, muralla: j % 20, espia: { tropas: t, muralla: j % 20, fd: j % 3 ? { a: 1e5, v: 1e6, t: 10, m: 1, p: 100 } : null } }; }
  for (var b = 0; b < batallas; b++) { var a = Math.floor(r() * jugadores), d = b < enUnaCiudad ? 0 : Math.floor(r() * jugadores); if (d === a) d = (a + 1) % jugadores; var m2 = MEZCLAS[b % 4], tA = {}; Object.keys(m2).forEach(function (k) { tA[k] = Math.round(m2[k] * (1e3 + r() * 1e5)); });
    ataques['atq' + String(Math.floor(r() * 1e9)).padStart(9, '0') + b] = { atacante: 'u' + a, defensor: 'u' + d, fuerza: 1, defensa: 1, botin: { oro: 1000, comida: 1000, madera: 1000, piedra: 1000 }, llega: AHORA - Math.floor(r() * 60000), resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, tropasA: tA, formA: 'equilibrada' }; }
  /* marchas que siguen en camino (no deben estorbar) */
  for (var f = 0; f < Math.min(3000, batallas * 2); f++) ataques['zzz' + f] = { atacante: 'u1', defensor: 'u2', llega: AHORA + 600000, resuelto: false, tropasA: { espadachin: 10 }, botin: {} };
  return { aldeas: aldeas, ataques: ataques };
}
/* el reloj tal como está en main: uno detrás de otro, limit 500 y sin orden (Firestore devuelve por id) */
async function relojViejo(db, ahora) {
  var q = await db.collection('ataques').where('resuelto', '==', false).orderBy('__id').limit(500).get(), n = 0;
  for (var i = 0; i < q.docs.length; i++) { var d = q.docs[i]; if ((+d.data().llega || 0) > ahora) continue; var r = await Juez.resolverEnTransaccion(db, d.id, ahora, null); if (r.estado === 'resuelto') n++; }
  return n;
}
async function caso(jugadores, batallas, enUnaCiudad, modo) {
  var r = rnd(jugadores + batallas), datos = montar(jugadores, batallas, enUnaCiudad, r);
  Object.keys(datos.ataques).forEach(function (id) { datos.ataques[id].__id = id < 'zzz' ? 1 : 0; }); /* imita el orden por id: aquí las de «zzz…» (en camino) salen primero, como pasa con ids al azar en el peor caso */
  var db = BaseFalsa(datos, { latencia: LAT, paralelo: true }), m0 = process.memoryUsage().heapUsed, c0 = process.cpuUsage(), t0 = Date.now(), resueltos = 0, minutos = 0;
  if (modo === 'viejo') { var tope = Date.now() + 60000; while (Date.now() < tope && minutos < 1) { resueltos += await relojViejo(db, AHORA); minutos++; } }
  else { var x = await Juez.resolverPendientes(db, AHORA, { paralelo: 16 }); resueltos = x.resueltos; }
  var ms = Date.now() - t0, cpu = process.cpuUsage(c0), mem = (process.memoryUsage().heapUsed - m0) / 1048576;
  var quedan = Object.keys(datos.ataques).filter(function (id) { var a = datos.ataques[id]; return !a.resuelto && a.llega <= AHORA; }).length;
  return { jugadores: jugadores, conectados: Math.round(jugadores * 0.2), batallas: batallas, contraUnaCiudad: enUnaCiudad, modo: modo, resueltasEn1Pasada: resueltos, quedanSinResolver: quedan, msReloj: ms, msCPU: Math.round((cpu.user + cpu.system) / 1000), msPorBatalla: resueltos ? Math.round(ms / resueltos * 10) / 10 : null, cabeEnElMinuto: ms < 60000, memMB: Math.round(mem * 10) / 10 };
}
(async function () {
  var filas = [];
  for (var J of [100, 1000, 10000, 50000]) {
    var normal = Math.max(2, Math.round(J * 0.02)), pico = Math.max(10, Math.round(J * 0.1));
    for (var B of [normal, pico]) for (var modo of ['viejo', 'nuevo']) {
      if (modo === 'viejo' && B > 1000) { filas.push({ jugadores: J, batallas: B, modo: 'viejo', nota: 'no se mide: con 500 por pasada y sin orden, más de la mitad se quedan esperando por definición' }); continue; }
      var f = await caso(J, B, Math.min(200, Math.round(B / 5)), modo); filas.push(f); console.log(JSON.stringify(f));
    }
  }
  var out = arg('--json', null); if (out) fs.writeFileSync(out, JSON.stringify({ latenciaMsPorLectura: LAT, filas: filas }, null, 1));
})();
