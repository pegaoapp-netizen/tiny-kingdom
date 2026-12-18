/* Arma el reino repuesto de CristhianT. Sin red: recibe { uid, ahora, vistas } y devuelve la partida. Datos: lo que dijo el dueño (18/12/2026) y los registros del servidor. */
'use strict';
const T = ['arma', 'casco', 'pechera', 'guantes', 'botas', 'amuleto'], NV = 14;
const CIUDAD = { 0: 'cabana', 1: 'cuartel', 2: 'cabana', 3: 'galeria', 4: 'cuartel', 5: 'mercado', 6: 'cuartel', 7: 'academia', 8: 'cabana', 9: 'torre', 10: 'establo', 11: 'salon', 12: 'cabana', 13: 'cuartel', 14: 'cabana', 15: 'cabana', 16: 'cabana', 17: 'relevo', 18: 'torre', 19: 'cabana', 20: 'cabana', 21: 'cabana', 22: 'mercado', 23: 'cabana', 24: 'cabana', 25: 'cabana', 26: 'cabana', 27: 'cabana', 28: 'almacen', 29: 'cabana', 30: 'granja', 31: 'aserradero', 32: 'granja', 34: 'aserradero', 36: 'mina', 37: 'cantera', 41: 'granja', 72: 'cabana', 73: 'cabana', 74: 'cabana', 75: 'fortaleza' };
const INV = { obras: 6 }; ['cuarteles', 'entreno', 'cosecha', 'lenadores', 'canteros', 'impuestos', 'carga', 'carretas_ref', 'espadas', 'escudos', 'flechas', 'muros'].forEach(k => INV[k] = 15);
['ballesteria', 'arco_compuesto', 'equitacion', 'monturas', 'armadura_placas', 'ingenieria', 'logistica'].forEach(k => INV[k] = 5);
['espadachin', 'arquero', 'guardian', 'caballeria'].forEach(t => ['ataque', 'vida', 'defensa', 'velocidad'].forEach(s => INV['t_' + t + '_' + s] = 15));
const TROPAS = { espadachin: 502, guardian: 71250, tirador_elite: 311689, arquero_largo: 36934, carro_hierro: 12500 }; /* las 432.875 que perdió contra Felix */
const CABS = [['cb_mxrt5brh9005', 'Sir Rodrigo el Valiente', 'k_1', 1.748], ['cb_mxrt5slt906', 'Sir Gonzalo de Hierro', 'k_2', 2.01], ['cb_mxrt5ts98236', 'Sir Bernardo el Justo', 'k_3', 2.311]];
function construir(o) {
  const ahora = o.ahora, eq = []; let n = 0;
  const juego = (s, h) => T.forEach(t => { const p = { i: 'rep' + ahora.toString(36).slice(-5) + (n++).toString(36), t: t, r: 'mitico', n: 15, h: h || null, s: s }; if (s === 'dragon') p.temp = 1; eq.push(p); });
  juego('sol', CABS[0][0]); juego('sol', CABS[1][0]); juego('dragon', CABS[2][0]); juego('dragon'); juego('dragon');
  const heroe = () => ({ nivel: 90, estrellas: 5, frag: 0, exp: 0, topeObj: 90, guias: 2, estN: 0, guiaMig: 1 }), edificios = [];
  for (let i = 0; i <= 75; i++) edificios.push(CIUDAD[i] ? { tipo: CIUDAD[i], nivel: NV } : null);
  const mis = {}; ['almacen', 'alianza', 'granja', 'aserradero', 'cuartel', 'tropas', 'cantera', 'campamento', 'mina', 'recolecta', 'cast2', 'granja2', 'academia', 'muralla', 'cast3'].forEach(k => mis[k] = 1);
  const e = { uidP: o.uid, repuesto: ahora, actualizado: ahora, sesG: 'repuesto' + ahora.toString(36), sesT: ahora, idioma: 'es', sonido: true,
    monedas: 5e7, comida: 5e7, madera: 5e7, piedra: 5e7, hierro: 5e7, gemas: 4965, castillo: NV, muralla: NV, obraCastillo: null, obraMuralla: null, edificios: edificios, obras: edificios.map(() => null), guardados: edificios.map(() => 0),
    invest: INV, investigando: null, tropas: {}, reserva: Object.assign({}, TROPAS), heridos: {}, colaEntreno: [], invocadas: {}, marchaTropas: {}, pve: [], regresos: [], barricadas: [], oleada: 1,
    xp: 2500000, xp2: 1, xp5: 1, escala12: true, mapa2: true, mapaCuadricula: true, tamMundo: 800, lugar: { x: 345, y: 461, m8: 1 }, sitioMio: { x: 345, y: 461 }, villas: { activa: 0, lista: [{ nombre: '', l8: { x: 345, y: 461 } }] }, casillas: {}, alianza: 'LR',
    heroes: { sol: heroe(), luna: heroe(), ancla: heroe() }, equipo: ['sol', 'luna', 'ancla'], heroeDefensor: 'sol',
    caballeros: CABS.map(c => ({ id: c[0], nom: c[1], ret: c[2], nivel: 255, exp: 0, estN: 0, ptsE: 0, mult: c[3], vi: 0, topeObj: 255 })), cabMig: 1, cabUnidos: 1, cabViMig: 1, eqMig: 1, eqMig2: 1, cabMultMig: 1, cabMultMax: 2.311, cabNomMig: 1, h2SinArm: 1, salonNv: NV,
    eqItems: eq, eqRegalo: true, mochila: {}, armadura: {}, buzon: [], compVistas: Object.assign({}, o.vistas), regaloBienvenidaReclamado: true, misAlmacen: true, misGuia: mis, mision: 15, inicioKoC: true,
    logros: { recolectas: 50, tropas: 4331593, campamentos: 10 }, tropasDefienden: true, kpTotal: 47094979, kpTemp: 15347620, kpSem: 2972 };
  return e;
}
module.exports = { construir, TROPAS, CABS };
