/* Brother Kingdom · FORTALEZA DEL TORNEO (dueño: «una fortaleza que yo la abra y la cierre, con tropas ilimitadas, para cuando haya torneos»)
 * Vive en aldeas/fortaleza y solo la escribe el dueño (firestore.rules). Abierta = existe y no ha pasado «hasta».
 * - Cada ataque pelea contra la guarnición COMPLETA: nunca se descuentan sus bajas.
 * - No da recursos, y lo que cae ahí cuenta SOLO para los torneos de Liquidación que estén en marcha (liqEv), no para la Clasificación de siempre.
 * - El que ataca pierde tropas como en cualquier batalla.
 * Las mismas cantidades están en js/tk-fortaleza.js (solo para enseñarlas): si cambias una, cambia la otra. */
'use strict';
const ID = 'fortaleza';
const GUARNICION = {
  1: { espadachin: 20000, arquero: 20000, guardian: 10000 },
  2: { espadachin: 200000, arquero: 200000, guardian: 100000, caballeria: 100000 },
  3: { espadachin: 2000000, arquero: 2000000, guardian: 1000000, caballeria: 1000000 }
};
function es(uid) { return String(uid) === ID; }
/* se mira la hora a la que llegó la marcha: si el reloj del servidor la resuelve un minuto después, sigue valiendo */
function abierta(aldea, a, ahora) { return !!aldea && +aldea.hasta > Math.min(ahora, +a.llega || ahora); }
/* la fortaleza lista para pelear: guarnición entera, sin recursos, sin héroes ni torres */
function preparar(aldea) {
  return Object.assign({}, aldea, { actualizado: 0, espia: { castillo: 30, muralla: 0, tropas: Object.assign({}, GUARNICION[aldea.fuerza] || GUARNICION[1]), rec: { oro: 0, comida: 0, madera: 0, piedra: 0 } } });
}
/* los puntos pasan a «liqEv» (solo torneos); la Liquidación de siempre queda en 0 para los dos */
function soloTorneo(res) { res.liqEv = res.liq; res.liq = 0; res.liqD = 0; res.botin = { oro: 0, comida: 0, madera: 0, piedra: 0 }; return res; }
module.exports = { ID: ID, GUARNICION: GUARNICION, es: es, abierta: abierta, preparar: preparar, soloTorneo: soloTorneo };
