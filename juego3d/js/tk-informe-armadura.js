/* Brother Kingdom · INFORME CON ARMADURAS (v15.01, dueño: «ver un informe así cuando atacas y eres atacado: armadura, los % y héroes»).
 * Interruptor: TK_SRV.activo('informe-armadura') (en el servidor de pruebas ya está encendido) y la Armería encendida.
 * Los datos los pone el juez del servidor en informe.cab = { A, D } (caballeros/servidor.js › fotoInforme): lo que llevaba puesto cada caballero EN ESA batalla.
 * Lo usa js/tk-informe-batalla.js (completo). Si de un bando no hay datos (batallas de antes), sale la silueta y se dice. */
(function () {
  'use strict';
  var ORDEN = ['arma', 'casco', 'pechera', 'guantes', 'botas', 'amuleto'];
  function activa() { try { return !!(window.TK_SRV && TK_SRV.activo('informe-armadura') && window.TkArmeria && TkArmeria.activa()); } catch (e) { return false; } }
  function esIng() { try { return window.__tkFav && __tkFav.estado().idioma === 'en'; } catch (e) { return false; } }
  function L(es, en) { return esIng() ? en : es; }
  function num(x) { return Math.round(+x || 0).toLocaleString(esIng() ? 'en-US' : 'es-ES'); }
  function dec(x) { return (Math.round((+x || 0) * 100) / 100).toString().replace('.', esIng() ? '.' : ','); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* el caballero de cada bando: primero lo que guardó el servidor; si falta, lo que sabe tu teléfono de TU caballero */
  function datos(o, lado) {
    var s = o.informe && o.informe.cab && o.informe.cab[lado]; if (s) return s;
    var h = (o.heroeInfo || {})[lado]; return h && h.p ? { nom: h.nombre, nv: h.nivel, p: h.p, b: null, eq: null, x: [] } : null;
  }
  function falta(o, lado) { return !!(o.informe && o.informe.cab && !o.informe.cab[lado]) && !((lado === 'A' ? o.mhA : o.mhD) || {}).a; } /* el servidor miró y no iba nadie */
  function cara(c) { var k = c && (c.p || []).filter(function (p) { return p.t === 'casco'; })[0]; return k ? '<img src="' + TkArmeria.cara(TkArmeria.clave(k)) + '" alt="">' : ''; }
  function flecha(a, b) { a = +a || 0; b = +b || 0; return a === b ? '' : a > b ? ' <i class="v">▲</i>' : ' <i class="r">▼</i>'; }

  /* ---------- LOS % DE LOS DOS, LADO A LADO ---------- */
  function mejoras(o) {
    var a = o.mhA, d = o.mhD, fa = o.factores && o.factores.A, fd = o.factores && o.factores.D, cA = datos(o, 'A'), cD = datos(o, 'D'), f = '';
    function fila(ic, et, x, y, txt) { if (x == null && y == null) return; f += '<b>' + (x == null ? '—' : txt(x) + flecha(x, y)) + '</b><span>' + ic + ' ' + et + '</span><b>' + (y == null ? '—' : txt(y) + flecha(y, x)) + '</b>'; }
    function mas(v) { return '+' + num(v) + ' %'; } function menos(v) { return (+v ? '−' : '') + num(v) + ' %'; } function por(v) { return '×' + dec(v); }
    function de(m, k) { return m ? +m[k] || 0 : null; }
    fila('⚔️', L('Ataque', 'Attack'), de(a, 'a'), de(d, 'a'), mas); fila('❤️', L('Vida', 'Health'), de(a, 'v'), de(d, 'v'), mas);
    fila('🛡️', L('Ataque por la armadura', 'Attack from armor'), de(cA && cA.eq, 'a'), de(cD && cD.eq, 'a'), mas); fila('🛡️', L('Vida por la armadura', 'Health from armor'), de(cA && cA.eq, 'v'), de(cD && cD.eq, 'v'), mas);
    fila('⬇️', L('Quita ataque al rival', 'Enemy attack cut'), de(a, 'fa'), de(d, 'fa'), menos); fila('⬇️', L('Quita vida al rival', 'Enemy health cut'), de(a, 'fv'), de(d, 'fv'), menos);
    if (fa && fd) { if (fa.atkX != null) { fila('📈', L('Ataque total', 'Total attack'), +fa.atkX, +fd.atkX, por); fila('📈', L('Vida total', 'Total health'), +fa.vidaX, +fd.vidaX, por); } fila('🔬', L('Investigación', 'Research'), +fa.esc || 1, +fd.esc || 1, por); }
    if (!f) return '';
    return '<div class="bk-card"><h4>📊 ' + L('Mejoras', 'Bonuses') + '</h4><div class="bk3-mej"><b class="cab">⚔️ ' + L('Atacante', 'Attacker') + '</b><span></span><b class="cab">🛡️ ' + L('Defensor', 'Defender') + '</b>' + f + '</div>' +
      '<p class="bk-nota">▲ ' + L('mejor que el otro bando · ▼ peor. «—» es que no se sabe.', 'better than the other side · ▼ worse. “—” means unknown.') + '</p></div>';
  }

  /* ---------- LAS DOS ARMADURAS ---------- */
  function figura(c, H) {
    var pz = (c && c.p) || [], am = pz.filter(function (p) { return p.t === 'amuleto'; })[0];
    return '<div class="bk3-esc' + (c ? '' : ' nadie') + '"><div class="bk3-fig">' + TkArmeria.capas(pz).map(function (x) { return '<img src="' + x.f + '"' + (/\/capa_/.test(x.f) ? ' class="capa"' : '') + ' alt="" draggable="false">'; }).join('') + '</div>' +
      (c ? '<span class="bk3-amu' + (am ? '' : ' no') + '">' + (am ? H.pieza(am).ico : '💍') + '</span>' : '') + '</div>';
  }
  function armaduras(o, A, D, H) {
    var cs = { A: datos(o, 'A'), D: datos(o, 'D') };
    function col(l) {
      var c = cs[l], B = l === 'A' ? A : D, b = c && c.b, h = '<div class="bk3-col"><div class="bk3-t">' + (l === 'A' ? '⚔️ ' + L('ATACANTE', 'ATTACKER') : '🛡️ ' + L('DEFENSOR', 'DEFENDER')) + '</div><b class="bk3-n">' + (c ? esc(c.nom || L('Caballero', 'Knight')) : falta(o, l) ? L('Sin caballero', 'No knight') : esc(B.heroe || '?')) + '</b>' + figura(c, H);
      if (!c) return h + '<p class="bk-nota">' + (falta(o, l) ? L('No llevaba ningún caballero.', 'No knight took part.') : L('No se sabe qué armadura llevaba.', 'Its armor is unknown.')) + '</p></div>';
      return h + '<div class="bk3-st"><span title="' + L('Nivel', 'Level') + '">⭐ ' + num(c.nv) + '</span>' + (b ? '<span title="' + L('Ataque', 'Attack') + '">⚔️ +' + num(b.a) + ' %</span><span title="' + L('Vida', 'Health') + '">❤️ +' + num(b.v) + ' %</span>' : '') + '</div>' +
        ((c.x || []).length ? '<p class="bk-nota">🤝 ' + L('Con ', 'With ') + c.x.map(function (x) { return esc(x.nom || '?') + ' (' + num(x.nv) + ')'; }).join(', ') + '</p>' : '') + '</div>';
    }
    function de(l, t) { return ((cs[l] && cs[l].p) || []).filter(function (p) { return p.t === t; })[0]; }
    function pz(l, t) { var p = de(l, t); if (!cs[l]) return '<div class="bk3-pz vacia">—</div>'; if (!p) return '<div class="bk3-pz vacia">' + L('Vacío', 'Empty') + '</div>'; var x = H.pieza(p); return '<div class="bk3-pz ' + esc(p.r) + '"><i>' + x.ico + '</i><span><b>' + L('Nv ', 'Lv ') + num(p.n) + '</b><small>' + esc(x.nom) + '</small></span></div>'; }
    return '<div class="bk-card"><div class="bk3-dos">' + col('A') + col('D') + '</div></div>' +
      (cs.A || cs.D ? '<div class="bk-card"><h4>🧰 ' + L('Pieza por pieza', 'Piece by piece') + '</h4><div class="bk3-piezas">' + ORDEN.map(function (t) { return pz('A', t) + pz('D', t); }).join('') + '</div></div>' : '');
  }

  var css = '.bk2.bk5 .bk2-pest{grid-template-columns:repeat(5,minmax(0,1fr))}.bk2.bk5 .bk2-pest label{font-size:11.5px;padding:9px 1px;overflow-wrap:normal}.bk2-r4:checked~.bk2-pest .bk2-l4{background:linear-gradient(#f0c75a,#b8841c);color:#2a1600;border-color:#ffe08a}.bk2-r4:checked~.bk2-pans .bk2-p4{display:block}.bk2-p>*+*{margin-top:10px}' +
    '.bk2-ct img{width:44px;height:44px;border-radius:8px;border:1.5px solid #c98a1a;display:block;margin:4px 0}.bk3-mej{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:5px 8px;font-size:12.5px;align-items:center}.bk3-mej>b{font-variant-numeric:tabular-nums;white-space:nowrap}.bk3-mej>b:nth-child(3n){text-align:right}.bk3-mej>span{text-align:center;opacity:.9;font-size:11.5px}.bk3-mej .cab{color:#e8c27a;font-size:11.5px}.bk3-mej i{font-style:normal;font-size:9px}' +
    '.bk3-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bk3-col{min-width:0;text-align:center}.bk3-t{font-weight:800;font-size:11px;letter-spacing:.5px;color:#e8c27a}.bk3-n{display:block;min-height:2.5em;font-size:13px;line-height:1.25;color:#ffe9b8;overflow-wrap:anywhere}' +
    '.bk3-esc{position:relative;border-radius:10px;border:1.5px solid #8a6428;background:radial-gradient(ellipse at 55% 40%,#4a3a35 0%,#211a1c 60%,#0f0c0d 100%);padding:6px 2px 10px;overflow:hidden}.bk3-esc::after{content:"";position:absolute;left:14%;right:6%;bottom:5px;height:22px;border-radius:50%;border:1.5px solid #8a6428;background:radial-gradient(ellipse,#7d5530 0%,#26150a 100%)}' +
    '.bk3-fig{position:relative;z-index:1;width:100%;max-width:230px;margin:0 auto;aspect-ratio:905/1320}.bk3-fig img{position:absolute!important;top:0!important;left:18.23%!important;width:81.77%!important;height:100%!important;max-width:none!important;object-fit:fill!important;border:0!important;border-radius:0!important;margin:0!important}.bk3-fig img.capa{left:0!important;width:100%!important}.bk3-esc.nadie .bk3-fig{filter:brightness(.45) saturate(.4)}' +
    '.bk3-amu{position:absolute;z-index:2;left:5px;top:5px;width:38px;height:38px;border-radius:50%;background:radial-gradient(#fff3cf,#c9a25a);border:2px solid #8a6428;display:flex;align-items:center;justify-content:center;font-size:18px}.bk3-amu.no{opacity:.35}.bk3-amu img{width:28px!important;height:28px!important;object-fit:contain}' +
    '.bk3-st{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:6px}.bk3-st span{font-size:12px;font-weight:700;padding:3px 7px;border-radius:999px;background:rgba(0,0,0,.4);white-space:nowrap}' +
    '.bk3-piezas{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px}.bk3-pz{min-width:0;display:flex;align-items:center;gap:7px;padding:4px 6px;border-radius:8px;background:rgba(0,0,0,.3);border:1.5px solid #6b5a44;min-height:48px}.bk3-pz.raro{border-color:#4f8ad8}.bk3-pz.legendario{border-color:#d8a23a}.bk3-pz.mitico{border-color:#d0463a}.bk3-pz i{flex:0 0 36px;height:36px;font-style:normal;font-size:24px;display:flex;align-items:center;justify-content:center}.bk3-pz i img{width:36px!important;height:36px!important;object-fit:contain}.bk3-pz span{min-width:0}.bk3-pz b{display:block;font-size:12.5px}.bk3-pz small{display:block;font-size:11px;line-height:1.2;opacity:.9}.bk3-pz.vacia{justify-content:center;opacity:.5;border-style:dashed;font-size:12px}';
  /* letras claras sobre madera oscura: el tema de pergamino las pintaba marrones sobre gris */
  var K = 'html body #panel#panel#panel#panel .bk5 .bk-card', tinta = function (c) { return '{color:' + c + ' !important;-webkit-text-fill-color:' + c + ' !important}'; };
  css += K + '{background:linear-gradient(180deg,#3a2614,#22150a) !important;border:1.5px solid #a87a2e !important}' + K + ' *' + tinta('#f3e6c8') + K + ' :is(p,small,dl,dt,dd,ul,li,span,.bk-nota){background-color:transparent;border-color:rgba(214,178,108,.35)}' +
    K + ' :is(h4,h5,.cab,.cab *,.bk-sub,.bk3-t)' + tinta('#ffd98a') + K + ' :is(.v,.v *)' + tinta('#8fd67a') + K + ' :is(.r,.r *)' + tinta('#ff8a70') + K + ' .bk-rondas .ev' + tinta('#ffb070') + K + ' .bk3-st span{background:rgba(0,0,0,.5) !important}' + K + ' .bk-nota{border:0 !important;opacity:.85}';
  css += '@media (max-width:370px){.bk2.bk5 .bk2-pest{gap:2px}.bk2.bk5 .bk2-pest label{font-size:10px}}';
  var st = document.createElement('style'); st.id = 'tk-informe-armadura'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  window.TkInfArm = { activa: activa, mejoras: mejoras, armaduras: armaduras, nombre: function (o, l) { var c = datos(o, l); return c && c.nom || null; }, cara: function (o, l) { return cara(datos(o, l)); }, L: L };
})();
