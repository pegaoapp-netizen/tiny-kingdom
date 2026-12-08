// v11.45 (dueño): CENTRO DE TORNEOS. El Ranking abre con una lista: cada torneo en su tarjeta (icono, nombre, reloj y flechita ›).
// Al tocar la tarjeta se abre ese torneo y arriba hay «◀ Torneos» para volver. En la tabla, tocar el nombre de un jugador
// enseña los premios de ese puesto. Diseño propio (pergamino y madera del juego), no copiado.
// juego.js le pasa los datos (lista de torneos y premios); aquí solo se dibuja.
(function () {
  var CSS = '.tkt-lista{display:flex;flex-direction:column;gap:10px;margin-top:4px}' +
    '.tkt-sec{margin:10px 2px 0;font:800 13px system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#8a5a17}' +
    /* v13.20 (dueño): un espacio y una raya clara entre los torneos vigentes y los terminados; los terminados se ven más apagados */
    '.tkt-sec.tkt-sec-fin{margin:26px 2px 4px;padding-top:14px;border-top:3px dashed rgba(138,90,23,.55);font-size:16px;text-align:center;color:#7a4a12}' +
    '.tkt-card.tkt-viejo{opacity:.62;filter:grayscale(.55)}' +
    '.tkt-card{display:flex;align-items:stretch;width:100%;padding:0;border:2px solid #8a5a17;border-radius:12px;overflow:hidden;background:linear-gradient(#3a2610,#24160a);color:#f5e6c8;cursor:pointer;text-align:left;box-shadow:0 3px 8px rgba(0,0,0,.35);font:inherit}' +
    '.tkt-card:active{transform:scale(.98)}' +
    '.tkt-ban{flex:0 0 78px;display:grid;place-items:center;background:linear-gradient(160deg,var(--tkt-a,#2d4f8a),var(--tkt-b,#152846));border-right:2px solid #c99a3e;position:relative}' +
    '.tkt-ban img{width:56px;height:56px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}.tkt-ban i{font-style:normal;font-size:38px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}' +
    '.tkt-dat{flex:1;min-width:0;padding:8px 10px;display:flex;flex-direction:column;gap:5px}' +
    '.tkt-nom{align-self:stretch;text-align:center;padding:3px 8px;border-radius:8px;background:rgba(0,0,0,.35);border:1px solid #6b4a1a;color:#ffd86a;font:800 15px system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tkt-fila{display:flex;align-items:center;gap:6px;font-size:12px;color:#d8c8a8}' +
    '.tkt-reloj{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:12px;background:rgba(0,0,0,.4);color:#fff;font:700 13px system-ui,sans-serif;font-variant-numeric:tabular-nums}' +
    '.tkt-flecha{flex:0 0 34px;display:grid;place-items:center;color:#ffc93c;font:900 30px system-ui,sans-serif;text-shadow:0 2px 2px #000}' +
    '.tkt-punto{position:absolute;top:5px;right:5px;width:10px;height:10px;border-radius:50%;background:#e2452e;box-shadow:0 0 0 2px #fff3}' +
    '.tkt-volver{display:flex;align-items:center;gap:8px;margin:0 0 8px}.tkt-volver button{flex:0 0 auto;min-height:40px;padding:6px 14px;border-radius:10px;border:2px solid #8a5a17;background:linear-gradient(#ffe08a,#e2a93c);color:#3a2414;font:800 14px system-ui,sans-serif;cursor:pointer}' +
    '.tkt-volver b{flex:1;min-width:0;font:800 17px system-ui,sans-serif;color:#5a3510;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '[data-accion="tkt-pos"]{cursor:pointer}[data-accion="tkt-pos"] b{text-decoration:underline dotted;text-underline-offset:3px}';
  function css() { if (document.getElementById('tkt-css')) return; var s = document.createElement('style'); s.id = 'tkt-css'; s.textContent = CSS; document.head.appendChild(s); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function reloj(ms) { var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return d ? d + 'd ' + h + 'h ' + dos(m) + 'm' : h ? h + 'h ' + dos(m) + 'm ' + dos(x) + 's' : m + 'm ' + dos(x) + 's'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var iv = null;
  function tic() { var l = document.querySelectorAll('[data-tkt-fin]'); if (!l.length) { clearInterval(iv); iv = null; return; } var a = Date.now(); l.forEach(function (e) { e.textContent = reloj(+e.getAttribute('data-tkt-fin') - a); }); }
  function arrancar() { if (!iv) iv = setInterval(tic, 1000); }
  function tarjeta(t, txtTermina, txtSiempre) {
    return '<button type="button" class="tkt-card' + (t.viejo ? ' tkt-viejo' : '') + '" data-accion="rk-tab" data-t="' + esc(t.id) + '" style="--tkt-a:' + (t.c1 || '#2d4f8a') + ';--tkt-b:' + (t.c2 || '#152846') + '">' +
      '<span class="tkt-ban">' + (t.img ? '<img src="' + esc(t.img) + '" alt="">' : '<i>' + t.ico + '</i>') + (t.punto ? '<span class="tkt-punto"></span>' : '') + '</span>' +
      '<span class="tkt-dat"><span class="tkt-nom">' + esc(t.nom) + '</span><span class="tkt-fila">' + (t.fin ? txtTermina + ' <span class="tkt-reloj">⏱ <span data-tkt-fin="' + t.fin + '">' + reloj(t.fin - Date.now()) + '</span></span>' : t.cerrado ? '<span class="tkt-reloj">🔒 ' + esc(t.cerrado) + '</span>' : '<span class="tkt-reloj">♾️ ' + txtSiempre + '</span>') + '</span>' +
      (t.sub ? '<span class="tkt-fila">' + esc(t.sub) + '</span>' : '') + '</span><span class="tkt-flecha">›</span></button>';
  }
  window.TkTorneos = {
    /* grupos: [{ titulo, items: [{ id, nom, ico, img, fin, sub, c1, c2, punto }] }] */
    lista: function (grupos, txt) {
      css(); setTimeout(arrancar, 0);
      return '<div class="tkt-lista">' + grupos.map(function (g) { return (g.titulo ? '<div class="tkt-sec' + (g.fin ? ' tkt-sec-fin' : '') + '">' + esc(g.titulo) + '</div>' : '') + g.items.map(function (t) { return tarjeta(t, txt.termina, txt.siempre); }).join(''); }).join('') + '</div>';
    },
    volver: function (titulo, txtVolver) { css(); return '<div class="tkt-volver"><button type="button" data-accion="rk-tab" data-t="lista">◀ ' + esc(txtVolver) + '</button><b>' + esc(titulo) + '</b></div>'; },
    /* la ventanita con los premios de un puesto */
    premios: function (titulo, html) {
      var m = document.getElementById('tq-modal'); if (m) m.remove();
      m = document.createElement('div'); m.id = 'tq-modal';
      m.innerHTML = '<div class="tqm-caja"><div class="tqm-cab"><b>' + titulo + '</b><button class="tqm-x" aria-label="✕">✕</button></div><div class="tqm-cuerpo tq-premios">' + html + '</div></div>';
      document.body.appendChild(m); m.addEventListener('click', function (ev) { if (ev.target === m || ev.target.closest('.tqm-x')) m.remove(); });
    }
  };
})();
