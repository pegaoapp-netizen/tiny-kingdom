/* Brother Kingdom · AYUDA DE ALIANZA EN OBRAS (v14.95)
 * Botón «Pedir ayuda» en la ventana Acelerar de una obra o investigación, y lista «Ayudar» en Alianza › Ayuda de la alianza.
 * El servidor (nube/functions/social/ayuda.js) lleva la cuenta y dice cuántos segundos vale cada ayuda; aquí solo se aplica lo que falte
 * (estado.ayudaAl = { «id@fecha»: segundos ya aplicados }). Interruptor: TK_SRV.activo('ayuda-alianza'). Habla con el juego por window.__tkAyu. */
(function () {
  'use strict';
  var datos = null, ult = 0, pidiendo = false, enviando = {}, mal = '';
  function B() { return window.__tkAyu; }
  function L(a, b) { return B().L(a, b); }
  function activo() { try { return !!(B() && window.TK_SRV && TK_SRV.activo('ayuda-alianza') && B().listo() && B().alianza()); } catch (e) { return false; } }
  function llamar(d) { d.accion = 'ayuda'; return TkSeguridad.llamar(d); }
  function idDe(o) { return B().uid() + '~' + o.c + '~' + o.k.replace(':', '-') + '~' + o.nv; }
  function mia(o) { var id = idDe(o); return ((datos && datos.mias) || []).filter(function (x) { return x.id === id; })[0]; }
  function min(s) { return Math.max(1, Math.round(s / 60)); }

  /* pone en la obra el tiempo que regalaron y que aún no se había aplicado; si la obra ya no está, se quita la petición */
  function aplicar() {
    if (!datos || !activo()) return;
    var e = B().estado(), ya = e.ayudaAl = e.ayudaAl || {}, vivas = {}, total = 0, cosas = B().obras();
    datos.mias.forEach(function (x) {
      var cl = x.id + '@' + x.t, inv = x.k.indexOf('i:') === 0; vivas[cl] = 1;
      if (!inv && x.c !== B().villa()) return; /* es de otra villa: se aplica al entrar en ella */
      var o = cosas.filter(function (q) { return q.k === x.k && q.nv === x.nv; })[0];
      if (!o) { if (!enviando[x.id]) { enviando[x.id] = 1; llamar({ que: 'quitar', id: x.id }).then(function (r) { recibir(r); }, function () { delete enviando[x.id]; }); } return; }
      var falta = x.n * x.seg - (ya[cl] || 0); if (falta <= 0) return;
      B().aplicar(o.que, falta); ya[cl] = x.n * x.seg; total += falta;
    });
    Object.keys(ya).forEach(function (k) { if (!vivas[k]) delete ya[k]; });
    if (total) { B().guardar(); B().sonar('magia'); B().consejo('🤝 ' + L('Tu alianza te ayudó: −', 'Your alliance helped you: −') + min(total) + ' min'); }
  }
  function recibir(r) { if (r && r.mias) { datos = r; ult = Date.now(); aplicar(); B().repintar(); } return r; }
  function mirar(ya) {
    if (!activo() || pidiendo || (!ya && Date.now() - ult < 240000)) return;
    pidiendo = true; llamar({ que: 'ver' }).then(function (r) { pidiendo = false; mal = ''; recibir(r); }, function () { pidiendo = false; ult = Date.now(); mal = 'red'; B().repintar(); });
  }
  function pedir(que, bt) {
    var o = B().obras().filter(function (x) { return x.que === que; })[0]; if (!o) return;
    var intento = 0; bt.disabled = true; bt.textContent = '…'; B().guardar();
    (function va() {
      llamar({ que: 'pedir', c: o.c, k: o.k, tipo: o.tipo, nv: o.nv }).then(function (r) {
        if (r.codigo === 'aun-no' && intento++ < 3) { setTimeout(va, 4000); return; } /* la obra acaba de empezar: el servidor la ve en el siguiente guardado */
        recibir(r); var t = document.querySelector('[data-aya-pedir="' + que + '"]'); if (t) t.outerHTML = boton(que);
        B().consejo(r.ok ? '🤝 ' + L('Ayuda pedida a tu alianza.', 'Help requested from your alliance.') : r.codigo === 'muchas' ? L('Ya tienes 6 peticiones de ayuda abiertas.', 'You already have 6 open help requests.') : r.codigo === 'aun-no' ? L('Esta obra aún se está guardando. Prueba en un minuto.', 'This build is still being saved. Try again in a minute.') : L('Ahora no se puede pedir ayuda.', 'You cannot request help right now.'));
      }, function () { bt.disabled = false; bt.textContent = '🤝 ' + L('Pedir ayuda', 'Request help'); B().consejo(L('No se pudo pedir ayuda. Revisa tu internet.', 'Could not request help. Check your internet.')); });
    })();
  }
  function ayudar(id, bt) {
    bt.disabled = true;
    llamar(id ? { que: 'ayudar', id: id } : { que: 'ayudar' }).then(function (r) { recibir(r); if (r.hechas) { B().sonar('listo'); B().consejo('🤝 ' + L('Ayudaste a ', 'You helped with ') + r.hechas + (r.hechas === 1 ? L(' obra', ' build') : L(' obras', ' builds'))); } },
      function () { bt.disabled = false; B().consejo(L('No se pudo ayudar. Revisa tu internet.', 'Could not help. Check your internet.')); });
  }
  /* en la ventana Acelerar */
  function boton(que) {
    if (!activo()) return ''; css();
    var o = B().obras().filter(function (x) { return x.que === que; })[0]; if (!o) return '';
    var x = mia(o); if (x) return '<p class="aya-ya" data-aya-pedir="' + que + '">🤝 ' + L('Ayuda de tu alianza: ', 'Help from your alliance: ') + '<b>' + x.n + ' / ' + x.max + '</b></p>';
    return '<button class="comprar azul boton-oleada-grande" data-aya-pedir="' + que + '">🤝 ' + L('Pedir ayuda', 'Request help') + '</button>';
  }
  /* en Alianza › Ayuda */
  function html() {
    if (!activo()) return ''; css(); setTimeout(function () { mirar(Date.now() - ult > 20000); }, 0);
    var h = '<div class="carta aya"><h3>🔨 ' + L('Obras de tus compañeros', 'Your allies\' builds') + '</h3>';
    if (!datos) return h + '<p class="nota">' + (mal ? L('No se pudo cargar. Revisa tu internet.', 'Could not load. Check your internet.') : L('Cargando…', 'Loading…')) + '</p></div>';
    var l = datos.otras;
    if (!l.length) h += '<p class="nota">' + L('Nadie necesita ayuda ahora mismo.', 'Nobody needs help right now.') + '</p>';
    else h += '<button class="comprar verde boton-oleada-grande" data-aya-todas="1">🤝 ' + L('Ayudar a todos', 'Help everyone') + ' (' + l.length + ')</button>' +
      l.slice(0, 20).map(function (x) { return '<div class="aya-f"><div><b>' + B().esc(x.n || '?') + '</b><small>' + B().esc(B().nombre(x.k, x.tipo)) + ' · ' + L('Nv ', 'Lv ') + x.nv + ' · −' + min(x.seg) + ' min · ' + x.hay + '/' + x.max + '</small></div><button class="comprar mini naranja" data-aya-una="' + B().esc(x.id) + '">' + L('Ayudar', 'Help') + '</button></div>'; }).join('');
    if (datos.mias.length) h += '<p class="aya-ya">' + L('Tus peticiones: ', 'Your requests: ') + datos.mias.map(function (x) { return B().esc(B().nombre(x.k, '', x)) + ' ' + x.n + '/' + x.max; }).join(' · ') + '</p>';
    else h += '<p class="nota">' + L('Para pedir ayuda, toca Acelerar en una obra o investigación.', 'To request help, tap Speed up on a build or research.') + '</p>';
    return h + '</div>';
  }
  function css() { if (document.getElementById('tk-aya-css')) return; var s = document.createElement('style'); s.id = 'tk-aya-css';
    s.textContent = '.aya-ya{margin:8px 0;padding:10px;border-radius:10px;background:#fff6df;border:2px solid #c39a56;color:#3a2410!important;text-align:center;font-size:15px}.aya-ya b{color:#3a2410!important}.aya-f{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #c9a46a}.aya-f>div{min-width:0}.aya-f b,.aya-f small{display:block;overflow-wrap:anywhere}.aya-f small{font-size:13px}.aya-f button{flex:0 0 auto;min-height:44px}';
    document.head.appendChild(s); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button[data-aya-pedir],[data-aya-todas],[data-aya-una]'); if (!b || b.disabled || !activo()) return;
    ev.stopPropagation(); ev.preventDefault(); B().sonar('click');
    if (b.hasAttribute('data-aya-pedir')) pedir(b.getAttribute('data-aya-pedir'), b); else ayudar(b.getAttribute('data-aya-una') || '', b);
  }, true);
  setInterval(function () { if (!document.hidden) { mirar(false); if (datos && datos.mias.length) aplicar(); } }, 30000);
  setTimeout(function () { mirar(false); }, 15000);
  window.TkAyudaAl = { boton: boton, html: html, cuantas: function () { return activo() && datos ? datos.otras.length : 0; }, activo: activo, _recibir: recibir, _mirar: mirar };
})();
