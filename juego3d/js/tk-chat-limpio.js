/* Brother Kingdom · CHAT LIMPIO (v14.24)
 * Dueño: «una vez que te desconectas, que no te deje las conversaciones grabadas; así ahorramos memoria».
 * Global, Alianza y Oficiales: al volver al juego ya no se bajan los mensajes que ya leíste; solo lo que llegó después (máximo 60). Lo no leído nunca se pierde.
 * «Desconectarse» = cerrar sesión, o 5 minutos con el juego cerrado o escondido (menos de eso no: el iPhone recarga la página solo y cortaría una charla).
 * Las tarjetas de ayuda de la alianza (recursos y refuerzos) siguen 24 horas, porque otros todavía las pueden atender. El Privado no cambia: tiene su botón Vaciar.
 * Aquí no se borra nada de la nube: solo se deja de pedir.
 */
(function () {
  'use strict';
  var CLAVE = 'tk_chat_sesion', FUERA = 5 * 60000, DIA = 86400000, ses = null, visible = Date.now();
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || null; } catch (e) { return null; } }
  function anotar() { if (!ses) return; ses.t = Date.now(); try { localStorage.setItem(CLAVE, JSON.stringify(ses)); } catch (e) {} }
  function uid() { try { var u = window.Cuentas && Cuentas.usuario(); return u ? u.uid : ''; } catch (e) { return ''; } }
  function limpia(c) { return c === 'global' || /^(al|mando)_/.test(c); }
  function sesion() {
    var u = uid(); if (ses && ses.u === u) return ses;
    var g = ses ? null : leer(); ses = g && g.u === u && g.c && Date.now() - g.t < FUERA && g.t <= Date.now() + 60000 ? g : { u: u, t: Date.now(), c: {} };
    anotar(); return ses;
  }
  /* desde qué momento se enseña cada pestaña: lo último que leíste antes de esta visita (en un teléfono nuevo, el último día) */
  function corte(c) { var s = sesion(); if (s.c[c] == null) { var v = +(window.__tkChat.visto()[c]) || 0; s.c[c] = v || Date.now() - DIA; anotar(); } return s.c[c]; }
  function tarjeta(m) { return /\[(PED|REF):/.test(String(m.texto || '').slice(0, 12)) && m.fecha > Date.now() - DIA; }
  window.TkChatLimpio = {
    desde: function (c) { if (!limpia(c)) return 0; var x = corte(c); return c === 'global' ? x : Math.min(x, Date.now() - DIA); },
    filtrar: function (c, l) { if (!l || !limpia(c)) return l; var x = corte(c); return l.filter(function (m) { return m.fecha > x || tarjeta(m); }); }
  };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { visible = Date.now(); anotar(); return; }
    if (ses && Date.now() - visible >= FUERA) { ses = { u: uid(), t: Date.now(), c: {} }; anotar(); try { window.__tkChat.reiniciar(); } catch (e) {} }
  });
  window.addEventListener('pagehide', function () { if (!document.hidden) anotar(); });
  setInterval(function () {
    if (document.hidden) return;
    if (uid()) anotar(); else if (window.Cuentas && Cuentas.listo && Cuentas.listo()) { ses = null; try { localStorage.removeItem(CLAVE); } catch (e) {} } /* cerró sesión */
  }, 20000);
})();
