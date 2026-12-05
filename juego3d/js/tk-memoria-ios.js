/* Brother Kingdom · Memoria en iPhone (v12.29)
 * Dueño: «cada vez que toco la ruleta o el soporte para ver si hay escrito me saca del juego».
 * En iPhone, Safari recarga la página cuando se queda sin memoria (vuelve a «Cargando el reino…»).
 * 1) Marca la página con la clase «tk-ios» para que las ventanas no usen el desenfoque de fondo (gasta mucha memoria
 *    encima del 3D). Ver css/estilo.css (v12.29). juego.js además deja de dibujar la ciudad 3D mientras hay una ventana abierta.
 * 2) Diagnóstico: apunta qué ventana estaba abierta. Si Safari cierra el juego de golpe (sin despedirse con «pagehide»),
 *    al volver a abrirlo se guarda en «tk_cierres» y al dueño se le avisa en pantalla qué ventana estaba abierta.
 */
(function () {
  'use strict';
  var ES_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ES_IOS) document.documentElement.classList.add('tk-ios');

  var CLAVE = 'tk_ventana_abierta', CIERRES = 'tk_cierres';
  function leer(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function poner(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* al arrancar: ¿la vez anterior se cerró de golpe con una ventana abierta? */
  var antes = leer(CLAVE);
  if (antes && antes.t && Date.now() - antes.t < 10 * 60000) {
    var l = leer(CIERRES) || []; l.push({ que: antes.que, t: antes.t, ios: ES_IOS }); poner(CIERRES, l.slice(-10));
    try {
      if (localStorage.getItem('tk_dueno') === '1') setTimeout(function () {
        var d = document.createElement('div');
        d.textContent = '⚠️ El teléfono cerró el juego de golpe con «' + String(antes.que || '?').slice(0, 40) + '» abierto (falta de memoria). Toca para cerrar.';
        d.style.cssText = 'position:fixed;left:8px;right:8px;top:70px;z-index:99999;background:#5a1010;color:#fff;font:600 13px system-ui;padding:10px;border-radius:10px;box-shadow:0 4px 14px #000a';
        d.onclick = function () { d.remove(); }; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 15000);
      }, 6000);
    } catch (e) {}
  }
  poner(CLAVE, null);

  /* mientras se juega: qué ventana está abierta (se borra al salir bien de la página) */
  function mirar() {
    var p = document.getElementById('panel'); if (!p) return;
    if (p.classList.contains('oculto')) { poner(CLAVE, null); return; }
    var t = document.getElementById('panel-titulo');
    poner(CLAVE, { que: (t && t.textContent || 'ventana').trim().slice(0, 60), t: Date.now() });
  }
  function enganchar() {
    var p = document.getElementById('panel'); if (!p || !window.MutationObserver) return false;
    new MutationObserver(mirar).observe(p, { attributes: true, attributeFilter: ['class'] });
    var t = document.getElementById('panel-titulo'); if (t) new MutationObserver(mirar).observe(t, { childList: true, characterData: true, subtree: true });
    return true;
  }
  if (!enganchar()) document.addEventListener('DOMContentLoaded', enganchar);
  window.addEventListener('pagehide', function () { poner(CLAVE, null); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) poner(CLAVE, null); else mirar(); }); /* en segundo plano iOS puede cerrar la página sin que sea culpa de la ventana */
  window.TKMemoriaIOS = { cierres: function () { return leer(CIERRES) || []; } };
})();
