/* Brother Kingdom · SEGURIDAD: ENTRENAMIENTO (dic 2026)
 * Las tropas en cola ya cuentan en el ejército de confianza (fase 2), pero hasta ahora daba igual cuánto tardaban en salir.
 * Aquí el servidor apunta cuándo vio cada orden por primera vez (con SU hora) y cuánto tiene que tardar como mínimo
 * (las tablas del juego, con el cuartel más rápido posible y todos los bonos). Las tropas que salen antes de tiempo
 * («bloqueadas») no cuentan para pelear: el juez solo usa las «listas» (L.lis). Los relojes gastados adelantan la cola.
 */
'use strict';
const T = require('./tablas.json');
const SEG_RELOJ = { acel_1m: 60, acel_5m: 300, acel_15m: 900, acel_1h: 3600, acel_2h5: 9000, acel_8h: 28800, acel_12h: 43200, acel_15h: 54000, acel_24h: 86400, acelerador: 3600 };
const MARGEN = 0.9;

function sumar(o, k, n) { n = Math.floor(+n || 0); if (n > 0 && /^[a-z0-9_]{1,40}$/.test(k)) o[k] = (o[k] || 0) + n; }
function ciudades(e) { const out = {}, act = String(((e.villas || {}).activa) || 0); out[act] = e;
  ((e.villas || {}).lista || []).forEach(function (v, i) { if (v && v.datos && typeof v.datos === 'object' && String(i) !== act) out[String(i)] = v.datos; }); return out; }
/* órdenes en cola: { 'ciudad:orden': { tipo, n (tropas que faltan), x2 } } */
function ordenes(e) {
  const o = {}, cs = ciudades(e);
  Object.keys(cs).forEach(function (c) { (Array.isArray(cs[c].colaEntreno) ? cs[c].colaEntreno : []).forEach(function (q) {
    if (!Array.isArray(q) || typeof q[0] !== 'string') return; const k = c + ':' + (q[3] != null ? q[3] : q[0]), x = o[k] || (o[k] = { tipo: q[0], n: 0, x2: 0 });
    x.n += Math.max(0, Math.floor(+q[1] || 0)) * Math.max(1, Math.floor(+q[6] || 1)); if (q[5]) x.x2 = 1; }); });
  return o;
}
/* tropas listas (fuera de la cola): todas las ciudades, en marcha y heridas */
function listas(e) {
  const o = {}, cs = ciudades(e);
  Object.keys(cs).forEach(function (c) { const x = cs[c]; [x.tropas, x.reserva, x.heridos].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { sumar(o, k, m[k]); }); });
    Object.keys(x.marchaTropas || {}).forEach(function (id) { const m = (x.marchaTropas[id] || {}).tropas || {}; Object.keys(m).forEach(function (k) { sumar(o, k, m[k]); }); }); });
  return o;
}
/* segundos reales mínimos para entrenar n tropas de un tipo en una orden */
function tiempoMin(tipo, n, x2) { const d = T.ent && T.ent.t[tipo]; if (!d) return 0; const tropas = x2 ? n / 2 : n; return Math.min(d[0] * tropas / T.ent.rap, d[1] * 3600) * MARGEN; }
function relojesGastados(moAntes, moAhora) { let s = 0; Object.keys(SEG_RELOJ).forEach(function (k) { const d = ((moAntes || {})[k] || 0) - ((moAhora || {})[k] || 0); if (d > 0) s += d * SEG_RELOJ[k]; }); return s; }

/* L.ord: { clave: { tipo, n0 (lo más grande que se vio), t0 (hora del servidor al verla), paga (segundos de relojes que le tocan) } }
   Devuelve { lis (tropas listas de confianza), bloqueadas: [{tipo, n}] }. inicio = true: las órdenes que ya existían no se bloquean. */
function revisar(L, e, ej, ahora, moAntes, moAhora, inicio) {
  const ord = ordenes(e), prev = L.ord || {}, nuevo = {}, bloq = {}, pagado = relojesGastados(moAntes, moAhora), lista = [];
  Object.keys(Object.assign({}, prev, ord)).forEach(function (k) {
    const a = prev[k], b = ord[k];
    if (!a && !b) return;
    const x = a ? Object.assign({}, a) : { tipo: b.tipo, n0: 0, t0: inicio ? 0 : ahora, paga: 0, x2: 0 };
    if (b) { if (b.tipo !== x.tipo) { x.tipo = b.tipo; x.n0 = 0; x.t0 = ahora; x.paga = 0; } x.n0 = Math.max(x.n0, b.n); x.x2 = x.x2 || b.x2; }
    x.paga += pagado; /* un reloj vale para cualquier orden (generoso con el honrado) */
    const falta = b ? b.n : 0, salieron = x.n0 - falta, tmin = tiempoMin(x.tipo, x.n0, x.x2);
    const hecho = tmin > 0 ? Math.min(1, ((ahora - x.t0) / 1000 + x.paga) / tmin) : 1, puede = Math.ceil(x.n0 * hecho), bl = 0; void salieron; void puede; /* v13.05 (dueño: «quítalo completo»): entrenar ya no tiene ningún tope; las tropas nunca se bloquean por tiempo */
    if (bl > 0) { bloq[x.tipo] = (bloq[x.tipo] || 0) + bl; lista.push({ tipo: x.tipo, n: bl }); }
    if (b || bl > 0) nuevo[k] = x; /* la orden se recuerda mientras siga en cola o tenga tropas bloqueadas */
    if (!b && bl === 0) return;
  });
  L.ord = nuevo;
  /* listas de confianza = lo que dice el teléfono, pero nunca más que (ejército de confianza − lo que sigue en cola − lo bloqueado) */
  const rep = listas(e), enCola = {}, lis = {};
  Object.keys(ord).forEach(function (k) { enCola[ord[k].tipo] = (enCola[ord[k].tipo] || 0) + ord[k].n; });
  Object.keys(rep).forEach(function (k) { const m = Math.max(0, (ej[k] || 0) - (enCola[k] || 0) - (bloq[k] || 0)); const v = Math.min(rep[k], m); if (v > 0) lis[k] = v; });
  return { lis: lis, bloqueadas: lista };
}

module.exports = { revisar: revisar, listas: listas, ordenes: ordenes, tiempoMin: tiempoMin };
