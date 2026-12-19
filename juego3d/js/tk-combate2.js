/* Brother Kingdom · MOTOR DE COMBATE v2 (rama combate-v2, nov 2026). Archivo nuevo: no cambia el motor v1 (simularRondas en juego.js).
 * Lo usan el servidor (nube/functions/combate/motor.js lo copia con generar.js) y el teléfono (simulador e informe).
 * Mismo formato de salida que simularRondas + resultado, motivo, topes y v: 2.
 *
 * Qué cambia respecto al v1 (cada cambio sale de una medición de la auditoría, ver pruebas/combate-v2-pruebas.js):
 *  1. BONOS CON RENDIMIENTO DECRECIENTE: hasta +100 % cuentan enteros; por encima, cada vez menos (1 + ln B). +9.100 % → ×6,5 (antes ×92).
 *     Y un TOPE TOTAL: héroe × investigación/armaduras no pasa de ×TOPE_STAT en ataque ni en vida.
 *  2. SIN DOBLE CUENTA: el v1 aplicaba los bonos del héroe a cada tropa Y otra vez como «ventaja de héroe» (hasta ×3,16),
 *     y además un «factor de tamaño» (hasta ×3) que premiaba al ejército grande por ser grande (el fuego simultáneo ya lo premia).
 *  3. DEFENSA (armadura) por tropa con penetración: daño recibido × 100 / (100 + defensa × (1 − penetración)). Nunca llega a 0.
 *  4. CONTRAS MÁS CLARAS (precisión por enfrentamiento): una composición correcta gana a una mayor mal hecha.
 *  5. CUATRO RESULTADOS: victoria (no queda defensor), derrota (no queda atacante), retirada (el atacante pierde su umbral y se va
 *     con los que quedan) y empate (se acaban las rondas con los dos en pie: nadie saquea, los supervivientes vuelven).
 *     En el v1 cualquier cosa que no fuera victoria mataba a TODA la marcha, aunque hubiera matado más que el defensor.
 *  6. MOTIVO EXACTO del resultado y todos los multiplicadores efectivos en la salida (para el informe).
 * Se conserva del v1: rondas, alcance/velocidad/distancia, capas de objetivos, fuego simultáneo repartido, el defensor dispara
 * primero en la ronda 1, formaciones, puerta y brecha, habilidades de hasta 3 héroes, críticos, azar con semilla y registro por ronda.
 */
var TkCombate2 = (function (raiz) {
  'use strict';
  var REGLAS = {
    rondas: 20,
    factorDano: 0.32,      // v1: 0,2; sube porque ahora existe la armadura (media ≈ −17 % de daño) y para que pocas batallas acaben en empate
    topeStat: 8,           // multiplicador máximo de ataque (y de vida) por héroe + investigación + armaduras
    topeJugadores: 4,      // v14.65 (dueño): entre jugadores (op.igual) el tope es ×4 para los dos: con caballeros cada vez más fuertes se arrasaba en una ronda. Campamentos, bestias y campaña siguen en ×8
    retiradaDefecto: 70,   // % de bajas con el que el atacante se retira (0 = pelea hasta el final)
    retiradaMin: 30,
    igualados: 0.2,        // v14.48 (dueño: «si están iguales, que sea empate»): diferencia de fuerza (parte del ejército mayor al empezar) con la que se considera que van iguales
    distancia: 1500,       // distancia inicial entre ejércitos
    quitaParte: 0.5,       // v14.36 (dueño): «Quita al rival» baja de verdad el ataque y la vida del otro, a la mitad de lo que dice la pieza (−54 % → −27 %), para los dos lados
    quitaMax: 60,
    casa: 1.25             // v13.59 (dueño: «la defensa está media bajita»): las tropas que defienden su ciudad tienen +25 % de vida, aunque caiga la puerta
  };
  /* defensa (armadura) por tropa y penetración de armadura de quien dispara */
  var DEF = { explorador: 5, miliciano: 10, espadachin: 25, guardian: 40, jinete: 12, caballeria: 20, caballeria_pesada: 22,
    arquero: 5, ballestero: 10, arquero_largo: 8, tirador_elite: 15, balista: 10, ariete: 45, catapulta: 10, torre_asedio: 40, carreta: 5, defensas: 30, centinela_real: 45, oraculo_carmesi: 5, sombra_silenciosa: 15, arqueras_alba: 10, saetas_nocturnas: 10, carro_hierro: 25, torre_brecha: 40, lanzallamas_real: 10, carro_cuchillas: 28, muro_escudos: 50, trabuco_brasas: 12, paladin_abismo: 45, guerrero_abismo: 30, dragon_asedio: 20 };
  var PEN = { balista: 0.5, catapulta: 0.5, tirador_elite: 0.35, ballestero: 0.25, ariete: 0.5 };
  var CLASE = { miliciano: 'inf', espadachin: 'inf', guardian: 'inf', explorador: 'cab', jinete: 'cab', caballeria: 'cab', caballeria_pesada: 'cab', arquero: 'dist', ballestero: 'dist', arquero_largo: 'dist', tirador_elite: 'dist', balista: 'asedio', ariete: 'asedio', catapulta: 'asedio', torre_asedio: 'asedio', centinela_real: 'inf', oraculo_carmesi: 'dist', sombra_silenciosa: 'cab', arqueras_alba: 'dist', saetas_nocturnas: 'dist', carro_hierro: 'cab', torre_brecha: 'asedio', lanzallamas_real: 'dist', carro_cuchillas: 'cab', muro_escudos: 'inf', trabuco_brasas: 'dist', paladin_abismo: 'inf', guerrero_abismo: 'cab', dragon_asedio: 'dist' };
  var ASEDIO = { ariete: 1, catapulta: 1, balista: 1, torre_asedio: 1, torre_brecha: 1, trabuco_brasas: 1 };
  /* auditoría: una ciudad defendida solo con arietes (2.337 de vida) no la ganaba nadie, ni en v1 ni en v2. Ariete y torre de asedio son máquinas
     de atacar: en defensa están aparcadas, sin techo ni empuje → 40 % de su vida */
  var MAQUINA = { ariete: 1, torre_asedio: 1 };
  var CAPA = { explorador: 1, miliciano: 1, espadachin: 2, guardian: 2, jinete: 3, caballeria: 3, caballeria_pesada: 3, arquero: 4, ballestero: 4, arquero_largo: 4, tirador_elite: 4, ariete: 5, balista: 5, catapulta: 5, torre_asedio: 5, carreta: 6, defensas: 7, centinela_real: 2, sombra_silenciosa: 3, oraculo_carmesi: 4, arqueras_alba: 4, saetas_nocturnas: 4, carro_hierro: 3, torre_brecha: 5, lanzallamas_real: 4, carro_cuchillas: 3, muro_escudos: 2, trabuco_brasas: 5, paladin_abismo: 2, guerrero_abismo: 3, dragon_asedio: 4 };
  /* v10.48 (dueño): ESCUDO POR TIER, para los dos bandos. Todo el daño cae primero en las T1; mientras quede una T1 viva,
     las T2, T3 y T4 no tienen ni una baja. Solo lo que sobra pasa al Tier siguiente (dentro del Tier, por capas como antes).
     El alcance sigue decidiendo QUIÉN puede disparar y cuándo; el escudo decide A QUIÉN le cae el daño. */
  var TIER = { explorador: 1, miliciano: 1, jinete: 1, arquero: 1, espadachin: 2, caballeria: 2, ballestero: 2, balista: 2,
    guardian: 3, caballeria_pesada: 3, arquero_largo: 3, ariete: 3, catapulta: 3, tirador_elite: 4, torre_asedio: 4, carreta: 1,
    centinela_real: 0, oraculo_carmesi: 2, sombra_silenciosa: 2, arqueras_alba: 2, saetas_nocturnas: 2,
    carro_hierro: 5, torre_brecha: 5, lanzallamas_real: 5, carro_cuchillas: 6, muro_escudos: 6, trabuco_brasas: 6, paladin_abismo: 7, guerrero_abismo: 7, dragon_asedio: 7 }; /* v10.52: el Centinela Real es escudo (T1); las otras especiales, T2 */
  /* v11.28 (dueño): el CENTINELA REAL recibe los golpes ANTES QUE TODAS las demás tropas (Tier 0) y defiende mejor la villa (+25 % de vida al defender);
     el ORÁCULO CARMESÍ golpea mucho más fuerte las defensas de la ciudad (×3) y las ataca primero, como el ariete */
  var VIDA_DEFENSA = { centinela_real: 1.25 }, ROMPE_DEFENSAS = { oraculo_carmesi: 3 };
  /* v11.29 (dueño: «y las demás tropas especiales también»): cada especial con su poder propio
     · SOMBRA SILENCIOSA: asesinas que se cuelan detrás del escudo y van primero a por los tiradores (tropas a distancia), con +50 % de daño contra ellos
     · ARQUERAS DEL ALBA: apuntan primero a las tropas más fuertes del enemigo (el Tier más alto), saltándose el escudo
     · SAETAS NOCTURNAS: sus flechas atraviesan las armaduras (no cuenta el 60 % de la armadura) */
  var CAZA_DIST = { sombra_silenciosa: 1.5 };
  PEN.saetas_nocturnas = 0.6;
  var ORDEN_PROPIO = {
    sombra_silenciosa: function (p, q) { return ((CLASE[q.tipo] === 'dist') - (CLASE[p.tipo] === 'dist')) || porEscudo(p, q); },
    arqueras_alba: function (p, q) { return (tierDe(q.tipo) - tierDe(p.tipo)) || ((CAPA[p.tipo] || 3) - (CAPA[q.tipo] || 3)); }
  };
  function tierDe(k) { return TIER[k] != null ? TIER[k] : 1; } /* v11.28: el 0 del Centinela cuenta (antes «|| 1» lo volvía 1) */
  function porEscudo(p, q) { return (tierDe(p.tipo) - tierDe(q.tipo)) || ((CAPA[p.tipo] || 3) - (CAPA[q.tipo] || 3)); }
  /* precisión por enfrentamiento (piedra, papel, tijera): inf > cab > dist > inf */
  var GANA = { inf: 'cab', cab: 'dist', dist: 'inf' }, CONTRA = { inf: 3.2, cab: 1.9, dist: 1.8 }, PIERDE = 0.8;
  function precision(de, a) {
    var c1 = CLASE[de], c2 = CLASE[a]; if (!c1 || !c2) return 1;
    if (c1 === 'asedio' && c2 !== 'asedio' && de !== 'balista') return 0.5;
    if (de === 'balista' && c2 === 'asedio') return 2;               // la balista es la que caza máquinas de asedio
    if (GANA[c1] === c2) return CONTRA[c1];
    if (GANA[c2] === c1) return PIERDE;                               // contra quien te gana, fallas más
    if (c2 === 'asedio' && c1 !== 'asedio') return 1.25;
    return 1;
  }
  function armadura(obj, at) { var d = DEF[obj] || 0, p = PEN[at] || 0; return 100 / (100 + d * (1 - p)); }
  /* rendimiento decreciente: hasta +100 % entero; por encima 1 + ln(B). Los recortes (debuffs) se quedan en −80 % como mucho */
  function suave(pct) { var b = (+pct || 0) / 100; if (!isFinite(b)) b = 0; if (b <= 1) return Math.max(-0.8, b); return 1 + Math.log(b); }
  function vacioM() { return { atk: 0, vida: 0, foeAtk: 0, foeVida: 0 }; }

  function simular(atk, def, op) {
    /* v14.36 (dueño: «igual para atacante y defensa»): op.igual (ataques entre jugadores, lo pone el juez) = sin vida extra en casa, los dos disparan
       a la vez en la ronda 1, el daño que sobra al caer la muralla pasa a las tropas y «Quita al rival» cuenta igual para los dos. Bárbaros y campaña no cambian. */
    op = op || {}; var igual = !!op.igual, azar = op.azar || Math.random, K = op.tabla || (typeof COMBATE_KOC !== 'undefined' ? COMBATE_KOC : raiz.COMBATE_KOC) || {}, RR = REGLAS.rondas;
    var mA = op.multA || vacioM(), mD = op.multD || vacioM();
    /* heroes-v2: bonos de los HÉROES estrategas por clase de tropa (los calcula el servidor con js/tk-heroes-datos.js, ya con sus topes).
       Van aparte de los del caballero y la investigación; sin héroes (op.heroesA/heroesD vacíos) todo queda igual que antes. */
    var hX = { A: op.heroesA || null, D: op.heroesD || null };
    function hClase(lado, k, que) { var g = hX[lado], c = g && g.cls && g.cls[CLASE[k]]; var v = c ? +c[que] || 0 : 0; return 1 + Math.max(-15, Math.min(40, v)) / 100; }
    var ignMuro = Math.max(0, 1 - Math.min(100, (mA.muro || 0) + Math.min(50, (hX.A && +hX.A.muro) || 0)) / 100), muro = 1 + 0.05 * Math.min(100, op.muralla || 0) * ignMuro;
    var topes = { A: {}, D: {} };
    function stats(m, foe, esc, lado) {
      esc = Math.max(0.5, Math.min(4, +esc || 1));
      var fa = Math.min(95, Math.max(0, foe.foeAtk || 0)), fv = Math.min(95, Math.max(0, foe.foeVida || 0));
      var bA = 1 + suave((m.atk || 0) - fa), bV = 1 + suave((m.vida || 0) - fv), se = Math.sqrt(esc);
      if (igual) { var qp = REGLAS.quitaParte / 100, qm = REGLAS.quitaMax; bA = (1 + suave(m.atk || 0)) * (1 - Math.min(qm, fa) * qp); bV = (1 + suave(m.vida || 0)) * (1 - Math.min(qm, fv) * qp); }
      var xA = bA * se, xV = bV * se, T = igual ? REGLAS.topeJugadores : REGLAS.topeStat;
      topes[lado] = { atk: Math.round(Math.min(T, xA) * 100) / 100, vida: Math.round(Math.min(T, xV) * 100) / 100, sinTopeAtk: Math.round(xA * 100) / 100, sinTopeVida: Math.round(xV * 100) / 100, tocado: xA > T || xV > T,
        pedidoAtk: Math.round(m.atk || 0), pedidoVida: Math.round(m.vida || 0) };
      return { a: Math.min(T, xA), v: Math.min(T, xV) };
    }
    var sA = stats(mA, mD, op.escalaA, 'A'), sD = stats(mD, mA, op.escalaD, 'D');
    function grupos(comp, pos, s, m, extraVida, lado) {
      return Object.keys(comp || {}).filter(function (k) { return comp[k] > 0 && K[k] && K[k].ataque > 0; }).map(function (k) {
        var c = K[k], asd = ASEDIO[k] ? 1 + Math.min(10, (m.asedio || 0) / 100) : 1;
        return { tipo: k, n: +comp[k], ini: +comp[k], pos: pos, lado: lado, vel: c.velocidad, dist: !!c.distancia,
          rango: c.rango + (extraVida > 1 && c.distancia ? 20 * Math.min(100, op.muralla || 0) * ignMuro : 0),
          atk: c.ataque * REGLAS.factorDano * s.a * asd * hClase(lado, k, 'atk') * (0.9 + azar() * 0.2), vida: c.vida * s.v * extraVida * hClase(lado, k, 'vida') * (lado === 'D' && MAQUINA[k] ? 0.4 : 1) * (lado === 'D' && VIDA_DEFENSA[k] ? VIDA_DEFENSA[k] : 1) * (lado === 'D' && op.casa ? REGLAS.casa : 1) }; /* v13.59: op.casa solo en ataques entre jugadores (el juez lo pone); bárbaros y campaña no cambian */
      });
    }
    var A = grupos(atk, 0, sA, mA, 1, 'A'), D = grupos(def, REGLAS.distancia, sD, mD, muro, 'D');
    if (op.fijas && op.fijas.v > 0) D.push({ tipo: 'defensas', lado: 'D', n: 100, ini: 100, pos: REGLAS.distancia, rango: 2000, vel: 0, dist: true,
      atk: Math.max(0, op.fijas.a) / 100 * Math.sqrt(Math.max(0.5, Math.min(4, +op.escalaD || 1))), vida: op.fijas.v / 100 * muro });
    function claseG(g) { return CLASE[g.tipo] || ''; }
    var GANA_FORM = { cuna: 'hostigamiento', hostigamiento: 'escudos', escudos: 'cuna' };
    function formar(G, f, rival) {
      var vf = f && GANA_FORM[f] === rival ? 1.25 : rival && GANA_FORM[rival] === f ? 0.85 : 1;
      G.forEach(function (g) { if (g.tipo === 'defensas') return; var c = claseG(g); g.atk *= vf;
        if (f === 'escudos' && c === 'inf') g.vida *= 1.25;
        if (f === 'hostigamiento') { if (g.dist) { g.rango += 300; g.atk *= 1.1; } if (c === 'inf') g.vida *= 0.9; }
        if (f === 'cuna') { if (c === 'cab') g.vida *= 0.9; if ((CAPA[g.tipo] || 3) <= 3) g.cuna = 1.2; }
        if (f === 'asedio' && c === 'asedio') { g.muroX = 1.5; g.vida *= 0.85; } });
    }
    formar(A, op.formA, op.formD); formar(D, op.formD, op.formA);
    var HAB_R = { grito: { r: 2, dur: 2, atk: 1.5 }, golpe: { r: 2, dur: 1, atk: 1.8 }, escudo: { r: 2, dur: 2, recibe: 0.6 }, curar: { r: 3, cura: 0.15 },
      lluvia: { r: 2, dano: 0.3, a: 'dist' }, rayo: { r: 2, dano: 0.2, a: 'grupos' }, canon: { r: 3, dano: 0.35, a: 'fuerte' }, bomba: { r: 2, dano: 0.12, a: 'todos' } };
    function listaHab(lst, una) { lst = Array.isArray(lst) && lst.length ? lst : [una]; return lst.slice(0, 3).map(function (h, i) { return HAB_R[h] ? { h: h, r: HAB_R[h].r + 2 * i } : null; }).filter(Boolean); }
    var habsL = { A: listaHab(op.habsA, op.habA), D: listaHab(op.habsD, op.habD) };
    var buffAtk = { A: { hasta: 0, x: 1 }, D: { hasta: 0, x: 1 } }, buffRec = { A: { hasta: 0, x: 1 }, D: { hasta: 0, x: 1 } };
    var critL = { A: Math.min(0.2, (mA.combate || 0) / 4500), D: Math.min(0.2, (mD.combate || 0) / 4500) }, crits = { A: 0, D: 0 };
    var usadas = { A: [], D: [] }, hecho = { A: {}, D: {} }, recibido = { A: {}, D: {} };
    var registro = op.registro ? [] : null, matas = { A: {}, D: {} }, brecha = 0, defG = null, evR = [], rActual = 0;
    function puertaEnPie() { return !!(defG && defG.n > 50); }
    function usarHab(lado, propios, enemigos, r) { habsL[lado].forEach(function (u) { if (u.r === r) usarUna(lado, u.h, propios, enemigos, r); }); }
    function usarUna(lado, h, propios, enemigos, r) {
      var d = HAB_R[h]; evR.push({ t: 'hab', l: lado, h: h }); usadas[lado].push({ h: h, r: r });
      if (d.atk) buffAtk[lado] = { hasta: r + d.dur - 1, x: Math.max(buffAtk[lado].hasta >= r ? buffAtk[lado].x : 1, d.atk) };
      if (d.recibe) buffRec[lado] = { hasta: r + d.dur - 1, x: Math.min(buffRec[lado].hasta >= r ? buffRec[lado].x : 1, d.recibe) };
      if (d.cura) propios.forEach(function (g) { if (g.tipo !== 'defensas') g.n = Math.min(g.ini, g.n + (g.ini - g.n) * d.cura); });
      if (d.dano) { var tot = 0; propios.forEach(function (g) { tot += g.n * Math.max(0, g.atk); }); tot *= d.dano;
        if (muroCierra(lado)) { var mm = Math.min(defG.n, tot / Math.max(1, defG.vida)); defG.n -= mm; return; } /* v13.78: el poder del héroe atacante choca con la muralla */
        var obj = enemigos.filter(function (e) { return e.tipo !== 'defensas' && e.n > 0.5; });
        if (d.a === 'dist') { var ds = obj.filter(function (e) { return e.dist; }); if (ds.length) obj = ds; }
        if (d.a === 'fuerte' || d.a === 'grupos') obj = obj.sort(function (x, y) { return y.n * y.atk - x.n * x.atk; }).slice(0, d.a === 'fuerte' ? 1 : 4);
        obj = enemigos.filter(function (e) { return e.tipo !== 'defensas' && e.n > 0.5; }).sort(porEscudo); /* v10.48: el escudo por Tier manda también aquí */
        obj.forEach(function (e) { if (!(tot > 1e-9)) return; var m = Math.min(e.n, tot / Math.max(1, e.vida)); e.n -= m; tot -= m * Math.max(1, e.vida); matas[lado].heroe = (matas[lado].heroe || 0) + m; }); }
    }
    function vivos(g) { return g.filter(function (x) { return x.n > 0.5; }); }
    /* v13.78 (dueño: «primero tiene que morir toda la muralla para que él me empiece a tocar mis tropas»): mientras la muralla del defensor
       esté en pie (hasta que caiga entera), el ATACANTE solo puede pegarle a la muralla; las tropas del defensor disparan desde detrás. */
    function muroCierra(lado) { return lado === 'A' && !!defG && defG.n > 0.5; } /* hasta que caiga TODA la muralla (no solo la brecha) */
    function cerca(g, lista) { var m = null, dm = 1e18; lista.forEach(function (e) { var dd = Math.abs(e.pos - g.pos); if (dd < dm) { dm = dd; m = e; } }); return m; }
    function mover(propios, enemigos, dir) {
      propios.forEach(function (g) { var o = (g.tipo === 'ariete' || muroCierra(g.lado)) && defG && defG.n > 0.5 && enemigos.indexOf(defG) >= 0 ? defG : cerca(g, enemigos); /* v13.78: con la muralla en pie, el atacante va a por ella */ if (!o) return;
        var dd = Math.abs(g.pos - o.pos); if (dd > g.rango) g.pos += Math.min(g.vel, dd - g.rango * 0.5) * dir; });
    }
    function disparar(propios, enemigos, golpes) {
      propios.forEach(function (g) {
        var a = enemigos.filter(function (e) { return Math.abs(g.pos - e.pos) <= g.rango && (!muroCierra(g.lado) || e.tipo === 'defensas'); }); if (!a.length || g.atk <= 0) return; /* v13.78 */
        var obj = null;
        if (g.dist) { var ds = a.filter(function (e) { return e.dist; }); if (ds.length) obj = ds.sort(function (x, y) { return Math.abs(g.pos - x.pos) - Math.abs(g.pos - y.pos); })[0]; }
        if (!obj) obj = a.sort(function (x, y) { return Math.abs(g.pos - x.pos) - Math.abs(g.pos - y.pos); })[0];
        var mR = (g.cuna && rActual <= 3 ? g.cuna : 1) * (buffAtk[g.lado].hasta >= rActual ? buffAtk[g.lado].x : 1);
        if (critL[g.lado] > 0 && azar() < critL[g.lado]) { mR *= 1.4; crits[g.lado]++; }
        golpes.push({ obj: obj, dano: g.n * g.atk * mR, enemigos: enemigos, tipoAt: g.tipo, ladoAt: g.lado, distAt: g.dist, muroX: g.muroX || 1, posAt: g.pos, rangoAt: g.rango });
      });
    }
    function xmDe(x, o, pie) {
      return (o.tipo === 'defensas' ? (ASEDIO[x.tipoAt] ? (x.tipoAt === 'ariete' ? 6 : 2.5) * x.muroX : ROMPE_DEFENSAS[x.tipoAt] || 0.5) : precision(x.tipoAt, o.tipo) * (CAZA_DIST[x.tipoAt] && CLASE[o.tipo] === 'dist' ? CAZA_DIST[x.tipoAt] : 1))
        * armadura(o.tipo, x.tipoAt)
        * (buffRec[o.lado].hasta >= rActual ? buffRec[o.lado].x : 1)
        * (o.tipo === 'ariete' && o.lado === 'A' && x.tipoAt === 'defensas' ? 0.5 : 1) /* el ariete avanza bajo su techo solo cuando ataca · v14.44 (dueño): el techo lo protege de la muralla y sus torres, no de las tropas a distancia (era el mejor escudo aunque no hubiera muralla) */
        * (pie && o.lado === 'D' && o.tipo !== 'defensas' ? (x.distAt || ASEDIO[x.tipoAt] ? 1 : 0.6) / 1.3 : 1);
    }
    /* fuego simultáneo: los golpes del mismo bando caen a la vez; las bajas se reparten según el daño de cada uno; lo que sobra pasa al
       siguiente enemigo a su alcance, por capas (igual que el v1) */
    function aplicar(gs) {
      var pie = puertaEnPie();
      var pend = gs.map(function (x) {
        /* v10.48: escudo por Tier: las tropas enemigas, todas, de T1 a T4; la muralla (defensas) solo si está a su alcance:
           el ariete la golpea primero, los demás después de las tropas */
        var tr = x.enemigos.filter(function (e) { return e.n > 0.5 && e.tipo !== 'defensas'; }).sort(ORDEN_PROPIO[x.tipoAt] || porEscudo); /* v11.29: Sombra y Arqueras del Alba eligen su blanco */
        var mu = x.enemigos.filter(function (e) { return e.n > 0.5 && e.tipo === 'defensas' && Math.abs(e.pos - x.posAt) <= x.rangoAt + 1e-6; });
        var l = muroCierra(x.ladoAt) ? (igual ? mu.concat(tr) : mu) : x.tipoAt === 'ariete' || ROMPE_DEFENSAS[x.tipoAt] ? mu.concat(tr) : tr.concat(mu); /* v13.78: con la muralla en pie, lo que sobra no pasa a las tropas */
        return { x: x, l: l, i: 0, dmg: x.dano };
      });
      for (var vuelta = 0; vuelta < 40; vuelta++) {
        var objs = [], porO = [];
        pend.forEach(function (p) { while (p.i < p.l.length && p.l[p.i].n <= 0.5) p.i++; if (!(p.dmg > 1e-9) || p.i >= p.l.length) return;
          var o = p.l[p.i], k = objs.indexOf(o); if (k < 0) { k = objs.length; objs.push(o); porO.push([]); } porO[k].push({ p: p, ef: p.dmg * xmDe(p.x, o, pie) }); });
        if (!objs.length) break;
        objs.forEach(function (o, k) {
          var lst = porO[k], tot = 0; lst.forEach(function (q) { tot += q.ef; }); if (!(tot > 0)) { lst.forEach(function (q) { q.p.dmg = 0; }); return; }
          var mata = Math.min(o.n, tot / o.vida), usado = mata * o.vida / tot; o.n -= mata;
          lst.forEach(function (q) { var x = q.p.x, parte = q.ef / tot;
            if (o.tipo !== 'defensas') matas[x.ladoAt][x.tipoAt] = (matas[x.ladoAt][x.tipoAt] || 0) + mata * parte;
            hecho[x.ladoAt][x.tipoAt] = (hecho[x.ladoAt][x.tipoAt] || 0) + q.ef * usado; recibido[o.lado][o.tipo] = (recibido[o.lado][o.tipo] || 0) + q.ef * usado;
            q.p.dmg = usado >= 1 - 1e-12 ? 0 : q.p.dmg * (1 - usado); });
        });
      }
    }
    function cuentaTropas(G) { return G.reduce(function (t, g) { return t + (g.tipo === 'defensas' ? 0 : Math.max(0, g.n)); }, 0); }
    function fotoRonda(rr) { return { r: rr, a: Math.round(cuentaTropas(A)), d: Math.round(cuentaTropas(D)), m: defG ? Math.round(Math.max(0, defG.n)) : null, ev: evR.slice(0, 6) }; }
    var umbral = op.retirada == null ? REGLAS.retiradaDefecto : Math.max(0, Math.min(100, +op.retirada || 0)); if (umbral > 0) umbral = Math.max(REGLAS.retiradaMin, umbral);
    var iniTotA = cuentaTropas(A), retirada = 0, tablas = 0, r = 0;
    /* v14.48: fuerza que le queda a un ejército (cuánto pega × cuánto aguanta, sin la muralla) */
    function fuerzaDe(G) { return G.reduce(function (t, g) { return t + (g.tipo === 'defensas' ? 0 : Math.max(0, g.n) * Math.sqrt(Math.max(0, g.atk) * Math.max(0, g.vida))); }, 0); }
    var fuerza0 = Math.max(1e-9, fuerzaDe(A), fuerzaDe(D));
    defG = D.filter(function (g) { return g.tipo === 'defensas'; })[0] || null;
    if (registro) registro.push(fotoRonda(0));
    for (r = 1; r <= RR; r++) {
      var va = vivos(A), vd = vivos(D); if (!va.length || !vd.length) { r--; break; }
      rActual = r; evR = [];
      usarHab('A', va, vd, r); usarHab('D', vd, va, r); va = vivos(A); vd = vivos(D); if (!va.length || !vd.length) { if (registro) registro.push(fotoRonda(r)); break; }
      if (igual) { /* v14.36: los dos avanzan a la vez (antes el defensor se movía el último, viendo ya al atacante más cerca, y pegaba antes) */
        var p0 = va.map(function (g) { return g.pos; }); mover(va, vd, 1); var p1 = va.map(function (g) { return g.pos; }); va.forEach(function (g, i) { g.pos = p0[i]; }); mover(vd, va, -1); va.forEach(function (g, i) { g.pos = p1[i]; });
      } else { mover(va, vd, 1); mover(vd, va, -1); }
      var iniA = (mA.combate || 0) > (mD.combate || 0), iniD = (mD.combate || 0) > (mA.combate || 0);
      if (r === 1) { iniA = false; iniD = !igual; }
      var gA = [], gD = [];
      if (iniA) { disparar(va, vd, gA); aplicar(gA); disparar(vivos(D), va, gD); aplicar(gD); }
      else if (iniD && r === 1) { disparar(vd, va, gD); disparar(va, vd, gA); aplicar(gD); aplicar(gA); } /* v10.82 (dueño): en la ronda 1 dispara primero el defensor, pero los atacantes que estaban a tiro disparan igual aunque caigan en esa descarga */ else if (iniD) { disparar(vd, va, gD); aplicar(gD); disparar(vivos(A), vd, gA); aplicar(gA); }
      else { disparar(va, vd, gA); disparar(vd, va, gD); aplicar(gA.concat(gD)); }
      if (defG && !brecha && defG.n <= 50) { brecha = r; evR.push({ t: 'brecha' }); D.forEach(function (g) { if (g.tipo !== 'defensas') g.vida /= muro; }); }
      /* retirada: al final de la ronda, si el atacante ya perdió su umbral y el defensor sigue en pie, se va con los que le quedan */
      var restA = cuentaTropas(A);
      if (umbral > 0 && iniTotA > 0 && vivos(D).length && restA > 0.5 && (1 - restA / iniTotA) * 100 >= umbral) {
        /* v14.48 (ataques entre jugadores): al llegar al % de bajas se mira cómo va el rival. Si van iguales y la muralla ya cayó, es EMPATE; si el atacante va
           ganando, sigue hasta el final; si va perdiendo, se retira como siempre. Antes el atacante se iba siempre y la defensa ganaba casi todos los combates parejos. */
        var dif = igual && !(defG && defG.n > 0.5) ? (fuerzaDe(A) - fuerzaDe(D)) / fuerza0 : -1;
        if (dif > REGLAS.igualados) { if (registro) registro.push(fotoRonda(r)); continue; }
        if (dif >= -REGLAS.igualados) { tablas = r; evR.push({ t: 'empate' }); if (registro) registro.push(fotoRonda(r)); break; }
        retirada = r; evR.push({ t: 'retirada' }); if (registro) registro.push(fotoRonda(r)); break; }
      if (registro) registro.push(fotoRonda(r));
    }
    r = Math.max(0, Math.min(RR, r));
    var quedanA = vivos(A), quedanD = vivos(D);
    /* v14.04: la muralla (0-100 %) va con 2 decimales: con topes grandes, medio punto son miles de defensas que deben morir */
    function resumen(g) { var o = {}; g.forEach(function (x) { if (x.tipo === 'defensas') { var q = x.n > 0.5 ? Math.round(x.n * 100) / 100 : 0; o.defensas = { ini: Math.round(x.ini), quedan: q, perdidos: Math.max(0, Math.round((x.ini - q) * 100) / 100) }; return; } o[x.tipo] = { ini: Math.round(x.ini), quedan: Math.round(Math.max(0, x.n)), perdidos: Math.max(0, Math.round(x.ini) - Math.round(Math.max(0, x.n))) }; }); return o; }
    var iA = 0, fA = 0, iD = 0, fD = 0; A.forEach(function (x) { iA += x.ini; fA += Math.max(0, x.n); }); D.forEach(function (x) { iD += x.ini; fD += Math.max(0, x.n); });
    var resultado, motivo;
    if (!A.length) { resultado = 'derrota'; motivo = { c: 'sin_atacantes', r: 0 }; }
    else if (!quedanD.length) { resultado = 'victoria'; motivo = { c: D.length ? 'defensores_eliminados' : 'sin_defensa', r: r }; }
    else if (!quedanA.length) { resultado = 'derrota'; motivo = { c: 'atacantes_eliminados', r: r }; }
    else if (tablas) { resultado = 'empate'; motivo = { c: 'igualados', r: tablas, umbral: umbral, perdA: Math.round((1 - cuentaTropas(A) / Math.max(1, iniTotA)) * 100), quedanD: Math.round(cuentaTropas(D)), quedanA: Math.round(cuentaTropas(A)) }; }
    else if (retirada) { resultado = 'retirada'; motivo = { c: 'retirada', r: retirada, umbral: umbral, perdA: Math.round((1 - fA / Math.max(1, iA)) * 100) }; }
    else { resultado = 'empate'; motivo = { c: 'rondas_agotadas', r: r, quedanD: Math.round(cuentaTropas(D)), quedanA: Math.round(cuentaTropas(A)), muroEnPie: !!(defG && defG.n > 0.5) }; }
    function red(o) { var x = {}; Object.keys(o).forEach(function (k) { x[k] = Math.round(o[k]); }); return x; }
    var salida = { v: 2, gano: resultado === 'victoria', resultado: resultado, motivo: motivo, rondas: r, atk: resumen(A), def: resumen(D),
      perdA: iA ? 1 - fA / iA : 0, perdD: iD ? 1 - fD / iD : 0, topes: topes };
    if (registro) {
      salida.registro = registro; salida.matasA = red(matas.A); salida.matasD = red(matas.D); salida.brecha = brecha; salida.crits = crits; salida.retirada = retirada;
      salida.formA = op.formA || null; salida.formD = op.formD || null; salida.habA = habsL.A[0] ? habsL.A[0].h : null; salida.habD = habsL.D[0] ? habsL.D[0].h : null;
      salida.habsA = habsL.A.map(function (u) { return u.h; }); salida.habsD = habsL.D.map(function (u) { return u.h; });
      salida.usadas = usadas; salida.hecho = { A: red(hecho.A), D: red(hecho.D) }; salida.recibido = { A: red(recibido.A), D: red(recibido.D) };
      salida.factores = { A: { poder: 1, heroe: 1, esc: Math.round(Math.max(0.5, Math.min(4, +op.escalaA || 1)) * 100) / 100, crit: Math.round(critL.A * 1000) / 10, atkX: topes.A.atk, vidaX: topes.A.vida },
        D: { poder: 1, heroe: 1, esc: Math.round(Math.max(0.5, Math.min(4, +op.escalaD || 1)) * 100) / 100, crit: Math.round(critL.D * 1000) / 10, atkX: topes.D.atk, vidaX: topes.D.vida } };
      if (igual) salida.factores.igual = 1;
      if (hX.A || hX.D) salida.heroes2 = { A: hX.A ? { cls: hX.A.cls, muro: Math.min(50, +hX.A.muro || 0) } : null, D: hX.D ? { cls: hX.D.cls } : null }; /* heroes-v2: lo que aplicaron los héroes (para el informe) */
    }
    return salida;
  }
  var api = { simular: simular, REGLAS: REGLAS, DEF: DEF, PEN: PEN, precision: precision, suave: suave, armadura: armadura, version: 2 };
  return api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined' && module.exports && !module.exports.simularRondas) module.exports = TkCombate2;
