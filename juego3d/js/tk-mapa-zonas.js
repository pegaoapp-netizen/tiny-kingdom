/* Brother Kingdom · MAPA POR ZONAS (v15.21)
 * Antes, al abrir el Mundo se bajaban los 150 reinos más fuertes + los 150 más recientes y 1.500 terrenos de todo el mapa. Con 1000 jugadores
 * no se veía a la mayoría de los vecinos y cada apertura costaba hasta 1.800 lecturas. Ahora se baja SOLO lo que hay donde miras:
 *   - reinos: cuadros de 25 × 25 casillas. Usa el índice (x, y) de nube/firestore.indexes.json; mientras no exista, pide la franja entera (igual de completo).
 *   - terrenos: franjas de 10 columnas, por su nombre en la nube («m800_X_Y»): no hacen falta campos nuevos ni reglas nuevas.
 * Lo leído vale un rato (reinos 90 s, terrenos 2 min). La lista de los más fuertes se lee una vez cada 10 min (la usan la lupa y los buscadores).
 * Interruptor: TK_SRV.activo('mapa-zonas'): encendido en todos los servidores (dueño, 26-dic-2026); se puede apagar en uno desde el panel. Apagado = como antes.
 * El puente __tkMapaZ (js/juego.js) da la lista de reinos, los terrenos y el dibujo del mapa. */
(function () {
  'use strict';
  var LADO = 25, RADIO = 20, FRANJA = 10, VALE_R = 90000, VALE_T = 120000, VALE_LISTA = 600000, TAM = 800, D = 250;
  var de = '', reinosZ = {}, terrZ = {}, listaT = 0, viejosP = null, sinIndice = false;
  function P() { return window.__tkMapaZ; }
  function uid() { try { return Cuentas.usuario().uid; } catch (e) { return ''; } }
  function db() { return firebase.firestore(); }
  function activo() { try { return !!(P() && uid() && window.TK_SRV && TK_SRV.activo('mapa-zonas')); } catch (e) { return false; } }
  function cuenta() { var u = uid(); if (de !== u) { de = u; reinosZ = {}; terrZ = {}; listaT = 0; viejosP = null; } } /* otra cuenta: nada de lo de antes vale */
  function lim(v) { return Math.max(0, Math.min(TAM - 1, Math.floor(v))); }
  function serie(a, b) { var l = []; for (var i = a; i <= b; i++) l.push(i); return l; }
  function guardado(caja, k, vale, pedir) { /* una sola petición por zona aunque se pida varias veces; si falla, se vuelve a intentar */
    var c = caja[k]; if (c && Date.now() - c.t < vale) return c.p;
    c = caja[k] = { t: Date.now() }; c.p = pedir().catch(function (e) { if (caja[k] === c) delete caja[k]; throw e; }); return c.p;
  }

  // ---------- reinos ----------
  function consulta(xs, y0, y1) { var c = db().collection('aldeas');
    function franja() { return c.where('x', '>=', xs[0]).where('x', '<=', xs[xs.length - 1]).limit(3000).get(); }
    if (sinIndice) return franja();
    return c.where('x', 'in', xs).where('y', '>=', y0).where('y', '<=', y1).limit(700).get().catch(function (e) { if (e && e.code === 'failed-precondition') { sinIndice = true; return franja(); } throw e; }); }
  function leerCuadro(x0, y0) {
    var x1 = Math.min(TAM - 1, x0 + LADO - 1), y1 = Math.min(TAM - 1, y0 + LADO - 1), l = [];
    function dentro(a) { return a.x >= x0 && a.x <= x1 && a.y >= y0 && a.y <= y1; }
    function pasar(tam) { return function (q) { q.docs.forEach(function (d) { var a = d.data(); if (a.mapa !== tam || d.id === 'fortaleza') return; a = TkMapa800.aldea(a); a.uid = d.id; if (dentro(a)) l.push(a); }); }; }
    var t = Date.now(), ps = [consulta(serie(x0, x1), y0, y1).then(pasar(TAM))];
    if (x1 >= D && y1 >= D && x0 < D + 300 && y0 < D + 300) ps.push(consulta(serie(x0 - D, x1 - D), y0 - D, y1 - D).then(pasar(300))); /* reinos que no entran desde el mapa de 300 */
    return Promise.all(ps).then(function () { return { x0: x0, y0: y0, x1: x1, y1: y1, l: l, t: t }; });
  }
  function cuadros(x, y) {
    var ps = [], X0 = Math.floor(lim(x - RADIO) / LADO), X1 = Math.floor(lim(x + RADIO) / LADO), Y0 = Math.floor(lim(y - RADIO) / LADO), Y1 = Math.floor(lim(y + RADIO) / LADO);
    serie(X0, X1).forEach(function (i) { serie(Y0, Y1).forEach(function (j) { ps.push(guardado(reinosZ, i + '_' + j, VALE_R, function () { return leerCuadro(i * LADO, j * LADO); })); }); });
    return Promise.all(ps);
  }
  function huella(a) { return [a.x, a.y, a.nombre, a.nivel, a.alianza || '', a.escudo || 0, (a.espia && a.espia.castillo) || 0].join('|'); }
  /* pone en la lista lo recién leído, y quita de esos cuadros a quien ya no está (se mudó o borró la cuenta). true = hay que repintar */
  function juntarReinos(zs) {
    var yo = uid(), cambio = false, lista = P().aldeas(), extra = P().extra(), por = {}; lista.forEach(function (a) { por[a.uid] = a; });
    var nuevos = {}; zs.forEach(function (z) { z.l.forEach(function (a) { nuevos[a.uid] = a; }); });
    Object.keys(nuevos).forEach(function (u) { if (u === yo) return; var n = nuevos[u], a = por[u]; extra[u] = n; if (!a) { lista.push(n); cambio = true; } else if (a !== n) { if (huella(a) !== huella(n)) cambio = true; if ((+n.actualizado || 0) >= (+a.actualizado || 0)) P().fresca(a, n); } });
    for (var i = lista.length - 1; i >= 0; i--) { var a = lista[i]; if (a.uid === yo || a.bot || a.uid === 'fortaleza' || nuevos[a.uid]) continue;
      if (zs.some(function (z) { return !(+a.actualizado > z.t) && a.x >= z.x0 && a.x <= z.x1 && a.y >= z.y0 && a.y <= z.y1; })) { lista.splice(i, 1); delete extra[a.uid]; cambio = true; } }
    return cambio;
  }

  // ---------- terrenos conquistados ----------
  function docId() { return firebase.firestore.FieldPath.documentId(); }
  function unTerreno(d) { var q = d.data(), nueva = d.id.indexOf('m800_') === 0; q.id = nueva ? d.id.slice(5) : TkMapa800.clave(d.id, q.mapa || 80); q.vieja = !nueva; return q; }
  function entre(a, b) { return db().collection('casillas').where(docId(), '>=', a).where(docId(), '<=', b).limit(3000).get().then(function (q) { return q.docs.map(unTerreno); }); }
  function leerFranja(i) {
    var x0 = i * FRANJA, x1 = Math.min(TAM - 1, x0 + FRANJA - 1);
    /* desde la columna 100 todas tienen 3 cifras y van seguidas; antes de la 100 el orden de las letras las mezcla: una a una */
    var p = x0 >= 100 ? entre('m800_' + x0 + '_', 'm800_' + x1 + '_~') : Promise.all(serie(x0, x1).map(function (x) { return entre('m800_' + x + '_', 'm800_' + x + '_~'); })).then(function (r) { return [].concat.apply([], r); });
    return p.then(function (l) { return { x0: x0, x1: x1, l: l }; });
  }
  /* los que sus dueños aún no han pasado del mapa viejo («X_Y»): pocos, se leen una vez por sesión */
  function viejos() { return viejosP || (viejosP = db().collection('casillas').where(docId(), '<', 'm').limit(1500).get().then(function (q) { return q.docs.map(unTerreno); }, function () { viejosP = null; return []; })); }
  function terrenos(x) { return Promise.all([viejos()].concat(serie(Math.floor(lim(x - RADIO) / FRANJA), Math.floor(lim(x + RADIO) / FRANJA)).map(function (i) { return guardado(terrZ, i, VALE_T, function () { return leerFranja(i); }); }))); }
  function juntarTerrenos(r) {
    var T = P().terrenos(), hay = {}, cambio = false;
    r[0].forEach(function (q) { hay[q.id] = q; }); r.slice(1).forEach(function (f) { f.l.forEach(function (q) { hay[q.id] = q; }); });
    Object.keys(hay).forEach(function (k) { var a = T[k], q = hay[k]; if (!a || a.dueno !== q.dueno || a.alianza !== q.alianza) cambio = true; T[k] = q; });
    Object.keys(T).forEach(function (k) { if (hay[k]) return; var x = +k.split('_')[0]; if (r.slice(1).some(function (f) { return x >= f.x0 && x <= f.x1; })) { delete T[k]; cambio = true; } });
    return cambio;
  }
  /* unos terrenos concretos (los míos): ¿de quién son ahora? */
  function porIds(ids) { var ps = []; for (var i = 0; i < ids.length; i += 30) ps.push(db().collection('casillas').where(docId(), 'in', ids.slice(i, i + 30).map(function (k) { return 'm800_' + k; })).get().then(function (q) { return q.docs.map(unTerreno); }));
    return Promise.all(ps.concat([viejos()])).then(function (r) { var por = {}, quiero = {}; ids.forEach(function (k) { quiero[k] = 1; }); r[r.length - 1].concat([].concat.apply([], r.slice(0, -1))).forEach(function (q) { if (quiero[q.id]) por[q.id] = q; }); return Object.keys(por).map(function (k) { return por[k]; }); }); }
  function deAlianza(tag) { return db().collection('casillas').where('alianza', '==', tag).limit(1000).get().then(function (q) { var por = {}; q.docs.map(unTerreno).forEach(function (c) { if (!por[c.id] || !c.vieja) por[c.id] = c; }); return Object.keys(por).map(function (k) { return por[k]; }); }); }

  // ---------- lo que llama el juego ----------
  /* carga lo que hay alrededor de la casilla (x, y) y repinta solo si algo cambió */
  function cargar(x, y) {
    if (!activo()) return Promise.resolve(false); cuenta();
    var u = uid(), algo = false;
    function listo(f) { return function (r) { if (uid() !== u || !P().enMundo()) return; if (f(r)) { algo = true; P().pintar(); } }; }
    return Promise.all([cuadros(x, y).then(listo(juntarReinos)), terrenos(x).then(listo(juntarTerrenos)).catch(function () {})]).then(function () { return algo; });
  }
  /* la lista general: una vez cada 10 minutos */
  function lista() { cuenta(); if (Date.now() - listaT < VALE_LISTA && P().aldeas().length) return Promise.resolve(null); return Cuentas.aldeas().then(function (l) { listaT = Date.now(); return l; }); }
  function olvidar(x) { delete terrZ[Math.floor(x / FRANJA)]; } /* acabas de conquistar o soltar ahí: la próxima vez se lee de nuevo */
  window.TkZonas = { activo: activo, cargar: cargar, lista: lista, porIds: porIds, deAlianza: deAlianza, olvidar: olvidar, _leerCuadro: leerCuadro };
})();
