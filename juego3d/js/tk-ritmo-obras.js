/* Brother Kingdom · RITMO DE OBRAS (v13.54, dueño). Va justo después de tk-servidores.js y antes de juego.js.
 * Si el servidor tiene encendido «ritmo-obras» (en s0 lo está solo): campos que guardan 8 h y obras de los niveles 8–15 a la mitad.
 * Los números están en js/datos.js (RITMO_OBRAS); la nube comprueba las obras con los mismos (seguridad/obras.js). */
(function () {
  'use strict';
  /* v13.58: con RITMO_OBRAS.todos va encendido en todos los servidores (Génesis incluido); el interruptor del panel, si se toca, manda */
  try {
    var f = (window.TK_SRV && TK_SRV.info && (TK_SRV.info() || {}).funciones) || {}, k = RITMO_OBRAS.clave;
    var on = k in f ? !!f[k] : (RITMO_OBRAS.todos || (window.TK_SRV && TK_SRV.actual() === 's0'));
    if (on) aplicarRitmoObras();
  } catch (e) {}
})();
