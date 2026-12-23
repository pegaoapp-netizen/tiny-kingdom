/* Brother Kingdom · JUGADORES Y FALLOS (v14.95): panel del dueño en Ajustes › Dueño.
 * Cada teléfono dice al servidor, sin nombre en los números: que entró hoy, en qué paso del tutorial va y los fallos que vio el guardián de errores.
 * El servidor (nube/functions/social/medidas.js) suma por día. Interruptor: TK_SRV.activo('medidas'). */
(function () {
  'use strict';
  var ultPaso = null, ultDia = '', enviados = {}, nEnv = 0;
  function J() { return window.__tkJug; }
  function L(a, b) { return J() ? J().L(a, b) : a; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function on() { try { return !!(window.TK_SRV && TK_SRV.activo('medidas') && window.__tkInv && __tkInv.cuenta() && __tkInv.listo()); } catch (e) { return false; } }
  function llamar(d) { d.accion = 'medir'; return TkSeguridad.llamar(d); }
  function aparato() { var u = navigator.userAgent; return /iP(hone|ad|od)/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(u) ? 'android' : 'ordenador'; }
  function paso() { var t = window.TkTutorial && TkTutorial.estado && TkTutorial.estado(); if (!t || t.repaso) return ''; return t.saltado ? 'salto' : t.fin ? 'fin' : String(t.paso || '').toLowerCase(); }
  function mirar() {
    if (document.hidden || !on()) return;
    var p = paso(), dia = new Date().toISOString().slice(0, 10);
    if (p !== ultPaso || dia !== ultDia) { ultPaso = p; ultDia = dia; llamar({ que: 'entrar', paso: p }).catch(function () { ultDia = ''; }); }
    var l = (window.TK_errores ? TK_errores() : []).filter(function (m) { return !enviados[m]; }).slice(0, 5);
    if (l.length && nEnv < 20) { nEnv += l.length; l.forEach(function (m) { enviados[m] = 1; }); llamar({ que: 'errores', lista: l, ver: window.VERSION_JUEGO, ap: aparato() }).catch(function () {}); }
  }
  setInterval(mirar, 60000); setTimeout(mirar, 20000);

  var PASOS = { hola: ['Saludo', 'Greeting'], mundo: ['Ir al mapa', 'Go to map'], ataque: ['Primer ataque', 'First attack'], ataque2: ['Mandar tropas', 'Send troops'], casa: ['Volver a casa', 'Back home'], campos: ['Campos', 'Fields'], tropas: ['Cuartel', 'Barracks'], tropas2: ['Entrenar', 'Train'], recoger: ['Recoger', 'Collect'], misiones: ['Misiones', 'Quests'], mejorar: ['Mejorar', 'Upgrade'], heroes: ['Héroes', 'Heroes'], defensa: ['Defensa', 'Defense'] };
  function pct(a, b) { return b ? Math.round((a || 0) / b * 100) + ' %' : '—'; }
  function vuelta(d, n, hoy) { var pasados = Math.round((Date.parse(hoy) - Date.parse(d.dia)) / 86400000); return !d.nuevos || pasados < n ? '—' : (d['d' + n] || 0) + ' <small>(' + pct(d['d' + n], d.nuevos) + ')</small>'; }
  function html(r) {
    var h = '<div class="med"><h3>👥 ' + L('Jugadores por día', 'Players per day') + '</h3><p>' + L('«Volvió» = de los nuevos de ese día, cuántos entraron 1, 3 y 7 días después. El equipo no cuenta.', '“Came back” = of that day\'s new players, how many returned 1, 3 and 7 days later. The team is not counted.') + '</p>' +
      '<table><tr><th>' + L('Día', 'Day') + '</th><th>' + L('Entraron', 'Active') + '</th><th>' + L('Nuevos', 'New') + '</th><th>+1</th><th>+3</th><th>+7</th></tr>' +
      r.dias.map(function (d) { return '<tr><td>' + d.dia.slice(8) + '/' + d.dia.slice(5, 7) + '</td><td>' + (d.act || 0) + '</td><td>' + (d.nuevos || 0) + '</td><td>' + vuelta(d, 1, r.hoy) + '</td><td>' + vuelta(d, 3, r.hoy) + '</td><td>' + vuelta(d, 7, r.hoy) + '</td></tr>'; }).join('') + '</table>';
    var t = {}, nue = 0; r.dias.forEach(function (d) { nue += d.nuevos || 0; Object.keys(d.tut || {}).forEach(function (k) { t[k] = (t[k] || 0) + d.tut[k]; }); });
    h += '<h3>🎓 ' + L('Tutorial (nuevos de 14 días)', 'Tutorial (new players, 14 days)') + '</h3>';
    if (!nue) h += '<p>' + L('Todavía no hay jugadores nuevos contados.', 'No new players counted yet.') + '</p>';
    else { h += '<p>✅ ' + L('Lo acabaron: ', 'Finished: ') + '<b>' + (t.fin || 0) + '</b> (' + pct(t.fin, nue) + ') · ⏭ ' + L('Lo saltaron: ', 'Skipped: ') + '<b>' + (t.salto || 0) + '</b> (' + pct(t.salto, nue) + ')</p>';
      var par = Object.keys(PASOS).filter(function (k) { return t[k] > 0; }); if (par.length) h += '<p>' + L('Se quedaron parados en: ', 'Stopped at: ') + par.map(function (k) { return L(PASOS[k][0], PASOS[k][1]) + ' <b>' + t[k] + '</b>'; }).join(' · ') + '</p>'; }
    h += '<h3>🐞 ' + L('Fallos en los teléfonos (7 días)', 'Errors on phones (7 days)') + '</h3>';
    h += r.errores.length ? r.errores.map(function (e) { return '<div class="med-e"><b>×' + e.n + '</b> ' + esc(e.msg) + '<small>v' + esc(e.ver) + ' · ' + Object.keys(e.ap).map(function (a) { return esc(a) + ' ' + e.ap[a]; }).join(' · ') + '</small></div>'; }).join('') : '<p>' + L('Ningún fallo. 🎉', 'No errors. 🎉') + '</p>';
    return h + '<button type="button" class="comprar azul" id="med-otra">🔄 ' + L('Actualizar', 'Refresh') + '</button></div>';
  }
  function css() { if (document.getElementById('tk-med-css')) return; var s = document.createElement('style'); s.id = 'tk-med-css';
    s.textContent = '.med,.med p,.med td,.med th,.med h3,.med b,.med small{color:#3a2410!important}.med{background:#fff6df;border:2px solid #c39a56;border-radius:12px;padding:12px;font-size:14px}.med h3{margin:14px 0 4px;font-size:16px}.med h3:first-child{margin-top:0}.med p{margin:4px 0 8px;line-height:1.4}.med table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.med th,.med td{padding:6px 2px;border-bottom:1px solid #e0c48c;text-align:right;font-size:13px}.med th:first-child,.med td:first-child{text-align:left}.med td small{font-size:12px;display:block}.med-e{background:#fffaf0;border-left:4px solid #c0392b;border-radius:8px;padding:8px;margin:6px 0;overflow-wrap:anywhere;color:#3a2410}.med-e small{display:block;font-size:12px;margin-top:2px}.med button{width:100%;min-height:46px;margin-top:12px}';
    document.head.appendChild(s); }
  function abrir() {
    var j = J(); if (!j || !j.dueno()) return; css();
    j.abrirPanel('📊 ' + L('Jugadores y fallos', 'Players and errors'), '<div id="med-caja"><p class="nota">' + L('Cargando…', 'Loading…') + '</p></div>');
    var c = function () { return document.getElementById('med-caja'); };
    llamar({ que: 'ver' }).then(function (r) { if (!c()) return; c().innerHTML = html(r); document.getElementById('med-otra').addEventListener('click', function (ev) { ev.stopPropagation(); abrir(); }); },
      function (e) { if (c()) c().innerHTML = '<p class="nota">⚠️ ' + L('No se pudo leer: ', 'Could not read: ') + esc(e.message) + '</p>'; });
  }
  window.TkMedidas = { abrir: abrir, activo: function () { try { return TK_SRV.activo('medidas'); } catch (e) { return false; } }, _html: html, _css: css };
})();
