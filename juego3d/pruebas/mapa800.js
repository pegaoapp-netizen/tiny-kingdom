// Brother Kingdom · Pruebas del paso al mapa de 800 × 800 (v14.19). No se publica. Uso: node pruebas/mapa800.js
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert');
var ctx = { console: console }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/tk-mapa800.js'), 'utf8'), ctx);
var M = ctx.TkMapa800, n = 0; function igual(a, b, m) { A.strictEqual(JSON.stringify(a), JSON.stringify(b), m); n++; }
function xy(p) { return [p.x, p.y]; } function cop(o) { return JSON.parse(JSON.stringify(o)); }
function partida() { return { tamMundo: 300, lugar: { x: 140, y: 20 }, sitioMio: { x: 140, y: 20 }, villas: { activa: 0, lista: [{ nombre: '' }, { nombre: '', x: 141, y: 25, datos: { lugar: { x: 141, y: 25 } } }] },
  casillas: { '10_20': { tipo: 'bosque', nivel: 3, g: { a: { x: 10, y: 20 }, tropas: { a: 5 } } }, '260_270': { tipo: 'colina', nivel: 2 } },
  pve: [{ id: 'p1', de: { x: 140, y: 20 }, a: { x: 10, y: 20 }, desc: { k: 'cas', x: 10, y: 20 } }, { id: 'p2', de: { x: 1, y: 1 }, a: { x: 2, y: 2 }, desc: { k: 'bestia', i: 77 } }], regresos: [{ de: { x: 3, y: 4 }, a: { x: 140, y: 20 } }],
  carretas: { viajes: [{ de: { x: 5, y: 6 }, a: { x: 7, y: 8 } }] }, destinos: { z: { x: 9, y: 9 } }, fundando: { x: 30, y: 31 }, favoritos: [{ n: 'A', x: 100, y: 101, t: 'guerra' }], bestias: { b12_13: 99 } }; }
var g = partida(); A.ok(M.migrar(g));
igual(xy(g.lugar), [390, 270]); igual(xy(g.villas.lista[1]), [391, 275]); igual(xy(g.villas.lista[1].datos.lugar), [391, 275]); igual(g.sitioMio, null);
igual(Object.keys(g.casillas), ['260_270', '510_520']); igual(g.casillas['260_270'].nivel, 3); igual(g.casillas['510_520'].nivel, 2); igual(xy(g.casillas['260_270'].g.a), [260, 270]);
igual(xy(g.pve[0].desc), [260, 270]); igual(xy(g.pve[0].de), [390, 270]); igual(g.pve[1].desc.i, 77); igual(xy(g.regresos[0].a), [390, 270]); igual(xy(g.carretas.viajes[0].a), [257, 258]);
igual(xy(g.destinos.z), [259, 259]); igual(xy(g.fundando), [280, 281]); igual(xy(g.favoritos[0]), [350, 351]); igual(g.favoritos[0].t, 'guerra'); igual(g.bestias, { b262_263: 99 }); igual(g.tamMundo, 800);
var otra = cop(g); igual(M.migrar(otra), false, 'dos veces no mueve nada'); igual(otra, g);
/* ida y vuelta por una app vieja: escala el castillo y las claves de los terrenos, y guarda tamMundo 300 */
M.sellar(g); var v = cop(g); v.tamMundo = 300; v.lugar = { x: Math.floor(390.5 * 300 / 800), y: Math.floor(270.5 * 300 / 800) }; var cs = {}; Object.keys(v.casillas).forEach(function (k) { var p = k.split('_'); cs[Math.floor((+p[0] + 0.5) * 0.375) + '_' + Math.floor((+p[1] + 0.5) * 0.375)] = v.casillas[k]; }); v.casillas = cs;
M.migrar(v); igual(xy(v.lugar), [390, 270]); igual(xy(v.villas.lista[1]), [391, 275]); igual(Object.keys(v.casillas).sort(), ['260_270', '510_520']); igual(xy(v.favoritos[0]), [350, 351]);
/* jugando en la villa 2 */
var w = partida(); w.villas.activa = 1; w.lugar = { x: 141, y: 25 }; w.villas.lista[0].datos = { lugar: { x: 140, y: 20 } }; w.villas.lista[1].datos = null; M.migrar(w);
igual(xy(w.lugar), [391, 275]); igual(xy(w.villas.lista[0].datos.lugar), [390, 270]); M.sellar(w); igual(w.villas.lista[0].l8, { x: 390, y: 270 });
/* partidas raras */
igual(M.migrar(null), false); var r = { monedas: 1 }; M.migrar(r); igual(r.lugar, undefined); r = { tamMundo: 500, lugar: { x: 250, y: 250 } }; M.migrar(r); igual(xy(r.lugar), [400, 400]); r = { casillas: { '40_40': {} } }; M.migrar(r); igual(Object.keys(r.casillas), ['401_401']);
/* reinos en la nube */
igual(xy(M.aldea({ x: 140, y: 20, mapa: 300 })), [390, 270]); igual(xy(M.aldea({ x: 140, y: 20, mapa: 800 })), [140, 20]); igual(xy(M.aldea({ x: 250, y: 250, mapa: 500 })), [400, 400]);
/* el tamaño va igual en los tres sitios */
var J = fs.readFileSync(path.join(__dirname, '../js/juego.js'), 'utf8'), C = fs.readFileSync(path.join(__dirname, '../js/cuentas.js'), 'utf8'), R = fs.readFileSync(path.join(__dirname, '../nube/firestore.rules'), 'utf8');
igual([/var TAM_MUNDO = (\d+)/.exec(J)[1], /var MAPA_TAM = (\d+)/.exec(C)[1], /data\.x < (\d+)/.exec(R)[1], /data\.y < (\d+)/.exec(R)[1]], ['800', '800', '800', '800']);
console.log('✓ mapa de 800: ' + n + ' comprobaciones bien');
