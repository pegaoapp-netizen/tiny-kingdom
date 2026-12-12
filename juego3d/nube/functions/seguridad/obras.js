/* Brother Kingdom · FASE 3 DE SEGURIDAD: OBRAS, CASTILLO, MURALLA E INVESTIGACIÓN (rama mejora-seguridad, dic 2026)
 *
 * El teléfono sigue haciendo avanzar las obras (así el juego va fluido), pero el servidor lleva la cuenta de lo que se ha
 * construido e investigado y comprueba en cada guardado que era POSIBLE:
 *  - Cada nivel nuevo necesita su tiempo (las mismas tablas que js/datos.js, en tablas.json). El servidor da «tiempo de obra»
 *    según su propia hora (varias obras a la vez) y suma lo que se pagó: relojes gastados y gemas gastadas («Finalizar ahora»).
 *  - Una obra no puede durar menos de lo que dicen las tablas (con el máximo de bonos posible).
 *  - El coste de cada nivel se descuenta del libro de recursos (no se construye gratis).
 * Si algo no cuadra: se apunta en incidencias y, en modo «aplicar», ese edificio vuelve a su nivel de confianza y el teléfono
 * recarga la partida de la nube. Nunca se toca nada del dueño.
 */
'use strict';
const T = require('./tablas.json');
const SEG_OBJ = { acel_1m: 60, acel_5m: 300, acel_15m: 900, acel_1h: 3600, acel_2h5: 9000, acel_8h: 28800, acel_12h: 43200, acel_15h: 54000, acel_24h: 86400,
  obra_15m: 900, obra_1h: 3600, obra_3h: 10800, /* v12.73: aceleradores solo de obras (v12.58) */
  inv_1m: 60, inv_15m: 900, inv_1h: 3600, inv_2h5: 9000, inv_8h: 28800, inv_15h: 54000, inv_24h: 86400, inv_3d: 259200 };
const SEG_GEMA = 180, ACELERADOR_TODO = 3600, MAX_DIAS_CUBO = 7;
const BONO_OBRAS_MAX = 0.6, BONO_INV_MAX = 0.5; /* lo más que pueden acortar los bonos (investigación, cargos): por debajo, trampa */

function n0(v) { v = Math.floor(+v); return isFinite(v) && v > 0 ? v : 0; }
function tabla(clave, tipo) { return clave === 'cas' ? T.cas : clave === 'mur' ? T.mur : T.ed[tipo] || null; }
function tiempoBase(clave, tipo, nivel) { if (clave.indexOf('i:') === 0) return +T.inv.tiempo[Math.min(nivel, T.inv.tiempo.length - 1)] || 0; const d = tabla(clave, tipo); return d ? +d.tiempo[nivel - 1] || 0 : 0; }
/* v13.54: con «ritmo-obras» encendido en el servidor (A.ritmo), las obras de los niveles desde–hasta tardan menos (no la investigación) */
function factorRitmo(clave, nivel, A) { const R = T.ritmo; return A && A.ritmo && R && clave.indexOf('i:') !== 0 && nivel >= R.desde && nivel <= R.hasta ? ((R.porNivel && R.porNivel[nivel]) || R.tiempo) : 1; }
function tiempoMin(clave, tipo, nivel, A) { return tiempoBase(clave, tipo, nivel) * factorRitmo(clave, nivel, A) * (1 - (clave.indexOf('i:') === 0 ? BONO_INV_MAX : BONO_OBRAS_MAX)); }
function coste(clave, tipo, nivel) {
  if (clave.indexOf('i:') === 0) { const c = T.inv.costo[nivel - 1] || {}; return { monedas: c.oro || 0, comida: c.comida || 0, madera: c.madera || 0, piedra: c.piedra || 0, hierro: c.hierro || 0 }; }
  const d = tabla(clave, tipo); if (!d) return {}; const i = nivel - 1; return { monedas: +d.costo[i] || 0, madera: +(d.madera || [])[i] || 0, piedra: +(d.piedra || [])[i] || 0 };
}
function esInv(clave) { return clave.indexOf('i:') === 0; }

/* lo que importa de cada ciudad: { clave: { tipo, n (nivel hecho), o (obra en curso: {nivel, t, total}) } } */
function ciudadesDe(e) {
  const out = {}, act = String(((e.villas || {}).activa) || 0);
  out[act] = e; ((e.villas || {}).lista || []).forEach(function (v, i) { if (v && v.datos && typeof v.datos === 'object' && String(i) !== act) out[String(i)] = v.datos; });
  return out;
}
function estructura(x) {
  const o = {}, ed = Array.isArray(x.edificios) ? x.edificios : [], ob = Array.isArray(x.obras) ? x.obras : [];
  const len = Math.min(80, Math.max(ed.length, ob.length));
  for (let i = 0; i < len; i++) { const b = ed[i], w = ob[i]; const tipo = (w && w.tipo) || (b && b.tipo); if (!tipo || !T.ed[tipo]) continue;
    o['s' + i] = { tipo: tipo, n: b && b.tipo === tipo ? n0(b.nivel) : 0, o: w && w.tipo === tipo ? { nivel: n0(w.nivel), t: Math.max(0, +w.t || 0), total: Math.max(0, +w.total || 0) } : null }; }
  o.cas = { tipo: 'castillo', n: Math.max(1, n0(x.castillo)), o: x.obraCastillo ? { nivel: n0(x.obraCastillo.nivel), t: Math.max(0, +x.obraCastillo.t || 0), total: Math.max(0, +x.obraCastillo.total || 0) } : null };
  o.mur = { tipo: 'muralla', n: n0(x.muralla), o: x.obraMuralla ? { nivel: n0(x.obraMuralla.nivel), t: Math.max(0, +x.obraMuralla.t || 0), total: Math.max(0, +x.obraMuralla.total || 0) } : null };
  Object.keys(x.invest || {}).slice(0, 80).forEach(function (id) { if (/^[a-z0-9_]{1,30}$/.test(id)) o['i:' + id] = { tipo: id, n: n0(x.invest[id]), o: null }; });
  const iv = x.investigando; if (iv && /^[a-z0-9_]{1,30}$/.test(String(iv.id || ''))) { const k = 'i:' + iv.id; o[k] = o[k] || { tipo: iv.id, n: 0, o: null }; o[k].o = { nivel: n0(iv.nivel), t: Math.max(0, +iv.t || 0), total: Math.max(0, +iv.total || 0) }; }
  return o;
}
function todas(e) { const c = ciudadesDe(e), o = {}; Object.keys(c).forEach(function (k) { o[k] = estructura(c[k]); }); return o; }

/* devuelve en la ciudad «x» la clave a como estaba en confianza (para «aplicar») */
function devolver(x, clave, conf) {
  if (clave === 'cas') { x.castillo = Math.max(1, conf.n); x.obraCastillo = conf.o ? Object.assign({}, conf.o) : null; return; }
  if (clave === 'mur') { x.muralla = conf.n; x.obraMuralla = conf.o ? Object.assign({}, conf.o) : null; return; }
  if (esInv(clave)) { const id = clave.slice(2); x.invest = x.invest || {}; if (conf.n) x.invest[id] = conf.n; else delete x.invest[id];
    if (x.investigando && x.investigando.id === id) x.investigando = conf.o ? Object.assign({ id: id, ultimo: 0 }, conf.o) : null; return; }
  const i = +clave.slice(1); x.edificios = x.edificios || []; x.obras = x.obras || [];
  x.edificios[i] = conf.n ? { tipo: conf.tipo, nivel: conf.n } : null; x.obras[i] = conf.o ? Object.assign({ tipo: conf.tipo }, conf.o) : null;
}

/* ===== la comprobación de cada guardado =====
   L: libro (usa L.ob, L.bkObra, L.bkInv, L.t), e: partida nueva, pagado: { seg (de relojes y gemas), todo (acelerador de 1 h a todas las obras) }
   Devuelve { costes (por recurso, para descontar del libro), malas: [ {ciudad, clave, motivo} ], revertidas } y deja L.ob al día. */
function revisar(L, e, ahora, A, pagado, aplicar) {
  const nuevo = todas(e), prev = L.ob || {}, costes = {}, malas = [], seg = Math.max(0, (ahora - (L.tOb || ahora)) / 1000);
  const tope = function (r) { return r * 86400 * MAX_DIAS_CUBO; };
  const cuboO = Math.min(tope(A.obrasVel), (L.bkObra || 0) + seg * A.obrasVel), cuboI = Math.min(tope(A.invVel), (L.bkInv || 0) + seg * A.invVel);
  let pagaSeg = Math.max(0, pagado.seg || 0); const todoSeg = Math.max(0, pagado.todo || 0);
  let usoO = 0, usoI = 0; const pedidos = [];
  Object.keys(nuevo).forEach(function (c) {
    const P = prev[c] || {}, N = nuevo[c];
    Object.keys(N).forEach(function (k) {
      const a = P[k] || { tipo: N[k].tipo, n: k === 'cas' ? 1 : 0, o: null, pg: 0 }, b = N[k];
      if (a.tipo !== b.tipo && !esInv(k) && k !== 'cas' && k !== 'mur') { /* en esa parcela había otro edificio (lo derribaron): empieza de cero */ a.n = 0; a.o = null; a.pg = 0; a.tipo = b.tipo; }
      let necesita = 0, mal = '';
      const desde = a.n, hasta = b.n;
      if (hasta > desde + 3) mal = 'subió ' + (hasta - desde) + ' niveles de golpe';
      const gracia = esInv(k) ? 0 : (A.vipMin || 0) * 60; /* el VIP termina gratis los últimos minutos de cada obra */
      for (let L2 = desde + 1; L2 <= hasta && !mal; L2++) { const hecho = a.o && a.o.nivel === L2 ? a.o.t : 0; necesita += Math.max(0, tiempoMin(k, b.tipo, L2, A) - hecho - gracia); }
      if (b.o && !mal) {
        if (b.o.nivel !== hasta + 1) mal = 'obra de nivel ' + b.o.nivel + ' con el edificio en ' + hasta;
        else if (b.o.total + 1 < tiempoMin(k, b.tipo, b.o.nivel, A)) mal = 'obra de ' + Math.round(b.o.total) + ' s (mínimo ' + Math.round(tiempoMin(k, b.tipo, b.o.nivel, A)) + ' s)';
        else { const hecho = a.o && a.o.nivel === b.o.nivel && hasta === desde ? a.o.t : 0; necesita += Math.max(0, Math.min(b.o.t, b.o.total) - hecho); }
      }
      const pagadoHasta = Math.max(a.pg || 0, desde), quiere = b.o ? b.o.nivel : hasta, cuesta = {};
      for (let L2 = pagadoHasta + 1; L2 <= quiere && !mal; L2++) { const cs = coste(k, b.tipo, L2); Object.keys(cs).forEach(function (r) { cuesta[r] = (cuesta[r] || 0) + cs[r]; }); }
      pedidos.push({ c: c, k: k, a: a, b: b, necesita: necesita, mal: mal, inv: esInv(k), cuesta: cuesta, pg: Math.max(pagadoHasta, quiere) });
    });
  });
  /* reparto del tiempo: primero el cubo de cada tipo, luego lo pagado (relojes y gemas), y el acelerador de 1 h vale para cada obra */
  pedidos.forEach(function (p) {
    if (p.mal) return; let falta = p.necesita;
    if (!p.inv && todoSeg) falta = Math.max(0, falta - todoSeg);
    const cubo = p.inv ? cuboI - usoI : cuboO - usoO, u = Math.min(Math.max(0, cubo), falta); if (p.inv) usoI += u; else usoO += u; falta -= u;
    const v = Math.min(pagaSeg, falta); pagaSeg -= v; falta -= v;
    if (falta > 1) p.mal = 'faltan ' + Math.round(falta / 60) + ' min de obra (sin relojes ni gemas que lo paguen)';
  });
  const out = {}; let niveles = 0;
  pedidos.forEach(function (p) {
    out[p.c] = out[p.c] || {};
    if (p.mal) { malas.push({ c: p.c, k: p.k, tipo: p.b.tipo, motivo: p.mal }); out[p.c][p.k] = p.a; return; } /* se queda lo de confianza */
    Object.keys(p.cuesta).forEach(function (r) { costes[r] = (costes[r] || 0) + p.cuesta[r]; });
    out[p.c][p.k] = { tipo: p.b.tipo, n: p.b.n, o: p.b.o, pg: p.pg }; niveles += Math.max(0, p.b.n - p.a.n);
  });
  /* en «aplicar», lo que no cuadra vuelve a como estaba en la partida que se guarda */
  if (aplicar && malas.length) { const cs = ciudadesDe(e); malas.forEach(function (m) { if (cs[m.c]) devolver(cs[m.c], m.k, out[m.c][m.k]); }); }
  L.ob = out; L.bkObra = Math.max(0, cuboO - usoO); L.bkInv = Math.max(0, cuboI - usoI); L.tOb = ahora;
  return { costes: costes, malas: malas, niveles: niveles };
}
/* segundos pagados entre dos guardados: relojes que bajaron (el libro de antes contra lo nuevo) y gemas gastadas */
function pagadoEntre(moAntes, moAhora, gemasAntes, gemasAhora) {
  moAntes = moAntes || {}; moAhora = moAhora || {};
  let seg = 0; Object.keys(SEG_OBJ).forEach(function (k) { const d = (moAntes[k] || 0) - (moAhora[k] || 0); if (d > 0) seg += d * SEG_OBJ[k]; });
  seg += Math.max(0, (gemasAntes || 0) - (gemasAhora || 0)) * SEG_GEMA;
  const dt = Math.max(0, (moAntes.acelerador || 0) - (moAhora.acelerador || 0));
  return { seg: seg, todo: dt * ACELERADOR_TODO };
}
function iniciar(L, ant) { L.ob = todas(ant || {}); Object.keys(L.ob).forEach(function (c) { Object.keys(L.ob[c]).forEach(function (k) { const x = L.ob[c][k]; x.pg = Math.max(x.n, x.o ? x.o.nivel : 0); }); }); }

/* fase 4: el poder más alto que puede tener (edificios e investigación de confianza) */
function poderObras(ob) { let p = 0; Object.keys(ob || {}).forEach(function (c) { const x = ob[c] || {}; Object.keys(x).forEach(function (k) { const n = x[k].n || 0;
  p += k === 'cas' ? n * 800 : k === 'mur' ? n * 600 + 54000 * n * n /* v13.86: + lo más que pueden dar las defensas de muralla (v14.03: topes 3000/1500/750 × nivel² · poder 4/16/24) */ : esInv(k) ? n * 250 : n * 450; }); }); return p; }
module.exports = { poderObras: poderObras, PODER: T.poder || {}, revisar: revisar, pagadoEntre: pagadoEntre, iniciar: iniciar, todas: todas, tiempoMin: tiempoMin, SEG_OBJ: SEG_OBJ };
