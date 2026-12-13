/* Brother Kingdom · MAPA DE 800 × 800 (v14.19, dueño: «se puede poner el mapa más grande 800-800»)
 * El mapa de 300 × 300 de antes queda EN EL CENTRO, con el mismo terreno, los mismos vecinos y las mismas distancias:
 * cada casilla vieja (x, y) es ahora (x + 250, y + 250). Alrededor hay tierra nueva.
 *
 * OJO: el tamaño está en TRES sitios y tienen que ir juntos: TAM_MUNDO (js/juego.js), MAPA_TAM (js/cuentas.js) y las reglas
 * (nube/firestore.rules). El revisor lo comprueba. Si se volviera a un mapa más chico habría que traer de vuelta los castillos.
 *
 * migrar(g): pasa UNA vez una partida guardada con un mapa viejo. Se hace antes de cargarla. No toca nada si ya es de 800.
 * sellar(e): marca lo que ya está en coordenadas nuevas, por si la partida se abre en una app vieja (mapa de 300) y vuelve:
 *            así no se corre dos veces. */
(function () {
  var TAM = 800, D = 250, ANTES = 300;
  function n(v) { return typeof v === 'number' && isFinite(v); }
  function corre(p) { if (p && typeof p === 'object' && n(p.x) && n(p.y) && !p.m8) { p.x += D; p.y += D; p.m8 = 1; } return p; }
  function aViejo(v, tam) { return tam === ANTES ? v : Math.min(ANTES - 1, Math.max(0, Math.floor((v + 0.5) * ANTES / tam))); }
  function clave(k, tam) { var p = String(k).split('_'); return (aViejo(+p[0], tam) + D) + '_' + (aViejo(+p[1], tam) + D); }
  function migrar(g) {
    if (!g || typeof g !== 'object' || g.tamMundo === TAM) return false;
    var tam = g.tamMundo || 0, v = g.villas, act = (v && v.activa) || 0, l = (v && v.lista) || [], e0 = l[0];
    /* el castillo. Sin tamaño guardado, la casilla se usaba tal cual (como hasta ahora) */
    if (g.lugar && n(g.lugar.x) && !g.lugar.m8) { if (tam && tam !== ANTES) { g.lugar.x = aViejo(g.lugar.x, tam); g.lugar.y = aViejo(g.lugar.y, tam); } corre(g.lugar); }
    l.forEach(function (e, i) { if (!e) return; if (i) corre(e); if (e.datos) corre(e.datos.lugar); });
    /* la partida pasó por una app vieja después de estar en el mapa de 800: vale el sitio bueno que se dejó apuntado */
    if (e0 && e0.l8) { if (act === 0) g.lugar = { x: e0.l8.x, y: e0.l8.y, m8: 1 }; else if (e0.datos) e0.datos.lugar = { x: e0.l8.x, y: e0.l8.y, m8: 1 }; }
    if (act > 0 && l[act] && n(l[act].x)) g.lugar = { x: l[act].x, y: l[act].y, m8: 1 };
    /* terrenos conquistados, con las tropas acampadas */
    var nuevas = {}, cs = g.casillas || {};
    Object.keys(cs).forEach(function (k) { var c = cs[k], k1 = (c && c.k8) || clave(k, tam || 80); if (c && typeof c === 'object') { c.k8 = k1; delete c.n8; if (c.g) corre(c.g.a); } nuevas[k1] = c; });
    g.casillas = nuevas;
    /* marchas, carretas, colonos, favoritos y descansos de las bestias */
    (Array.isArray(g.pve) ? g.pve : []).concat(Array.isArray(g.regresos) ? g.regresos : [], (g.carretas && g.carretas.viajes) || []).forEach(function (m) { if (!m) return; corre(m.de); corre(m.a); if (m.desc && m.desc.k === 'cas') corre(m.desc); });
    Object.keys(g.destinos || {}).forEach(function (k) { corre(g.destinos[k]); });
    corre(g.fundando); (Array.isArray(g.favoritos) ? g.favoritos : []).forEach(corre);
    var b = {}; Object.keys(g.bestias || {}).forEach(function (k) { if (/^b\d+_\d+$/.test(k)) b['b' + clave(k.slice(1), ANTES)] = g.bestias[k]; }); g.bestias = b;
    if (g.sitioMio) g.sitioMio = null; /* la reserva de la casilla se pide otra vez con las coordenadas nuevas (y se suelta la vieja) */
    if (tam && !(e0 && e0.l8)) g.avisoMapa8 = 1; /* una carta en el Correo con las coordenadas nuevas */
    g.tamMundo = TAM;
    return true;
  }
  function sellar(e) {
    try {
      if (e.lugar) e.lugar.m8 = 1;
      var v = e.villas, l = (v && v.lista) || [];
      l.forEach(function (q, i) { if (!q) return; if (i && n(q.x)) q.m8 = 1; if (q.datos && q.datos.lugar) q.datos.lugar.m8 = 1; });
      if (l[0]) { var p = v.activa ? l[0].datos && l[0].datos.lugar : e.lugar; if (p && n(p.x)) l[0].l8 = { x: p.x, y: p.y }; else delete l[0].l8; }
      Object.keys(e.casillas || {}).forEach(function (k) { var c = e.casillas[k]; if (c && typeof c === 'object') { c.k8 = k; if (c.g && c.g.a) c.g.a.m8 = 1; } });
      (e.favoritos || []).forEach(function (f) { if (f) f.m8 = 1; });
    } catch (er) { console.error(er); }
  }
  /* un reino, o la clave de un terreno, guardado en la nube con un mapa viejo */
  function aldea(x) { if (x && x.mapa !== TAM && n(x.x)) { var t = x.mapa || 100; x.x = aViejo(x.x, t) + D; x.y = aViejo(x.y, t) + D; x.mapa = TAM; } return x; }
  window.TkMapa800 = { TAM: TAM, D: D, ANTES: ANTES, migrar: migrar, sellar: sellar, aldea: aldea, clave: clave };
})();
