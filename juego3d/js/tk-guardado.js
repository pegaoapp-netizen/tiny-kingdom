/* Brother Kingdom · PARTIDAS GRANDES EN LA NUBE (v14.53). Un jugador con más de 10.000 piezas de armadura no guardaba en la nube: la partida pasaba del
 * límite (900.000 letras) y el servidor la rechazaba entera. Aquí las piezas sueltas se guardan juntas y cortas (eqPack): ocupan unas 6 veces menos.
 * - Solo se hace con partidas grandes: las demás se guardan igual que siempre.
 * - No se borra ninguna pieza. Las que llevan puestas, las forjadas (las primeras 300) y las que tengan algún dato raro van enteras en eqItems.
 * - Una app vieja que abra esta partida no entiende eqPack, pero lo conserva tal cual (empezarPartida copia lo que no conoce): no se pierde nada. */
var TkGuardado = (function () {
  'use strict';
  var DESDE = 300000, MIN_PIEZAS = 500, ENTERAS = 300, CAMPOS = { i: 1, t: 1, r: 1, n: 1, h: 1, s: 1, temp: 1 };
  function simple(p) { if (!p || p.h || typeof p.i !== 'string' || !p.i || p.i.indexOf(',') >= 0) return false; for (var k in p) if (!CAMPOS[k]) return false; return true; }
  /* devuelve una copia para la nube con las piezas juntas, o la misma partida si no hace falta */
  function empacar(e, largo) {
    var l = e && e.eqItems; if (!(largo >= DESDE) || !Array.isArray(l) || l.length < MIN_PIEZAS) return e;
    var enteras = [], g = {}, orden = [], ya = 0;
    l.forEach(function (p) {
      if (!simple(p) || ((p.n || 1) > 1 && ya < ENTERAS)) { if (simple(p)) ya++; enteras.push(p); return; }
      var d = {}; ['t', 'r', 'n', 's', 'temp', 'h'].forEach(function (k) { if (p[k] !== undefined) d[k] = p[k]; });
      var c = JSON.stringify(d); if (!g[c]) { g[c] = { d: d, ids: [] }; orden.push(c); } g[c].ids.push(p.i);
    });
    var o = {}; for (var k in e) o[k] = e[k];
    o.eqItems = enteras; o.eqPack = { v: 1, n: l.length - enteras.length, g: orden.map(function (c) { return [g[c].d, g[c].ids.join(',')]; }) };
    return o;
  }
  /* al abrir: cada pieza vuelve a su sitio (nunca repetida) */
  function desempacar(e) {
    var q = e && e.eqPack; if (!q || !Array.isArray(q.g)) return e;
    var l = Array.isArray(e.eqItems) ? e.eqItems : (e.eqItems = []), ya = {}; l.forEach(function (p) { if (p) ya[p.i] = 1; });
    q.g.forEach(function (x) { String(x[1] || '').split(',').forEach(function (i) { if (!i || ya[i]) return; ya[i] = 1; var p = { i: i }; for (var k in x[0]) p[k] = x[0][k]; l.push(p); }); });
    delete e.eqPack; return e;
  }
  return { empacar: empacar, desempacar: desempacar };
})();
if (typeof window !== 'undefined') window.TkGuardado = TkGuardado;
if (typeof module !== 'undefined') module.exports = TkGuardado;
