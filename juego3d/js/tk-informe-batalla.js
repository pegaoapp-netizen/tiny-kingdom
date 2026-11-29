// v10.24 (auditoría del combate): el informe de batalla se lee bien en el teléfono.
// Antes las dos columnas (Atacantes y Defensores) iban lado a lado en 390 px: los números largos se cortaban
// («10.651.51…», «51.36…») y las etiquetas se partían en tres líneas («Se / pueden / revivir»).
// Ahora: en pantallas estrechas cada bando ocupa todo el ancho, las etiquetas no se parten y los números nunca se cortan.
(function () {
  var css = [
    '.ib-lados { min-width: 0; }',
    '.ib-lado { min-width: 0; overflow: hidden; }',
    '.ib-nom { overflow-wrap: anywhere; }',
    '.ib-filas { grid-template-columns: minmax(0, 1fr) auto !important; align-items: baseline; }',
    '.ib-filas > span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.ib-filas > b, .ib-tr > b { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }',
    '.ib-tr { grid-template-columns: minmax(0, 1fr) auto auto !important; align-items: baseline; }',
    '.ib-tr > span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.ib-botin { overflow-wrap: anywhere; }',
    '.ib-mej { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important; } .ib-mej > * { white-space: nowrap; }',
    '@media (max-width: 560px) { .ib-lados { grid-template-columns: 1fr !important; } .ib-lado { padding: 8px 10px; } }'
  ].join('\n');
  css += '\n.tki { margin-top: 10px; } .tki h4 { margin: 10px 0 4px; color: #ffd98a; font-size: 13px; }' +
    '\n.tki-chips { display: flex; flex-wrap: wrap; gap: 4px; } .tki-chips span { font-size: 12px; padding: 3px 8px; border-radius: 999px; background: rgba(0,0,0,.3); border: 1px solid rgba(201,138,26,.5); }' +
    '\n.tki svg { width: 100%; height: auto; display: block; background: rgba(0,0,0,.25); border-radius: 8px; } .tki-ley { display: flex; gap: 10px; font-size: 11px; margin-top: 3px; flex-wrap: wrap; } .tki-ley i { display: inline-block; width: 14px; height: 3px; vertical-align: middle; margin-right: 4px; }' +
    '\n.tki-reg { list-style: none; margin: 0; padding: 0; font-size: 12px; max-height: 260px; overflow-y: auto; } .tki-reg li { padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,.07); } .tki-reg b { color: #ffd98a; } .tki-reg em { color: #ffb070; font-style: normal; }' +
    '\n.tki-tab { display: grid; grid-template-columns: minmax(0,1fr) auto auto; gap: 2px 10px; font-size: 12px; } .tki-tab > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .tki-tab > b { text-align: right; font-variant-numeric: tabular-nums; } .tki-tab .cab { color: #e8c27a; font-weight: 700; }';
  css += '\n.tki-porque ul { margin: 0; padding: 8px 10px 8px 26px; font-size: 13px; line-height: 1.4; background: rgba(0,0,0,.3); border: 1px solid rgba(201,138,26,.6); border-radius: 8px; } .tki-porque li { margin: 2px 0; }'; /* v10.31 */
  var st = document.createElement('style'); st.id = 'tk-informe-batalla'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* v10.26: INFORME NUEVO. Con los datos que guarda el servidor: formaciones, habilidades, críticos, brecha,
     gráfica de tropas por ronda, registro ronda a ronda y bajas causadas por cada tipo de tropa. */
  function esIng() { try { return window.__tkFav && __tkFav.estado().idioma === 'en'; } catch (e) { return false; } }
  function L(es, en) { return esIng() ? en : es; }
  function n(x) { return Math.round(+x || 0).toLocaleString(esIng() ? 'en-US' : 'es-ES'); }
  function nomTropa(k) { if (k === 'heroe') return '🦸 ' + L('Habilidad del héroe', 'Hero skill'); if (k === 'defensas') return '🏹 ' + L('Torres de la muralla', 'Wall towers'); var t = window.TROPAS && TROPAS[k], nm = window.NOMBRES && NOMBRES[k]; return (t ? t.icono + ' ' : '') + (nm ? (esIng() ? nm.en : nm.es) : k); }
  function nomHab(h) { var x = window.HABILIDADES && HABILIDADES[h]; return x ? x.icono + ' ' + (esIng() ? x.en : x.es) : h; }
  function nomForm(f) { var x = window.TkForm && TkForm.LISTA.filter(function (q) { return q.id === f; })[0]; return x ? x.ico + ' ' + (esIng() ? x.en : x.es) : '⚖️ ' + L('Equilibrada', 'Balanced'); }
  function grafica(reg) {
    var W = 320, H = 150, pl = 34, pr = 8, pt = 8, pb = 20, max = 1;
    reg.forEach(function (x) { max = Math.max(max, x.a, x.d); });
    var R = Math.max(1, reg[reg.length - 1].r);
    function X(r) { return pl + (W - pl - pr) * r / R; } function Y(v) { return pt + (H - pt - pb) * (1 - v / max); }
    function linea(k, color, dash) { return '<polyline fill="none" stroke="' + color + '" stroke-width="2.2"' + (dash ? ' stroke-dasharray="4 3"' : '') + ' points="' + reg.map(function (x) { return X(x.r).toFixed(1) + ',' + (k === 'm' ? (pt + (H - pt - pb) * (1 - (x.m || 0) / 100)) : Y(x[k])).toFixed(1); }).join(' ') + '"/>'; }
    var ejes = '<line x1="' + pl + '" y1="' + (H - pb) + '" x2="' + (W - pr) + '" y2="' + (H - pb) + '" stroke="#8a6a3a"/><line x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + (H - pb) + '" stroke="#8a6a3a"/>' +
      '<text x="' + (pl - 4) + '" y="' + (pt + 8) + '" fill="#e8d6b0" font-size="9" text-anchor="end">' + (max >= 1e6 ? (max / 1e6).toFixed(1) + 'M' : max >= 1e3 ? Math.round(max / 1e3) + 'k' : max) + '</text>' +
      '<text x="' + (pl - 4) + '" y="' + (H - pb) + '" fill="#e8d6b0" font-size="9" text-anchor="end">0</text>' +
      '<text x="' + ((W + pl) / 2) + '" y="' + (H - 5) + '" fill="#e8d6b0" font-size="9" text-anchor="middle">' + L('Ronda', 'Round') + ' 1–' + R + '</text>';
    var hayM = reg.some(function (x) { return x.m != null; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + L('Tropas vivas por ronda', 'Troops alive per round') + '">' + ejes + linea('a', '#5b9cf0') + linea('d', '#e8604c') + (hayM ? linea('m', '#e2b84a', true) : '') + '</svg>' +
      '<div class="tki-ley"><span><i style="background:#5b9cf0"></i>' + L('Atacantes', 'Attackers') + '</span><span><i style="background:#e8604c"></i>' + L('Defensores', 'Defenders') + '</span>' + (hayM ? '<span><i style="background:#e2b84a"></i>' + L('Muralla y torres (%)', 'Wall & towers (%)') + '</span>' : '') + '</div>';
  }
  /* v10.31 (dueño: «no se entiende»): POR QUÉ ganaste o perdiste, en frases sencillas, arriba del informe */
  var GANA_F = { cuna: 'hostigamiento', hostigamiento: 'escudos', escudos: 'cuna' };
  function porQue(o, reg, yo) {
    var u = reg[reg.length - 1] || { a: 0, d: 0 }, ganaAt = yo === 'A' ? !!o.gano : !o.gano, R = o.rondas || u.r || reg.length, l = [];
    if (ganaAt) l.push(yo === 'A' ? L('Eliminaste a todos los defensores en ' + R + ' rondas.', 'You wiped out every defender in ' + R + ' rounds.') : L('El atacante eliminó a todos tus defensores en ' + R + ' rondas.', 'The attacker wiped out all your defenders in ' + R + ' rounds.'));
    else if (u.a <= 0) l.push(yo === 'A' ? L('Tu ejército cayó entero en la ronda ' + R + '.', 'Your whole army fell in round ' + R + '.') : L('Acabaste con todo el ejército atacante en la ronda ' + R + '.', 'You destroyed the whole attacking army in round ' + R + '.'));
    else l.push(L('Se acabaron las 20 rondas con ' + n(u.d) + ' defensores vivos. Para ganar, el atacante tiene que eliminarlos a todos.', 'The 20 rounds ran out with ' + n(u.d) + ' defenders alive. To win, the attacker must wipe them all out.'));
    if (o.brecha) l.push(L('🚪 La puerta cayó en la ronda ' + o.brecha + ': desde ahí los defensores perdieron el bono de la muralla.', '🚪 The gate fell in round ' + o.brecha + ': from then on defenders lost the wall bonus.'));
    else if (reg.some(function (x) { return x.m != null; }) && !ganaAt) l.push(yo === 'A' ? L('🪵 La puerta aguantó: lleva arietes para abrir brecha y quitarles el bono de la muralla.', '🪵 The gate held: bring rams to breach it and remove the wall bonus.') : L('🏰 Tu puerta aguantó y tus tropas conservaron el bono de la muralla.', '🏰 Your gate held and your troops kept the wall bonus.'));
    var fa = o.formA || 'equilibrada', fd = o.formD || 'equilibrada', fy = yo === 'A' ? fa : fd, fr = yo === 'A' ? fd : fa;
    if (GANA_F[fy] === fr) l.push(L('✅ Tu formación ' + nomForm(fy) + ' ganó a la suya ' + nomForm(fr) + ' (+25 % de daño).', '✅ Your ' + nomForm(fy) + ' formation beat their ' + nomForm(fr) + ' (+25% damage).'));
    else if (GANA_F[fr] === fy) l.push(L('⚠️ Su formación ' + nomForm(fr) + ' ganó a tu ' + nomForm(fy) + ' (−15 % de daño). Prueba con ' + nomForm(Object.keys(GANA_F).filter(function (k) { return GANA_F[k] === fr; })[0]) + '.', '⚠️ Their ' + nomForm(fr) + ' formation beat your ' + nomForm(fy) + ' (−15% damage). Try ' + nomForm(Object.keys(GANA_F).filter(function (k) { return GANA_F[k] === fr; })[0]) + '.'));
    return '<div class="tki-porque"><h4>' + L('Por qué', 'Why') + '</h4><ul>' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
  }
  function html(o) {
    var reg = o.registro || []; if (!reg.length) return '';
    var yo = o.yoSoy === 'D' ? 'D' : 'A';
    var chips = '<span>' + L('Ataque: ', 'Attack: ') + nomForm(o.formA) + '</span><span>' + L('Defensa: ', 'Defense: ') + nomForm(o.formD) + '</span>' +
      ((o.habsA && o.habsA.length ? o.habsA : o.habA ? [o.habA] : []).map(function (h) { return '<span>⚔️ ' + nomHab(h) + '</span>'; }).join('')) + ((o.habsD && o.habsD.length ? o.habsD : o.habD ? [o.habD] : []).map(function (h) { return '<span>🛡️ ' + nomHab(h) + '</span>'; }).join('')) + /* v10.27: una por héroe */
      (o.crits && (o.crits.A || o.crits.D) ? '<span>💥 ' + L('Críticos ', 'Crits ') + n(o.crits.A) + ' / ' + n(o.crits.D) + '</span>' : '') +
      (o.brecha ? '<span>🚪 ' + L('Brecha en la ronda ', 'Breach in round ') + o.brecha + '</span>' : '');
    var lista = reg.map(function (x) {
      var ev = (x.ev || []).map(function (e) { if (e.t === 'brecha') return ' <em>· ' + L('¡Cayó la puerta!', 'The gate fell!') + '</em>'; if (e.t === 'hab') return ' <em>· ' + (e.l === yo ? L('Tu héroe usó ', 'Your hero used ') : L('El héroe rival usó ', 'The enemy hero used ')) + nomHab(e.h) + '</em>'; return ''; }).join('');
      return '<li><b>' + L('Ronda ', 'Round ') + x.r + '</b> · ⚔️ ' + n(x.a) + ' · 🛡️ ' + n(x.d) + (x.m != null ? ' · 🏰 ' + n(x.m) + ' %' : '') + ev + '</li>';
    }).join('');
    function tabla(m) { var ks = Object.keys(m || {}).filter(function (k) { return m[k] > 0; }).sort(function (a, b) { return m[b] - m[a]; }); return ks.map(function (k) { return '<span>' + nomTropa(k) + '</span><b>' + n(m[k]) + '</b><b></b>'; }).join(''); }
    var tA = tabla(o.matasA), tD = tabla(o.matasD);
    return '<div class="tki">' + porQue(o, reg, yo) + '<h4>' + L('Cómo fue la batalla', 'How the battle went') + '</h4><div class="tki-chips">' + chips + '</div>' +
      '<h4>' + L('Tropas vivas por ronda', 'Troops alive per round') + '</h4>' + grafica(reg) +
      ((tA || tD) ? '<h4>' + L('Enemigos que mató cada tropa', 'Enemies killed by each troop') + '</h4>' + (tA ? '<div class="tki-tab"><span class="cab">⚔️ ' + L('Atacantes', 'Attackers') + '</span><b class="cab">' + L('Mató', 'Killed') + '</b><b></b>' + tA + '</div>' : '') + (tD ? '<div class="tki-tab" style="margin-top:6px"><span class="cab">🛡️ ' + L('Defensores', 'Defenders') + '</span><b class="cab">' + L('Mató', 'Killed') + '</b><b></b>' + tD + '</div>' : '') : '') +
      '<h4>' + L('Ronda a ronda', 'Round by round') + '</h4><ul class="tki-reg">' + lista + '</ul></div>';
  }
  window.TkInforme = { html: html, grafica: grafica };
})();
