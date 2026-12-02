// Brother Kingdom · SERVIDOR DE PRUEBA LOCAL para la Fortaleza v2 (no se publica). Usa el MISMO código del servidor
// (heroes/servidor.js y el juez) con la base de datos de mentira en memoria. Lo usa pruebas/heroes-v2-visual.py.
// POST /heroesV2 {data}  → como la Cloud Function · POST /reloj {mas: ms} → adelanta el reloj · POST /batalla {id} → resuelve un ataque
'use strict';
var http = require('http'), BaseFalsa = require('./servidor-combate-v2.js').BaseFalsa, H2 = require('../nube/functions/heroes/servidor.js'), Juez = require('../nube/functions/combate/resolver.js');
var mas = 0, DUENO = 'maikelr@jugador.tinykingdom.app';
var db = BaseFalsa({ config: { heroes: { lanzados: ['sol', 'roble', 'brisa', 'pluma'] }, heroes2: { activo: false }, socios: { uids: [], duenos: [] } }, jugadores: { A: { partida: '{}' } }, ataques: {}, aldeas: { B: { defensa: 1e6, espia: { tropas: { espadachin: 40000, arquero: 15000 } } } }, heroes2: {} });
function ahora() { return Date.now() + mas; }
http.createServer(function (req, res) {
  var b = ''; req.on('data', function (c) { b += c; }); req.on('end', function () {
    var j = {}; try { j = JSON.parse(b || '{}'); } catch (e) {}
    function enviar(code, o) { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); }
    if (req.url === '/reloj') { mas += +j.mas || 0; return enviar(200, { mas: mas }); }
    if (req.url === '/batalla') { return Juez.resolverEnTransaccion(db, String(j.id), ahora() + 3600000, null).then(function () { enviar(200, db.datos.ataques[j.id]); }, function (e) { enviar(500, { error: e.message }); }); }
    var d = j.data || {};
    if (d.accion === 'marchar' && d.ataque && !db.datos.ataques[d.ataque]) db.datos.ataques[d.ataque] = { atacante: 'A', atacanteNombre: 'Prueba', defensor: 'B', defensorNombre: 'Jugador de prueba', llega: ahora() + 120000, resuelto: false, gano: false, bajas: 0, cobrado: false, visto: false, fecha: ahora(), fuerza: 1, defensa: 1e6, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, tropasA: { espadachin: 40000, arquero: 15000 } };
    H2.accion(db, 'A', DUENO, d, ahora()).then(function (r) { enviar(200, { result: r }); }, function (e) { enviar(200, { error: { status: e.codigo || 'INTERNAL', message: e.message } }); });
  });
}).listen(+process.argv[2] || 8799, function () { console.log('listo'); });
