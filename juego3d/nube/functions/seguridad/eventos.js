/* v12.72 (dueño: «un botón en la cuenta de dueño para sacar torneos … el día que yo quiera, para tener la gente contenta»):
   TORNEOS QUE SACA EL DUEÑO. La lista vive en config/eventos (solo el dueño la escribe, lo dice firestore.rules):
   { lista: [{ id: 'evliq29412345', tipo: 'liq'|'ent'|'ali', ini: ms, fin: ms }], fecha }
   - liq (Liquidación): los puntos los suma SOLO el juez de batallas (combate/resolver.js), como el ranking de Liquidación.
   - ent (Entrenamiento): como el Torneo de Entrenamiento semanal (tropas nuevas que el guardián vio entrar).
   - ali (Alianza): los mismos puntos que el Torneo semanal; gana la alianza que más suma entre todos sus miembros.
     v15.04 (dueño): entrenar suma el PODER de las tropas, no 2 por tropa (torneos que empiezan desde ALI_PODER_DESDE).
     v13.80: modo 'ent' = puntos como Entrenamiento (poder entrenado); modo 'liq' = los suma el juez de batallas, como Liquidación.
   Premios sin gemas (regla del dueño: las gemas solo en el torneo semanal). */
const ID = /^ev(liq|ent|ali|for)[0-9]{8}$/;
let caches = new WeakMap(); /* una por base de datos (cada servidor/reino tiene sus torneos) */
function valido(e) { return !!e && ID.test(String(e.id)) && String(e.id).slice(2, 5) === e.tipo && +e.ini > 0 && +e.fin > +e.ini && +e.fin - +e.ini <= 15 * 86400000; }
async function lista(db, ahora) {
  const c = caches.get(db); if (c && ahora - c.t < 60000) return c.l;
  const d = await db.collection('config').doc('eventos').get();
  const l = d.exists && Array.isArray(d.data().lista) ? d.data().lista.filter(valido).map(function (e) { return { id: String(e.id), tipo: e.tipo, ini: +e.ini, fin: +e.fin, mult: [1, 2, 3, 5].indexOf(+e.mult) >= 0 ? +e.mult : 1, extra: String(e.extra || ''), gemas: [0, 100, 300, 500, 1000, 2000].indexOf(+e.gemas) >= 0 ? +e.gemas : 0, modo: e.tipo === 'ali' && ['ent', 'liq'].indexOf(e.modo) >= 0 ? e.modo : '' /* v13.80: qué suma la Alianza */ }; /* v12.73: premios que elige el dueño */ }) : [];
  caches.set(db, { t: ahora, l: l }); return l;
}
const ALI_PODER_DESDE = 1798135200000; /* la misma fecha que js/tk-eventos.js */
const CAT = { liq: 'Liq', ent: 'E', ali: 'Ali', for: 'For' /* v15.11: Torneo de la Fortaleza: los puntos los suma el juez, como en Liquidación */ };
/* lo mismo que periodo() de guardian.js, para un torneo del dueño (null si no existe) */
async function periodo(db, id, ahora) {
  if (!ID.test(id)) return null;
  const e = (await lista(db, ahora)).find(function (x) { return x.id === id; }); if (!e) return null;
  return { cat: CAT[e.tipo], ini: e.ini, fin: e.fin, ev: e };
}
async function activos(db, ahora, tipo) { return (await lista(db, ahora)).filter(function (e) { return e.tipo === tipo && e.ini <= ahora && ahora < e.fin; }); }
module.exports = { ALI_PODER_DESDE: ALI_PODER_DESDE, ID: ID, periodo: periodo, activos: activos, _limpiar: function () { caches = new WeakMap(); } };
