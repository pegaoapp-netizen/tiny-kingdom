/* Brother Kingdom · CUÁNTOS JUGADORES HAY (v13.53, pedido del dueño)
 * Solo para la cuenta del dueño (botón en Ajustes › Dueño). Cuenta los reinos de la colección aldeas del servidor
 * en el que estás, con consultas de conteo (no lee los datos de ningún jugador):
 *   en total · jugando ahora (se publicó en los últimos 5 min) · hoy (24 h) · esta semana (7 días).
 * Habla con el juego por window.__tkJug (juego.js). */
(function () {
  'use strict';
  function J() { return window.__tkJug; }
  function L(es, en) { return J() ? J().L(es, en) : es; }
  function num(n) { return J() ? J().num(n) : String(n); }
  var css = document.createElement('style');
  css.textContent = '.tjg-rej{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}' +
    '.tjg-c{border-radius:12px;padding:12px;text-align:center;background:#fff6e2;border:2px solid #c9a46a}' +
    '.tjg-c b{display:block;font-size:28px;line-height:1.1;color:#4a2c10}.tjg-c span{font-size:13px;color:#6b4a2a}' +
    '.tjg-c.vivo{background:#e3f3d8;border-color:#4f9a2c}.tjg-c.vivo b{color:#24480f}' +
    '.tjg-nota{font-size:12px;color:#6b4a2a;margin:6px 0 0}' +
    '.tjg-bts{display:flex;gap:10px;margin-top:14px}.tjg-bts button{flex:1;padding:12px 8px;border-radius:12px;border:2px solid #7a5428;background:#f4dfb3;color:#4a2c10;font:inherit;font-weight:800;font-size:15px}';
  document.head.appendChild(css);
  /* la versión de Firebase del juego (compat) no trae count(): entonces se pide la lista y se cuenta cuántos hay (como hace el mapa del Mundo) */
  function contar(q) {
    try { if (typeof q.count === 'function') return q.count().get().then(function (s) { return s.data().count; }).catch(function () { return null; }); } catch (e) {}
    return q.get().then(function (s) { return s.size; }).catch(function () { return null; });
  }
  function pintar(v) {
    var c = document.getElementById('tjg-caja'); if (!c) return;
    function caja(cls, n, t) { return '<div class="tjg-c ' + cls + '"><b>' + (n == null ? '…' : n === false ? '—' : num(n)) + '</b><span>' + t + '</span></div>'; }
    c.innerHTML = '<div class="tjg-rej">' + caja('vivo', v.ahora, '🟢 ' + L('Jugando ahora', 'Playing now')) + caja('', v.total, '🏰 ' + L('Reinos en total', 'Total kingdoms')) +
      caja('', v.dia, '📅 ' + L('Jugaron hoy (24 h)', 'Played today (24 h)')) + caja('', v.semana, '🗓️ ' + L('Esta semana (7 días)', 'This week (7 days)')) + '</div>' +
      '<p class="tjg-nota">' + L('«Jugando ahora» = abrieron el juego en los últimos 5 minutos. Solo cuenta este servidor. Toca «Actualizar números» para verlos otra vez.', '«Playing now» = opened the game in the last 5 minutes. Counts this server only. Tap «Refresh numbers» to see them again.') + '</p>';
  }
  function abrir() {
    var j = J(); if (!j || !j.dueno()) return;
    /* v13.63 (dueño): botones para actualizar los números y reiniciar el juego sin salir de la página */
    j.abrirPanel('👥 ' + L('Jugadores', 'Players'), '<div id="tjg-caja"></div><div class="tjg-bts"><button type="button" id="tjg-otra">🔄 ' + L('Actualizar números', 'Refresh numbers') + '</button>' +
      (j.reiniciar ? '<button type="button" id="tjg-rein">♻️ ' + L('Reiniciar juego', 'Restart game') + '</button>' : '') + '</div>');
    var bO = document.getElementById('tjg-otra'), bR = document.getElementById('tjg-rein');
    if (bO) bO.addEventListener('click', function (ev) { ev.stopPropagation(); abrir(); });
    if (bR) bR.addEventListener('click', function (ev) { ev.stopPropagation(); bR.disabled = true; bR.textContent = '⏳ ' + L('Reiniciando…', 'Restarting…'); j.reiniciar(); });
    var v = { ahora: null, total: null, dia: null, semana: null }; pintar(v);
    if (!window.firebase || !firebase.firestore) { v.ahora = v.total = v.dia = v.semana = false; pintar(v); return; }
    var col = firebase.firestore().collection('aldeas'), t = Date.now();
    [['total', col], ['ahora', col.where('actualizado', '>=', t - 5 * 60000)], ['dia', col.where('actualizado', '>=', t - 86400000)], ['semana', col.where('actualizado', '>=', t - 7 * 86400000)]].forEach(function (p) {
      contar(p[1]).then(function (n) { v[p[0]] = n == null ? false : n; pintar(v); });
    });
  }
  window.TkJugadores = { abrir: abrir };
})();
