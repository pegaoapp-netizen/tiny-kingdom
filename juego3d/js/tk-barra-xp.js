/* Brother Kingdom · Barra de experiencia arriba (v12.30)
 * Dueño: «arriba, una barra finita que diga cuánto falta para subir de nivel, que se vea verde llenándose».
 * Va dentro de la caja del jugador (Nv · nombre · Poder). Copia lo que ya calcula juego.js en #xp-barra / #xp-relleno
 * (porcentaje y EXP que falta). No cambia ninguna regla del juego.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function ingles() { var b = $('btn-idioma'); return b && /^\s*(EN|DE)/i.test(b.textContent) /* v13.69: DE = inglés por dentro */; }
  function corto(n) { n = Math.max(0, Math.floor(+n || 0)); return n < 10000 ? n.toLocaleString('es-ES') : n < 1e6 ? (Math.floor(n / 100) / 10).toString().replace('.', ',') + 'k' : (Math.floor(n / 1e5) / 10).toString().replace('.', ',') + 'M'; }
  var barra = null, relleno = null, texto = null, ultimo = '';
  function crear() {
    var j = $('tk-jugador'); if (!j) return false;
    if (barra && j.contains(barra)) return true;
    barra = document.createElement('span'); barra.id = 'tk-xp';
    barra.innerHTML = '<i id="tk-xp-relleno"></i><em id="tk-xp-txt"></em>';
    (j.querySelector('.tk-dat') || j).appendChild(barra); relleno = barra.firstChild; texto = barra.lastChild; ultimo = '';
    return true;
  }
  function pintar() {
    if (!crear()) return;
    var xb = $('xp-barra'), xr = $('xp-relleno'); if (!xb || !xr) return;
    var pct = parseFloat(xr.style.width) || 0, falta = +xb.getAttribute('data-falta'), en = ingles();
    var t = isFinite(falta) && xb.hasAttribute('data-falta') ? (en ? corto(falta) + ' → Lv ' : 'Faltan ' + corto(falta) + ' → Nv ') + (xb.getAttribute('data-sig') || '') : Math.round(pct) + '%';
    var clave = pct + '|' + t; if (clave === ultimo) return; ultimo = clave;
    var antes = parseFloat(relleno.style.width) || 0, nuevo = Math.max(0, Math.min(100, pct));
    /* v12.31: al subir de nivel la barra vuelve a cero de golpe (sin correr hacia atrás) y sigue llenándose */
    if (nuevo < antes) { relleno.style.transition = 'none'; relleno.style.width = nuevo + '%'; void relleno.offsetWidth; relleno.style.transition = ''; }
    else relleno.style.width = nuevo + '%';
    texto.textContent = t;
    barra.title = (xb.title || '') + ' · ' + t;
  }
  setInterval(pintar, 1000);
  document.addEventListener('DOMContentLoaded', pintar);
})();
