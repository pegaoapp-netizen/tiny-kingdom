/* Brother Kingdom · BOTÓN «COMUNIDAD» del menú ▲ Más. Solo pone el botón: la Plaza del Reino es otra página (comunidad.html) y no se carga
 * nada de ella hasta que el jugador lo toca. Antes de salir se guarda el reino. En la app se abre la copia que lleva dentro, para que valga la misma sesión. */
(function () {
  'use strict';
  function en() { try { return __juego.estado().idioma === 'en'; } catch (e) { return document.documentElement.lang === 'en'; } }
  function ir(b) {
    if (b.disabled) return; b.disabled = true; var ya = false;
    function sal() { if (ya) return; ya = true; b.disabled = false; location.href = window.ES_APP_TIENDA ? 'comunidad.html' : '/comunidad'; }
    setTimeout(sal, 2500); /* si la nube tarda, no se queda esperando: el juego guarda también al salir */
    try { Promise.resolve(window.Cuentas && Cuentas.usuario() ? Cuentas.guardarYa() : 0).then(sal, sal); } catch (e) { sal(); }
  }
  function poner() {
    var m = document.getElementById('menu-grande'), r = m && m.querySelector('.mg-rejilla'); if (!r || r.querySelector('#mg-comunidad')) return;
    var b = document.createElement('button'); b.className = 'mg-item'; b.id = 'mg-comunidad';
    b.innerHTML = '<span class="mg-ico"><img class="mg-img" src="iconos/icono-192.png" alt="" style="border-radius:22%"></span><span class="mg-txt">' + (en() ? 'Community' : 'Comunidad') + '</span>';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); ir(b); }); r.insertBefore(b, r.children[2] || null);
  }
  var m = document.getElementById('menu-grande'); if (m && window.MutationObserver) new MutationObserver(poner).observe(m, { childList: true });
})();
