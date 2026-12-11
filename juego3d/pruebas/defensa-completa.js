// Brother Kingdom · Pruebas de «todas las tropas de la ciudad defienden» (v10.37). No se publica (carpeta pruebas/).
// 1) La ficha que escribe el teléfono (datosDefensaServidor, sacada del juego real) separa bien las que están fuera.
// 2) El juez del servidor pelea con todas las de la ciudad, explica las que no, y descuenta las bajas sin duplicar ni perder tropas.
// Uso: node pruebas/defensa-completa.js
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
var Juez = require('../nube/functions/combate/resolver.js'), BaseFalsa = require('./servidor-combate-v2.js').BaseFalsa;
var juego = fs.readFileSync(path.join(__dirname, '..', 'js/juego.js'), 'utf8');
function sacar(src, firma) { var i = src.indexOf(firma); if (i < 0) throw new Error('no está: ' + firma); var j = src.indexOf('{', i), n = 0; for (var k = j; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(i, k + 1); } } }
function igual(a, b, m) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); }
function suma(m) { var t = 0; for (var k in (m || {})) t += m[k]; return t; }
var ok = 0, mal = 0; function prueba(nom, fn) { return Promise.resolve().then(fn).then(function () { ok++; console.log('✓ ' + nom); }, function (e) { mal++; console.log('✗ ' + nom + ' → ' + (e && e.message)); }); }
var AHORA = 1764360000000;
function ataque(extra) { return Object.assign({ atacante: 'A', defensor: 'D', fuerza: 1, defensa: 1, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, llega: AHORA - 1000, resuelto: false, tropasA: { espadachin: 2000 } }, extra); }
(async function () {
  await prueba('teléfono: la ficha cuenta TODAS las tropas propias y aparta las que están fuera con su motivo', function () {
    var ctx = { Math: Math, Date: Date };
    vm.createContext(ctx);
    vm.runInContext([
      'var TROPAS = { heroe: {}, espadachin: {}, arquero: {}, ariete: {}, tirador_elite: {} };',
      'var estado = { tropasDefienden: true, marchaTropas: { m1: { tropas: { espadachin: 300 } } }, regresos: [{ tropas: { arquero: 40 }, llega: Date.now() + 9e5 }, { tropas: { arquero: 999 }, llega: Date.now() - 1 }], heridos: { espadachin: 70 }, casillas: { a: { g: { tropas: { ariete: 5 } } } } };',
      'var reservaT = { espadachin: 900, arquero: 200, ariete: 20, tirador_elite: 3e9 }, marchasPVE = [{ sel: { arquero: 10 } }];',
      'var tropas = [{ tipo: "espadachin" }, { tipo: "espadachin" }, { tipo: "espadachin", refuerzo: true }, { tipo: "arquero", invocada: true }, { tipo: "heroe" }];',
      'function cuentaTipo(k) { return tropas.filter(function (u) { return u.tipo === k && !u.invocada && !u.refuerzo && !u.heroeId; }).length + (reservaT[k] || 0); }',
      'function marchasActivas() { return [{ id: "m1" }]; } function villaActiva() { return 0; } function misVillas() { return { lista: [{}] }; }',
      sacar(juego, 'function guarniciones('), sacar(juego, 'function datosDefensaServidor('), 'this.d = datosDefensaServidor();'].join('\n'), ctx);
    var d = JSON.parse(JSON.stringify(ctx.d));
    igual(d.disp, { espadachin: 902, arquero: 200, ariete: 20, tirador_elite: 3e9 }, 'disponibles: las que se ven + reserva, sin refuerzos ni invocadas');
    igual(d.fuera.marcha, { espadachin: 300 }); igual(d.fuera.guarnicion, { ariete: 5 }); igual(d.fuera.regreso, { arquero: 40 }, 'solo las que siguen volviendo'); igual(d.fuera.pve, { arquero: 10 });
    igual(d.her, { espadachin: 70 }); igual(d.ref, { espadachin: 1 }); igual(d.inv, { arquero: 1 }); assert.strictEqual(d.off, false);
  });
  await prueba('servidor: una cuenta con la ficha pública OCULTA pelea con todo su ejército (antes: ejército inventado de 5 tipos)', function () {
    var aldea = { defensa: 1e8, actualizado: AHORA - 5000, espia: { oculto: true } };
    var antes = Juez.decidir(ataque({ id: 'o1' }), aldea, null, null, AHORA).res;
    igual(Object.keys(antes.iniD).sort(), ['arquero', 'caballeria', 'espadachin', 'guardian', 'miliciano'], 'sin ficha: los 5 tipos fijos de siempre'); assert.strictEqual(antes.defInfo.fuente, 'estimado');
    var ficha = { t: AHORA - 4000, off: false, disp: { ballestero: 4000, caballeria_pesada: 1500, tirador_elite: 900, ariete: 10 }, fuera: {}, her: {}, ref: {}, inv: {} };
    var r = Juez.decidir(ataque({ id: 'o1' }), aldea, null, ficha, AHORA).res;
    igual(r.iniD, { ballestero: 4000, caballeria_pesada: 1500, tirador_elite: 900, ariete: 10 }, 'pelean todas, de todos los tipos'); assert.strictEqual(r.defInfo.fuente, 'defensas'); assert.strictEqual(r.defInfo.edad, 4000);
  });
  await prueba('servidor: las que están fuera no pelean y salen con su motivo; las de la ciudad pelean todas', function () {
    var ficha = { t: AHORA, off: false, disp: { espadachin: 1000, arquero: 500 }, fuera: { marcha: { espadachin: 300 }, guarnicion: { espadachin: 100 }, regreso: { arquero: 50 }, pve: { espadachin: 50 } }, her: { arquero: 77 }, ref: { guardian: 12 }, inv: {} };
    var r = Juez.decidir(ataque({ id: 'f1' }), { espia: { tropas: { espadachin: 1 } } }, null, ficha, AHORA).res;
    igual(r.iniD, { espadachin: 550, arquero: 450 }); igual(r.defInfo.excl.marcha, { espadachin: 300 }); igual(r.defInfo.excl.heridos, { arquero: 77 }); igual(r.defInfo.excl.refuerzos, { guardian: 12 });
    assert.strictEqual(suma(r.defInfo.disp), suma(r.iniD) + 300 + 100 + 50 + 50, 'disponibles = pelearon + fuera: no se pierde ninguna');
  });
  await prueba('servidor: sin límite oculto: 5.000 millones de un tipo pelean los 5.000 millones (el teléfono antes cortaba en 1.000 millones)', function () {
    var r = Juez.decidir(ataque({ id: 'g1', tropasA: { espadachin: 10 } }), {}, null, { t: AHORA, disp: { guardian: 5e9 }, fuera: {}, her: {}, ref: {}, inv: {} }, AHORA).res; assert.strictEqual(r.iniD.guardian, 5e9);
    assert.ok(/1e12/.test(fs.readFileSync(path.join(__dirname, '..', 'js/cuentas.js'), 'utf8').match(/es\.tropas\[k\] = ent\([^)]*\)/)[0]), 'cuentas.js ya no corta en 1e9');
  });
  await prueba('Defensa en OFF (en la ficha): no pelea nadie y no muere nadie', function () { var r = Juez.decidir(ataque({ id: 's1' }), {}, null, { t: AHORA, off: true, disp: { espadachin: 9000 }, fuera: {}, her: {}, ref: {}, inv: {} }, AHORA).res; assert.strictEqual(r.muertosD, 0); assert.strictEqual(r.defInfo.fuente, 'off'); });
  await prueba('una ficha vieja (juego sin actualizar) no manda: se usa la pública, que es más nueva', function () { var r = Juez.decidir(ataque({ id: 'v1' }), { actualizado: AHORA, espia: { tropas: { arquero: 123 } } }, null, { t: AHORA - 3600000, disp: { guardian: 999 }, fuera: {}, her: {}, ref: {}, inv: {} }, AHORA).res; igual(r.iniD, { arquero: 123 }); assert.strictEqual(r.defInfo.fuente, 'espia'); });
  await prueba('sin duplicar ni perder: dos ataques seguidos, el 2.º pelea contra las que dejó el 1.º y la ficha queda exacta', async function () {
    var db = BaseFalsa({ ataques: { a1: ataque({ atacante: 'A', llega: AHORA - 9000, tropasA: { caballeria: 3000 } }), a2: ataque({ atacante: 'B', llega: AHORA - 1000, tropasA: { caballeria: 3000 } }) },
      aldeas: { D: { actualizado: AHORA - 20000, espia: { oculto: true } } }, defensas: { D: { t: AHORA - 20000, off: false, disp: { arquero: 6000, espadachin: 1500 }, fuera: { marcha: { espadachin: 500 } }, her: {}, ref: {}, inv: {} } } });
    await Juez.resolverPendientes(db, AHORA);
    var a1 = db.datos.ataques.a1, a2 = db.datos.ataques.a2, fin = db.datos.defensas.D.disp;
    igual(a1.iniD, { arquero: 6000, espadachin: 1000 }, 'el 1.º contra todas las de la ciudad (las 500 de marcha no)');
    Object.keys(a1.iniD).forEach(function (k) { assert.strictEqual(a2.iniD[k] || 0, a1.iniD[k] - a1.perdD[k], 'el 2.º contra las que quedaron: ' + k); });
    assert.strictEqual(fin.arquero || 0 /* si mueren todas, la ficha ya no guarda ese tipo (0) */, 6000 - a1.perdD.arquero - (a2.perdD.arquero || 0)); assert.strictEqual(fin.espadachin || 0, 1500 - (a1.perdD.espadachin || 0) - (a2.perdD.espadachin || 0), 'las de marcha siguen en la ficha');
  });
  console.log('\n' + ok + ' bien, ' + mal + ' mal'); if (mal) process.exit(1);
})();
