// v11.46 (dueño: «si le cambio el retrato, ¿hay que sacar la app de nuevo?»): RETRATOS DESDE LA WEB.
// Solo dentro de la app de las tiendas (iPhone y Android). Los retratos de héroes (h_), las piezas de armadura (q_)
// y las tropas (t_) se buscan primero en la web del juego. Si la web tiene uno más nuevo, se ve ese, sin sacar la app otra vez.
// Si no hay internet o la web no lo tiene, se queda el que viene dentro de la app. Solo imágenes, nunca código.
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var WEB = 'https://tinykingdom-pegao.web.app/';
  var RE = /^(?:\.\/)?(iconos\/ui\/(?:h|q|t)_[a-z0-9_]+\.webp)(?:\?.*)?$/i;
  var estado = {}; /* rel -> 'ok' | 'mal' | [imgs que esperan] */
  function poner(img, rel) { var m = (img.getAttribute('src') || '').match(RE); if (!m || m[1] !== rel) return; img.__tkw = 1; img.setAttribute('src', WEB + rel); }
  function probar(rel) {
    var p = new Image(), fin = false;
    function listo(bien) { if (fin) return; fin = true; var l = estado[rel]; estado[rel] = bien ? 'ok' : 'mal'; if (bien && Array.isArray(l)) l.forEach(function (img) { poner(img, rel); }); }
    p.onload = function () { listo(p.naturalWidth > 0); }; p.onerror = function () { listo(false); };
    setTimeout(function () { listo(false); }, 8000); /* sin respuesta en 8 s: el de la app */
    p.src = WEB + rel;
  }
  function revisar(img) {
    if (!img || img.__tkw || img.tagName !== 'IMG') return;
    var m = (img.getAttribute('src') || '').match(RE); if (!m) return;
    var rel = m[1], e = estado[rel];
    if (e === 'ok') return poner(img, rel);
    if (e === 'mal') return;
    if (Array.isArray(e)) { e.push(img); return; }
    estado[rel] = [img]; probar(rel);
  }
  function buscar(n) { if (!n || n.nodeType !== 1) return; if (n.tagName === 'IMG') revisar(n); else if (n.querySelectorAll) { var l = n.querySelectorAll('img'); for (var i = 0; i < l.length; i++) revisar(l[i]); } }
  function empezar() {
    buscar(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'attributes') { var t = m.target; if (t.__tkw && (t.getAttribute('src') || '').indexOf(WEB) !== 0) t.__tkw = 0; revisar(t); }
        else for (var i = 0; i < m.addedNodes.length; i++) buscar(m.addedNodes[i]);
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  }
  if (document.body) empezar(); else document.addEventListener('DOMContentLoaded', empezar);
  window.TkRetratosWeb = { estado: estado };
})();
