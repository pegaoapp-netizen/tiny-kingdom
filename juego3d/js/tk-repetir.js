/* v14.12 (dueño: «cuando se acabe un torneo que salga al otro día»): LOS TORNEOS DEL DUEÑO SE REPITEN SOLOS.
   Aquí solo van las cuentas (sin pantalla ni nube); lo usa js/tk-eventos.js.
   - rep: 1 en el ÚLTIMO torneo de un tipo = al terminar sale otro igual al otro día, a la misma hora de inicio.
   - auto: 1 = lo puso el juego (copia). Las copias NO llevan gemas (las gemas solo cuando el dueño las elige a mano).
   La lista solo la puede escribir la cuenta del dueño, así que su juego deja programados los de los próximos 7 días
   cada vez que entra; si pasa más tiempo sin entrar, siguen en cuanto vuelva. */
(function () {
  var DIA = 86400000, DELANTE = 7 * DIA, MAX_PROX = 7, MAX_LISTA = 100;
  /* la misma hora de inicio, la primera vez que toque al menos 12 h después de terminar (= al otro día) y que no haya pasado */
  function cuando(e, ahora) {
    var a = new Date(e.ini), d = new Date(e.fin), min = Math.max(e.fin + DIA / 2, ahora + 60000);
    d.setHours(a.getHours(), a.getMinutes(), 0, 0);
    for (var i = 0; d.getTime() < min && i < 400; i++) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  function copia(e, ahora) {
    var ini = cuando(e, ahora), n = { id: 'ev' + e.tipo + Math.floor(ini / 60000), tipo: e.tipo, ini: ini, fin: ini + (e.fin - e.ini), mult: e.mult || 1, extra: e.extra || '', gemas: 0, rep: 1, auto: 1 };
    if (e.modo) n.modo = e.modo; return n;
  }
  function ultimo(l, tipo) { return l.filter(function (e) { return e.tipo === tipo; }).sort(function (a, b) { return b.ini - a.ini; })[0] || null; }
  function tipos(l) { return l.map(function (e) { return e.tipo; }).filter(function (t, i, a) { return a.indexOf(t) === i; }); }
  function activo(l, tipo) { var u = ultimo(l, tipo); return !!(u && u.rep); }
  function libre(e, ahora) { return e.auto && e.ini > ahora; } /* copia que todavía no empieza */
  /* la lista con los que faltan por programar; null si no falta ninguno */
  function completar(l, ahora) {
    var r = l.slice(), cambio = false;
    tipos(r).forEach(function (t) {
      var u = ultimo(r, t), prox = r.filter(function (e) { return e.tipo === t && e.ini > ahora; }).length;
      while (u && u.rep && r.length < MAX_LISTA && (!prox || (u.ini < ahora + DELANTE && prox < MAX_PROX))) { u = copia(u, ahora); r.push(u); prox++; cambio = true; }
    });
    return cambio ? r : null;
  }
  function parar(l, tipo, ahora) { return l.filter(function (e) { return !(e.tipo === tipo && libre(e, ahora)); }).map(function (e) { return e.tipo === tipo && e.rep ? Object.assign({}, e, { rep: 0 }) : e; }); }
  function seguir(l, tipo, ahora) { var u = ultimo(l, tipo), r = l.map(function (e) { return e === u ? Object.assign({}, e, { rep: 1 }) : e; }); return completar(r, ahora) || r; }
  /* uno nuevo a mano del mismo tipo: toma el sitio de las copias que no han empezado */
  function quitarCopias(l, tipo, ahora) { return l.filter(function (e) { return !(e.tipo === tipo && libre(e, ahora)); }); }
  window.TkRepetir = { MAX: MAX_LISTA, completar: completar, parar: parar, seguir: seguir, quitarCopias: quitarCopias, activo: activo, libre: libre, tipos: tipos, ultimo: ultimo, cuando: cuando };
})();
