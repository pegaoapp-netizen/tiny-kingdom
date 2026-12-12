/* Brother Kingdom · v14.04 CARTEL DE REGLAS DEL CHAT (dueño: «poner un cartel así cuando entren los jugadores al global»).
   Al entrar en Global sale un globo de Luna, la mensajera del reino, con las reglas. Va en el punto de la charla en que entraste:
   lo de antes queda arriba y lo nuevo sale debajo. Uno por cada vez que abres el juego. No se guarda nada en la nube ni lo ven los demás.
   Para cambiar el texto: solo REGLAS (español, inglés). Lo llama pintarMensajes de js/juego.js. */
(function () {
  'use strict';
  function L(es, en) { return window.__tkRet ? __tkRet.L(es, en) : es; }
  var REGLAS = [
    ['🔒', 'Nunca des tu contraseña ni los datos de tu cuenta. El equipo del juego nunca te los va a pedir.', 'Never share your password or account details. The game team will never ask for them.'],
    ['🤝', 'Respeta a todos: sin insultos, sin spam y sin enlaces.', 'Respect everyone: no insults, no spam and no links.'],
    ['🚩', '¿Alguien te molesta? Toca su nombre para reportarlo o bloquearlo.', 'Is someone bothering you? Tap their name to report or block them.'],
    ['✉️', 'Para hablar en privado escribe @Nombre y tu mensaje.', 'To talk in private, type @Name and your message.']
  ];
  var entro = 0;
  function html() {
    var d = new Date(entro), p = function (n) { return ('0' + n).slice(-2); };
    return '<div class="chat-m tkcr"><img class="tkcr-foto" src="iconos/ui/h_luna.webp" alt="" draggable="false" onerror="this.remove()"><div class="tkcr-txt">' +
      '<b class="tkcr-tit">📜 ' + L('Reglas del chat', 'Chat rules') + '</b><span class="chat-hora">' + p(d.getHours()) + ':' + p(d.getMinutes()) + '</span>' +
      REGLAS.map(function (r) { return '<p><i>' + r[0] + '</i><span>' + L(r[1], r[2]) + '</span></p>'; }).join('') + '</div></div>';
  }
  /* la primera vez, cuando ya cargaron letras y fotos: el cartel se ve entero abajo (si no subiste a leer) */
  function alFinal() { var b = document.getElementById('chat-lista'); if (b && b.querySelector('.tkcr') && b.scrollHeight - b.scrollTop - b.clientHeight < 260) b.scrollTop = b.scrollHeight; }
  /* lista = mensajes en orden; globos = su HTML, uno a uno. Devuelve los globos con el cartel en su sitio. */
  function poner(canal, lista, globos) {
    if (canal !== 'global') return globos;
    if (!entro) { entro = Date.now(); [150, 500, 1200].forEach(function (ms) { setTimeout(alFinal, ms); }); }
    var i = lista.length; while (i > 0 && +lista[i - 1].fecha > entro) i--;
    return globos.slice(0, i).concat(html(), globos.slice(i));
  }
  var st = document.createElement('style'), H = 'html body #panel.perg #panel-cuerpo .chat-lista .tkcr';
  st.textContent = H + '{flex:0 0 auto !important;display:flex !important;align-items:flex-start;gap:9px;align-self:stretch !important;max-width:none !important;box-sizing:border-box;margin:6px 0;padding:9px !important;border-radius:12px !important;background:linear-gradient(#fff6dc,#f2dfb4) !important;border:2px solid #b8893a !important;box-shadow:0 2px 6px rgba(60,35,8,.28) !important}' +
    H + ' .tkcr-foto{flex:0 0 54px;width:54px;height:54px;object-fit:cover;object-position:50% 18%;border-radius:50%;border:2px solid #b8893a;background:#3a2a14}' +
    H + ' .tkcr-txt{flex:1;min-width:0}' + H + ' .tkcr-tit{font-size:15px;color:#7a3a08 !important;margin-right:6px}' +
    H + ' p{display:flex;gap:6px;margin:5px 0 0;font-size:13.5px;line-height:1.32}' + H + ' p i{flex:0 0 20px;font-style:normal;text-align:center}' + H + ' p span{flex:1;min-width:0}';
  document.head.appendChild(st);
  window.TkChatReglas = { poner: poner };
})();
