// Brother Kingdom · genera nube/functions/seguridad/tablas.json (costes y tiempos de obras, castillo, muralla e investigación)
// a partir de js/datos.js, para que el servidor compruebe las obras con las MISMAS tablas que el juego.
// Uso: node juego3d/pruebas/tablas-seguridad.js        (escribe el archivo)
//      node juego3d/pruebas/tablas-seguridad.js --ver  (solo comprueba que está al día; sale con 1 si no)
'use strict';
var vm = require('vm'), fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..'), DESTINO = path.join(RAIZ, 'nube/functions/seguridad/tablas.json');
function generar() {
  var c = { navigator: { language: 'es' }, document: {}, localStorage: { getItem: function () { return null; } }, location: { search: '' } }; c.window = c; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'js/datos.js'), 'utf8') + ';this.X={EDIFICIOS:EDIFICIOS,MURALLA:MURALLA,MEJORA_CASTILLO:MEJORA_CASTILLO,RITMO_OBRAS:RITMO_OBRAS,TIEMPO_INV:TIEMPO_INV,costoInvestigacion:costoInvestigacion};', c);
  var X = c.X, o = { ed: {}, cas: null, mur: null, inv: { tiempo: X.TIEMPO_INV.slice(), costo: [] }, poder: {} };
  /* poder de cada tropa: la tabla PODER_TIER de js/juego.js y, para las demás, vida × 2 + daño × 25 (como poderUnidad) */
  var jj = fs.readFileSync(path.join(RAIZ, 'js/juego.js'), 'utf8'), m = jj.match(/var PODER_TIER = (\{[\s\S]*?\});/);
  var PT = m ? vm.runInNewContext('(' + m[1] + ')') : {}, TR = vm.runInContext('typeof TROPAS !== "undefined" ? TROPAS : {}', c);
  Object.keys(TR).forEach(function (k) { var d = TR[k]; if (d && d.vida != null) o.poder[k] = Math.round(d.vida * 2 + (d.dano || 0) * 25); });
  Object.keys(PT).forEach(function (k) { o.poder[k] = PT[k]; });
  /* entrenamiento: segundos por tropa, horas máximas de una orden (según sus estrellas) y la rapidez más alta posible del cuartel */
  var horas = +(jj.match(/var LOTE_MAX_HORAS = ([0-9.]+)/) || [0, 24])[1], porPoder = JSON.parse((jj.match(/var LOTE_HORAS_PODER = (\[\[.*?\]\]);/) || [0, '[[0,24]]'])[1]), /* v14.49: por poder */
    poderT = vm.runInNewContext('(' + jj.match(/var PODER_TIER = (\{[^}]*\})/)[1] + ')'), maxEnt = 0;
  vm.runInContext('typeof INVESTIGACION !== "undefined" ? INVESTIGACION : {}', c) && Object.values(vm.runInContext('INVESTIGACION', c)).forEach(function (l) { l.forEach(function (x) { if (x.id === 'entreno') maxEnt = x.max * x.cada; }); });
  o.ent = { rap: Math.max.apply(null, X.EDIFICIOS.cuartel.rapidez) * (1 + maxEnt), t: {} };
  Object.keys(TR).forEach(function (k) { if (TR[k] && TR[k].tiempo) o.ent.t[k] = [TR[k].tiempo, (porPoder.filter(function (x) { return (poderT[k] || 0) >= x[0]; })[0] || [0, horas])[1]]; });
  function t(d) { return { costo: (d.costo || []).slice(), madera: (d.madera || []).slice(), piedra: (d.piedra || []).slice(), tiempo: (d.tiempo || []).slice() }; }
  Object.keys(X.EDIFICIOS).forEach(function (k) { o.ed[k] = t(X.EDIFICIOS[k]); });
  o.cas = t(X.MEJORA_CASTILLO); o.mur = t(X.MURALLA);
  o.ritmo = { clave: X.RITMO_OBRAS.clave, desde: X.RITMO_OBRAS.desde, hasta: X.RITMO_OBRAS.hasta, tiempo: X.RITMO_OBRAS.tiempo, porNivel: X.RITMO_OBRAS.porNivel || {}, todos: !!X.RITMO_OBRAS.todos }; /* v13.54: obras 8–15 más rápidas si el servidor lo tiene encendido */
  for (var L = 1; L <= 60; L++) { var r = X.costoInvestigacion(L) || {}; o.inv.costo.push({ oro: r.oro || 0, comida: r.comida || 0, madera: r.madera || 0, piedra: r.piedra || 0, hierro: r.hierro || 0 }); }
  return JSON.stringify(o);
}
var txt = generar();
if (process.argv.indexOf('--ver') >= 0) { var ya = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : ''; if (ya !== txt) { console.log('✗ tablas.json no coincide con js/datos.js: corre node juego3d/pruebas/tablas-seguridad.js'); process.exit(1); } console.log('✓ tablas de seguridad al día'); }
else { fs.writeFileSync(DESTINO, txt); console.log('tablas.json escrito (' + txt.length + ' bytes)'); }
