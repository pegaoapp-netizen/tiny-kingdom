/* Brother Kingdom · RITMO DE OBRAS (v13.54, dueño). Va justo después de tk-servidores.js y antes de juego.js.
 * Si el servidor tiene encendido «ritmo-obras» (en s0 lo está solo): campos que guardan 8 h y obras de los niveles 8–15 a la mitad.
 * Los números están en js/datos.js (RITMO_OBRAS); la nube comprueba las obras con los mismos (seguridad/obras.js). */
(function () {
  'use strict';
  try { if (window.TK_SRV && TK_SRV.activo(RITMO_OBRAS.clave)) aplicarRitmoObras(); } catch (e) {}
})();
