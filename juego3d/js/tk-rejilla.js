/* v14.70 (dueño, su captura de una tienda con casillas): Tienda e Inventario en REJILLA.
   Cada objeto en una casilla (icono grande + precio o cantidad) y abajo una ficha del objeto elegido
   (icono, nombre, categoría, para qué sirve, cuánto tienes y su botón Comprar / Usar / Reciclar).
   Solo cambia cómo se VEN las listas: el botón de la ficha es una copia del botón de siempre
   (mismo data-accion), así que comprar, usar y reciclar siguen haciendo exactamente lo mismo.
   Detrás del interruptor «tiendaRejilla» (en el servidor de pruebas s0 se enciende solo).
   Para volver atrás: apagar el interruptor o quitar este <script> y css/tk-rejilla.css. */
(function () {
  'use strict';
  var cuerpo = null, elegido = {}; /* lista → clave de la casilla elegida, para que no salte al comprar */

  function encendido() { try { return !!(window.TK_SRV && TK_SRV.activo('tiendaRejilla')); } catch (e) { return false; } }
  function en() { try { return (JSON.parse(localStorage.getItem('tinykingdom_pref') || '{}').idioma || 'es') === 'en'; } catch (e) { return false; } }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }

  /* las tres listas del juego que usan filas de objeto */
  function listas() {
    var r = [];
    cuerpo.querySelectorAll('.iv-lista, .tienda-lista, .lista').forEach(function (l) {
      if (l.querySelector(':scope > .iv-fila, :scope > .fila-tienda')) r.push(l);
    });
    return r;
  }
  function partes(f) {
    var ico = f.querySelector('.iv-ico, .ft-ico'), dat = f.querySelector('.iv-dat, .ft-info');
    var nom = dat && dat.querySelector('b'), smalls = dat ? dat.querySelectorAll('small') : [];
    var sub = f.querySelector('.ft-tienes') || smalls[0] || null;
    var des = '';
    if (f.classList.contains('fila-tienda')) { smalls.forEach(function (s) { if (!s.classList.contains('ft-tienes')) des = des || txt(s); }); }
    else if (ico) des = ico.getAttribute('title') || '';
    var bot = null; f.querySelectorAll(':scope > button').forEach(function (b) { bot = b; });
    return { ico: ico, nom: txt(nom), sub: txt(sub), des: des, bot: bot, oferta: !!f.querySelector('.oferta') };
  }
  function iconoLimpio(ico) {
    if (!ico) return '';
    var c = ico.cloneNode(true); c.querySelectorAll('.iv-i, .ft-i').forEach(function (i) { i.remove(); });
    return c.innerHTML;
  }
  function pie(p) {
    if (p.bot && p.bot.querySelector('.ico.gema')) return p.bot.innerHTML; /* precio en gemas (Tienda) */
    var nv = /·\s*(\S+\s*\d+)\s*$/.exec(p.nom); if (nv) return nv[1]; /* piezas de equipo: «Nv 5» */
    var m = /:\s*([\d.,∞]+[^\s]*)\s*$/.exec(p.sub); if (m) return '×' + m[1];
    return '';
  }
  function categoria() {
    var a = cuerpo.querySelector('.iv-carril .activo, .tienda-tabs .activo');
    return a ? txt(a).replace(/\s*[%\d]+$/, '') : '';
  }

  function ficha(lista, f) {
    var p = partes(f), d = lista.nextElementSibling;
    if (!d || !d.classList.contains('tkr-ficha')) { d = document.createElement('div'); d.className = 'tkr-ficha'; lista.parentNode.insertBefore(d, lista.nextSibling); }
    var k = p.ico && p.ico.getAttribute('data-k');
    var boton = '';
    if (p.bot) {
      var b = p.bot.cloneNode(true); b.classList.add('tkr-accion'); b.removeAttribute('style');
      var precio = b.querySelector('.ico.gema') ? b.innerHTML : '';
      if (precio) b.innerHTML = '<span class="tkr-acc-t">🛒 ' + (en() ? 'Buy' : 'Comprar') + '</span><span class="tkr-acc-p">' + precio + '</span>';
      boton = b.outerHTML;
    }
    d.innerHTML = '<div class="tkr-f-ico"' + (k ? ' data-accion="obj-info" data-k="' + k + '"' : '') + '>' + iconoLimpio(p.ico) + (k ? '<i class="tkr-f-i">i</i>' : '') + '</div>' +
      '<div class="tkr-f-dat"><div class="tkr-f-cab"><b>' + escapar(p.nom) + '</b><small>' + escapar(categoria()) + '</small></div>' +
      (p.des ? '<p>' + escapar(p.des) + '</p>' : '') + (p.sub ? '<small class="tkr-f-sub">' + escapar(p.sub) + '</small>' : '') + '</div>' +
      (boton ? '<div class="tkr-f-bot">' + boton + '</div>' : '');
  }
  function escapar(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clave(lista) { return (lista.className || '') + '|' + categoria(); }

  function elegir(lista, f) {
    lista.querySelectorAll('.tkr-sel').forEach(function (x) { x.classList.remove('tkr-sel'); });
    f.classList.add('tkr-sel'); elegido[clave(lista)] = partes(f).nom; ficha(lista, f);
  }

  function montar() {
    if (!cuerpo) return;
    var panel = document.getElementById('panel');
    var on = encendido() && panel && panel.classList.contains('iv-panel');
    listas().forEach(function (l) {
      if (!on) return;
      if (l.classList.contains('tkr')) return; /* ya montada */
      l.classList.add('tkr');
      var filas = l.querySelectorAll(':scope > .iv-fila, :scope > .fila-tienda'), sel = null, quiero = elegido[clave(l)];
      filas.forEach(function (f) {
        var p = partes(f), pi = document.createElement('span'); pi.className = 'tkr-pie'; pi.innerHTML = pie(p);
        f.appendChild(pi); if (p.oferta) f.classList.add('tkr-oferta');
        if (p.bot && p.bot.disabled && !p.bot.querySelector('.ico.gema')) f.classList.add('tkr-apagada');
        if (quiero && p.nom === quiero) sel = f;
      });
      sel = sel || filas[0];
      if (sel) elegir(l, sel);
    });
    if (panel) panel.classList.toggle('tkr-on', !!on && !!cuerpo.querySelector('.tkr'));
  }

  function iniciar() {
    cuerpo = document.getElementById('panel-cuerpo');
    if (!cuerpo) return setTimeout(iniciar, 500);
    /* tocar una casilla la elige (no compra ni usa); el botón de la ficha hace lo de siempre */
    cuerpo.addEventListener('click', function (ev) {
      var f = ev.target.closest && ev.target.closest('.tkr > .iv-fila, .tkr > .fila-tienda');
      if (!f) return;
      ev.stopPropagation(); ev.preventDefault();
      if (f.classList.contains('tkr-sel')) return;
      try { if (typeof window.sonar === 'function') sonar('click'); } catch (e) {}
      elegir(f.parentNode, f);
    }, true);
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; montar(); }); })
      .observe(cuerpo, { childList: true, subtree: true });
    montar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
