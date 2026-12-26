/* Brother Kingdom · Sabio del Reino en el chat Global (v15.20: DESCANSA)
 * Dueño: «mantén 13+, apaga Gemini». El Sabio contestaba con una IA que no se permite en juegos donde entra gente menor de 18 años.
 * Quien escriba «@Sabio …» ve un aviso con el camino a Soporte. No se manda nada a ninguna IA. Los mensajes viejos del Sabio se siguen viendo.
 */
(function () {
  'use strict';
  var RE_IA = /^@(sabio|ia)(?=$|[\s,.:!?¿])/i;
  function esPregunta(texto) { return RE_IA.test(String(texto || '').trim()); }
  function aviso(es, en) { var X = window.__tkExtras; if (X && X.consejo) X.consejo(X.L ? X.L(es, en) : es); }
  /* lo llama juego.js después de publicar el mensaje «@Sabio …» en Global */
  function preguntar(texto) {
    if (esPregunta(texto)) aviso('🧙 El Sabio del Reino está descansando. Si tienes una duda, escribe en 🛟 Soporte.', '🧙 The Kingdom Sage is resting. If you have a question, write to 🛟 Support.');
  }
  window.TKIAChat = { esPregunta: esPregunta, esLlamada: esPregunta, preguntar: preguntar, UID: 'ia-reino' };
})();
