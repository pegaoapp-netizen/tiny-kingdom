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

/* ===== v10.32 (auditoría del combate): INFORME COMPLETO PARA EL TELÉFONO =====
   Todo sale de lo que guardó el motor del servidor (ataques/{id}): nada se calcula «a ojo».
   Lo que el motor no sabe (por ejemplo, cuántos heridos le quedan al rival en su Enfermería) se dice así, sin inventarlo. */
(function () {
  var css = '' +
    '.bk{font-size:13px;line-height:1.35;color:#f3e6c8;display:flex;flex-direction:column;gap:10px}' +
    '.bk *{box-sizing:border-box}.bk h4{margin:0 0 6px;font-size:13px;color:#ffd98a;letter-spacing:.02em}' +
    '.bk-card{background:rgba(0,0,0,.32);border:1px solid rgba(201,138,26,.45);border-radius:10px;padding:10px}' +
    '.bk-res{border-radius:12px;padding:12px 12px 10px;text-align:center;border:1px solid rgba(255,255,255,.15)}' +
    '.bk-res.si{background:linear-gradient(180deg,#3f7a2c,#24481a)}.bk-res.no{background:linear-gradient(180deg,#8a2c22,#4a1612)}' +
    '.bk-res b{display:block;font-size:24px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4)}.bk-res small{display:block;margin-top:3px;font-size:12px;color:#f3e6c8}' +
    '.bk-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:start}' +
    '.bk-vs>i{font-style:normal;font-weight:800;color:#ffd98a;align-self:center;font-size:12px}' +
    '.bk-lado{min-width:0}.bk-lado.de{text-align:right}.bk-nom{font-weight:700;overflow-wrap:anywhere;font-size:13px}.bk-tu{color:#ffd98a}' +
    '.bk-hero{font-size:11.5px;opacity:.9;margin-top:1px}.bk-lado dl{margin:6px 0 0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:1px 6px;font-size:12px}' +
    '.bk-lado.de dl{grid-template-columns:minmax(0,1fr) auto}.bk-lado dt{opacity:.8}.bk-lado dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}' +
    '.bk-lado.de dt{order:2;text-align:right}.bk-lado.de dd{order:1;text-align:left}' +
    '.bk-barra{height:8px;border-radius:5px;background:#5a1d16;overflow:hidden;margin-top:6px;display:flex}.bk-barra span{background:#4caf50}.bk-barra em{background:#e0a030}' +
    '.bk-porque ul{margin:0;padding-left:18px}.bk-porque li{margin:3px 0}' +
    '.bk-tab{display:grid;grid-template-columns:minmax(0,1fr) repeat(3,auto);gap:3px 8px;font-size:12px;align-items:baseline}' +
    '.bk-tab>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.bk-tab>b{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}' +
    '.bk-tab .cab{color:#e8c27a;font-weight:700;font-size:11px}.bk-tab .r{color:#ff8a70}.bk-tab .v{color:#8fd67a}.bk-tab small{display:block;font-size:10.5px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.bk-tab .sep{grid-column:1/-1;height:1px;background:rgba(255,255,255,.08)}' +
    '.bk-sub{font-size:12px;font-weight:700;color:#e8c27a;margin:8px 0 4px}.bk-sub:first-of-type{margin-top:0}' +
    '.bk-nota{font-size:11.5px;opacity:.8;margin:6px 0 0}' +
    '.bk-chips{display:flex;flex-wrap:wrap;gap:4px}.bk-chips span{font-size:11.5px;padding:3px 8px;border-radius:999px;background:rgba(0,0,0,.35);border:1px solid rgba(201,138,26,.5)}.bk-chips span.off{opacity:.55;border-style:dashed}' +
    '.bk-bonos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bk-bonos>div{min-width:0}.bk-bonos dl{margin:0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 6px;font-size:12px}.bk-bonos dd{margin:0;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}' +
    '.bk svg{width:100%;height:auto;display:block}.bk-ley{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;margin-top:4px}.bk-ley i{display:inline-block;width:14px;height:3px;vertical-align:middle;margin-right:4px}' +
    '.bk-rondas{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto}' +
    '.bk-rondas li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.04)}' +
    '.bk-rondas li>b{grid-row:span 2;align-self:center;background:#7a5320;color:#fff;border-radius:6px;padding:2px 6px;font-size:11px}' +
    '.bk-rondas .ln{font-variant-numeric:tabular-nums;font-size:12px}.bk-rondas .ev{font-size:11.5px;color:#ffb070}' +
    '.bk-botin{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;font-weight:700}' +
    '.bk-cmp{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr);gap:4px 8px;font-size:12px;align-items:baseline}.bk-cmp>span{min-width:0;opacity:.85}.bk-cmp>b{text-align:right;font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere}.bk-cmp .cab{color:#e8c27a;font-size:11.5px}.bk-cmp .bk-ca{min-width:0;text-align:right;padding-bottom:4px}.bk-cmp em{font-style:normal}.bk-cmp .v{color:#8fd67a}.bk-cmp .r{color:#ff8a70}.bk-nd{font-style:normal;opacity:.55}.bk-chips span{line-height:1.25}' +
    '@media (min-width:600px){.bk-tabs2{display:grid;grid-template-columns:1fr 1fr;gap:10px}}';
  var st = document.createElement('style'); st.id = 'tk-informe-completo'; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  function esIng() { try { return window.__tkFav && __tkFav.estado().idioma === 'en'; } catch (e) { return false; } }
  function L(es, en) { return esIng() ? en : es; }
  function num(x) { return Math.round(+x || 0).toLocaleString(esIng() ? 'en-US' : 'es-ES'); }
  function corto(x) { x = +x || 0; var a = Math.abs(x); return a >= 1e9 ? (x / 1e9).toFixed(1).replace('.', esIng() ? '.' : ',') + ' B' : a >= 1e6 ? (x / 1e6).toFixed(1).replace('.', esIng() ? '.' : ',') + ' M' : a >= 1e4 ? Math.round(x / 1e3) + ' k' : num(x); }
  function dec(x) { return (Math.round(x * 100) / 100).toString().replace('.', esIng() ? '.' : ','); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nomTropa(k) { if (k === 'heroe') return '🦸 ' + L('Habilidades', 'Skills'); if (k === 'defensas') return '🏰 ' + L('Muralla y torres', 'Wall & towers'); var t = window.TROPAS && TROPAS[k], nm = window.NOMBRES && NOMBRES[k]; return (t ? t.icono + ' ' : '') + (nm ? (esIng() ? nm.en : nm.es) : k); }
  function nomHab(h) { var x = window.HABILIDADES && HABILIDADES[h]; return x ? x.icono + ' ' + (esIng() ? x.en : x.es) : h; }
  function nomForm(f) { var x = window.TkForm && TkForm.LISTA && TkForm.LISTA.filter(function (q) { return q.id === f; })[0]; return x ? x.ico + ' ' + (esIng() ? x.en : x.es) : '⚖️ ' + L('Equilibrada', 'Balanced'); }
  var GANA_F = { cuna: 'hostigamiento', hostigamiento: 'escudos', escudos: 'cuna' };
  function suma(o) { var t = 0; Object.keys(o || {}).forEach(function (k) { if (k !== 'defensas' && k !== 'heroe') t += +o[k] || 0; }); return t; }

  /* lo que se sabe de cada bando (si el motor no lo dice, queda en null y se explica) */
  function bando(x) {
    x = x || {}; var tr = {}, ini = 0, caidos = 0;
    Object.keys(x.tropas || {}).forEach(function (k) { if (k === 'defensas' || k === '__pr') return; var q = x.tropas[k] || {}; var i = Math.max(0, Math.round(+q.ini || 0)), p = Math.min(i, Math.max(0, Math.round(+(q.perdidos != null ? q.perdidos : q.perd) || 0))); tr[k] = { ini: i, perd: p, her: q.heridos != null ? Math.round(+q.heridos) : null }; ini += i; caidos += p; });
    if (!Object.keys(tr).length) { ini = Math.max(0, Math.round(+x.lucharon || 0)); caidos = x.sobreviven != null ? Math.max(0, ini - Math.round(+x.sobreviven)) : Math.max(0, Math.round((+x.muertos || 0) + (+x.heridos || 0))); }
    var her = x.heridos != null ? Math.min(caidos, Math.max(0, Math.round(+x.heridos))) : null;
    if (her == null && Object.keys(tr).length && Object.keys(tr).every(function (k) { return tr[k].her != null; })) { her = 0; Object.keys(tr).forEach(function (k) { her += tr[k].her; }); her = Math.min(caidos, her); } /* tus heridos, tipo por tipo */
    return { nombre: x.nombre || '?', heroe: x.heroeNombre ? x.heroeNombre + (x.comandantes && x.comandantes.length ? ' + ' + x.comandantes.join(', ') : '') : null, poder: +x.poder || 0, tropas: tr, ini: ini, caidos: caidos, vivos: Math.max(0, ini - caidos), heridos: her, muertos: her == null ? null : caidos - her };
  }

  function cabecera(o, A, D, yo) {
    var gano = !!o.gano, R = o.rondas || 0;
    /* rama combate-v2: además de victoria y derrota, retirada y empate */
    var rs = o.resultado, tit = gano ? '🏆 ' + L('Victoria', 'Victory') : '💔 ' + L('Derrota', 'Defeat');
    if (rs === 'empate') tit = '⚖️ ' + L('Empate', 'Draw');
    else if (rs === 'retirada') tit = yo === 'A' ? '↩️ ' + L('Retirada', 'Retreat') : '🛡️ ' + L('Resististe: se retiró', 'You held: they retreated');
    return '<div class="bk-res ' + (gano ? 'si' : 'no') + '"><b>' + tit + '</b><small>' +
      (yo === 'A' ? L('Atacaste a ', 'You attacked ') + esc(D.nombre) : esc(A.nombre) + L(' te atacó', ' attacked you')) + ' · ' + R + ' ' + (R === 1 ? L('ronda', 'round') : L('rondas', 'rounds')) + '</small></div>';
  }
  function marcador(A, D, yo) {
    function nom(B, tu) { return '<div class="bk-nom' + (tu ? ' bk-tu' : '') + '">' + esc(B.nombre) + (tu && !/\((Tú|You)\)\s*$/.test(B.nombre) ? ' (' + L('Tú', 'You') + ')' : '') + '</div><div class="bk-hero">🦸 ' + (B.heroe ? esc(B.heroe) : L('Sin héroe', 'No hero')) + '</div>'; }
    function barra(B) { var pv = B.ini ? B.vivos / B.ini * 100 : 0, ph = B.ini && B.heridos ? B.heridos / B.ini * 100 : 0; return '<div class="bk-barra"><span style="width:' + pv.toFixed(1) + '%"></span><em style="width:' + ph.toFixed(1) + '%"></em></div>'; }
    function fila(ic, et, a, d) { return '<span>' + ic + ' ' + et + '</span><b>' + a + '</b><b>' + d + '</b>'; }
    var nada = '<i class="bk-nd">—</i>', sabeH = A.heridos != null || D.heridos != null;
    return '<div class="bk-card"><div class="bk-cmp"><span></span><div class="bk-ca">' + nom(A, yo === 'A') + barra(A) + '</div><div class="bk-ca">' + nom(D, yo === 'D') + barra(D) + '</div>' +
      fila('💪', L('Poder', 'Power'), corto(A.poder), corto(D.poder)) + fila('⚔️', L('Lucharon', 'Fought'), num(A.ini), num(D.ini)) + fila('✅', L('Vivos', 'Alive'), '<em class="v">' + num(A.vivos) + '</em>', '<em class="v">' + num(D.vivos) + '</em>') +
      fila('☠️', L('Caídos', 'Fallen'), '<em class="r">' + num(A.caidos) + '</em>', '<em class="r">' + num(D.caidos) + '</em>') +
      (sabeH ? fila('💀', L('Muertos', 'Dead'), A.muertos == null ? nada : num(A.muertos), D.muertos == null ? nada : num(D.muertos)) + fila('🩹', L('Heridos', 'Wounded'), A.heridos == null ? nada : num(A.heridos), D.heridos == null ? nada : num(D.heridos)) : '') + '</div>' +
      ((A.heridos == null || D.heridos == null) ? '<p class="bk-nota">— ' + L('Cuántos quedan heridos lo decide la Enfermería de cada jugador; del rival no se sabe. «Caídos» = muertos + heridos.', 'How many end up wounded depends on each player\'s Infirmary; it is unknown for the enemy. “Fallen” = dead + wounded.') + '</p>' : '') + '</div>';
  }
  function porQue(o, A, D, yo) {
    var reg = o.registro || [], u = reg[reg.length - 1] || {}, ganaAt = yo === 'A' ? !!o.gano : !o.gano, R = o.rondas || 0, l = [], f = o.factores, tuA = yo === 'A';
    var mo = o.motivo, tp = o.topes;
    if (mo && mo.c === 'retirada') l.push(tuA ? L('↩️ Tu ejército se retiró en la ronda ' + mo.r + ' al llegar al ' + mo.umbral + ' % de bajas (perdió el ' + mo.perdA + ' %). Los supervivientes vuelven a casa; sin botín.', '↩️ Your army retreated in round ' + mo.r + ' after reaching ' + mo.umbral + '% losses (' + mo.perdA + '% lost). Survivors return home; no loot.') : L('↩️ El atacante se retiró en la ronda ' + mo.r + ' tras perder el ' + mo.perdA + ' % de su ejército. No te robó nada.', '↩️ The attacker retreated in round ' + mo.r + ' after losing ' + mo.perdA + '% of its army. Nothing was stolen.'));
    else if (mo && mo.c === 'rondas_agotadas') l.push(L('⚖️ Empate: se acabaron las ' + R + ' rondas con ' + num(mo.quedanA) + ' atacantes y ' + num(mo.quedanD) + ' defensores en pie. Para ganar hay que eliminar a todos los defensores' + (mo.muroEnPie ? ' (y la muralla seguía en pie: hacen falta arietes)' : '') + '. Los supervivientes vuelven; sin botín.', '⚖️ Draw: the ' + R + ' rounds ran out with ' + num(mo.quedanA) + ' attackers and ' + num(mo.quedanD) + ' defenders standing. To win, every defender must fall' + (mo.muroEnPie ? ' (and the wall still stood: bring rams)' : '') + '. Survivors return; no loot.'));
    if (tp && tp.A && tp.D) ['A', 'D'].forEach(function (sd) { var t = tp[sd]; if (!t || !(t.atk > 1.01 || t.vida > 1.01)) return; l.push('📈 ' + (sd === 'A' ? L('Bonos efectivos del atacante', 'Attacker effective bonuses') : L('Bonos efectivos del defensor', 'Defender effective bonuses')) + ': ' + L('ataque ×', 'attack ×') + dec(t.atk) + ', ' + L('vida ×', 'health ×') + dec(t.vida) + (t.pedidoAtk > 100 || t.pedidoVida > 100 ? ' (' + L('de +', 'from +') + num(t.pedidoAtk) + ' % / +' + num(t.pedidoVida) + ' %' + L(': por encima de +100 % cada punto cuenta menos', ': above +100% each point counts less') + ')' : '') + (t.tocado ? ' · ' + L('llegó al tope ×8', 'hit the ×8 cap') : '') + '.'); });
    if (mo && (mo.c === 'retirada' || mo.c === 'rondas_agotadas')) {}
    else if (ganaAt) l.push(tuA ? L('Eliminaste a todos los defensores en ' + R + ' ' + (R === 1 ? 'ronda' : 'rondas') + '.', 'You wiped out every defender in ' + R + ' round(s).') : L('El atacante eliminó a todos tus defensores en ' + R + ' ' + (R === 1 ? 'ronda' : 'rondas') + '.', 'The attacker wiped out all your defenders in ' + R + ' round(s).'));
    else if (!(u.a > 0)) l.push(tuA ? L('Tu ejército cayó entero en la ronda ' + R + '.', 'Your whole army fell in round ' + R + '.') : L('Acabaste con todo el ejército atacante en la ronda ' + R + '.', 'You destroyed the whole attacking army in round ' + R + '.'));
    else l.push(L('Se acabaron las 20 rondas con ' + num(u.d) + ' defensores vivos: para ganar, el atacante tiene que eliminarlos a todos.', 'The 20 rounds ran out with ' + num(u.d) + ' defenders alive: the attacker must wipe them all out to win.'));
    if (f && f.A && f.D) {
      var pa = +f.A.poder || 1, pd = +f.D.poder || 1;
      if (Math.abs(pa - pd) > 0.04) { var rz = Math.pow(pa / pd, 1 / 0.6), gA = rz >= 1, tope = Math.max(pa, pd) >= 3; l.push('📏 ' + L('Tamaño de los ejércitos (sin bonos): ', 'Army size (no bonuses): ') + (gA ? L('el atacante era ', 'the attacker was ') : L('el defensor era ', 'the defender was ')) + (tope ? '≥ ' : '≈ ') + dec(gA ? rz : 1 / rz) + '× ' + L('más grande', 'larger') + ' → ' + L('daño del atacante ×', 'attacker damage ×') + dec(pa) + ', ' + L('del defensor ×', 'defender ×') + dec(pd) + '.'); }
      if (Math.abs((+f.A.heroe || 1) - 1) > 0.01) { var hA = f.A.heroe > 1, mh = hA ? o.mhA : o.mhD; l.push('🦸 ' + (hA ? L('Héroe del atacante', 'Attacker hero') : L('Héroe del defensor', 'Defender hero')) + (mh ? ' (+' + num(mh.a) + ' % ' + L('ataque', 'attack') + ', +' + num(mh.v) + ' % ' + L('vida', 'health') + ')' : '') + ': ' + L('además de esos bonos, su ventaja dio ×', 'on top of those bonuses, its edge gave ×') + dec(hA ? f.A.heroe : f.D.heroe) + L(' a su daño y ×', ' to its damage and ×') + dec(hA ? f.D.heroe : f.A.heroe) + L(' al del rival.', ' to the enemy\'s.') + ((hA ? !D.heroe : !A.heroe) ? ' ' + (hA ? L('El defensor no tenía héroe.', 'The defender had no hero.') : L('El atacante no llevaba héroe.', 'The attacker had no hero.')) : '')); }
      ['A', 'D'].forEach(function (sd) { var e = +f[sd].esc || 1; if (e > 1.05 || e < 0.95) l.push('🔬 ' + (sd === 'A' ? L('Investigación y armaduras del atacante: ×', 'Attacker research & armor: ×') : L('Investigación y armaduras del defensor: ×', 'Defender research & armor: ×')) + dec(e) + L(' de fuerza (×', ' strength (×') + dec(Math.sqrt(e)) + L(' al ataque y ×', ' to attack and ×') + dec(Math.sqrt(e)) + L(' a la vida).', ' to health).')); }); /* v10.33: también la del defensor */
    }
    var fa = o.formA || 'equilibrada', fd = o.formD || 'equilibrada';
    if (GANA_F[fa] === fd) l.push('✅ ' + L('Formación: ', 'Formation: ') + nomForm(fa) + L(' (atacante) gana a ', ' (attacker) beats ') + nomForm(fd) + L(': +25 % de daño.', ': +25% damage.'));
    else if (GANA_F[fd] === fa) l.push('✅ ' + L('Formación: ', 'Formation: ') + nomForm(fd) + L(' (defensor) gana a ', ' (defender) beats ') + nomForm(fa) + L(': +25 % de daño.', ': +25% damage.'));
    var mI = reg.length && reg[0].m != null ? reg[0].m : null, mF = reg.length ? reg[reg.length - 1].m : null;
    if (mF != null) l.push('🏰 ' + L('Muralla y torres: ', 'Wall & towers: ') + num(mI == null ? 100 : mI) + ' % → ' + num(mF) + ' %' + (o.torresRotas > 0 ? L(' (cayeron ', ' (') + num(o.torresRotas) + L(' % de las defensas)', '% of defenses fell)') : '') + (yo === 'D' && mF < 100 ? L('. Repáralas en la Muralla.', '. Repair them at the Wall.') : '.'));
    if (o.brecha) l.push('🚪 ' + L('La puerta cayó en la ronda ' + o.brecha + ': desde ahí los defensores perdieron el bono de la muralla.', 'The gate fell in round ' + o.brecha + ': defenders lost the wall bonus from then on.'));
    var top = null; ['A', 'D'].forEach(function (s) { var m = s === 'A' ? o.matasA : o.matasD; Object.keys(m || {}).forEach(function (k) { if (!top || m[k] > top.n) top = { s: s, k: k, n: m[k] }; }); });
    if (top && top.n > 0) l.push('🏅 ' + L('La tropa que más bajas causó: ', 'Top killer: ') + nomTropa(top.k) + ' (' + (top.s === 'A' ? L('atacante', 'attacker') : L('defensor', 'defender')) + ', ' + num(top.n) + ').');
    if (R >= 1) l.push('🎯 ' + L('En la ronda 1 dispara primero el defensor (con sus bonos normales).', 'In round 1 the defender shoots first (with its normal bonuses).'));
    return '<div class="bk-card bk-porque"><h4>' + L('Por qué', 'Why') + '</h4><ul>' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
  }
  function tablaTropas(B, tit) {
    var ks = Object.keys(B.tropas).sort(function (a, b) { return B.tropas[b].ini - B.tropas[a].ini; }); if (!ks.length) return '';
    return '<div class="bk-sub">' + tit + '</div><div class="bk-tab"><span class="cab">' + L('Tropa', 'Troop') + '</span><b class="cab">' + L('Inicio', 'Start') + '</b><b class="cab">' + L('Vivos', 'Alive') + '</b><b class="cab">' + L('Caídos', 'Fallen') + '</b>' +
      ks.map(function (k) { var t = B.tropas[k], sub = t.her != null ? '<small>☠️ ' + num(t.perd - t.her) + ' · 🩹 ' + num(t.her) + '</small>' : ''; return '<span>' + nomTropa(k) + sub + '</span><b>' + num(t.ini) + '</b><b class="v">' + num(t.ini - t.perd) + '</b><b class="r">' + (t.perd ? '−' : '') + num(t.perd) + '</b>'; }).join('') + '</div>';
  }
  function tablaDano(lado, B, o, tit) {
    var m = (lado === 'A' ? o.matasA : o.matasD) || {}, h = (o.hecho || {})[lado] || {}, r = (o.recibido || {})[lado] || {};
    var ks = {}; Object.keys(B.tropas).concat(Object.keys(m), Object.keys(h), Object.keys(r)).forEach(function (k) { ks[k] = 1; });
    ks = Object.keys(ks).filter(function (k) { return (m[k] || h[k] || r[k]) || B.tropas[k]; }).sort(function (a, b) { return (m[b] || 0) - (m[a] || 0) || (h[b] || 0) - (h[a] || 0); });
    if (!ks.length) return ''; var hayD = Object.keys(h).length || Object.keys(r).length;
    return '<div class="bk-sub">' + tit + '</div><div class="bk-tab"><span class="cab">' + L('Tropa', 'Troop') + '</span><b class="cab">' + L('Bajas causadas', 'Kills') + '</b><b class="cab">' + (hayD ? L('Daño hecho', 'Dmg dealt') : '') + '</b><b class="cab">' + (hayD ? L('Recibido', 'Taken') : '') + '</b>' +
      ks.map(function (k) { return '<span>' + nomTropa(k) + '</span><b>' + num(m[k] || 0) + '</b><b>' + (hayD ? corto(h[k] || 0) : '') + '</b><b class="r">' + (hayD ? corto(r[k] || 0) : '') + '</b>'; }).join('') + '</div>';
  }
  function bonos(o, A, D) {
    function hab(lado) {
      var lista = (lado === 'A' ? o.habsA : o.habsD) || [], us = ((o.usadas || {})[lado] || []), cuenta = {}, sabe = !!o.usadas;
      lista.forEach(function (h) { cuenta[h] = (cuenta[h] || 0) + 1; });
      var ch = Object.keys(cuenta).map(function (h) { var rs = us.filter(function (u) { return u.h === h; }).map(function (u) { return u.r; });
        return '<span class="' + (sabe && !rs.length ? 'off' : '') + '">' + nomHab(h) + (cuenta[h] > 1 ? ' ×' + cuenta[h] : '') + (sabe ? (rs.length ? ' · ' + L('ronda ', 'round ') + rs.join(', ') : ' · ' + L('sin usar', 'not used')) : '') + '</span>'; }).join('');
      return '<div class="bk-sub">' + (lado === 'A' ? '⚔️ ' + L('Habilidades del atacante', 'Attacker skills') : '🛡️ ' + L('Habilidades del defensor', 'Defender skills')) + '</div><div class="bk-chips">' + (ch || '<span class="off">' + L('Ninguna', 'None') + (lado === 'D' && !D.heroe ? ' · ' + L('sin héroe', 'no hero') : '') + '</span>') + '</div>';
    }
    var a = o.mhA, d = o.mhD, fa = o.factores && o.factores.A, fd = o.factores && o.factores.D, cA = (o.crits || {}).A, cD = (o.crits || {}).D, nada = '<i class="bk-nd">—</i>';
    function pc(m, k, sg) { return m ? (sg || '+') + num(m[k]) + ' %' : nada; }
    function fila(ic, et, x, y) { return '<span>' + ic + ' ' + et + '</span><b>' + x + '</b><b>' + y + '</b>'; }
    var t = '<div class="bk-cmp"><span></span><b class="cab">⚔️ ' + L('Atacante', 'Attacker') + '</b><b class="cab">🛡️ ' + L('Defensor', 'Defender') + '</b>' +
      fila('🦸', L('Héroe', 'Hero'), A.heroe ? esc(A.heroe) : nada, D.heroe ? esc(D.heroe) : nada) +
      fila('⚔️', L('Ataque del héroe', 'Hero attack'), pc(a, 'a'), pc(d, 'a')) + fila('❤️', L('Vida del héroe', 'Hero health'), pc(a, 'v'), pc(d, 'v')) +
      ((a && (a.fa || a.fv)) || (d && (d.fa || d.fv)) ? fila('⬇️', L('Quita al rival (atq./vida)', 'Enemy reduction (atk/hp)'), a ? '−' + num(a.fa) + ' / −' + num(a.fv) + ' %' : nada, d ? '−' + num(d.fa) + ' / −' + num(d.fv) + ' %' : nada) : '') +
      (fa && fd ? (fa.atkX != null ? fila('📈', L('Ataque total (héroe × investig.)', 'Total attack (hero × research)'), '×' + dec(fa.atkX), '×' + dec(fd.atkX)) + fila('❤️', L('Vida total', 'Total health'), '×' + dec(fa.vidaX), '×' + dec(fd.vidaX)) /* rama combate-v2: sin «ventaja de héroe» ni «por tamaño» (doble cuenta del v1) */
        : fila('🦸', L('Ventaja de héroe', 'Hero edge'), '×' + dec(fa.heroe), '×' + dec(fd.heroe)) + fila('📏', L('Por tamaño', 'By size'), '×' + dec(fa.poder), '×' + dec(fd.poder))) + fila('🔬', L('Investig. y armaduras', 'Research & armor'), '×' + dec(fa.esc), '×' + dec(fd.esc)) +
        fila('💥', L('Críticos (prob. · nº)', 'Crits (chance · no.)'), dec(fa.crit) + ' % · ' + num(cA), dec(fd.crit) + ' % · ' + num(cD)) : '') +
      fila('🧭', L('Formación', 'Formation'), nomForm(o.formA), nomForm(o.formD)) + '</div>';
    return '<div class="bk-card"><h4>' + L('Bonificaciones y habilidades', 'Bonuses & skills') + '</h4>' + t + hab('A') + hab('D') +
      (o.usadas ? '<p class="bk-nota">' + L('Cada héroe usa su habilidad en su ronda (2, 4 y 6, según el orden). Si la batalla acaba antes, no llega a usarse.', 'Each hero fires its skill in its round (2, 4 and 6, in order). If the battle ends earlier, it is not used.') + '</p>' : '') + '</div>';
  }
  function grafica(reg) {
    var W = 340, H = 170, pl = 40, pr = 30, pt = 10, pb = 24, max = 1, R = Math.max(1, reg[reg.length - 1].r);
    reg.forEach(function (x) { max = Math.max(max, x.a || 0, x.d || 0); });
    function X(r) { return pl + (W - pl - pr) * r / R; } function Y(v) { return pt + (H - pt - pb) * (1 - v / max); } function Ym(p) { return pt + (H - pt - pb) * (1 - p / 100); }
    var hayM = reg.some(function (x) { return x.m != null; });
    function linea(get, color, dash) { var pts = reg.map(function (x) { return X(x.r).toFixed(1) + ',' + get(x).toFixed(1); }); return '<polyline fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="5 3"' : '') + ' points="' + pts.join(' ') + '"/>' + reg.map(function (x) { return '<circle cx="' + X(x.r).toFixed(1) + '" cy="' + get(x).toFixed(1) + '" r="2.6" fill="' + color + '"/>'; }).join(''); }
    var g = '';
    [0, 0.5, 1].forEach(function (p) { var y = Y(max * p); g += '<line x1="' + pl + '" y1="' + y + '" x2="' + (W - pr) + '" y2="' + y + '" stroke="rgba(255,255,255,.1)"/><text x="' + (pl - 4) + '" y="' + (y + 3) + '" fill="#e8d6b0" font-size="9" text-anchor="end">' + corto(max * p) + '</text>'; });
    var paso = R <= 10 ? 1 : 5; for (var r = 0; r <= R; r += paso) g += '<text x="' + X(r) + '" y="' + (H - pb + 12) + '" fill="#e8d6b0" font-size="9" text-anchor="middle">' + r + '</text>';
    if (hayM) g += '<text x="' + (W - pr + 4) + '" y="' + (Ym(100) + 3) + '" fill="#e2b84a" font-size="9">100%</text><text x="' + (W - pr + 4) + '" y="' + (Ym(0) + 3) + '" fill="#e2b84a" font-size="9">0%</text>';
    g += '<text x="' + ((W + pl - pr) / 2) + '" y="' + (H - 2) + '" fill="#e8d6b0" font-size="9" text-anchor="middle">' + L('Ronda (0 = inicio)', 'Round (0 = start)') + '</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + L('Tropas vivas por ronda', 'Troops alive per round') + '">' + g + linea(function (x) { return Y(x.a || 0); }, '#5b9cf0') + linea(function (x) { return Y(x.d || 0); }, '#e8604c') + (hayM ? linea(function (x) { return Ym(x.m || 0); }, '#e2b84a', true) : '') + '</svg>' +
      '<div class="bk-ley"><span><i style="background:#5b9cf0"></i>' + L('Atacantes vivos', 'Attackers alive') + '</span><span><i style="background:#e8604c"></i>' + L('Defensores vivos', 'Defenders alive') + '</span>' + (hayM ? '<span><i style="background:#e2b84a"></i>' + L('Muralla (%)', 'Wall (%)') + '</span>' : '') + '</div>';
  }
  function rondas(reg, o, yo) {
    var out = [];
    for (var i = 0; i < reg.length; i++) { var x = reg[i]; if (x.r === 0) continue; var p = reg[i - 1] || x, dA = Math.max(0, (p.a || 0) - (x.a || 0)), dD = Math.max(0, (p.d || 0) - (x.d || 0));
      var ev = (x.ev || []).map(function (e) { if (e.t === 'brecha') return '🚪 ' + L('¡Cayó la puerta!', 'The gate fell!'); if (e.t === 'hab') return (e.l === 'A' ? L('Habilidad del atacante: ', 'Attacker skill: ') : L('Habilidad del defensor: ', 'Defender skill: ')) + nomHab(e.h); return ''; }).filter(Boolean);
      if (x.r === 1) ev.unshift('🎯 ' + L('Dispara primero el defensor', 'Defender shoots first'));
      out.push('<li><b>' + L('R', 'R') + x.r + '</b><span class="ln">⚔️ ' + num(x.a) + (dA ? ' <span style="color:#ff8a70">(−' + num(dA) + ')</span>' : '') + ' · 🛡️ ' + num(x.d) + (dD ? ' <span style="color:#ff8a70">(−' + num(dD) + ')</span>' : '') + (x.m != null ? ' · 🏰 ' + num(x.m) + ' %' : '') + '</span><span class="ev">' + (ev.join(' · ') || '&nbsp;') + '</span></li>'); }
    return out.join('');
  }
  function botin(o, yo, H) {
    var b = o.botin || null, tot = 0; ['oro', 'comida', 'madera', 'piedra'].forEach(function (k) { tot += b ? +b[k] || 0 : 0; });
    var IC = { oro: '🪙', comida: '🍞', madera: '🪵', piedra: '🪨' }, h = '';
    if (tot > 0) h = '<div class="bk-botin">' + ['oro', 'comida', 'madera', 'piedra'].filter(function (k) { return b[k] > 0; }).map(function (k) { return '<span>' + IC[k] + ' ' + (yo === 'D' ? '−' : '+') + num(b[k]) + '</span>'; }).join('') + '</div>' + (yo === 'A' && o.vuelta ? '<p class="bk-nota">🏇 ' + L('Llega cuando vuelvan tus tropas: ', 'Arrives when your troops return: ') + (H && H.tiempo ? H.tiempo(o.vuelta / 1000) : Math.round(o.vuelta / 1000) + ' s') + '</p>' : '');
    else if (yo === 'A' && o.gano) h = '<p class="bk-nota" style="opacity:1">📦 ' + L('Sin recursos: para llevarte botín necesitas carretas con espacio y que al rival le queden recursos.', 'No resources: you need carts with free space and the enemy must have resources left.') + '</p>';
    else if (yo === 'A') h = '<p class="bk-nota" style="opacity:1">📦 ' + L('Sin botín: solo se saquea si dejas al defensor sin ninguna tropa.', 'No loot: you only plunder if the defender is left with no troops.') + '</p>';
    else h = '<p class="bk-nota" style="opacity:1">📦 ' + L('No te robaron recursos.', 'No resources were stolen.') + '</p>';
    if (o.liq) h += '<p style="margin:8px 0 0">🏅 <b>+' + num(o.liq) + '</b> ' + L('Puntos de Liquidación', 'Liquidation Points') + '</p><p class="bk-nota">' + L('Por las tropas del defensor que cayeron (muertas o heridas). Cada tropa vale según su ataque y su vida.', 'For the defender troops that fell (dead or wounded). Each troop is worth its attack and health.') + '</p>';
    return '<div class="bk-card"><h4>' + L('Botín y recompensas', 'Loot & rewards') + '</h4>' + h + '</div>';
  }
  /* o: datos del informe (los mismos que guarda el servidor) · H: ayudas del juego (opcional) */
  /* v10.37: TROPAS DEL DEFENSOR: cuántas tenía, cuántas pelearon y las que no, con el motivo (datos del servidor: defInfo) */
  function defensaInfo(o) {
    var d = o.defInfo; if (!d) return '';
    var FUENTE = { defensas: L('su ficha de defensa completa', 'their full defense sheet'), espia: L('su ficha pública (juego antiguo)', 'their public sheet (old game version)'), estimado: L('⚠️ ESTIMADO: el defensor no tenía tropas publicadas y se usó un ejército de su poder', '⚠️ ESTIMATED: the defender had no troops published, an army of their power was used'), off: L('Defensa en OFF: no defendió ninguna tropa', 'Defense OFF: no troops defended') };
    var MOT = { marcha: '🏇 ' + L('De marcha', 'Marching'), guarnicion: '🚩 ' + L('En guarnición', 'In garrison'), regreso: '↩️ ' + L('Volviendo a casa', 'Returning home'), pve: '🗺️ ' + L('En el mapa', 'On the map'), heridos: '🏥 ' + L('Heridas en la Enfermería', 'Wounded in the Infirmary'), refuerzos: '🤝 ' + L('Refuerzos de aliados (aún no pelean en el servidor)', 'Allied reinforcements (not yet fighting on the server)'), invocadas: '✨ ' + L('Invocadas (temporales)', 'Summoned (temporary)') };
    var part = d.part || {}, disp = d.disp || null, ks = {}; Object.keys(part).concat(Object.keys(disp || {})).forEach(function (k) { ks[k] = 1; });
    var tot = function (m) { var t = 0; for (var k in (m || {})) t += +m[k] || 0; return t; };
    var h = '<div class="bk-card"><h4>🛡️ ' + L('Tropas del defensor', 'Defender troops') + '</h4><p class="bk-nota" style="margin-top:0">' + L('Origen: ', 'Source: ') + (FUENTE[d.fuente] || d.fuente) + (d.edad != null ? ' · ' + L('datos de hace ', 'data from ') + Math.max(0, Math.round(d.edad / 60000)) + ' min' : '') + '</p>';
    h += '<div class="bk-tab"><span class="cab">' + L('Tropa', 'Troop') + '</span><b class="cab">' + L('Disponibles', 'Available') + '</b><b class="cab">' + L('Pelearon', 'Fought') + '</b><b class="cab">' + L('Fuera', 'Away') + '</b>' +
      Object.keys(ks).sort(function (a, b) { return ((disp || part)[b] || 0) - ((disp || part)[a] || 0); }).map(function (k) { var dk = disp ? +disp[k] || 0 : +part[k] || 0, pk = +part[k] || 0; return '<span>' + nomTropa(k) + '</span><b>' + num(dk) + '</b><b class="v">' + num(pk) + '</b><b class="r">' + num(Math.max(0, dk - pk)) + '</b>'; }).join('') + '</div>';
    if (d.excl) { var l = Object.keys(MOT).filter(function (m) { return tot(d.excl[m]) > 0; }).map(function (m) { return '<li>' + MOT[m] + ': <b>' + num(tot(d.excl[m])) + '</b> <small>(' + Object.keys(d.excl[m]).map(function (k) { return nomTropa(k) + ' ' + num(d.excl[m][k]); }).join(', ') + ')</small></li>'; });
      h += '<div class="bk-sub">' + L('No pelearon, y por qué', 'Did not fight, and why') + '</div>' + (l.length ? '<ul style="margin:0;padding-left:18px;font-size:12px">' + l.join('') + '</ul>' : '<p class="bk-nota" style="margin:0">' + L('Ninguna: pelearon todas las que estaban en la ciudad.', 'None: every troop in the city fought.') + '</p>'); }
    return h + '</div>';
  }
  function completo(o, H) {
    var yo = o.yoSoy === 'D' ? 'D' : 'A', A = bando(o.atacante), D = bando(o.defensor), reg = (o.registro || []).slice();
    if (reg.length && reg[0].r !== 0) reg.unshift({ r: 0, a: A.ini, d: D.ini, m: reg[0].m != null ? 100 : null, ev: [] }); /* informes de antes de la v10.32 */
    var h = '<div class="bk">' + cabecera(o, A, D, yo) + marcador(A, D, yo) + (reg.length ? porQue(o, A, D, yo) : '') +
      '<div class="bk-card"><h4>' + L('Tropas', 'Troops') + '</h4>' + tablaTropas(A, '⚔️ ' + L('Atacante', 'Attacker')) + tablaTropas(D, '🛡️ ' + L('Defensor', 'Defender')) + '</div>' +
      defensaInfo(o) +
      (o.matasA || o.hecho ? '<div class="bk-card"><h4>' + L('Daño por tropa', 'Damage by troop') + '</h4>' + tablaDano('A', A, o, '⚔️ ' + L('Atacante', 'Attacker')) + tablaDano('D', D, o, '🛡️ ' + L('Defensor', 'Defender')) + '<p class="bk-nota">' + L('Daño en puntos de vida. Las bajas de cada golpe se reparten entre las tropas que lo dieron.', 'Damage in health points. Kills are shared by the troops that dealt them.') + '</p></div>' : '') +
      (reg.length ? bonos(o, A, D) : '') +
      (reg.length > 1 ? '<div class="bk-card"><h4>' + L('Tropas vivas por ronda', 'Troops alive per round') + '</h4>' + grafica(reg) + '</div><div class="bk-card"><h4>' + L('Ronda a ronda', 'Round by round') + '</h4><ul class="bk-rondas">' + rondas(reg, o, yo) + '</ul></div>' : '') +
      botin(o, yo, H) +
      '<p class="bk-nota" style="text-align:center">' + new Date(o.fecha || Date.now()).toLocaleString(esIng() ? 'en-US' : 'es-ES') + (o.lugar ? ' · X ' + o.lugar.x + ' · Y ' + o.lugar.y : '') + '</p></div>';
    return h;
  }
  window.TkInforme = window.TkInforme || {}; window.TkInforme.completo = completo;
})();
