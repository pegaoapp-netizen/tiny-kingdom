/* Brother Kingdom · CUENTAS DEL EQUIPO (v12.34)
 * Dueño: «que nadie pueda atacar ni espiar esas tres cuentas» (CentinelaReal, ModeradorCaribe, Guardiadelreino)
 * y que el equipo no cuente en los premios de los torneos. «El_cubanito 21 está subiendo natural, déjalo».
 * Equipo = config/socios (uids y duenos) + config/soporte (uids) + config/servidor (equipo), en la base del servidor
 * y en la del servidor privado s0. El_cubanito21 nunca cuenta como equipo (juega normal).
 */
'use strict';
const admin = require('firebase-admin');

const SIEMPRE_NORMAL = /cubanito\s*_?\s*21/i;
const cache = new WeakMap(); /* base (objeto) → { t, set } */
const DURA = 5 * 60000;

function lista(d, k) { const x = d && d.exists ? d.data() : {}; return Array.isArray(x[k]) ? x[k].map(String) : []; }

async function deUnaBase(db) {
  const c = db.collection('config');
  const [so, sp, sv] = await Promise.all([c.doc('socios').get(), c.doc('soporte').get(), c.doc('servidor').get()]);
  return lista(so, 'uids').concat(lista(so, 'duenos'), lista(sp, 'uids'), lista(sv, 'equipo'));
}

/* conjunto de uids del equipo para la base «db» (nunca falla: si no se puede leer, vale lo último que se supo) */
async function equipo(db) {
  const k = db || cache;
  const c = cache.get(k), ahora = Date.now();
  if (c && ahora - c.t < DURA) return c.set;
  let uids = [];
  try {
    const bases = [db]; let s0 = null; try { s0 = admin.firestore(); } catch (e) { s0 = null; }
    if (s0 && s0 !== db) bases.push(s0);
    const r = await Promise.all(bases.map(function (b) { return deUnaBase(b).catch(function () { return []; }); }));
    uids = [].concat.apply([], r);
  } catch (e) { if (c) return c.set; }
  const set = new Set(uids.filter(Boolean));
  cache.set(k, { t: ahora, set: set });
  return set;
}

function esNormal(nombre) { return SIEMPRE_NORMAL.test(String(nombre || '')); }
/* v12.97 (dueño: «que la cuenta de maikelramirez55 no puntúe en torneo pero que la puedan atacar, así todos me atacan»):
   esta cuenta sigue fuera de los premios y de los rankings, pero se puede atacar y espiar. El nombre se lee de SU aldea
   (solo él la escribe), nunca del que ataca. */
const ATACABLE = /^maikelramirez55$/i;
function esAtacable(nombre) { return ATACABLE.test(String(nombre || '').trim()); }

module.exports = { equipo, esNormal, esAtacable };
