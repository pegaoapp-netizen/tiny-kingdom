// v11.50 (dueño y Feli: «hay que mejorar esos premios»): PREMIOS POR PUESTOS.
// Cada torneo enseña todos sus premios por rangos (1, 2, 3, 4–5, 6–10, 11–20, 21–50, 51–100 y los demás),
// cada rango en su tarjeta con su cinta arriba. Aquí solo se dibuja: los premios son datos (PREMIOS_TORNEO y PREMIOS_TX en juego.js).
(function () {
  var MEDALLA = { 1: '🥇', 2: '🥈', 3: '🥉' };
  function rangos(tabla) { return (tabla || []).map(function (p, j) { return { desde: j ? tabla[j - 1].hasta + 1 : 1, hasta: p.hasta, p: p }; }); }
  function etiqueta(r, L) {
    if (r.hasta >= 1e9) return L('Todos los demás (con al menos 1 punto)', 'Everyone else (with at least 1 point)');
    if (r.desde === r.hasta) return L('Premio para el puesto ', 'Prize for place ') + r.desde;
    return L('Premio para los puestos ', 'Prize for places ') + r.desde + ' – ' + r.hasta;
  }
  /* tabla: lista de premios con «hasta»; dibujar(premio, esPrimero): las cajitas del premio; L(es, en): el idioma */
  function lista(tabla, dibujar, L) {
    return '<div class="tkp-lista">' + rangos(tabla).map(function (r) {
      var uno = r.desde === r.hasta && MEDALLA[r.desde];
      return '<div class="tkp-rango' + (uno ? ' tkp-p' + r.desde : '') + '"><div class="tkp-cinta"><span>' + (uno ? uno + ' ' : '') + etiqueta(r, L) + '</span></div>' +
        '<div class="tq-prs">' + dibujar(r.p, r.desde === 1) + '</div></div>';
    }).join('') + '</div>';
  }
  var css = document.createElement('style');
  css.textContent =
    '.tkp-lista{display:flex;flex-direction:column;gap:10px;margin:4px 0 8px}' +
    '.tkp-rango{border-radius:12px;padding:0 8px 8px;background:rgba(0,0,0,.28);border:2px solid #6b4a1a}' +
    '.tkp-rango.tkp-p1{border-color:#f2c45a;background:linear-gradient(135deg,rgba(242,196,90,.28),rgba(120,80,10,.25))}' +
    '.tkp-rango.tkp-p2{border-color:#cfd6e0;background:linear-gradient(135deg,rgba(207,214,224,.22),rgba(60,70,90,.25))}' +
    '.tkp-rango.tkp-p3{border-color:#d08a4a;background:linear-gradient(135deg,rgba(208,138,74,.24),rgba(90,50,20,.25))}' +
    '.tkp-cinta{display:flex;justify-content:center;margin:0 -8px 8px}' +
    '.tkp-cinta span{display:block;width:100%;text-align:center;padding:5px 10px;font-weight:700;font-size:13px;color:#3a2408;' +
    'background:linear-gradient(180deg,#f3e2b8,#d8bf86);border-radius:10px 10px 6px 6px;box-shadow:0 2px 0 #0004}' +
    '.tkp-rango .tq-prs{justify-content:center}';
  (document.head || document.documentElement).appendChild(css);
  window.TkPremios = { lista: lista, rangos: rangos };
})();
