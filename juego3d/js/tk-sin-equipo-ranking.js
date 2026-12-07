/* Brother Kingdom · Las cuentas del equipo no salen en los rankings (v12.33)
 * Idea de Felix, dueño: «esconder las cuentas del equipo de los rankings» y «El_cubanito 21 está subiendo natural, déjalo».
 * Quita de las listas de Poder, Liquidación, Torneos, Temporada, Campaña y eventos a las cuentas que están en
 * config/socios (Guardianes del reino y cuentas del dueño) y en config/soporte (equipo de Soporte).
 * El_cubanito21 sigue saliendo. Cada uno siempre se ve a sí mismo en la lista.
 * v12.34: el servidor tampoco las cuenta en los premios (guardian.js) y nadie las puede atacar ni espiar
 * (aquí: esEquipo(); en el servidor: combate/resolver.js cancela la marcha y las tropas vuelven).
 */
(function () {
  'use strict';
  var SIEMPRE = /cubanito\s*_?\s*21/i; /* el dueño la quiere visible */
  var equipo = null, cuando = 0, pidiendo = null;

  function cargar() {
    if (equipo && Date.now() - cuando < 5 * 60000) return Promise.resolve(equipo);
    if (pidiendo) return pidiendo;
    if (!window.firebase || !firebase.firestore || !firebase.auth || !firebase.auth().currentUser) return Promise.resolve(equipo || {});
    var c = firebase.firestore().collection('config');
    function lista(d, k) { var x = d && d.exists ? d.data() : {}; return Array.isArray(x[k]) ? x[k].map(String) : []; }
    pidiendo = Promise.all([c.doc('socios').get(), c.doc('soporte').get(), c.doc('servidor').get().catch(function () { return null; })]).then(function (r) {
      var m = {};
      lista(r[0], 'uids').concat(lista(r[0], 'duenos'), lista(r[1], 'uids'), lista(r[2], 'equipo')).forEach(function (u) { if (u) m[u] = 1; });
      equipo = m; cuando = Date.now(); pidiendo = null; return m;
    }).catch(function () { pidiendo = null; return equipo || {}; });
    /* si la nube tarda, la lista sale igual (sin esperar más de 2,5 s) */
    return Promise.race([pidiendo, new Promise(function (ok) { setTimeout(function () { ok(equipo || {}); }, 2500); })]);
  }

  function limpiar(lista, m) {
    if (!Array.isArray(lista) || !m) return lista;
    var yo = window.Cuentas && Cuentas.usuario && Cuentas.usuario() && Cuentas.usuario().uid;
    return lista.filter(function (a) {
      if (!a || !a.uid || !m[String(a.uid)]) return true;
      return String(a.uid) === String(yo) || SIEMPRE.test(String(a.nombre || ''));
    });
  }

  function envolver(obj, nombre) {
    if (!obj || typeof obj[nombre] !== 'function' || obj[nombre].__sinEquipo) return;
    var orig = obj[nombre];
    var nuevo = function () {
      var p = orig.apply(this, arguments);
      return Promise.all([p, cargar()]).then(function (r) { return limpiar(r[0], r[1]); });
    };
    nuevo.__sinEquipo = true; obj[nombre] = nuevo;
  }

  function poner() {
    if (window.Cuentas) ['ranking', 'rankingLiquidacion', 'topTorneo', 'topTemporada'].forEach(function (k) { envolver(Cuentas, k); });
    if (window.TkJuez) envolver(TkJuez, 'rankingLiquidacion');
  }
  poner();
  document.addEventListener('DOMContentLoaded', poner);
  /* ¿es del equipo? (con lo último que se leyó; El_cubanito21 juega normal) */
  /* v12.97 (dueño): maikelramirez55 no sale en rankings ni cobra premios, pero SÍ se puede atacar y espiar */
  function atacable(nombre) { return /^maikelramirez55$/i.test(String(nombre || '').trim()); }
  function esEquipo(uid, nombre) { return !!(uid && equipo && equipo[String(uid)]) && !SIEMPRE.test(String(nombre || '')) && !atacable(nombre); }
  setTimeout(function () { cargar(); }, 8000); setInterval(function () { cargar(); }, 5 * 60000);
  window.TKSinEquipo = { cargar: cargar, limpiar: limpiar, esEquipo: esEquipo, atacable: atacable };
})();
