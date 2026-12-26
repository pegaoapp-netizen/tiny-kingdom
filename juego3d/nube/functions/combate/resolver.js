/* Brother Kingdom · EL JUEZ DE LAS BATALLAS (servidor). Fase 1 del combate nuevo.
 * El servidor decide cada ataque UNA sola vez, con el motor del juego (motor.js, generado desde js/juego.js),
 * la foto del atacante guardada al marchar (tropasA, mhA, esc) y lo que el defensor tiene publicado en aldeas/{uid}.
 * Los teléfonos ya no escriben ni el resultado, ni el botín, ni las bajas, ni los puntos: solo lo leen.
 */
'use strict';
const EQ = require('../seguridad/equipo.js'); /* v12.34 */
const M = require('./motor.js');
const H2 = require('../heroes/servidor.js'), HD = require('../heroes/datos.js'); /* heroes-v2 */
const CAB = require('../caballeros/servidor.js');
const FORT = require('./fortaleza.js'); /* v15.11: Fortaleza del Torneo */
const SEG = require('../seguridad/guardian.js'); const EVS = require('../seguridad/eventos.js'); /* v12.72: torneos de Liquidación del dueño */
let FVR = null; try { FVR = require('firebase-admin').firestore.FieldValue; } catch (e) { FVR = null; } /* mejora-seguridad fase 2: las tropas de cada lado no pueden pasar de su libro de confianza */ /* v11.06: los bonos de los caballeros los calcula el servidor con su registro */

/* rama combate-v2: true = el servidor decide con el motor v2 (js/tk-combate2.js). false = motor v1, como en main. */
const MOTOR_V2 = true;
const TOPE_TROPAS = 1e12, TOPE_ESCALA = [0.5, 4], TOPE_BONO_HEROE = 40000;
const RECURSOS = ['oro', 'comida', 'madera', 'piedra'];
const FORMACIONES = ['equilibrada', 'cuna', 'escudos', 'hostigamiento', 'asedio'], HABS = ['grito', 'golpe', 'escudo', 'curar', 'lluvia', 'rayo', 'canon', 'bomba'];
function deLista(v, lista) { return lista.indexOf(String(v || '')) >= 0 ? String(v) : null; }
/* v10.25: la misma semana que el juego (empieza el lunes) */
function semana(ms) { return Math.floor((ms / 86400000 + 3) / 7); }
/* valor de un ejército con los números base (para vigilar saltos imposibles) */
function valorEj(t) { let v = 0; Object.keys(t || {}).forEach(function (k) { v += (t[k] || 0) * M.valorUnidadTipo(k); }); return v; }
/* VIGILANCIA: si una marcha vale más de SALTO veces el ejército más grande que este jugador llevó en las últimas 24 h, queda anotada
   para que la revise el dueño (no se le quita nada: comprar tropas con gemas también da saltos grandes). */
const SALTO = 5, VENTANA = 86400000;
function ent(v, mn, mx) { v = Math.floor(+v); if (!isFinite(v)) v = mn; return Math.max(mn, Math.min(mx, v)); }
function num(v, mn, mx) { v = +v; if (!isFinite(v)) v = 0; return Math.max(mn, Math.min(mx, v)); }
function limpiarTropas(t) { const o = {}; Object.keys(t || {}).slice(0, 40).forEach(function (k) { const q = ent(t[k], 0, TOPE_TROPAS); if (q > 0 && M.COMBATE_KOC[k] && M.COMBATE_KOC[k].ataque > 0) o[k] = q; }); return o; }
/* los bonos del héroe vienen del teléfono del atacante: se aceptan dentro de los mismos topes que tiene hoy el juego */
function bonosHeroe(h) {
  if (!h) return null;
  /* v10.34 (auditoría): topes realistas. Hoy un héroe nivel 500 con 6 piezas míticas forja 15 y 2 comandantes llega a ~+9.100 % de ataque y ~+8.300 % de vida.
     Si salen armaduras más fuertes, sube TOPE_BONO_HEROE (antes +50.000 %).
     v14.41 (dueño): 12.000 → 40.000: con las armaduras especiales más fuertes, 3 caballeros fuertes con Nieve Eterna llegan a ~+32.700 % de ataque. */
  const m = M.multDeDatos({ a: num(h.a, 0, TOPE_BONO_HEROE), v: num(h.v, 0, TOPE_BONO_HEROE), fa: num(h.fa, 0, 95), fv: num(h.fv, 0, 95), c: num(h.c, 0, 3000), s: num(h.s, 0, 6) });
  m.asedio = num(h.as, 0, 1000); m.muro = num(h.mu, 0, 100);
  return m;
}

/* Decide la batalla. Mismas reglas que decidirAtaque/resolverBatalla del juego cuando el atacante pelea contra lo publicado. */
/* v10.37: quién defiende según la ficha de defensa (defensas/{uid}): disponibles − (en marcha + guarnición + regresando + en el mapa).
   Las heridas (Enfermería), los refuerzos de aliados y las invocadas no están en «disponibles»: se apuntan para el informe con su motivo. */
const MOTIVOS_FUERA = ['marcha', 'guarnicion', 'regreso', 'pve'];
function defensaDe(dd) {
  const disp = limpiarTodo(dd.disp), part = {}, excl = {}, f = dd.fuera || {};
  MOTIVOS_FUERA.forEach(function (m) { excl[m] = limpiarTodo(f[m]); });
  Object.keys(disp).forEach(function (k) { let fuera = 0; MOTIVOS_FUERA.forEach(function (m) { fuera += excl[m][k] || 0; }); const n = Math.max(0, disp[k] - fuera); if (n > 0) part[k] = n; });
  excl.heridos = limpiarTodo(dd.her); excl.refuerzos = limpiarTodo(dd.ref); excl.invocadas = limpiarTodo(dd.inv);
  return { disp: disp, part: part, excl: excl, off: !!dd.off };
}
function limpiarTodo(t) { const o = {}; Object.keys(t || {}).slice(0, 40).forEach(function (k) { const q = ent(t[k], 0, TOPE_TROPAS); if (q > 0 && M.COMBATE_KOC[k]) o[k] = q; }); return o; }
/* la ficha de defensa vale si es tan nueva como la pública (−10 min de margen); si no (un teléfono con el juego viejo), se usa la pública */
const MARGEN_FICHA = 600000;
/* heroes-v2: los HÉROES estrategas (ficha heroes2/{uid} del servidor). Sin héroes: null y la batalla es exactamente la de antes. */
function bonosH2(g) { return g && HD.hayBonos(g) ? { cls: g.cls, muro: g.muro } : null; }
const TOPE_MARCHA_DESDE = Date.UTC(2026, 11, 20); /* v14.63: las marchas de antes salieron con las reglas viejas */
function mezclaHabs(g, viejas) { if (!g || !g.habs || !g.habs.length) return viejas; const l = g.habs.filter(function (h) { return HABS.indexOf(h) >= 0; }); (viejas || []).forEach(function (h) { if (l.length < 3 && h) l.push(h); }); return l.slice(0, 3); }
function decidir(ataque, aldea, formDef, defDoc, ahora, h2) {
  formDef = formDef || {};
  const esp = (aldea && aldea.espia) || {}, id = String(ataque.id || '');
  const ficha = defDoc && +defDoc.t > 0 && (!aldea || !(+aldea.actualizado > 0) || +defDoc.t >= +aldea.actualizado - MARGEN_FICHA) ? defensaDe(defDoc) : null;
  const san = !!esp.san || !!(ficha && ficha.off);
  let fuente = san ? 'off' : ficha ? 'defensas' : esp.tropas ? 'espia' : 'estimado';
  const atk = limpiarTropas(ataque.tropasA);
  const dDef = ent((aldea && aldea.defensa) || ataque.defensa || 1, 1, 9007199254740000);
  const multA = bonosHeroe(ataque.mhA); let multD = esp.hd ? bonosHeroe(esp.hd) : null;
  /* v13.72 · v13.74: potenciadores de defensa del defensor (espia.pd = lista de { v: % vida, fa: % menos ataque enemigo, fv: % menos vida enemigo, h: hasta cuándo }).
     Se suman los activos con topes (+200 % vida, −20 % ataque y −20 % vida del enemigo); ninguno puede durar más de 7 días desde que se publicó. */
  const pd = Array.isArray(esp.pd) ? esp.pd.slice(0, 8) : [], actuD = +(aldea && aldea.actualizado) || 0;
  if (!esp.san && pd.length) {
    let pv = 0, pfa = 0, pfv = 0;
    pd.forEach(function (x) { if (!x || typeof x !== 'object' || !(+x.h > ahora) || (actuD && +x.h > actuD + 7 * 86400000 + 3600000)) return; pv += num(x.v, 0, 130); pfa += num(x.fa, 0, 20); pfv += num(x.fv, 0, 20); });
    pv = Math.min(200, pv); pfa = Math.min(20, pfa); pfv = Math.min(20, pfv);
    if (pv > 0 || pfa > 0 || pfv > 0) { multD = multD || M.multDeDatos({}); multD.vida += pv; multD.foeAtk = Math.min(95, multD.foeAtk + pfa); multD.foeVida = Math.min(95, multD.foeVida + pfv); }
  }
  let fijas = esp.fd && +esp.fd.v > 0 ? { a: num(esp.fd.a, 0, 1e18), v: num(esp.fd.v, 0, 1e18), t: ent(esp.fd.t, 0, 1000), m: ent(esp.fd.m, 0, 100), p: esp.fd.p == null ? 100 : num(esp.fd.p, 0, 100) } : null;
  let def, sinDefensa = false;
  if (san) { def = M.ejercitoDePoder(1); fijas = null; }                       // santuario: la villa no defiende
  else if (ficha) { def = JSON.parse(JSON.stringify(ficha.part)); if (!Object.keys(def).length && !fijas) sinDefensa = true; } /* v10.37: todas sus tropas en la ciudad */
  else if (esp.tropas) { def = limpiarTropas(esp.tropas); if (!Object.keys(def).length && !fijas) sinDefensa = true; }
  else def = M.ejercitoDePoder(dDef);             // sin datos de tropas: ejército de su poder
  /* v10.32 (auditoría): sin héroe defensor publicado no hay habilidades de defensa (antes se usaba lo último guardado en formaciones/{uid}) */
  const sinHeroeD = !esp.hd;
  let sim;
  if (!Object.keys(atk).length) sim = { gano: false, rondas: 0, atk: {}, def: {}, perdA: 0, perdD: 0 };
  else if (sinDefensa) sim = { gano: true, rondas: 0, atk: {}, def: {}, perdA: 0, perdD: 0 };
  else {
    sim = (MOTOR_V2 ? M.simularV2 : M.simularRondas)(atk, def, { igual: !san /* v14.36 (dueño): mismas reglas para los dos (antes casa: +25 % de vida al defensor) */, retirada: ataque.retA == null ? null : ent(ataque.retA, 0, 100), multA: multA, multD: multD, muralla: ent(esp.muralla, 0, 100), escalaA: num(ataque.esc || 1, TOPE_ESCALA[0], TOPE_ESCALA[1]), escalaD: san ? 1 : num(esp.esc || 1, TOPE_ESCALA[0], TOPE_ESCALA[1]), /* v10.33: investigación y armaduras del defensor */ fijas: fijas, azar: M.azarDe(id), registro: true,
      formA: deLista(ataque.formA, FORMACIONES), habA: deLista(ataque.habA, HABS), habsA: mezclaHabs(h2 && h2.gA, Array.isArray(ataque.habsA) ? ataque.habsA.slice(0, 6).map(function (h) { return deLista(h, HABS); }).filter(Boolean).slice(0, 3) : null), heroesA: bonosH2(h2 && h2.gA), heroesD: san ? null : bonosH2(h2 && h2.gD), formD: san ? null : deLista(formDef.form, FORMACIONES), habD: san || sinHeroeD ? null : deLista(formDef.hab, HABS), habsD: san ? null : mezclaHabs(h2 && h2.gD, sinHeroeD || !Array.isArray(formDef.habs) ? null : formDef.habs.slice(0, 6).map(function (h) { return deLista(h, HABS); }).filter(Boolean).slice(0, 3)) }); /* v10.28: hasta 3 héroes en defensa */ /* v10.26 */
    /* v1: perder = cae toda la marcha. v2: solo caen las que murieron de verdad; en retirada o empate los supervivientes vuelven */
    if (!sim.gano && sim.v !== 2) Object.keys(sim.atk).forEach(function (k) { sim.atk[k].perdidos = sim.atk[k].ini; sim.atk[k].quedan = 0; }), sim.perdA = Object.keys(sim.atk).length ? 1 : 0;
  }
  if (!sim.atk || !Object.keys(sim.atk).length) { sim.atk = {}; Object.keys(atk).forEach(function (k) { const p = sim.gano ? 0 : atk[k]; sim.atk[k] = { ini: atk[k], perdidos: p, quedan: atk[k] - p }; }); if (!sim.gano && Object.keys(atk).length) sim.perdA = 1; }
  const ladoD = sim.def || {};
  const limpio = !!sim.gano && Object.keys(ladoD).every(function (k) { return k === 'defensas' || !(ladoD[k].quedan > 0); });
  /* v10.34 (auditoría): nunca más de lo que el defensor tiene ahora en su ficha (antes valía lo que pidió el teléfono del atacante al salir) */
  const recD = esp.rec && typeof esp.rec === 'object' ? esp.rec : null;
  const botin = {}; RECURSOS.forEach(function (k) { const pide = ent((ataque.botin || {})[k], 0, 1e15); botin[k] = limpio ? (recD && recD[k] != null ? Math.min(pide, ent(recD[k], 0, 1e15)) : pide) : 0; });
  const perdA = {}, perdD = {}, iniA = {}, iniD = {}; let luchA = 0, muertosA = 0, luchD = 0, muertosD = 0;
  let supervivA = 0;
  Object.keys(sim.atk).forEach(function (k) { supervivA += Math.max(0, ent(sim.atk[k].ini, 0, TOPE_TROPAS) - ent(sim.atk[k].perdidos, 0, TOPE_TROPAS)); perdA[k] = ent(sim.atk[k].perdidos, 0, TOPE_TROPAS); iniA[k] = ent(sim.atk[k].ini, 0, TOPE_TROPAS); luchA += ent(sim.atk[k].ini, 0, TOPE_TROPAS); muertosA += perdA[k]; });
  Object.keys(ladoD).forEach(function (k) { if (k === 'defensas') return; perdD[k] = ent(ladoD[k].perdidos, 0, TOPE_TROPAS); iniD[k] = ent(ladoD[k].ini, 0, TOPE_TROPAS); luchD += ent(ladoD[k].ini, 0, TOPE_TROPAS); muertosD += perdD[k]; });
  const resultado = sim.resultado || (sim.gano ? 'victoria' : 'derrota');
  const res = { motor: sim.v === 2 ? 2 : 1, resultado: resultado, motivo: sim.motivo || { c: sim.gano ? 'defensores_eliminados' : 'derrota_v1', r: ent(sim.rondas, 0, 20) }, retirada: ent(sim.retirada || 0, 0, 20), topes: sim.topes || null,
    supervivA: 0, gano: !!sim.gano, botin: botin, bajas: Math.round(num(sim.perdA, 0, 1) * 100) / 100, defensa: dDef, resuelto: true, juez: 'servidor',
    rondas: ent(sim.rondas, 0, 20), liq: ent(M.liqDeBajas(ladoD), 0, 1e12), liqD: ent(M.liqDeBajas(sim.atk), 0, 1e12) /* v14: el que defiende también puntúa por las tropas del atacante que mata */, perdA: perdA, perdD: perdD, iniA: iniA, iniD: iniD, luchA: luchA, muertosA: Math.min(muertosA, luchA), luchD: luchD, muertosD: Math.min(muertosD, luchD) };
  res.supervivA = supervivA;
  /* v10.26: registro por ronda y datos del informe nuevo (compactos: como mucho 21 rondas) */
  if (sim.registro) { res.registro = sim.registro.slice(0, 21); res.matasA = sim.matasA || {}; res.matasD = sim.matasD || {}; res.brecha = ent(sim.brecha, 0, 20); res.crits = { A: ent((sim.crits || {}).A, 0, 1e6), D: ent((sim.crits || {}).D, 0, 1e6) }; res.formA = sim.formA || 'equilibrada'; res.formD = sim.formD || 'equilibrada'; res.habA = sim.habA || null; res.habD = sim.habD || null; res.habsA = sim.habsA || []; res.habsD = sim.habsD || []; res.heroesA = Array.isArray(ataque.heroesA) ? ataque.heroesA.slice(0, 2).map(function (h) { return String(h).slice(0, 20); }) : [];
    /* v10.32: lo que de verdad pasó, para el informe: habilidades usadas, daño hecho y recibido por tropa, multiplicadores y bonos del héroe de cada lado */
    res.usadas = sim.usadas || { A: [], D: [] }; res.hecho = sim.hecho || {}; res.recibido = sim.recibido || {}; res.factores = sim.factores || null;
    res.bonA = multA ? { a: multA.atk, v: multA.vida, fa: multA.foeAtk, fv: multA.foeVida } : null; res.bonD = multD ? { a: multD.atk, v: multD.vida, fa: multD.foeAtk, fv: multD.foeVida } : null; res.heroeD = esp.hd && esp.hd.h ? String(esp.hd.h).slice(0, 30) : null; }
  /* v10.37 (dueño, paso 1): INFORME CON NÚMEROS REALES para los dos lados (nunca «?» ni NaN) */
  res.informe = armarInforme(sim, ataque, esp, multA, multD, !san);
  // las torres que caen y lo que le queda al defensor en su ficha pública (para el siguiente que lo ataque)
  const cambiosAldea = {};
  if (fijas && ladoD.defensas) { const fdP = Math.max(0, Math.min(1, (ladoD.defensas.quedan || 0) / 100)); res.torresRotas = Math.round((ladoD.defensas.perdidos || 0) * 100) / 100; /* v14.04: con decimales */ if (fdP < 1) cambiosAldea['espia.fd'] = { a: Math.round(fijas.a * fdP), v: Math.round(fijas.v * fdP), t: fijas.t, m: fijas.m, p: Math.round(fijas.p * fdP) }; }
  /* v10.37: informe: de dónde salieron las tropas del defensor, cuántas tenía, cuántas pelearon y las que no, con su motivo */
  res.defInfo = { fuente: fuente, edad: ficha && ahora ? Math.max(0, ahora - +defDoc.t) : (aldea && +aldea.actualizado > 0 && ahora ? Math.max(0, ahora - +aldea.actualizado) : null),
    disp: ficha ? ficha.disp : null, part: san ? {} : JSON.parse(JSON.stringify(iniD)), excl: ficha ? ficha.excl : null, off: san };
  if (ficha && !san && muertosD > 0) { const nd = {}; Object.keys(ficha.disp).forEach(function (k) { nd[k] = Math.max(0, ficha.disp[k] - (perdD[k] || 0)); }); res.cambiosDefensa = { disp: nd }; } /* que no resuciten antes de que el defensor vuelva a entrar */
  if (esp.tropas && !san && muertosD > 0) { const quedan = {}; Object.keys(esp.tropas).forEach(function (k) { quedan[k] = Math.max(0, ent(esp.tropas[k], 0, TOPE_TROPAS) - (perdD[k] || 0)); }); cambiosAldea['espia.tropas'] = quedan; }
  return { res: res, cambiosAldea: cambiosAldea };
}

/* v10.37: los datos del informe. Los heridos siguen la misma regla que el teléfono:
   - los dos (v14.36): 30 % + 1 % por nivel de Enfermería (máx. 40 %) + lo que salve el set de su caballero (máx. 60 %)
   - el defensor lo publica en espia.emb[2] y el atacante en espia.emb[4], y nunca más que sus camas libres (espia.emb[3]) */
function pct(perdidos, lucharon) { return lucharon > 0 ? Number(((perdidos / lucharon) * 100).toFixed(1)) : 0; }
function ladoInforme(lado, fh, camas) {
  const detalleTropas = []; let lucharon = 0, sobrevivieron = 0, muertos = 0, heridos = 0, libres = camas == null ? Infinity : ent(camas, 0, TOPE_TROPAS);
  Object.keys(lado || {}).forEach(function (k) {
    if (k === 'defensas') return;
    const ini = ent(lado[k].ini, 0, TOPE_TROPAS), caidos = Math.min(ini, ent(lado[k].perdidos, 0, TOPE_TROPAS));
    let h = Math.min(caidos, Math.floor(caidos * fh)); if (h > libres) h = libres; libres -= h;
    const t = { tipo: k, lucharon: ini, sobrevivieron: ini - caidos, muertos: caidos - h, heridos: h, porcentajePerdida: pct(caidos, ini) };
    detalleTropas.push(t); lucharon += t.lucharon; sobrevivieron += t.sobrevivieron; muertos += t.muertos; heridos += t.heridos;
  });
  return { lucharon: lucharon, sobrevivieron: sobrevivieron, muertos: muertos, heridos: heridos, porcentajePerdida: pct(muertos + heridos, lucharon), detalleTropas: detalleTropas };
}
function armarInforme(sim, ataque, esp, multA, multD, igual) {
  /* v14.36: el atacante salva heridos igual que el defensor. ataque.embA = [parte, camas libres] de su ficha pública (lo pone el juez, no el teléfono al atacar) */
  const eA = Array.isArray(ataque.embA) ? ataque.embA : [], set = num((ataque.mhA || {}).he, 0, 0.6);
  const he = igual ? Math.min(0.6, (eA[0] == null ? 0.3 : num(eA[0], 0.3, 0.4)) + set) : set, emb = Array.isArray(esp.emb) ? esp.emb : [];
  const fhD = emb[2] == null ? 0.3 : num(emb[2], 0.3, 0.6), camasD = emb[3] == null ? null : emb[3];
  const cA = (multA && multA.combate) || 0, cD = (multD && multD.combate) || 0;
  const rondas = (sim.registro || []).slice(0, 21).map(function (f) {
    const r = ent(f.r, 0, 20);
    return { ronda: r, disparaPrimero: r === 0 ? 'inicio' : r === 1 && igual ? 'a la vez' : r === 1 ? 'defensor' : cA > cD ? 'atacante' : cD > cA ? 'defensor' : 'a la vez', atacante: ent(f.a, 0, 1e15), defensor: ent(f.d, 0, 1e15), muralla: f.m == null ? null : ent(f.m, 0, 1e15) };
  });
  /* v10.38 (paso 2): lo que se sabe de cada héroe, para la pestaña «Info del héroe» */
  const hd = esp.hd || null;
  const heroes = { A: ataque.heroeA ? { id: String(ataque.heroeA).slice(0, 20) } : null, D: hd ? { nombre: String(hd.h || '').slice(0, 30), nivel: ent(hd.n, 0, 100000), set: ent(hd.s, 0, 6) } : null };
  return { v: 1, fhA: Math.round(he * 1000) / 1000, atacante: ladoInforme(sim.atk, he, eA[1] == null ? null : eA[1]), defensor: ladoInforme(sim.def, fhD, camasD), rondas: rondas, heroes: heroes };
}

/* Lo hace UNA vez: en una transacción, si nadie lo resolvió ya. Devuelve el ataque resuelto (o el que ya estaba). */
async function resolverEnTransaccion(db, id, ahora, uid) {
  const evFor = await EVS.activos(db, ahora, 'for').catch(function () { return []; }); /* v15.11 */
  let evLiq = (await EVS.activos(db, ahora, 'liq').catch(function () { return []; })) /* v12.72 */
    .concat((await EVS.activos(db, ahora, 'ali').catch(function () { return []; })).filter(function (e) { return e.modo === 'liq'; })); /* v13.80: Alianza de Liquidación */
  const ref = db.collection('ataques').doc(id);
  return db.runTransaction(async function (t) {
    const d = await t.get(ref);
    if (!d.exists) return { estado: 'no-existe' };
    const a = Object.assign({ id: id }, d.data());
    if (uid && a.atacante !== uid && a.defensor !== uid) return { estado: 'no-es-tuyo' };
    if (a.resuelto) return { estado: 'ya-resuelto', ataque: a };
    if (a.cancelado) return { estado: 'cancelado', ataque: a };
    if ((+a.llega || 0) > ahora) return { estado: 'aun-no-llega', llega: a.llega };
    /* v12.34 (dueño): a las cuentas del equipo nadie las puede atacar. Si llega una marcha, se cancela y las tropas vuelven a casa. */
    const refD = db.collection('aldeas').doc(String(a.defensor));
    const dd = await t.get(refD), aldea = dd.exists ? dd.data() : null;
    if (!EQ.esNormal(a.defensorNombre) && !EQ.esAtacable(aldea && aldea.nombre) /* v12.97 */ && (await EQ.equipo(db)).has(String(a.defensor))) {
      const can = { cancelado: true, resuelto: true, gano: false, bajas: 0, defensa: 0, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, motivoCancel: 'equipo', resueltoEn: ahora };
      t.update(ref, can); return { estado: 'cancelado', ataque: Object.assign(a, can) };
    }
    /* v15.11: la Fortaleza del Torneo ya cerró: la marcha se cancela y las tropas vuelven enteras */
    const fort = FORT.es(a.defensor);
    if (fort && !FORT.abierta(aldea, a, ahora)) {
      const cf = { cancelado: true, resuelto: true, gano: false, bajas: 0, defensa: 0, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, motivoCancel: 'fortaleza', resueltoEn: ahora };
      t.update(ref, cf); return { estado: 'cancelado', ataque: Object.assign(a, cf) };
    }
    const refL = db.collection('liquidacion').doc(String(a.atacante)), refV = db.collection('vigilancia').doc(String(a.atacante)), refAA = db.collection('aldeas').doc(String(a.atacante));
    const refLD = db.collection('liquidacion').doc(String(a.defensor)), daD = dd; /* v14: puntos del defensor */
    const refDF = db.collection('defensas').doc(String(a.defensor)), refSA = db.collection('seguridad').doc(String(a.atacante)), refSD = db.collection('seguridad').doc(String(a.defensor));
    /* v15.21: las mismas lecturas de siempre, pero todas A LA VEZ (antes una detrás de otra). Con cientos de ataques a una misma ciudad en un minuto,
       el juez no daba abasto. Lo que puede fallar sin parar la batalla (héroes, caballeros, libro) sigue teniendo su propio «si falla, null» */
    const nulo = function () { return null; };
    const [dlD, dl, dv, daa, dfm, ddf, h2, cb, sx] = await Promise.all([t.get(refLD), t.get(refL), t.get(refV), t.get(refAA), t.get(db.collection('formaciones').doc(String(a.defensor))), t.get(refDF),
      H2.leerParaBatalla(t, db, a, ahora).catch(nulo), CAB.leerParaBatalla(t, db, a, ahora).catch(nulo), Promise.all([t.get(refSA), t.get(refSD), SEG.leerAjustes(db, ahora)]).catch(nulo)]);
    /* heroes-v2: si algo falla al leer los héroes, la batalla se decide igual, sin ellos (nunca se queda un ataque sin resolver) */
    /* v11.06: CABALLEROS DEL SERVIDOR. Con registro, el juez usa sus propios bonos (no los que manda el teléfono). Si algo falla, como antes. */
    /* mejora-seguridad fase 2: libro de confianza de los dos (ejército y recursos que el servidor da por buenos) */
    let LA = null, LD = null, segAplica = false, socios = [];
    if (sx) { LA = sx[0].exists ? Object.assign(SEG.libroNuevo(), sx[0].data()) : null; LD = sx[1].exists ? Object.assign(SEG.libroNuevo(), sx[1].data()) : null; segAplica = sx[2].modo === 'aplicar'; socios = sx[2].socios || []; }
    let aJ = a, aldeaJ = fort ? FORT.preparar(aldea) : aldea, ddfJ = ddf.exists ? ddf.data() : null;
    const cortes = { A: [], D: [] };
    const mH = SEG.margenHeroes(h2 && h2.hA ? h2.hA.length : 0); /* v14.61: las tropas que llevan los héroes unidos no son trampa */
    const cA = SEG.topeTropas(LA, a.tropasA, mH); if (cA && cA.cort.length) { cortes.A = cA.cort; if (segAplica) aJ = Object.assign({}, a, { tropasA: cA.t }); }
    /* v14.63: tamaño máximo de la marcha (doble del Punto de reunión) + las tropas que llevan los héroes. En «aplicar» se recorta en proporción; en «observar» solo se apunta. Las cuentas del equipo no se vigilan */
    const topeM = +a.fecha >= TOPE_MARCHA_DESDE && socios.indexOf(String(a.atacante)) < 0 ? SEG.topeMarcha(LA) : null;
    let pasada = null;
    if (topeM) { const tot = Object.keys(a.tropasA || {}).reduce(function (n, k) { return n + Math.max(0, Math.floor(+a.tropasA[k] || 0)); }, 0), max = topeM + 18000 * Math.min(3, h2 && h2.hA ? h2.hA.length : 0);
      if (tot > max) { pasada = [tot, max]; if (segAplica) { const o = {}; Object.keys(aJ.tropasA || {}).forEach(function (k) { const n = Math.min(+aJ.tropasA[k] || 0, Math.floor((+a.tropasA[k] || 0) * max / tot)); if (n > 0) o[k] = n; }); aJ = Object.assign({}, aJ, { tropasA: o }); } } }
    if (LD && SEG.tieneLibro2(LD)) {
      if (ddfJ && ddfJ.disp) { const cD = SEG.topeTropas(LD, ddfJ.disp); if (cD.cort.length) { cortes.D = cD.cort; if (segAplica) ddfJ = Object.assign({}, ddfJ, { disp: cD.t }); } }
      if (aldea && aldea.espia && aldea.espia.tropas) { const cE = SEG.topeTropas(LD, aldea.espia.tropas); if (cE.cort.length) { cortes.D = cortes.D.concat(cE.cort); if (segAplica) aldeaJ = Object.assign({}, aldea, { espia: Object.assign({}, aldea.espia, { tropas: cE.t }) }); } }
    }
    if (cb && cb.fuenteA !== 'telefono') { aJ = Object.assign({}, aJ); if (cb.mhA) aJ.mhA = cb.mhA; else delete aJ.mhA; }
    if (cb && cb.fuenteD !== 'telefono' && aldea && aldea.espia) { aldeaJ = Object.assign({}, aldeaJ, { espia: Object.assign({}, aldeaJ.espia) }); if (cb.hd) aldeaJ.espia.hd = Object.assign({ h: (aldea.espia.hd && aldea.espia.hd.h) || '' }, cb.hd); else delete aldeaJ.espia.hd; }
    { const eAt = ((daa.exists ? daa.data() : {}).espia || {}).emb; aJ = Object.assign({}, aJ, { embA: Array.isArray(eAt) ? [eAt[4] == null ? null : eAt[4], eAt[3] == null ? null : eAt[3]] : null }); } /* v14.36 */
    const r = decidir(aJ, aldeaJ, dfm.exists ? dfm.data() : null, ddfJ, ahora, h2);
    if (fort) FORT.soloTorneo(r.res);
    if (cortes.A.length || cortes.D.length) r.res.segTope = { A: cortes.A.slice(0, 8), D: cortes.D.slice(0, 8), aplicado: segAplica };
    try { const fo = CAB.fotoInforme(cb, a, ahora); if (fo && r.res.informe) r.res.informe.cab = fo; } catch (e) {} /* v15.01: las armaduras para el informe; si falla, la batalla sigue igual */
    if (cb) r.res.cabJuez = { A: cb.fuenteA, D: cb.fuenteD };
    r.res.resueltoEn = ahora;
    if (h2 && (h2.hA.length || h2.hD.length)) { const expH = H2.despuesDeBatalla(t, h2, a, r.res, ahora, valorEj); r.res.heroes2 = H2.informe(h2, expH); }
    const cDef = r.res.cambiosDefensa; delete r.res.cambiosDefensa;
    t.update(ref, r.res);
    CAB.despuesDeBatalla(t, db, cb, a, ahora); /* el caballero que ya peleó vuelve a contar en su defensa */
    /* fase 2: el libro de confianza se entera de la batalla: bajas (las que no van a la enfermería) y botín */
    function propias(perd) { const o = {}; Object.keys(perd || {}).forEach(function (k) { const n = +(a.tropasA || {})[k] || 0; o[k] = mH[k] && n > 0 ? Math.floor((+perd[k] || 0) * Math.max(0, n - mH[k]) / n) : perd[k]; }); return o; } /* v14.61: las bajas de las tropas de los héroes no se descuentan del ejército */
    function bajas(L, perd) { if (!L || !SEG.tieneLibro2(L)) return; Object.keys(perd || {}).forEach(function (k) { const q = Math.floor((+perd[k] || 0) * SEG.PASA_HERIDOS); L.ej[k] = Math.max(0, (L.ej[k] || 0) - q); if (L.lis) L.lis[k] = Math.max(0, (L.lis[k] || 0) - q); }); }
    bajas(LA, propias(r.res.perdA)); bajas(LD, r.res.perdD);
    const bo = r.res.botin || {};
    if (LD && SEG.tieneLibro2(LD)) Object.keys(bo).forEach(function (k) { const c = SEG.REC_PARTIDA[k]; if (c) { LD.rec[c] = Math.max(0, (LD.rec[c] || 0) - Math.floor(+bo[k] || 0)); if (LD.recAnt) LD.recAnt[c] = Math.max(0, (LD.recAnt[c] || 0) - Math.floor(+bo[k] || 0)); } });
    if (LA) { SEG.sumarCredito(LA, { rec: bo }, 'botín ' + id, ahora); LA.ev = LA.ev || {}; if (!fort) LA.ev.atk = (LA.ev.atk || 0) + 1; } /* fase 4: el ataque cuenta para el torneo */
    if (LA && cortes.A.length) SEG.incidencia(t, db, LA, String(a.atacante), a.atacanteNombre, ahora, 'tropas', 'Atacó con más tropas de las que tiene: ' + cortes.A.slice(0, 5).join(', '), true);
    if (LA && pasada) SEG.incidencia(t, db, LA, String(a.atacante), a.atacanteNombre, ahora, 'marcha', 'Marcha de ' + pasada[0] + ' tropas (máximo: ' + pasada[1] + '). Puede ser un juego sin actualizar', false);
    if (LD && cortes.D.length) SEG.incidencia(t, db, LD, String(a.defensor), a.defensorNombre, ahora, 'tropas', 'Defendió con más tropas de las que tiene: ' + cortes.D.slice(0, 5).join(', '), true);
    if (LA) t.set(refSA, LA); if (LD) t.set(refSD, LD);
    if (cDef && ddf.exists) t.update(refDF, cDef);
    if (aldea && !fort && Object.keys(r.cambiosAldea).length) t.update(refD, r.cambiosAldea);
    /* PUNTOS DE LIQUIDACIÓN VERIFICADOS: solo el servidor los suma (liquidacion/{uid}); el ranking lee de aquí */
    const L0 = dl.exists ? dl.data() : {}, sem = semana(ahora), aA = daa.exists ? daa.data() : {};
    t.set(refL, { kp: (+L0.kp || 0) + r.res.liq, kpt: (L0.sem === sem ? (+L0.kpt || 0) : 0) + r.res.liq, sem: sem, nombre: String(a.atacanteNombre || aA.nombre || '?').slice(0, 30), alianza: aA.alianza || null, actualizado: ahora });
    /* v12.72: si el dueño sacó un Torneo de Liquidación, los mismos puntos verificados suman allí */
    const liqT = fort ? r.res.liqEv : r.res.liq; if (fort) evLiq = evLiq.concat(evFor); /* el Torneo de la Fortaleza cuenta solo lo de aquí */
    if (FVR && liqT > 0) evLiq.forEach(function (e) { t.set(db.collection('torneos').doc(e.id).collection('puntos').doc(String(a.atacante)), { nombre: String(a.atacanteNombre || aA.nombre || '?').slice(0, 30), puntos: FVR.increment(Math.round(liqT)), alianza: aA.alianza || null, actualizado: ahora }, { merge: true }); });
    /* v14 (dueño): el que DEFIENDE también suma Liquidación por las tropas del atacante que caen (mismo cálculo, verificado por el servidor) */
    if (r.res.liqD > 0) {
      const LD0 = dlD.exists ? dlD.data() : {}, aD = daD ? (daD.data() || {}) : {}, nomD = String(a.defensorNombre || aD.nombre || '?').slice(0, 30);
      t.set(refLD, { kp: (+LD0.kp || 0) + r.res.liqD, kpt: (LD0.sem === sem ? (+LD0.kpt || 0) : 0) + r.res.liqD, sem: sem, nombre: nomD, alianza: aD.alianza || null, actualizado: ahora });
      if (FVR) evLiq.forEach(function (e) { t.set(db.collection('torneos').doc(e.id).collection('puntos').doc(String(a.defensor)), { nombre: nomD, puntos: FVR.increment(Math.round(r.res.liqD)), alianza: aD.alianza || null, actualizado: ahora }, { merge: true }); });
    }
    const V0 = dv.exists ? dv.data() : {}, valor = Math.round(valorEj(a.tropasA)), reciente = V0.t && ahora - V0.t < VENTANA;
    const maxPrev = reciente ? (+V0.max || 0) : 0;
    t.set(refV, { max: Math.max(maxPrev, valor), t: reciente ? V0.t : ahora, ultimo: valor });
    if (maxPrev > 0 && valor > SALTO * maxPrev) t.set(db.collection('sospechas').doc(id), { uid: a.atacante, nombre: String(a.atacanteNombre || ''), motivo: 'marcha ' + Math.round(valor / maxPrev) + ' veces mayor que su máximo de 24 h', valor: valor, antes: maxPrev, ataque: id, fecha: ahora });
    return { estado: 'resuelto', ataque: Object.assign(a, r.res) };
  });
}

/* RELOJ DEL SERVIDOR (rama combate-v2): resuelve los ataques que ya llegaron.
 * - En orden de llegada: si dos ataques llegan a la misma ciudad, el segundo pelea contra lo que dejó el primero.
 * - Los de una misma ciudad uno detrás de otro; ciudades distintas a la vez (hasta PARALELO), así no se bloquea el reloj.
 * - Antes: where(resuelto == false).limit(500) sin orden: con más de 500 marchas en camino, las que ya habían llegado podían quedarse fuera. */
const PARALELO = 16;
/* hace pasadas de hasta LIMITE mientras queden ataques que ya llegaron y no se pase del tiempo (el reloj corre cada minuto) */
async function resolverPendientes(db, ahora, op) {
  op = op || {}; const t0 = Date.now(), presupuesto = op.presupuestoMs || 45000, tot = { leidos: 0, resueltos: 0, fallos: 0, ciudades: 0, pasadas: 0 };
  for (;;) { const r = await unaPasada(db, ahora, op); tot.pasadas++; ['leidos', 'resueltos', 'fallos', 'ciudades'].forEach(function (k) { tot[k] += r[k]; });
    if (r.leidos < (op.limite || 2000) || !r.resueltos || Date.now() - t0 > presupuesto) return tot; }
}
async function unaPasada(db, ahora, op) {
  let docs;
  try { docs = (await db.collection('ataques').where('resuelto', '==', false).where('llega', '<=', ahora).orderBy('llega').limit(op.limite || 2000).get()).docs; }
  catch (e) { /* el índice (resuelto, llega) aún no está creado: consulta de antes y se ordena aquí. Nunca se queda un ataque sin resolver por falta de índice */
    if (op.log) op.log('sin-indice', e);
    docs = (await db.collection('ataques').where('resuelto', '==', false).limit(5000).get()).docs.filter(function (d) { return (+d.data().llega || 0) <= ahora; }).sort(function (a, b) { return (+a.data().llega || 0) - (+b.data().llega || 0); }); }
  const q = { docs: docs };
  const porDef = new Map();
  q.docs.forEach(function (d) { const a = d.data(); if (a.cancelado) return; const k = FORT.es(a.defensor) ? 'fortaleza ' + a.atacante : String(a.defensor || ''); /* la Fortaleza no se gasta: cada atacante va por su cuenta */ if (!porDef.has(k)) porDef.set(k, []); porDef.get(k).push(d.id); });
  const colas = Array.from(porDef.values()); let hechos = 0, fallos = 0;
  async function trabajador() { for (;;) { const cola = colas.shift(); if (!cola) return; for (const id of cola) { try { const r = await resolverEnTransaccion(db, id, ahora, null); if (r.estado === 'resuelto') hechos++; } catch (e) { fallos++; if (op.log) op.log(id, e); } } } }
  const n = Math.max(1, Math.min(op.paralelo || PARALELO, colas.length)), ts = []; for (let i = 0; i < n; i++) ts.push(trabajador());
  await Promise.all(ts);
  return { leidos: q.docs.length, resueltos: hechos, fallos: fallos, ciudades: porDef.size };
}

module.exports = { armarInforme: armarInforme, decidir: decidir, resolverEnTransaccion: resolverEnTransaccion, resolverPendientes: resolverPendientes, MOTOR_V2: MOTOR_V2 };
/* v13.78: reintento de publicación de funciones (la anterior falló en Google) */
