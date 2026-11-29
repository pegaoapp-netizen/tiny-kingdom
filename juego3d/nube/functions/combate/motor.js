// ARCHIVO GENERADO por combate/generar.js desde js/juego.js y js/datos.js. NO LO EDITES A MANO: cambia el juego y vuelve a generarlo.

'use strict';

var COMBATE_KOC = {
  explorador:        { vida: 253,   ataque: 25,    rango: 50,   velocidad: 1000 },
  jinete:            { vida: 226,  ataque: 113,  rango: 200,  velocidad: 850 },
  miliciano:         { vida: 320,  ataque: 80,   rango: 100,  velocidad: 250 },
  arquero:           { vida: 138,  ataque: 124,  rango: 1200, velocidad: 250, distancia: true },
  caballeria:        { vida: 453,  ataque: 226,  rango: 200,  velocidad: 750 },
  espadachin:        { vida: 599,  ataque: 171,  rango: 150,  velocidad: 275 },
  guardian:          { vida: 947,  ataque: 108,   rango: 150,  velocidad: 225 },
  balista:           { vida: 268,  ataque: 235,  rango: 1300, velocidad: 150, distancia: true },
  ballestero:        { vida: 283,  ataque: 263,  rango: 1100, velocidad: 230, distancia: true },
  arquero_largo:     { vida: 425,  ataque: 531,  rango: 1450, velocidad: 240, distancia: true },
  tirador_elite:     { vida: 870,  ataque: 1005,  rango: 1500, velocidad: 260, distancia: true },
  caballeria_pesada: { vida: 905, ataque: 453,  rango: 200,  velocidad: 600 },
  ariete:            { vida: 2337, ataque: 175,  rango: 100,  velocidad: 450 }, // v10.25: avanza bajo su techo hasta la muralla
  catapulta:         { vida: 523, ataque: 418, rango: 1500, velocidad: 100, distancia: true },
  torre_asedio:      { vida: 1530, ataque: 153,  rango: 1400, velocidad: 90, distancia: true },
  carreta:           { vida: 250,  ataque: 0,    rango: 50,   velocidad: 300 }
};

var TROPAS = {
  espadachin: { costo: 25, comida: 30, tiempo: 120, vida: 150, dano: 18, alcance: 1.3, vel: 3.2, ritmo: 0.9, icono: '🗡️' },
  arquero:    { costo: 35, comida: 30, tiempo: 160, vida: 85,  dano: 12, alcance: 7.5, vel: 3.0, ritmo: 1.1, distancia: true, icono: '🏹' },
  caballeria: { costo: 60, comida: 50, tiempo: 240, vida: 200, dano: 20, alcance: 1.6, vel: 5.2, ritmo: 1.0, icono: '🐎' },
  guardian:   { costo: 55, comida: 60, tiempo: 300, vida: 390, dano: 11, alcance: 1.4, vel: 2.4, ritmo: 1.2, icono: '🛡️' },
  heroe:      { costo: 0,  tiempo: 0, vida: 950, dano: 42, alcance: 1.7, vel: 3.4, ritmo: 0.8, cura: 10, icono: '👑' },
  // v6.1: tropas nuevas (se abren subiendo el Cuartel, el Establo y la Herrería)
  explorador: { costo: 15, comida: 15, tiempo: 80, vida: 70, dano: 8, alcance: 1.2, vel: 5.0, ritmo: 0.8, icono: '🧭' },
  miliciano:  { costo: 12, comida: 20, tiempo: 60, vida: 110, dano: 10, alcance: 1.2, vel: 3.0, ritmo: 1.0, icono: '🪓' },
  jinete:     { costo: 45, comida: 40, tiempo: 180, vida: 150, dano: 16, alcance: 1.5, vel: 6.0, ritmo: 0.9, icono: '🏇' },
  caballeria_pesada: { costo: 110, comida: 80, tiempo: 440, vida: 380, dano: 30, alcance: 1.7, vel: 4.2, ritmo: 1.1, icono: '🐴' },
  // v7.87: más tropas del Campo de Tiro
  ballestero: { costo: 50, comida: 40, tiempo: 220, vida: 110, dano: 17, alcance: 7, vel: 2.8, ritmo: 1.3, distancia: true, icono: '🏹' },
  arquero_largo: { costo: 75, comida: 50, tiempo: 300, vida: 100, dano: 20, alcance: 9.5, vel: 2.9, ritmo: 1.2, distancia: true, icono: '🏹' },
  tirador_elite: { costo: 140, comida: 80, tiempo: 520, vida: 160, dano: 34, alcance: 10, vel: 3.1, ritmo: 1.1, distancia: true, icono: '🎯' },
  balista:    { costo: 120, comida: 40, tiempo: 480, vida: 180, dano: 55, alcance: 10, vel: 1.6, ritmo: 2.6, distancia: true, icono: '🎯' },
  ariete:     { costo: 150, comida: 30, tiempo: 600, vida: 600, dano: 40, alcance: 1.6, vel: 1.4, ritmo: 2.2, icono: '🪵' },
  catapulta:  { costo: 220, comida: 50, tiempo: 800, vida: 260, dano: 90, alcance: 12, vel: 1.2, ritmo: 3.4, distancia: true, icono: '☄️' },
  torre_asedio: { costo: 400, comida: 100, tiempo: 1440, vida: 1400, dano: 25, alcance: 1.8, vel: 1.0, ritmo: 1.6, icono: '🗼' }
};

var ultimaBatalla = null, FACTOR_DANO_KOC = 0.2; // v10.31 (dueño: «no hay técnica»): antes 0,07 y casi todas las batallas llegaban a la ronda 20 y ganaba el defensor aunque perdiera más; ahora se deciden en ~5-12 rondas y con el doble de tropas se gana

var ASEDIO_KOC = { ariete: 1, catapulta: 1, balista: 1, torre_asedio: 1 };

var PERD_OFF = 0; // v10.10 (dueño): con la Defensa en OFF no pelea nadie y no muere ninguna tropa; solo te roban recursos (antes moría la mitad)

var CLASE_KOC = { miliciano: 'inf', espadachin: 'inf', guardian: 'inf', explorador: 'cab', jinete: 'cab', caballeria: 'cab', caballeria_pesada: 'cab', arquero: 'dist', ballestero: 'dist', arquero_largo: 'dist', tirador_elite: 'dist', balista: 'asedio', ariete: 'asedio', catapulta: 'asedio', torre_asedio: 'asedio' };

var GANA_A = { inf: 'cab', cab: 'dist', dist: 'inf' }, BONO_CONTRA = { inf: 3, cab: 1.5, dist: 1.5 }; /* la infantería necesita más: cada jinete vale mucho más que un soldado */

function multContra(de, a) { var c1 = CLASE_KOC[de], c2 = CLASE_KOC[a]; if (!c1 || !c2) return 1; if (c1 === 'asedio' && c2 !== 'asedio' && de !== 'balista') return 0.5; /* v10.25: el asedio (ariete, catapulta, torre) es para murallas: contra tropas pega la mitad */ if (GANA_A[c1] === c2) return BONO_CONTRA[c1]; if (c2 === 'asedio' && c1 !== 'asedio') return 1.25; return 1; }

var CAPA_KOC = { explorador: 1, miliciano: 1, espadachin: 2, guardian: 2, jinete: 3, caballeria: 3, caballeria_pesada: 3, arquero: 4, ballestero: 4, arquero_largo: 4, tirador_elite: 4, ariete: 5, balista: 5, catapulta: 5, torre_asedio: 5, carreta: 6, defensas: 7 };

function azarDe(sem) { var h = 2166136261; sem = String(sem || ''); for (var i = 0; i < sem.length; i++) { h ^= sem.charCodeAt(i); h = Math.imul(h, 16777619); } h >>>= 0;
    return function () { h = (h + 0x6D2B79F5) >>> 0; var t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function puntosLiqTropa(k) { var c = COMBATE_KOC[k]; return c && c.ataque > 0 ? Math.max(1, Math.round(Math.sqrt(c.ataque * c.vida) / 20)) : 0; }

function liqDeBajas(lado) { var p = 0; Object.keys(lado || {}).forEach(function (k) { if (k === 'defensas' || !lado[k]) return; p += Math.max(0, Math.round(+lado[k].perdidos || 0)) * puntosLiqTropa(k); }); return Math.min(p, 1e12); }

function simularRondas(atk, def, op) {
    op = op || {}; var azar = op.azar || Math.random;
    var mA = op.multA || { atk: 0, vida: 0, foeAtk: 0, foeVida: 0 }, mD = op.multD || { atk: 0, vida: 0, foeAtk: 0, foeVida: 0 };
    var ignMuro = Math.max(0, 1 - (mA.muro || 0) / 100), muro = 1 + 0.05 * (op.muralla || 0) * ignMuro; // v7.84: la Espada Aliento de Dragón ignora parte de la muralla
    function mult(x) { return Math.max(0.2, 1 + x / 100); }
    function grupos(comp, pos, m, foe, extraVida, escala) {
      return Object.keys(comp).filter(function (k) { return comp[k] > 0 && COMBATE_KOC[k]; }).map(function (k) {
        var c = COMBATE_KOC[k], asd = ASEDIO_KOC[k] ? (m.asedio || 0) : 0;
        return { tipo: k, n: comp[k], ini: comp[k], pos: pos, rango: c.rango + (extraVida > 1 && c.distancia ? 20 * (op.muralla || 0) * ignMuro : 0), /* v7.51: la muralla da +20 de alcance por nivel a las tropas a distancia del defensor; v8.13: este comentario tapaba vel y dist */ vel: c.velocidad, dist: !!c.distancia,
          atk: c.ataque * FACTOR_DANO_KOC * (op.factor || 1) * mult(m.atk + asd - foe.foeAtk) * Math.sqrt(escala || 1) * (0.9 + azar() * 0.2), vida: c.vida * mult(m.vida - foe.foeVida) * extraVida * Math.sqrt(escala || 1),
          pb: Math.sqrt(c.ataque * FACTOR_DANO_KOC * c.vida) }; /* v10.32 (auditoría): la escala (investigación y armaduras) se reparte entre ataque y vida (antes iba entera al ataque: hasta ×4 de golpe); pb = fuerza base sin bonos */
      });
    }
    var A = grupos(atk, 0, mA, mD, 1, op.escalaA), D = grupos(def, 1500, mD, mA, muro, op.escalaD);
    /* v8.59: ASIMETRÍA. Bajas = daño × (Poder atacante / Poder defensor)^1,3: cada lado multiplica su daño por (su poder / el del otro)^0,3.
       Así un atacante con el doble o triple de poder barre al defensor casi sin bajas, y al revés. */
    function poderLado(g) { return g.reduce(function (t, x) { return t + x.n * (x.pb || 0); }, 0); } /* v10.32 (auditoría): con la fuerza base; antes usaba el daño ya multiplicado por héroe y escala y los contaba otra vez */
    var factores = { A: { poder: 1, heroe: 1, esc: +(op.escalaA || 1) }, D: { poder: 1, heroe: 1, esc: +(op.escalaD || 1) } }; /* v10.32: lo que de verdad multiplicó a cada lado (para el informe) */
    var pA = poderLado(A), pD = poderLado(D) + (op.fijas && op.fijas.v > 0 ? Math.sqrt(Math.max(0, op.fijas.a) * op.fijas.v) : 0);
    if (pA > 0 && pD > 0) { var rz = pA / pD, fA = Math.max(0.35, Math.min(3, Math.pow(rz, 0.3))), fD = Math.max(0.35, Math.min(3, Math.pow(1 / rz, 0.3))); factores.A.poder = fA; factores.D.poder = fD; A.forEach(function (x) { x.atk *= fA; }); D.forEach(function (x) { x.atk *= fD; x.fRed = fD; }); } /* v10.29: fRed = cuánto se le rebajó el daño al defensor */
    /* v8.63 (dueño): EL HÉROE MANDA. La diferencia de héroe (nivel + piezas + estrellas) entre los dos lados multiplica el daño:
       un héroe nivel 300 bien vestido contra una villa sin caballero hace muchísimo más daño y recibe muchísimo menos.
       Ventaja = (1 + bono del héroe A) / (1 + bono del héroe D), con bono = (ataque % + vida %) / 100. Se aplica entera (hasta ×60). */
    var bonoHA = Math.max(0, (mA.atk || 0) + (mA.vida || 0)) / 100, bonoHD = Math.max(0, (mD.atk || 0) + (mD.vida || 0)) / 100, venH = (1 + bonoHA) / (1 + bonoHD);
    var TOPE_HEROE = 10; /* v10.25 (equilibrio): la ventaja del héroe llega hasta ×10 (antes ×60, que junto a los demás bonos pasaba de ×700) */
    if (venH > 1.05) { var vA = Math.sqrt(Math.min(TOPE_HEROE, venH)); factores.A.heroe = vA; factores.D.heroe = 1 / vA; /* v10.32 (auditoría): raíz para cada lado → la diferencia total es la ventaja, no la ventaja al cuadrado */ A.forEach(function (x) { x.atk *= vA; }); D.forEach(function (x) { x.atk /= vA; x.fRed = (x.fRed || 1) / vA; }); }
    else if (venH < 0.95) { var vD = Math.sqrt(Math.min(TOPE_HEROE, 1 / venH)); factores.D.heroe = vD; factores.A.heroe = 1 / vD; D.forEach(function (x) { x.atk *= vD; }); A.forEach(function (x) { x.atk /= vD; x.fRed = (x.fRed || 1) / vD; }); }
    if (op.fijas && op.fijas.v > 0) D.push({ tipo: 'defensas', n: 100, ini: 100, pos: 1500, rango: 2000, vel: 0, dist: true, atk: Math.max(0, op.fijas.a) / 100 * (op.escalaD || 1), vida: op.fijas.v / 100 * muro }); // v8.32
    /* ===== v10.26 COMBATE CON PROFUNDIDAD (formaciones, puerta y brecha, habilidades del héroe, críticos y registro por ronda) =====
       Sin formación, sin habilidad y sin héroe todo queda como antes. Lo usan el teléfono (simulador e informe) y el servidor (juez). */
    A.forEach(function (g) { g.lado = 'A'; }); D.forEach(function (g) { g.lado = 'D'; });
    function claseG(g) { return CLASE_KOC[g.tipo] || ''; }
    /* cada formación gana a una y pierde con otra: Cuña > Hostigamiento > Muro de escudos > Cuña. La de Asedio es para murallas. */
    var GANA_FORM = { cuna: 'hostigamiento', hostigamiento: 'escudos', escudos: 'cuna' };
    function formar(G, f, rival) {
      var vf = f && GANA_FORM[f] === rival ? 1.25 : rival && GANA_FORM[rival] === f ? 0.85 : 1;
      G.forEach(function (g) { if (g.tipo === 'defensas') return; var c = claseG(g); g.atk *= vf;
        if (f === 'escudos' && c === 'inf') { g.vida *= 1.25; } /* v10.32 (auditoría): sin el −20 % de velocidad; con el alcance real llegaban tarde y el Muro ya no ganaba a la Cuña */                                   // Muro de escudos
        if (f === 'hostigamiento') { if (g.dist) { g.rango += 300; g.atk *= 1.1; } if (c === 'inf') g.vida *= 0.9; }
        if (f === 'cuna') { if (c === 'cab') g.vida *= 0.9; if ((CAPA_KOC[g.tipo] || 3) <= 3) g.cuna = 1.2; }
        if (f === 'asedio' && c === 'asedio') { g.muroX = 1.5; g.vida *= 0.85; } });
    }
    formar(A, op.formA, op.formD); formar(D, op.formD, op.formA);
    var HAB_R = { grito: { r: 2, dur: 2, atk: 1.5 }, golpe: { r: 2, dur: 1, atk: 1.8 }, escudo: { r: 2, dur: 2, recibe: 0.6 }, curar: { r: 3, cura: 0.15 },
      lluvia: { r: 2, dano: 0.3, a: 'dist' }, rayo: { r: 2, dano: 0.2, a: 'grupos' }, canon: { r: 3, dano: 0.35, a: 'fuerte' }, bomba: { r: 2, dano: 0.12, a: 'todos' } };
    /* v10.27: hasta 3 héroes por bando; cada uno usa su habilidad en una ronda distinta (el 1.º en su ronda, el 2.º dos rondas después, el 3.º cuatro después) */
    function listaHab(lst, una) { lst = Array.isArray(lst) && lst.length ? lst : [una]; return lst.slice(0, 3).map(function (h, i) { return HAB_R[h] ? { h: h, r: HAB_R[h].r + 2 * i } : null; }).filter(Boolean); }
    var habsL = { A: listaHab(op.habsA, op.habA), D: listaHab(op.habsD, op.habD) }, habL = { A: habsL.A[0] ? habsL.A[0].h : null, D: habsL.D[0] ? habsL.D[0].h : null };
    var buffAtk = { A: { hasta: 0, x: 1 }, D: { hasta: 0, x: 1 } }, buffRec = { A: { hasta: 0, x: 1 }, D: { hasta: 0, x: 1 } };
    var critL = { A: Math.min(0.2, (mA.combate || 0) / 4500), D: Math.min(0.2, (mD.combate || 0) / 4500) }, crits = { A: 0, D: 0 };
    var usadas = { A: [], D: [] }, hecho = { A: {}, D: {} }, recibido = { A: {}, D: {} }; /* v10.32: daño hecho y recibido por tipo de tropa */
    var registro = op.registro ? [] : null, matas = { A: {}, D: {} }, brecha = 0, defG = null, evR = [];
    function puertaEnPie() { return !!(defG && defG.n > 50); }
    function usarHab(lado, propios, enemigos, r) { habsL[lado].forEach(function (u) { if (u.r === r) usarUna(lado, u.h, propios, enemigos, r); }); }
    function usarUna(lado, h, propios, enemigos, r) {
      var d = HAB_R[h];
      evR.push({ t: 'hab', l: lado, h: h }); usadas[lado].push({ h: h, r: r }); /* v10.32 */
      if (d.atk) buffAtk[lado] = { hasta: r + d.dur - 1, x: Math.max(buffAtk[lado].hasta >= r ? buffAtk[lado].x : 1, d.atk) };
      if (d.recibe) buffRec[lado] = { hasta: r + d.dur - 1, x: Math.min(buffRec[lado].hasta >= r ? buffRec[lado].x : 1, d.recibe) };
      if (d.cura) propios.forEach(function (g) { if (g.tipo !== 'defensas') g.n = Math.min(g.ini, g.n + (g.ini - g.n) * d.cura); });
      if (d.dano) { var tot = 0; propios.forEach(function (g) { tot += g.n * Math.max(0, g.atk); }); tot *= d.dano;
        var obj = enemigos.filter(function (e) { return e.tipo !== 'defensas' && e.n > 0.5; });
        if (d.a === 'dist') { var ds = obj.filter(function (e) { return e.dist; }); if (ds.length) obj = ds; }
        if (d.a === 'fuerte' || d.a === 'grupos') obj = obj.sort(function (x, y) { return y.n * y.atk - x.n * x.atk; }).slice(0, d.a === 'fuerte' ? 1 : 4);
        obj.forEach(function (e) { var m = Math.min(e.n, tot / obj.length / Math.max(1, e.vida)); e.n -= m; matas[lado]['heroe'] = (matas[lado]['heroe'] || 0) + m; }); }
    }
    function vivos(g) { return g.filter(function (x) { return x.n > 0.5; }); }
    function cerca(g, lista) { var m = null, dm = 1e9; lista.forEach(function (e) { var dd = Math.abs(e.pos - g.pos); if (dd < dm) { dm = dd; m = e; } }); return m; }
    function mover(propios, enemigos, dir) {
      propios.forEach(function (g) { var o = g.tipo === 'ariete' && defG && defG.n > 0.5 && enemigos.indexOf(defG) >= 0 ? defG : cerca(g, enemigos); if (!o) return; /* v10.32 (auditoría): el ariete va a la muralla (antes se paraba ante la primera tropa y nunca llegaba a la puerta) */ var dd = Math.abs(g.pos - o.pos); if (dd > g.rango) g.pos += Math.min(g.vel, dd - g.rango * 0.5) * dir; });
    }
    function disparar(propios, enemigos, golpes) {
      propios.forEach(function (g) {
        var a = enemigos.filter(function (e) { return Math.abs(g.pos - e.pos) <= g.rango; });
        if (!a.length || g.atk <= 0) return;
        var obj = null;
        if (g.dist) { var dist = a.filter(function (e) { return e.dist; }); if (dist.length) obj = dist.sort(function (x, y) { return Math.abs(g.pos - x.pos) - Math.abs(g.pos - y.pos); })[0]; }
        if (!obj) obj = a.sort(function (x, y) { return Math.abs(g.pos - x.pos) - Math.abs(g.pos - y.pos); })[0];
        var mR = (g.cuna && rActual <= 3 ? g.cuna : 1) * (buffAtk[g.lado].hasta >= rActual ? buffAtk[g.lado].x : 1); /* v10.26: cuña y habilidad */
        /* v10.33 (dueño): el defensor sigue disparando primero en la ronda 1, pero con su fuerza normal (antes se le quitaba la rebaja por héroe y tamaño y mataba a cientos de atacantes aunque el ataque fuera muy desigual) */
        if (critL[g.lado] > 0 && azar() < critL[g.lado]) { mR *= 1.4; crits[g.lado]++; } /* v10.26: golpe crítico (+40 %, hasta un 20 % de las veces) */
        golpes.push({ obj: obj, muertos: g.n * g.atk * mR / obj.vida, dano: g.n * g.atk * mR, enemigos: enemigos, tipoAt: g.tipo, ladoAt: g.lado, distAt: g.dist, muroX: g.muroX || 1, posAt: g.pos, rangoAt: g.rango }); // v8.31: el daño va por capas (ver aplicar)
      });
    }
    var r = 0, rActual = 0; defG = D.filter(function (g) { return g.tipo === 'defensas'; })[0] || null;
    if (registro) { evR = []; registro.push(fotoRonda(0)); } /* v10.32: punto de partida de la gráfica (antes, con una sola ronda, la gráfica salía vacía) */
    for (r = 1; r <= 20; r++) {
      var va = vivos(A), vd = vivos(D); if (!va.length || !vd.length) { r--; break; }
      rActual = r; evR = [];
      usarHab('A', va, vd, r); usarHab('D', vd, va, r); va = vivos(A); vd = vivos(D); if (!va.length || !vd.length) { if (registro) registro.push(fotoRonda(r)); break; } /* v10.26 */
      mover(va, vd, 1); mover(vd, va, -1);
      // v7.22: el bando con el héroe más fuerte dispara primero en cada ronda (iniciativa); si no, golpean a la vez
      var iniA = (mA.combate || 0) > (mD.combate || 0), iniD = (mD.combate || 0) > (mA.combate || 0);
      if (r === 1) { iniA = false; iniD = true; } /* v10.29 (dueño, reglas KoC): en la ronda 1 SIEMPRE dispara primero el defensor (tropas, refuerzos y defensas de la Muralla) */
      var gA = [], gD = [];
      /* v10.32 (auditoría): antes el primer tipo de la lista (p. ej. la caballería) se llevaba por capas a TODO el ejército rival,
         aunque solo tuviera a su alcance a una parte; los demás tipos ya no encontraban a nadie y salían con 0 bajas.
         Ahora cada golpe va a su objetivo y, si le sobra daño, solo pasa a otros enemigos que estén a su alcance (por capas).
         Todos los golpes del mismo bando caen a la vez y las bajas se reparten según el daño que puso cada uno. */
      function aplicar(gs) {
        var pie = puertaEnPie();
        function xmDe(x, o) { return (o.tipo === 'defensas' ? (ASEDIO_KOC[x.tipoAt] ? (x.tipoAt === 'ariete' ? 6 : 2.5) * x.muroX : 0.5) : 1) /* v10.32 (auditoría): las tropas normales hacen la mitad a la muralla y sus torres; romperla es cosa del asedio */ * (o.tipo === 'defensas' ? 1 : multContra(x.tipoAt, o.tipo))
          * (buffRec[o.lado].hasta >= rActual ? buffRec[o.lado].x : 1) /* v10.26: habilidad Escudo */
          * (o.tipo === 'ariete' && x.distAt ? 0.5 : 1) /* v10.33: el ariete avanza bajo su techo: recibe la mitad de los disparos y de las torres */
          * (pie && o.lado === 'D' && o.tipo !== 'defensas' ? (x.distAt || ASEDIO_KOC[x.tipoAt] ? 1 : 0.6) / 1.3 : 1); } /* v10.26: puerta en pie · v10.25: el ariete rompe la muralla 6 veces más rápido · v8.35: el asedio rompe torres 2,5 veces más rápido */
        var pend = gs.map(function (x) {
          var l = x.enemigos.filter(function (e) { return e.n > 0.5 && Math.abs(e.pos - x.posAt) <= x.rangoAt + 1e-6; }).sort(function (p, q) {
            if (x.tipoAt === 'ariete') { if (p.tipo === 'defensas') return -1; if (q.tipo === 'defensas') return 1; } /* v10.25: los arietes van directos a la muralla */
            if (p === x.obj) return -1; if (q === x.obj) return 1; return (CAPA_KOC[p.tipo] || 3) - (CAPA_KOC[q.tipo] || 3); });
          return { x: x, l: l, i: 0, dmg: x.dano };
        });
        for (var vuelta = 0; vuelta < 40; vuelta++) {
          var objs = [], porO = [];
          pend.forEach(function (p) { while (p.i < p.l.length && p.l[p.i].n <= 0.5) p.i++; if (!(p.dmg > 1e-9) || p.i >= p.l.length) return;
            var o = p.l[p.i], k = objs.indexOf(o); if (k < 0) { k = objs.length; objs.push(o); porO.push([]); } porO[k].push({ p: p, ef: p.dmg * xmDe(p.x, o) }); });
          if (!objs.length) break;
          objs.forEach(function (o, k) {
            var lst = porO[k], tot = 0; lst.forEach(function (q) { tot += q.ef; }); if (!(tot > 0)) { lst.forEach(function (q) { q.p.dmg = 0; }); return; }
            var mata = Math.min(o.n, tot / o.vida), usado = mata * o.vida / tot; /* parte del daño que hizo falta (1 = todo) */
            o.n -= mata;
            lst.forEach(function (q) { var x = q.p.x, parte = q.ef / tot;
              if (o.tipo !== 'defensas') matas[x.ladoAt][x.tipoAt] = (matas[x.ladoAt][x.tipoAt] || 0) + mata * parte;
              hecho[x.ladoAt][x.tipoAt] = (hecho[x.ladoAt][x.tipoAt] || 0) + q.ef * usado; recibido[o.lado][o.tipo] = (recibido[o.lado][o.tipo] || 0) + q.ef * usado;
              q.p.dmg = usado >= 1 - 1e-12 ? 0 : q.p.dmg * (1 - usado); });
          });
        }
      }
      if (iniA) { disparar(va, vd, gA); aplicar(gA); disparar(vivos(D), va, gD); aplicar(gD); }
      else if (iniD) { disparar(vd, va, gD); aplicar(gD); disparar(vivos(A), vd, gA); aplicar(gA); }
      else { disparar(va, vd, gA); disparar(vd, va, gD); aplicar(gA.concat(gD)); }
      if (defG && !brecha && defG.n <= 50) { brecha = r; evR.push({ t: 'brecha' }); D.forEach(function (g) { if (g.tipo !== 'defensas') g.vida /= muro; }); } /* v10.26: cayó la puerta; v10.31 (dueño): con la brecha los defensores pierden el bono de vida de la muralla */
      if (registro) registro.push(fotoRonda(r));
    }
    function fotoRonda(rr) { function cuenta(G) { return Math.round(G.reduce(function (t, g) { return t + (g.tipo === 'defensas' ? 0 : Math.max(0, g.n)); }, 0)); } return { r: rr, a: cuenta(A), d: cuenta(D), m: defG ? Math.round(Math.max(0, defG.n)) : null, ev: evR.slice(0, 6) }; }
    r = Math.min(20, r);
    var quedanA = vivos(A), quedanD = vivos(D);
    function resumen(g) { var o = {}; g.forEach(function (x) { o[x.tipo] = { ini: Math.round(x.ini), quedan: Math.round(x.n), perdidos: Math.max(0, Math.round(x.ini) - Math.round(x.n)) }; }); return o; }
    var iniA = A.reduce(function (s, x) { return s + x.ini; }, 0), finA = A.reduce(function (s, x) { return s + x.n; }, 0);
    var iniD = D.reduce(function (s, x) { return s + x.ini; }, 0), finD = D.reduce(function (s, x) { return s + x.n; }, 0);
    // gana el atacante si no queda nadie del defensor; si se acaban las 20 rondas, gana quien conserve más poder relativo
    var gano = quedanA.length > 0 && !quedanD.length; /* v10.29 (dueño): el atacante gana solo si elimina al 100 % de los defensores en 20 rondas; si queda 1 en pie, gana el defensor */
    function red(o) { var x = {}; Object.keys(o).forEach(function (k) { x[k] = Math.round(o[k]); }); return x; }
    var salida = { gano: gano, rondas: r, atk: resumen(A), def: resumen(D), perdA: iniA ? 1 - finA / iniA : 0, perdD: iniD ? 1 - finD / iniD : 0 };
    if (registro) { salida.registro = registro; salida.matasA = red(matas.A); salida.matasD = red(matas.D); salida.brecha = brecha; salida.crits = crits; salida.formA = op.formA || null; salida.formD = op.formD || null; salida.habA = habL.A; salida.habD = habL.D; salida.habsA = habsL.A.map(function (u) { return u.h; }); salida.habsD = habsL.D.map(function (u) { return u.h; });
      salida.usadas = usadas; salida.hecho = { A: red(hecho.A), D: red(hecho.D) }; salida.recibido = { A: red(recibido.A), D: red(recibido.D) };
      salida.factores = { A: { poder: Math.round(factores.A.poder * 100) / 100, heroe: Math.round(factores.A.heroe * 100) / 100, esc: Math.round(factores.A.esc * 100) / 100, crit: Math.round(critL.A * 1000) / 10 }, D: { poder: Math.round(factores.D.poder * 100) / 100, heroe: Math.round(factores.D.heroe * 100) / 100, esc: Math.round(factores.D.esc * 100) / 100, crit: Math.round(critL.D * 1000) / 10 } }; } /* v10.26 · v10.32 */
    return salida;
  }

function ejercitoDePoder(poder, mezcla) {
    mezcla = mezcla || { miliciano: 0.25, espadachin: 0.25, arquero: 0.25, caballeria: 0.15, guardian: 0.1 };
    var tot = 0, c = {}; Object.keys(mezcla).forEach(function (k) { tot += mezcla[k]; });
    Object.keys(mezcla).forEach(function (k) { var v = Math.max(1, valorUnidadTipo(k)); c[k] = Math.max(0, poder * 0.78 * (mezcla[k] / tot) / v); }); // 0,78: calibrado para que a igual poder sea una batalla pareja
    return c;
  }

function multDeDatos(hd) { return hd ? { atk: +hd.a || 0, vida: +hd.v || 0, foeAtk: +hd.fa || 0, foeVida: +hd.fv || 0, combate: +hd.c || 0, set: +hd.s || 0 } : null; }

// en el servidor no hay bonos de armadura del jugador: el valor de una tropa es el base (vida × 0,5 + daño × 5)

function valorUnidadTipo(k) { var t = TROPAS[k]; return t ? t.vida * 0.5 + t.dano * 5 : 1; }

module.exports = { COMBATE_KOC: COMBATE_KOC, TROPAS: TROPAS, simularRondas: simularRondas, azarDe: azarDe, liqDeBajas: liqDeBajas, puntosLiqTropa: puntosLiqTropa, ejercitoDePoder: ejercitoDePoder, multDeDatos: multDeDatos, valorUnidadTipo: valorUnidadTipo, PERD_OFF: PERD_OFF };
