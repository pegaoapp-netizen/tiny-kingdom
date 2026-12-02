// v11.14 (dueño): VENTANAS EN PERGAMINO. css/tk-claro.css pone toda la letra oscura; aquí miramos cada cosa de la ventana
// y, si tiene el fondo oscuro (franjas rojas, botones de color, barras, botón Volver…), le ponemos la letra blanca para que se lea.
(function () {
  function rgb(t) { var m = t && t.match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(',').map(function (x) { return parseFloat(x); }); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function oscuro(c) { return c && c.a > 0.5 && (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) < 120; }
  function claro(c) { return c && c.a > 0.5 && (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) >= 150; }
  function fondo(el) { var cs = getComputedStyle(el); var c = rgb(cs.backgroundColor); if (c && c.a > 0.5) return c; if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.indexOf('url(') < 0) return rgb(cs.backgroundImage); return null; }
  function revisar() {
    var p = document.getElementById('panel'); if (!p || p.classList.contains('oculto')) return;
    var todos = p.querySelectorAll('*');
    for (var i = 0; i < todos.length; i++) {
      var el = todos[i]; if (el.tagName === 'IMG' || el.tagName === 'svg' || el.tagName === 'CANVAS') continue;
      var f = fondo(el);
      el.classList.toggle('pg-osc', oscuro(f));
      el.classList.toggle('pg-cla', claro(f) && !!el.closest('.pg-osc'));
    }
  }
  var pend = false;
  function pedir() { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; try { revisar(); } catch (e) {} }); }
  function empezar() {
    var p = document.getElementById('panel'); if (!p) { setTimeout(empezar, 500); return; }
    new MutationObserver(pedir).observe(p, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    pedir();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
})();
