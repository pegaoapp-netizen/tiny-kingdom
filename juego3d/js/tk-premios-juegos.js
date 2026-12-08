/* v13.09 (dueño: «yo no puedo elegir cambiar los cofres que hay en la ruleta y que hay en el azar … que yo pueda escoger y cambiar las cosas.
   Acuérdate que está el azar regular y el azar premium. El premium tiene que traer más cosas»).
   PREMIOS DE RULETA Y AZAR QUE ELIGE EL DUEÑO:
   - Panel del dueño: Menú ▲ › 🏆 Sacar torneo › 🎁 Premios de Ruleta y Azar.
   - Ruleta: las 5 casillas que no son llave (las 3 llaves del Galeón no se tocan). Azar y Azar Premium: la lista de premios.
   - De cada premio se elige qué objeto, cuántas veces sale (peso) y cuántos da. Nunca gemas (ningún objeto da gemas).
   - Se guarda en la nube en config/premiosJuegos del servidor (reino) en el que está el dueño. Solo el dueño lo escribe (firestore.rules).
   - Cada jugador lo lee al entrar y cada 10 minutos, y cambia las listas del juego en el sitio (sin recargar).
   Usa el puente window.__tkPJ de juego.js. */
(function () {
  function P() { return window.__tkPJ; }
  function L(es, en) { return P() ? P().L(es, en) : es; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function db() { try { return window.firebase && firebase.firestore ? firebase.firestore() : null; } catch (x) { return null; } }
  function uid() { var u = window.Cuentas && Cuentas.usuario && Cuentas.usuario(); return u ? u.uid : null; }
  var MAX = { ruleta: 5, azar: 30, premium: 40 };
  var original = null, nube = null, leido = 0;

  function O(k) { return (window.OBJETOS || {})[k]; }
  function okObj(k) { return typeof k === 'string' && !!O(k) && !/gema/i.test(k) && !(O(k).gemas > 0); }
  function limpiar(l, max) {
    if (!Array.isArray(l)) return null;
    var r = []; l.forEach(function (x) {
      if (!x || r.length >= max) return; var k = x.k, p = Math.round((+x.p || 0) * 10) / 10, q = Math.floor(+x.q || 1);
      if (okObj(k) && p > 0 && p <= 1000) r.push({ k: k, p: p, q: Math.max(1, Math.min(100, q)) }); });
    return r.length ? r : null;
  }
  /* lo que hay ahora en el juego, como { ruleta: [{k,p,q}×5], azar: [...], premium: [...] } */
  function leerJuego() {
    var j = P(), rul = [], cA = j.cantAzar(), cP = j.cantPrem();
    j.ruleta().forEach(function (x) { if (x.k !== 'llave') rul.push({ k: x.k, p: x.p, q: x.q || 1 }); });
    return { ruleta: rul, azar: j.azar().map(function (x) { return { k: x[0], p: x[1], q: cA[x[0]] || 1 }; }), premium: j.premium().map(function (x) { return { k: x[0], p: x[1], q: cP[x[0]] || 1 }; }) };
  }
  /* cambia las listas del juego EN EL SITIO (el juego las sigue usando por referencia) */
  function aplicar(c) {
    var j = P(); if (!j || !c) return;
    if (!original) original = JSON.parse(JSON.stringify(leerJuego()));
    var rul = limpiar(c.ruleta, MAX.ruleta) || original.ruleta, az = limpiar(c.azar, MAX.azar) || original.azar, pr = limpiar(c.premium, MAX.premium) || original.premium;
    var R = j.ruleta(), i = 0; R.forEach(function (x) { if (x.k === 'llave') return; var n = rul[i] || original.ruleta[i] || rul[0]; i++; x.k = n.k; x.p = n.p; x.q = n.q; });
    function lista(dest, cant, src) { dest.length = 0; Object.keys(cant).forEach(function (k) { delete cant[k]; }); src.forEach(function (x) { dest.push([x.k, x.p]); if (x.q > 1) cant[x.k] = x.q; }); }
    lista(j.azar(), j.cantAzar(), az); lista(j.premium(), j.cantPrem(), pr);
    try { j.refrescar(); } catch (x) {}
  }
  function cargar(forzar) {
    if (!db() || !uid() || !P()) return Promise.resolve(null);
    if (!forzar && Date.now() - leido < 600000) return Promise.resolve(nube);
    leido = Date.now();
    return db().collection('config').doc('premiosJuegos').get().then(function (d) {
      nube = d.exists ? d.data() : null; if (!original) original = JSON.parse(JSON.stringify(leerJuego()));
      aplicar(nube || original); return nube;
    }).catch(function () { return nube; });
  }

  // ---------- panel del dueño ----------
  var ed = null, pest = 'ruleta', buscando = null, filtro = '';
  function nombre(k) { return P().N(k); }
  function ico(k) { return O(k) ? O(k).icono : '❔'; }
  function pct(l, x) { var t = l.reduce(function (a, y) { return a + y.p; }, 0); return t > 0 ? Math.round(x.p / t * 1000) / 10 : 0; }
  function abrir() {
    if (!P() || !P().dueno()) return;
    cargar(true).then(function () { ed = JSON.parse(JSON.stringify(leerJuego())); pest = 'ruleta'; buscando = null; pintar(); });
  }
  function pintar() {
    var l = ed[pest], tabs = [['ruleta', '🎡 ' + L('Ruleta', 'Wheel')], ['azar', '🎲 ' + L('Azar', 'Lucky')], ['premium', '💜 ' + L('Azar Premium', 'Premium Lucky')]];
    var h = '<div id="tkpj"><div class="tkpj-tabs">' + tabs.map(function (t) { return '<button data-tkpj="pest" data-p="' + t[0] + '" class="' + (pest === t[0] ? 'activo' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (buscando !== null) return pintarBuscar(h);
    h += '<p class="nota">' + (pest === 'ruleta' ? L('Las 5 casillas de premio de la Ruleta (las 3 llaves del Galeón no cambian). El dibujo del timón es el mismo; los premios de verdad salen en el tablero de abajo.', 'The 5 prize slots of the Wheel (the 3 Galleon keys stay). The wheel drawing stays; the real prizes show on the board below it.')
      : pest === 'premium' ? L('Azar Premium: pon más premios y mejores que en el Azar normal (cuesta 6 fichas).', 'Premium Lucky: put more and better prizes than in normal Lucky (costs 6 tokens).')
      : L('Azar normal (cuesta 1 ficha).', 'Normal Lucky (costs 1 token).')) + ' ' + L('«Sale» = cuántas veces sale comparado con los demás. «Da» = cuántos da.', '«Odds» = how often compared to the others. «Gives» = how many.') + '</p>';
    if (pest === 'premium' && ed.premium.length <= ed.azar.length) h += '<p class="nota tkpj-aviso">⚠️ ' + L('El Premium tiene ', 'Premium has ') + ed.premium.length + L(' premios y el normal ', ' prizes and normal has ') + ed.azar.length + L('. Ponle más al Premium.', '. Add more to Premium.') + '</p>';
    h += '<div class="tkpj-lista">' + l.map(function (x, i) {
      return '<div class="tkpj-f"><button class="tkpj-obj" data-tkpj="cambiar" data-i="' + i + '"><i>' + ico(x.k) + '</i><span>' + esc(nombre(x.k)) + '<small>' + pct(l, x) + ' %</small></span></button>' +
        '<div class="tkpj-num"><small>' + L('Sale', 'Odds') + '</small><button data-tkpj="p" data-i="' + i + '" data-d="-1">−</button><b>' + x.p + '</b><button data-tkpj="p" data-i="' + i + '" data-d="1">+</button></div>' +
        '<div class="tkpj-num"><small>' + L('Da', 'Gives') + '</small><button data-tkpj="q" data-i="' + i + '" data-d="-1">−</button><b>' + x.q + '</b><button data-tkpj="q" data-i="' + i + '" data-d="1">+</button></div>' +
        (pest !== 'ruleta' ? '<button class="tkpj-x" data-tkpj="quitar" data-i="' + i + '">✖</button>' : '') + '</div>';
    }).join('') + '</div>' +
      (pest !== 'ruleta' && l.length < MAX[pest] ? '<button class="tkpj-mas" data-tkpj="anadir">➕ ' + L('Añadir premio', 'Add prize') + '</button>' : '') +
      '<div class="tkpj-bots"><button class="comprar naranja" data-tkpj="guardar">💾 ' + L('Guardar para todos', 'Save for everyone') + '</button><button data-tkpj="original">↺ ' + L('Volver a los de siempre', 'Back to defaults') + '</button></div></div>';
    P().abrirPanel('🎁 ' + L('Premios de Ruleta y Azar', 'Wheel & Lucky prizes'), h);
  }
  function pintarBuscar(h) {
    var f = filtro.toLowerCase(), ks = Object.keys(window.OBJETOS || {}).filter(okObj).filter(function (k) { return !f || nombre(k).toLowerCase().indexOf(f) >= 0 || k.indexOf(f) >= 0; });
    h += '<p class="nota">' + (buscando >= 0 ? L('Elige el premio nuevo para esa casilla:', 'Pick the new prize for that slot:') : L('Elige el premio que quieres añadir:', 'Pick the prize to add:')) + '</p>' +
      '<input id="tkpj-buscar" class="tkpj-buscar" placeholder="🔍 ' + L('Buscar…', 'Search…') + '" value="' + esc(filtro) + '">' +
      '<div class="tkpj-objs">' + ks.map(function (k) { return '<button data-tkpj="elegir" data-k="' + esc(k) + '"><i>' + ico(k) + '</i><span>' + esc(nombre(k)) + '</span></button>'; }).join('') + '</div>' +
      '<button class="tkpj-mas" data-tkpj="volver">‹ ' + L('Volver', 'Back') + '</button></div>';
    P().abrirPanel('🎁 ' + L('Premios de Ruleta y Azar', 'Wheel & Lucky prizes'), h);
  }
  function guardar(datos, txt) {
    if (!db()) return;
    if (!window.confirm(txt)) return;
    P().consejo('⏳ ' + L('Guardando…', 'Saving…'));
    db().collection('config').doc('premiosJuegos').set({ ruleta: datos.ruleta, azar: datos.azar, premium: datos.premium, fecha: Date.now() })
      .then(function () { nube = datos; leido = Date.now(); aplicar(datos); P().sonar('listo'); P().consejo('🎁 ' + L('¡Premios guardados! Los jugadores los ven al recargar o en unos minutos.', 'Prizes saved! Players see them after reloading or within minutes.')); ed = JSON.parse(JSON.stringify(leerJuego())); pintar(); })
      .catch(function (x) { P().consejo('⚠️ ' + L('No se pudo guardar: ', 'Could not save: ') + (x && x.message || x)); });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tkpj]'); if (!b || !P() || !ed) return;
    var a = b.getAttribute('data-tkpj'), i = +b.getAttribute('data-i'), l = ed[pest]; P().sonar('click');
    if (a === 'pest') { pest = b.getAttribute('data-p'); buscando = null; pintar(); }
    else if (a === 'p' || a === 'q') { var x = l[i]; if (!x) return; var d = +b.getAttribute('data-d'), v = x[a];
      if (a === 'p') v = d > 0 ? (v < 1 ? Math.round((v + 0.5) * 10) / 10 : v + 1) : (v <= 1 ? Math.max(0.5, Math.round((v - 0.5) * 10) / 10) : v - 1); else v = Math.max(1, Math.min(100, v + d));
      x[a] = Math.min(1000, v); pintar(); }
    else if (a === 'quitar') { if (l.length <= 3) { P().consejo(L('Tiene que haber al menos 3 premios.', 'There must be at least 3 prizes.')); return; } l.splice(i, 1); pintar(); }
    else if (a === 'cambiar') { buscando = i; filtro = ''; pintar(); }
    else if (a === 'anadir') { buscando = -1; filtro = ''; pintar(); }
    else if (a === 'volver') { buscando = null; pintar(); }
    else if (a === 'elegir') { var k = b.getAttribute('data-k'); if (!okObj(k)) return;
      if (buscando >= 0 && l[buscando]) l[buscando].k = k; else if (l.some(function (y) { return y.k === k; })) { P().consejo(L('Ese ya está en la lista.', 'That one is already listed.')); return; } else l.push({ k: k, p: 5, q: 1 });
      buscando = null; pintar(); }
    else if (a === 'guardar') guardar({ ruleta: limpiar(ed.ruleta, MAX.ruleta), azar: limpiar(ed.azar, MAX.azar), premium: limpiar(ed.premium, MAX.premium) }, L('¿Guardar estos premios para todos los jugadores de este servidor?', 'Save these prizes for all players on this server?'));
    else if (a === 'original') { if (original) guardar(JSON.parse(JSON.stringify(original)), L('¿Volver a los premios de siempre en la Ruleta, el Azar y el Azar Premium?', 'Go back to the default prizes?')); }
  });
  document.addEventListener('input', function (ev) {
    if (!ev.target || ev.target.id !== 'tkpj-buscar') return; filtro = ev.target.value || '';
    var f = filtro.toLowerCase(); document.querySelectorAll('#tkpj .tkpj-objs button').forEach(function (b) { var k = b.getAttribute('data-k'); b.style.display = !f || nombre(k).toLowerCase().indexOf(f) >= 0 || k.indexOf(f) >= 0 ? '' : 'none'; });
  });

  var CSS = '.tkpj-tabs{display:flex;gap:6px;margin-bottom:8px}.tkpj-tabs button{flex:1;min-height:44px;border-radius:10px;border:2px solid #8a5a17;background:#3a2610;color:#f5e6c8;font:700 13px system-ui,sans-serif}.tkpj-tabs button.activo{background:linear-gradient(#ffe08a,#e2a93c);color:#3a2414}' +
    '.tkpj-aviso{color:#b33;font-weight:700}.tkpj-lista{display:flex;flex-direction:column;gap:6px}.tkpj-f{display:flex;align-items:center;gap:6px;padding:6px;border-radius:10px;background:rgba(58,38,16,.12);border:1px solid rgba(138,90,23,.4)}' +
    '.tkpj-obj{flex:1;min-width:0;display:flex;align-items:center;gap:6px;text-align:left;background:none;border:0;padding:0;color:inherit;font:700 13px system-ui,sans-serif}.tkpj-obj i{font-style:normal;font-size:26px;width:34px;text-align:center}.tkpj-obj img{width:32px;height:32px}.tkpj-obj span{min-width:0;display:flex;flex-direction:column;text-decoration:underline dotted}.tkpj-obj small{opacity:.75;font-weight:600;text-decoration:none}' +
    '.tkpj-num{display:flex;align-items:center;gap:2px;flex-wrap:wrap;justify-content:center;width:84px}.tkpj-num small{width:100%;text-align:center;font-size:11px;opacity:.8}.tkpj-num button{width:28px;height:30px;border-radius:7px;border:2px solid #8a5a17;background:#3a2610;color:#ffd86a;font-weight:800}.tkpj-num b{min-width:22px;text-align:center}' +
    '.tkpj-x{width:32px;height:32px;border-radius:8px;border:2px solid #a33;background:#5a1414;color:#fff}.tkpj-mas{width:100%;min-height:44px;margin-top:8px;border-radius:10px;border:2px dashed #8a5a17;background:transparent;font-weight:800;color:inherit}' +
    '.tkpj-bots{display:flex;flex-direction:column;gap:6px;margin-top:10px}.tkpj-bots button{min-height:46px;border-radius:10px;font-weight:800}.tkpj-bots button:last-child{border:2px solid #8a5a17;background:#3a2610;color:#f5e6c8}' +
    '.tkpj-buscar{width:100%;box-sizing:border-box;min-height:42px;border-radius:8px;border:2px solid #8a5a17;padding:4px 10px;font:600 15px system-ui,sans-serif;margin-bottom:6px}' +
    '.tkpj-objs{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}.tkpj-objs button{min-height:70px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:10px;border:2px solid #8a5a17;background:#3a2610;color:#f5e6c8;font:700 11px system-ui,sans-serif}.tkpj-objs i{font-style:normal;font-size:24px}.tkpj-objs img{width:30px;height:30px}';
  function css() { if (document.getElementById('tkpj-css')) return; var s = document.createElement('style'); s.id = 'tkpj-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  function tic() { if (P() && P().listo() && uid()) cargar(false); }
  setTimeout(tic, 7000); setInterval(tic, 60000);
  window.TkPremiosJuegos = { abrir: abrir, cargar: cargar, _aplicar: aplicar, _leer: leerJuego, _limpiar: limpiar };
})();
