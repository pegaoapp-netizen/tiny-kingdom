/* Brother Kingdom · POCO A POCO (v14.23)
 * Idea del dueño: «Bloquear los botones avanzados hasta que suban de nivel: menos confusión al inicio».
 * Solo en reinos que empiezan desde esta versión (estado.poco lo pone juego.js al crear el reino) y nunca en las cuentas del equipo.
 * Esconde el botón, no la función: si una misión o un enlace lleva a esa ventana, se abre igual. Alianza, Chat, Misiones, Correo y Tienda no se esconden nunca.
 * Cuando sube el Castillo principal, lo que se abre sale en la ventana «¡Felicidades! · Desbloqueado».
 * Para cambiar el orden: solo la lista LISTA (c = nivel del Castillo, o = edificio que lo abre antes).
 */
(function () {
  'use strict';
  var LISTA = [
    { id: 'promos', c: 2, ico: '🎁', es: 'Promociones', en: 'Promotions', css: '#btn-promos' },
    { id: 'btn-ranking', c: 2, ico: '🏆', es: 'Clasificación', en: 'Ranking', css: '#cajon-lateral #btn-ranking, html body #menu-grande #btn-ranking' },
    { id: 'mg-publicar', c: 2, ico: '📣', es: 'Invitar amigos', en: 'Invite friends' },
    { id: 'torneo', c: 3, ico: '🏟️', es: 'Torneos', en: 'Tournaments', css: '#btn-torneo-flot, html body #eventos-botones' },
    { id: 'mg-azar', c: 3, ico: '🎲', es: 'Azar', en: 'Lucky' },
    { id: 'mg-investigar', c: 4, o: 'academia', ico: '📚', es: 'Investigación', en: 'Research' },
    { id: 'mg-reunion', c: 4, o: 'relevo', ico: '🚩', es: 'Punto de reunión', en: 'Rally point' },
    { id: 'mg-equipo', c: 4, o: 'herreria', ico: '🛡️', es: 'Equipo', en: 'Gear' },
    { id: 'mg-reliquia', c: 4, ico: '🏺', es: 'Reliquia', en: 'Relic' },
    { id: 'campana', campana: 1, css: '#abajo > #btn-conquista' }
  ];
  function B() { return window.__tkPoco; }
  function vale() { var b = B(), e = b && b.estado(); return !!(e && e.poco) && !b.equipo(); }
  function cerrado(q) { return q.campana ? B().campanaCerrada() : B().castillo() < q.c && !(q.o && B().hay(q.o)); }
  var st = document.createElement('style'); st.id = 'tk-poco-css';
  st.textContent = LISTA.filter(function (q) { return q.css; }).map(function (q) { return q.css.split(',').map(function (s) { s = s.trim(); return s.indexOf('html body') === 0 ? s.replace('html body', 'html body.poco-' + q.id) : 'html body.poco-' + q.id + ' ' + s; }).join(',') + '{display:none !important}'; }).join('\n');
  document.head.appendChild(st);
  function mirar() {
    var b = B(), cl = document.body.classList; if (!b) return; var v = vale();
    LISTA.forEach(function (q) { if (q.css) cl.toggle('poco-' + q.id, v && cerrado(q)); });
    /* la Campaña se abre por nivel de jugador: se avisa una vez */
    if (v && b.listo()) { var p = b.estado().poco; if (b.campanaCerrada()) { if (!p.c) { p.c = 1; } } else if (p.c === 1 && b.tranquilo()) { p.c = 2; b.guardar(); b.sonar('listo'); b.consejo('⚔️ ' + b.L('¡Se abrió la Campaña! Está abajo, en la barra.', 'The Campaign is open! Find it in the bottom bar.')); } }
  }
  setInterval(function () { try { mirar(); } catch (e) { console.warn('poco', e); } }, 500);
  window.TkPoco = {
    /* menú ▲: ¿se esconde este botón? */
    tapa: function (id) { try { return vale() && LISTA.some(function (q) { return q.id === id && cerrado(q); }); } catch (e) { return false; } },
    /* lo que se abre al llegar el Castillo a este nivel (ventana «Desbloqueado») */
    abre: function (n) { try { if (!vale() || B().villa() !== 0) return []; return LISTA.filter(function (q) { return q.c === n && !(q.o && B().hay(q.o)); }).map(function (q) { return [q.ico, B().L('Botón nuevo: ', 'New button: ') + '<b>' + B().L(q.es, q.en) + '</b>']; }); } catch (e) { return []; } }
  };
})();
