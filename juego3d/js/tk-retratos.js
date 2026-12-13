/* Brother Kingdom · v13.11 RETRATOS DE PERFIL (dueño: «la foto de los héroes de nosotros, de los más fuertes … lo sacamos en
   torneos … para que la puedan poner de perfil … y que salga así mismo el VIP»).
   - Los retratos son los héroes más fuertes (míticos y legendarios, los que más pegan). Los héroes nuevos que salgan entran solos.
   - Se ganan como objeto «Retrato de …» (premio del 1.º en los torneos del dueño, o en la Ruleta / Azar si el dueño lo pone).
     Al llegar a la mochila se desbloquean para siempre (estado.retratos).
   - El jugador elige el suyo tocando su foto en «Info del jugador». En el chat sale su retrato con su número de VIP.
   Puente con js/juego.js: window.__tkRet. */
(function () {
  'use strict';
  function J() { return window.__tkRet; }
  function L(es, en) { return J() ? J().L(es, en) : es; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var famosos = function () { return window.RETRATOS_FAMOSOS || []; };
  function valido(id) { return typeof id === 'string' && /^[a-z0-9_]{1,20}$/.test(id) && typeof RETRATOS_IMG !== 'undefined' && !!RETRATOS_IMG['h_' + id]; }
  function src(id) { return valido(id) ? 'iconos/ui/' + RETRATOS_IMG['h_' + id] + '.webp' : ''; }
  function nombre(id) { var n = typeof NOMBRES_HEROES !== 'undefined' && NOMBRES_HEROES[id]; return n ? L(n.es, n.en) : id; }
  function est() { return J() && J().estado(); }
  function tengo(id) { var e = est(); return !!(e && (e.dueno || (e.retratos && e.retratos[id]))); }
  function mio() { var e = est(); return e && valido(e.retrato) && tengo(e.retrato) ? e.retrato : ''; }
  function vip() { try { return Math.max(0, Math.min(30, Math.floor(+J().vip() || 0))); } catch (e) { return 0; } }

  /* cuadrito con el retrato (o la corona si no tiene) y el número de VIP en la esquina */
  function cuadro(id, v, clase) {
    var s = src(id);
    return '<span class="tkret ' + (clase || '') + '">' + (s ? '<img src="' + s + '" alt="" draggable="false">' : '<i>👑</i>') + (v > 0 ? '<b class="tkret-vip">' + v + '</b>' : '') + '</span>';
  }
  function chat(m) { if (!m) return ''; var v = Math.max(0, Math.min(30, Math.floor(+m.vip || 0))); return cuadro(valido(m.ret) ? m.ret : '', v, 'tkret-chat'); }
  /* v13.31: retrato de otro jugador para su perfil (sale de sus mensajes del chat) */
  function deJugador(uid, idMsg, msgs) {
    try { if (window.Cuentas && Cuentas.usuario() && uid === Cuentas.usuario().uid && mio()) return src(mio()); } catch (x) {}
    var l = (msgs || []).filter(function (m) { return m && m.uid === uid && valido(m.ret); });
    var m = l.filter(function (x) { return x.id === idMsg; })[0] || l[l.length - 1];
    return m ? src(m.ret) : '';
  }
  /* v14.18 (dueño: «el retrato puede salir ahí también»): la tarjeta del reino en el Mapa. El de los demás viaja en su ficha pública (espia.ret);
     si todavía no la han vuelto a publicar, sale de sus mensajes del chat. '' = sin retrato (se queda la letra) */
  function deAldea(a, esMio, msgs) {
    if (esMio) return src(mio()); if (!a) return '';
    var r = a.espia && a.espia.ret; return valido(r) ? src(r) : deJugador(a.uid, null, msgs);
  }
  function perfil() { return cuadro(mio(), 0, 'tkret-perfil'); }
  /* lo que va en cada mensaje del chat (las reglas solo aceptan esto) */
  function datosChat() { var r = mio(), o = { vip: vip() }; if (r) o.ret = r; return o; }

  /* los objetos «Retrato de …» que llegan a la mochila se vuelven retratos para siempre */
  function revisar() {
    var e = est(); if (!e || !e.mochila) return;
    var nuevos = [];
    Object.keys(e.mochila).forEach(function (k) {
      if (k.indexOf('ret_') !== 0 || !(e.mochila[k] > 0)) return; var id = k.slice(4); if (!valido(id)) return;
      e.retratos = e.retratos || {}; if (!e.retratos[id]) nuevos.push(id); e.retratos[id] = 1; e.mochila[k] = 0;
    });
    if (!nuevos.length) return;
    if (!valido(e.retrato)) e.retrato = nuevos[0];
    J().guardar(); J().sonar('victoria');
    J().consejo('🖼️ ' + L('¡Retrato nuevo para tu perfil: ', 'New profile portrait: ') + nuevos.map(nombre).join(', ') + '!');
  }

  function abrir() {
    if (!J()) return; revisar();
    var actual = mio(), lista = famosos();
    var h = '<div class="tkret-caja"><p class="nota">' + L('Elige la foto de tu perfil. Sale en el chat con tu número de VIP. Los retratos de los héroes más fuertes se ganan en los torneos.', 'Pick your profile picture. It shows in chat with your VIP number. Portraits of the strongest heroes are won in tournaments.') + '</p>' +
      '<div class="tkret-grid"><button class="tkret-op' + (actual ? '' : ' activo') + '" data-tkret="">' + cuadro('', vip(), '') + '<small>' + L('Corona', 'Crown') + '</small></button>' +
      lista.map(function (id) {
        var ok = tengo(id);
        return '<button class="tkret-op' + (actual === id ? ' activo' : '') + (ok ? '' : ' cerrado') + '" data-tkret="' + id + '">' + cuadro(id, ok ? vip() : 0, '') + (ok ? '' : '<em>🔒</em>') + '<small>' + esc(nombre(id)) + '</small></button>';
      }).join('') + '</div></div>';
    J().abrirPanel('🖼️ ' + L('Foto de perfil', 'Profile picture'), h);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tkret]'); if (!b || !J()) return;
    var id = b.getAttribute('data-tkret'), e = est(); if (!e) return;
    if (id && !tengo(id)) { J().sonar('error'); J().consejo('🔒 ' + L('Este retrato se gana en los torneos.', 'This portrait is won in tournaments.')); return; }
    e.retrato = id || ''; J().guardar(); if (J().publicar) J().publicar(); /* v14.18: que los demás lo vean ya en el mapa */ J().sonar('click'); abrir();
  });

  var st = document.createElement('style');
  st.textContent = '.tkret{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:0 0 44px;border-radius:9px;overflow:visible;background:linear-gradient(#3a2a14,#1c140a);border:2px solid #d9a94a;box-shadow:0 2px 5px rgba(0,0,0,.45);vertical-align:top}' +
    '.tkret img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;border-radius:7px}.tkret i{font-style:normal;font-size:24px}' +
    '.tkret-vip{position:absolute;right:-6px;bottom:-6px;min-width:20px;height:20px;padding:0 4px;border-radius:10px;background:linear-gradient(#ffdf6b,#c8871f);color:#4a1d00;font:900 12px/20px system-ui,sans-serif;text-align:center;border:1.5px solid #fff3c4;box-shadow:0 1px 3px rgba(0,0,0,.5)}' +
    /* v13.12: el globo nunca se encoge (antes min-height dejaba que la lista los aplastara y se montaban) y el retrato va a un lado */
    'html body .chat-lista .chat-m.con-ret{position:relative;flex:0 0 auto !important;min-height:56px;max-width:92%;padding-left:62px !important;box-sizing:border-box}' +
    'html body .chat-lista .chat-m.con-ret.mio{padding-left:10px !important;padding-right:62px !important}' +
    '.tkret-chat{position:absolute !important;left:7px;top:6px}.chat-m.mio .tkret-chat{left:auto;right:7px}' +
    '#perfil-jugador .pj-av.pj-av-ret{overflow:hidden;padding:0;background:#3a2610}#perfil-jugador .pj-av-ret img{width:100%;height:100%;object-fit:cover;display:block}' +
    '#ficha-ciudad .fc-retrato.fc-con-ret{padding:0;background:#3a2610}#ficha-ciudad .fc-con-ret img{width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 18%;display:block;border-radius:3px}#ficha-ciudad .fc-retrato.fc-mio{cursor:pointer;overflow:visible}#ficha-ciudad .fc-retrato .pf2-cambia{top:auto;right:-8px;bottom:-8px;color:#4a3420 !important}' +
    '.tkret-perfil{width:100%;height:100%;border:0;box-shadow:none;background:none;border-radius:inherit}.tkret-perfil i{font-size:32px}.pf-avatar{cursor:pointer;overflow:hidden}' +
    '.tkret-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px;margin-top:8px}' +
    '.tkret-op{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 4px;border-radius:12px;background:rgba(255,248,230,.9);border:2px solid #d8c08a;cursor:pointer;min-height:44px}' +
    '.tkret-op .tkret{width:64px;height:64px;flex-basis:64px}.tkret-op small{font-weight:800;font-size:12px;color:#4a3420;text-align:center;line-height:1.1}' +
    '.tkret-op.activo{border-color:#2e9d4a;box-shadow:0 0 0 3px rgba(46,157,74,.35)}.tkret-op.cerrado img{filter:grayscale(1) brightness(.55)}.tkret-op em{position:absolute;top:30px;font-style:normal;font-size:22px}';
  /* v13.13: Info del jugador › Detalles más simple (foto, nombre y cambio de nombre en la misma carta) */
  st.textContent += '.pf2{display:flex;flex-direction:column;gap:8px}' +
    '.pf2-cab{display:flex;align-items:center;gap:8px}.pf2-nom{flex:1;min-width:0;font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pf2-vip{flex:0 0 auto;padding:3px 10px;border-radius:9px;background:linear-gradient(#3b6fd1,#1f3f8a);color:#fff !important;font:900 15px/1.2 system-ui,sans-serif;border:2px solid #9cc2ff;cursor:pointer;text-shadow:0 1px 2px #000 !important}' +
    '.pf2-cas{flex:0 0 auto;padding:3px 9px;border-radius:8px;background:rgba(90,70,40,.15);border:1px solid rgba(120,90,50,.45);font-weight:900}' +
    '.pf2-uid{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}.pf2-uid code{font-weight:800}' +
    '.pf2-fila{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(120,90,50,.18)}.pf2-fila b{text-align:right}' +
    '.pf2-perfil{display:flex;align-items:center;gap:12px;margin-top:4px}' +
    '.pf2-foto{position:relative;width:84px !important;height:84px !important;flex:0 0 84px;border-radius:12px}.pf2-foto .tkret i{font-size:44px}' +
    '.pf2-cambia{position:absolute;right:-6px;top:-6px;width:26px;height:26px;border-radius:50%;background:#fff6dc;border:2px solid #b8893a;font-style:normal;font-size:14px;line-height:22px;text-align:center}' +
    '.pf2-nombre{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.pf2-in{display:flex;gap:6px}.pf2-in input{flex:1;min-width:0;min-height:40px;padding:6px 9px;border-radius:9px;border:1.5px solid #b8893a;background:#fffaf0;font-size:15px}.pf2-in button{min-height:40px;min-width:64px}' +
    '.pf2-mas{margin-top:8px;border-radius:12px;background:rgba(255,248,230,.7);border:1px solid rgba(160,120,60,.45);padding:2px 10px}.pf2-mas summary{cursor:pointer;font-weight:900;padding:9px 2px;min-height:24px}.pf2-mas[open]{padding-bottom:8px}';
  document.head.appendChild(st);

  /* cada mensaje del chat lleva el retrato y el VIP; si el servidor no los acepta, se manda como antes (sin tocar js/cuentas.js) */
  if (window.Cuentas && typeof Cuentas.enviarChat === 'function' && !Cuentas.enviarChat.__tkRet) {
    var envOrig = Cuentas.enviarChat;
    Cuentas.enviarChat = function (canal, m) {
      var x = null; try { x = datosChat(); } catch (e) {}
      if (!x || !m || typeof m !== 'object') return envOrig.call(Cuentas, canal, m);
      return envOrig.call(Cuentas, canal, Object.assign({}, m, x)).catch(function () { return envOrig.call(Cuentas, canal, m); });
    };
    Cuentas.enviarChat.__tkRet = 1;
  }
  setInterval(function () { try { if (J() && J().listo()) revisar(); } catch (e) {} }, 4000);
  window.TkRetratos = { mio: mio, deAldea: deAldea, deJugador: deJugador, abrir: abrir, chat: chat, perfil: perfil, datosChat: datosChat, revisar: revisar, valido: valido };
})();
