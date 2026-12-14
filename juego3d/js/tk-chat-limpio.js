/* Brother Kingdom · CHAT LIMPIO (v14.24; v14.25 según el dueño: «cuando yo entro, que me pongo online, no debo ver nada»)
 * Al entrar al juego, el chat empieza VACÍO: Global, Alianza y Oficiales. Solo se ve lo que se escribe mientras estás conectado. Al salir y volver, otra vez vacío.
 * Se considera salir: cerrar o recargar el juego, cerrar sesión, o tenerlo escondido 5 minutos (un vistazo a otra app no corta la charla).
 * Cómo: lo primero que manda la nube al conectar es lo que ya estaba escrito; eso se tapa (por su id, sin depender del reloj del teléfono) y se enseña lo que llega después.
 * Privado: las conversaciones ya leídas también desaparecen. Un mensaje privado SIN leer sí espera a su dueño (si no, los saludos a los nuevos no llegarían nunca).
 * Aquí no se borra nada de la nube: solo se deja de enseñar y casi no se baja (los últimos 10 minutos).
 */
/* v14.30: APAGADO por el dueño: «No quiero que se borren las conversaciones». El chat vuelve a enseñar los últimos mensajes al entrar. */
(function () {
  'use strict';
  var APAGADO = true; if (APAGADO) return;
  var FUERA = 5 * 60000, MARGEN = 10 * 60000, ses = null, escondido = 0;
  function uid() { try { var u = window.Cuentas && Cuentas.usuario(); return u ? u.uid : ''; } catch (e) { return ''; } }
  function nueva() { return { u: uid(), t: Date.now(), v: {}, pv: {}, l: null }; }
  function sesion() { if (!ses || ses.u !== uid()) ses = nueva(); return ses; }
  function limpia(c) { return c === 'global' || /^(al|mando)_/.test(c); }
  window.TkChatLimpio = {
    desde: function (c) { return limpia(c) ? sesion().t - MARGEN : 0; },
    filtrar: function (c, l) {
      if (!l || !limpia(c)) return l; var s = sesion();
      if (!s.v[c]) { s.v[c] = {}; l.forEach(function (m) { s.v[c][m.id] = 1; }); }
      return l.filter(function (m) { return !s.v[c][m.id]; });
    },
    /* Privado: se abre la charla con «otro»; nuevo = tenía algo sin leer */
    abrePv: function (otro, nuevo) { var s = sesion(); if (nuevo || !s.pv[otro]) s.pv[otro] = { sin: !!nuevo, v: (s.pv[otro] || {}).v || null }; },
    mensajesPv: function (otro, l) {
      if (!l) return l; var s = sesion(), p = s.pv[otro] || (s.pv[otro] = { sin: false, v: null });
      if (!p.v) { p.v = {}; var corta = !p.sin; for (var i = l.length - 1; i >= 0; i--) { if (l[i].uid !== otro) corta = true; if (corta && l[i].fecha <= s.t) p.v[l[i].id] = 1; } } /* sin leer = lo último que escribió el otro */
      return l.filter(function (m) { return !p.v[m.id]; });
    },
    listaPv: function (l) {
      var s = sesion(); if (!s.l) { s.l = {}; l.forEach(function (c) { if (!c.nuevo) s.l[c.uid] = c.fecha; }); }
      return l.filter(function (c) { return c.nuevo || s.l[c.uid] !== c.fecha; });
    }
  };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { escondido = Date.now(); return; }
    if (ses && escondido && Date.now() - escondido >= FUERA) { ses = nueva(); try { window.__tkChat.reiniciar(); } catch (e) {} }
  });
})();
