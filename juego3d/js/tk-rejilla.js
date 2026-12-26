/* v14.70 (dueño, su captura de una tienda con casillas): Tienda e Inventario en REJILLA.
   Cada objeto en una casilla (icono grande + precio o cantidad) y abajo una ficha del objeto elegido
   (icono, nombre, categoría, para qué sirve, cuánto tienes y su botón Comprar / Usar / Reciclar).
   Solo cambia cómo se VEN las listas: el botón de la ficha es una copia del botón de siempre
   (mismo data-accion), así que comprar, usar y reciclar siguen haciendo exactamente lo mismo.
   Desde v14.72 está encendido en todos los servidores.
   Para volver atrás: quitar este <script> y css/tk-rejilla.css. */
(function () {
  'use strict';
  var cuerpo = null, elegido = {}; /* lista → clave de la casilla elegida, para que no salte al comprar */

  /* v14.72 (dueño: «súbelo en todo»): encendido en todos los servidores, Génesis incluido */
  function encendido() { return true; }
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

  /* v14.77 (dueño): ficha más pequeña (se abre entera tocándola) y cantidad − / + para comprar o usar varios de una vez */
  var abierta = false, cant = 1;
  function datosCant(p, k) {
    var o = k && window.OBJETOS ? OBJETOS[k] : null;
    if (p.bot && p.bot.querySelector('.ico.gema')) return { modo: 'comprar', precio: +(p.bot.getAttribute('data-gemas') || 0) || +((txt(p.bot).match(/(\d[\d.]*)\s*$/) || [0, 0])[1].replace(/\./g, '')) };
    var tengo = +((/:\s*([\d.,]+)/.exec(p.sub) || [0, '0'])[1].replace(/[.,]/g, '')) || 0; /* v15.20: en inglés los miles van con coma */
    if (o && tengo > 1 && (o.cofre || o.paquete || o.mejora || o.tropaInv) && p.bot && p.bot.getAttribute('data-accion') === 'usar') return { modo: 'usar', max: tengo, tropas: !!o.tropaInv };
    return null;
  }
  function ficha(lista, f) {
    var p = partes(f), d = lista.nextElementSibling;
    if (!d || !d.classList.contains('tkr-ficha')) { d = document.createElement('div'); d.className = 'tkr-ficha'; lista.parentNode.insertBefore(d, lista.nextSibling); }
    var k = p.ico && p.ico.getAttribute('data-k'), dc = datosCant(p, k);
    cant = 1;
    var boton = '';
    if (p.bot) {
      var b = p.bot.cloneNode(true); b.classList.add('tkr-accion'); b.removeAttribute('style');
      if (dc && dc.modo === 'comprar') b.innerHTML = '<span class="tkr-acc-t">' + (en() ? 'Buy' : 'Comprar') + '</span><span class="tkr-acc-p"><span class="ico gema"></span><b class="tkr-total">' + dc.precio + '</b></span>';
      else if (dc) b.innerHTML = '<span class="tkr-acc-t">' + txt(p.bot) + (dc.tropas ? '' : ' <b class="tkr-total">1</b>') + '</span>'; /* tropas: el número ya está al lado y con millones no cabía */
      boton = b.outerHTML;
    }
    var qty = dc ? '<div class="tkr-cant"><button type="button" class="tkr-menos">−</button>' + (dc.tropas ? '<input class="tkr-n tkr-escribe" type="number" inputmode="numeric" min="1" max="' + dc.max + '" value="1" style="width:' + Math.max(40, 22 + String(dc.max).length * 10) + 'px">' : '<b class="tkr-n">1</b>') + '<button type="button" class="tkr-mas">+</button><button type="button" class="tkr-max">' + (dc.modo === 'comprar' ? (en() ? 'Max' : 'Máx') : (en() ? 'All' : 'Todos')) + '</button></div>' : '';
    d.className = 'tkr-ficha' + (abierta ? ' tkr-abierta' : '');
    d._dc = dc;
    d.innerHTML = '<div class="tkr-f-ico"' + (k ? ' data-accion="obj-info" data-k="' + k + '"' : '') + '>' + iconoLimpio(p.ico) + (k ? '<i class="tkr-f-i">i</i>' : '') + '</div>' +
      '<div class="tkr-f-dat"><div class="tkr-f-cab"><b>' + escapar(p.nom) + '</b><small>' + escapar(categoria()) + '</small></div>' +
      (p.des ? '<p>' + escapar(p.des) + '</p>' : '') + (p.sub ? '<small class="tkr-f-sub">' + escapar(p.sub) + '</small>' : '') + '<span class="tkr-abrir">' + (abierta ? '▾' : '▴') + '</span></div>' +
      (boton ? '<div class="tkr-f-bot">' + qty + boton + '</div>' : '');
  }
  function maxCant(d) {
    var dc = d._dc; if (!dc) return 1;
    if (dc.tropas) return dc.max; /* v15.20 (Félix): las tropas se sacan todas de una vez, sin tope de 999 */
    if (dc.modo === 'usar') return Math.min(999, dc.max);
    var g = document.querySelector('#panel .tienda-saldo b, #panel-gemas'), t = g ? txt(g) : '';
    if (/∞/.test(t)) return 999;
    var m = /([\d.,]+)\s*([kKMB])?/.exec(t) || [0, '0', ''], n = +(m[1].replace(/[.,]/g, '')) || 0; if (m[2]) return 999; /* saldo abreviado (2.9B): el juego limita al comprar */
    return Math.max(1, Math.min(999, dc.precio ? Math.floor(n / dc.precio) : 999));
  }
  function ponerCant(d, n, escribiendo) {
    var dc = d._dc; if (!dc) return;
    cant = Math.max(1, Math.min(maxCant(d), Math.floor(n) || 1));
    var e = d.querySelector('.tkr-n'); if (e && e.tagName === 'INPUT') { if (!escribiendo) e.value = cant; } else if (e) e.textContent = cant;
    var t = d.querySelector('.tkr-total'); if (t) t.textContent = dc.modo === 'comprar' ? (dc.precio * cant).toLocaleString('es-ES') : cant;
  }
  /* al pulsar Comprar/Usar con cantidad, el juego abre su ventana de «cuántos»: se rellena sola y se confirma */
  function confirmarCant(n) {
    var v = document.getElementById('uso-masa'), inp = document.getElementById('um-n'), ok = document.getElementById('um-usa');
    if (!v || !inp || !ok) return;
    var mx = +inp.getAttribute('max') || n; inp.value = Math.max(1, Math.min(mx, n));
    inp.dispatchEvent(new Event('input', { bubbles: true })); ok.click();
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
      var fi = ev.target.closest && ev.target.closest('.tkr-ficha');
      if (fi) {
        if (ev.target.closest('.tkr-menos')) { ev.stopPropagation(); ponerCant(fi, cant - 1); return; }
        if (ev.target.closest('.tkr-mas')) { ev.stopPropagation(); ponerCant(fi, cant + 1); return; }
        if (ev.target.closest('.tkr-max')) { ev.stopPropagation(); ponerCant(fi, maxCant(fi)); return; }
        if (ev.target.closest('.tkr-escribe')) { ev.stopPropagation(); ev.target.select(); return; }
        if (ev.target.closest('.tkr-accion')) { if (fi._dc) { var n = cant; setTimeout(function () { confirmarCant(n); }, 0); } return; }
        if (!ev.target.closest('[data-accion]')) { ev.stopPropagation(); abierta = !abierta; fi.classList.toggle('tkr-abierta', abierta); var ab = fi.querySelector('.tkr-abrir'); if (ab) ab.textContent = abierta ? '▾' : '▴'; return; }
        return;
      }
      var f = ev.target.closest && ev.target.closest('.tkr > .iv-fila, .tkr > .fila-tienda');
      if (!f) return;
      ev.stopPropagation(); ev.preventDefault();
      if (f.classList.contains('tkr-sel')) return;
      try { if (typeof window.sonar === 'function') sonar('click'); } catch (e) {}
      elegir(f.parentNode, f);
    }, true);
    /* v15.20: la cantidad de tropas también se puede escribir */
    cuerpo.addEventListener('input', function (ev) { if (ev.target.classList.contains('tkr-escribe')) ponerCant(ev.target.closest('.tkr-ficha'), +ev.target.value, true); });
    cuerpo.addEventListener('focusout', function (ev) { if (ev.target.classList.contains('tkr-escribe')) ponerCant(ev.target.closest('.tkr-ficha'), +ev.target.value); });
    var pend = false;
    new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; montar(); }); })
      .observe(cuerpo, { childList: true, subtree: true });
    montar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
