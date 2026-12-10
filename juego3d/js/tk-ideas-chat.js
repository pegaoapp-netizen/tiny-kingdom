/* Brother Kingdom · IDEAS DEL CHAT (v13.70, pedido del dueño: «que la IA vaya revisando lo que habla la gente para las mejoras del juego»)
 * Solo para la cuenta del dueño (botón en Ajustes › Dueño). Enseña lo que la función ideasChatIA (servidor) sacó del chat Global
 * cada 6 horas: fallos, ideas, quejas, idiomas y elogios, con quién lo dijo y cuántas veces. Lee la colección «ideasChat» del
 * servidor en el que estás (las reglas solo dejan al dueño y al equipo de soporte). Habla con el juego por window.__tkJug. */
(function () {
  'use strict';
  function J() { return window.__tkJug; }
  function L(es, en) { return J() ? J().L(es, en) : es; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var TIPO = { fallo: ['🐞', 'Fallos', 'Bugs'], idea: ['💡', 'Ideas', 'Ideas'], queja: ['😠', 'Quejas', 'Complaints'], idioma: ['🌍', 'Idiomas', 'Languages'], elogio: ['❤️', 'Lo que gusta', 'What they like'] };
  var ORDEN = ['fallo', 'queja', 'idea', 'idioma', 'elogio'];
  var css = document.createElement('style');
  css.textContent = '.tic-nota{font-size:13px;color:#6b4a2a;margin:4px 0 10px}.tic-inf{border:2px solid #c9a46a;background:#fff6e2;border-radius:12px;padding:10px;margin:0 0 12px}' +
    '.tic-inf h4{margin:0 0 4px;font-size:14px;color:#4a2c10}.tic-inf .tic-res{margin:0 0 8px;font-size:14px;color:#3b240e}' +
    '.tic-g{margin:8px 0 2px;font-weight:800;color:#4a2c10;font-size:14px}.tic-p{background:#fffaf0;border-left:4px solid #c9a46a;border-radius:8px;padding:6px 8px;margin:4px 0}' +
    '.tic-p b{display:block;font-size:14px;color:#2b1a08}.tic-p span{display:block;font-size:13px;color:#5a3c1c}.tic-p small{display:block;font-size:12px;color:#8a6a44;margin-top:2px}' +
    '.tic-p.fallo{border-color:#c0392b}.tic-p.queja{border-color:#e67e22}.tic-p.idea{border-color:#2e86c1}.tic-p.idioma{border-color:#16a085}.tic-p.elogio{border-color:#27ae60}' +
    '.tic-bt{width:100%;padding:12px;border-radius:12px;border:2px solid #7a5428;background:#f4dfb3;color:#4a2c10;font:inherit;font-weight:800;font-size:15px;margin-top:6px}';
  document.head.appendChild(css);
  function fecha(t) { try { return new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function informe(d) {
    var por = {}; (d.puntos || []).forEach(function (p) { (por[p.tipo] = por[p.tipo] || []).push(p); });
    var h = '<div class="tic-inf"><h4>🕒 ' + esc(fecha(d.fecha)) + ' · ' + (d.n || 0) + ' ' + L('mensajes leídos', 'messages read') + '</h4>' + (d.resumen ? '<p class="tic-res">' + esc(d.resumen) + '</p>' : '');
    ORDEN.forEach(function (k) {
      var l = por[k]; if (!l || !l.length) return;
      l.sort(function (a, b) { return (b.veces || 1) - (a.veces || 1); });
      h += '<div class="tic-g">' + TIPO[k][0] + ' ' + L(TIPO[k][1], TIPO[k][2]) + '</div>' + l.map(function (p) {
        return '<div class="tic-p ' + k + '"><b>' + esc(p.titulo) + (p.veces > 1 ? ' · ×' + p.veces : '') + '</b>' + (p.detalle ? '<span>' + esc(p.detalle) + '</span>' : '') +
          (p.quien && p.quien.length ? '<small>👤 ' + esc(p.quien.join(', ')) + '</small>' : '') + '</div>';
      }).join('');
    });
    if (!(d.puntos || []).length) h += '<p class="tic-nota">' + L('Nada útil para mejorar el juego en esos mensajes.', 'Nothing useful to improve the game in those messages.') + '</p>';
    return h + '</div>';
  }
  function abrir() {
    var j = J(); if (!j || !j.dueno()) return;
    j.abrirPanel('📋 ' + L('Ideas del chat', 'Chat ideas'), '<p class="tic-nota">' + L('Cada 6 horas la IA lee el chat Global y saca lo que sirve para mejorar el juego. Los jugadores no ven esto. No lee alianzas ni privados.', 'Every 6 hours the AI reads the Global chat and picks what helps improve the game. Players do not see this. It does not read alliances or private chats.') + '</p><div id="tic-caja"><p class="tic-nota">⏳ ' + L('Cargando…', 'Loading…') + '</p></div>');
    var caja = function () { return document.getElementById('tic-caja'); };
    if (!window.firebase || !firebase.firestore) { if (caja()) caja().innerHTML = '<p class="tic-nota">' + L('Sin conexión.', 'Offline.') + '</p>'; return; }
    firebase.firestore().collection('ideasChat').orderBy('fecha', 'desc').limit(8).get().then(function (q) {
      var l = q.docs.map(function (d) { return d.data(); }).filter(function (x) { return x && x.fecha; });
      var c = caja(); if (!c) return;
      c.innerHTML = l.length ? l.map(informe).join('') : '<p class="tic-nota">' + L('Todavía no hay informes. El primero sale en las próximas 6 horas (si en el chat hubo al menos 3 mensajes).', 'No reports yet. The first one comes within 6 hours (if there were at least 3 chat messages).') + '</p>';
      c.insertAdjacentHTML('beforeend', '<button type="button" class="tic-bt" id="tic-otra">🔄 ' + L('Actualizar', 'Refresh') + '</button>');
      var b = document.getElementById('tic-otra'); if (b) b.addEventListener('click', function (ev) { ev.stopPropagation(); abrir(); });
    }).catch(function (e) { var c = caja(); if (c) c.innerHTML = '<p class="tic-nota">⚠️ ' + L('No se pudo leer: ', 'Could not read: ') + esc((e && e.message) || e) + '</p>'; });
  }
  window.TkIdeasChat = { abrir: abrir };
})();
