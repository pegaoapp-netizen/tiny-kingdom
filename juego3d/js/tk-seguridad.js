/* Brother Kingdom · GUARDADO SEGURO Y PANEL DE SEGURIDAD DEL DUEÑO (rama mejora-seguridad, dic 2026)
 * La partida ya no se escribe directamente en la nube: se manda a la función guardarPartida del servidor (nube/functions/seguridad/guardian.js),
 * que pone la hora del servidor, cuadra las gemas con su libro de cuentas, quita trampas y apunta lo sospechoso.
 * Si el servidor corrige algo (por ejemplo, gemas que no pueden existir), aquí se aplica a la partida del teléfono.
 * Cada guardado lleva un id único: si se corta internet y se reintenta, no cuenta dos veces.
 * Mientras la función no esté publicada (o en modo «observar» si no contesta), se guarda como antes.
 */
(function () {
  'use strict';
  var v = null, modo = null, pidiendoHora = null;
  function L(a, b) { try { return (window.__juego && __juego.idioma && __juego.idioma() === 'en') ? b : a; } catch (e) { return a; } }
  function opId() { var s = ''; try { var a = new Uint8Array(12); crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2); } catch (e) { s = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); } return 'g' + s; }
  function llamar(datos) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser; if (!u) return Promise.reject(new Error('sin sesión'));
    var proyecto = (firebase.app().options || {}).projectId, t0 = Date.now();
    var ac = window.__tkAppCheck && __tkAppCheck.C ? __tkAppCheck.C.getToken(__tkAppCheck.ac, false).then(function (r) { return r.token; }, function () { return ''; }) : Promise.resolve('');
    return Promise.all([u.getIdToken(), ac]).then(function (x) {
      var h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + x[0] }; if (x[1]) h['X-Firebase-AppCheck'] = x[1]; var cuerpo = JSON.stringify({ data: datos });
      return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/guardarPartida', { method: 'POST', headers: h, body: cuerpo, keepalive: document.visibilityState === 'hidden' && cuerpo.length < 60000 }); /* v14.53: si cierras el juego justo ahora, el guardado termina igual */
    }).then(function (r) {
      if (r.status === 404) { var e404 = new Error('no publicada'); e404.noPublicada = true; throw e404; }
      return r.json().then(function (j) { if (!r.ok || j.error) { var e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.servidor = true; throw e; } return j.result; });
    }).then(function (res) { if (res && res.ahora && window.TkHora) TkHora.sincronizar(res.ahora, Date.now() - t0); return res; });
  }
  /* fase 5: App Check en la web (reCAPTCHA v3, la misma clave y la misma app «tk-ia» que el Soporte con IA). En la app del móvil
     se usará Play Integrity / App Attest cuando estén dados de alta en Firebase: hasta entonces el servidor no lo exige. */
  var acIniciado = false;
  function iniciarAppCheck() {
    if (acIniciado || window.__tkAppCheck) return; acIniciado = true;
    try { if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) return; } catch (e) {}
    var VER = '13.4.0', B = 'https://www.gstatic.com/firebasejs/' + VER + '/';
    Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-app-check.js')]).then(function (m) {
      var A = m[0], C = m[1]; if (window.__tkAppCheck) return; var cfg = window.FIREBASE_CONFIG || (window.firebase && firebase.app().options);
      var ya = A.getApps().some(function (x) { return x.name === 'tk-ia'; }), app = ya ? A.getApp('tk-ia') : A.initializeApp(cfg, 'tk-ia');
      if (!ya) window.__tkAppCheck = { ac: C.initializeAppCheck(app, { provider: new C.ReCaptchaV3Provider('6LeojC8uAAAAAFdKO4aUxQ1EVUF4s-IEBWPerU9v'), isTokenAutoRefreshEnabled: true }), C: C };
    }).catch(function () {});
  }
  var avisado = false;
  function avisoActualizar() { if (avisado) return; avisado = true; try { var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 70px);z-index:9500;background:#7a1410;color:#fff;border:2px solid #ffb4a8;border-radius:12px;padding:12px;font:600 15px/1.35 system-ui,sans-serif;text-align:center';
    d.textContent = L('⚠️ Tu partida no se puede guardar con esta versión. Actualiza Brother Kingdom desde la tienda.', '⚠️ Your game cannot be saved with this version. Update Brother Kingdom from the store.');
    d.addEventListener('click', function () { d.remove(); }); document.body.appendChild(d); } catch (e) {} }
  function hora() {
    iniciarAppCheck();
    if (pidiendoHora) return pidiendoHora;
    pidiendoHora = llamar({ accion: 'hora' }).then(function (r) { pidiendoHora = null; modo = r.modo; if (v == null) { v = r.v; tBien = Date.now(); } else if (r.v > v && !enVuelo) otroGuardo(r.v); /* v14.13: al volver al juego, si otro aparato guardó, no se le pisa */ return r; }, function (e) { pidiendoHora = null; throw e; });
    return pidiendoHora;
  }
  function aplicarFix(fix) { if (fix && window.__tkSeg && __tkSeg.aplicar) try { __tkSeg.aplicar(fix); } catch (e) {} }
  /* devuelve 'servidor' (guardado por el guardián) o 'directo' (el guardián aún no está: que cuentas.js guarde como antes) */
  /* v12.64 (dueño: «los caballeros 255 vuelven a nivel bajo al cerrar y abrir»): al usar muchos objetos seguidos (Escudos, Códices…) se pasaba de
     30 guardados por minuto, el servidor contestaba «despacio» y se daba por guardado: al cerrar, la nube tenía la partida vieja.
     Ahora lo último que no se pudo guardar queda pendiente y se manda solo al empezar el minuto siguiente (y al salir del juego). */
  var seq = 0, pend = null, pendSeq = 0, tPend = null, okSeq = 0;
  /* v14.13 (dueño y Felix: «cobré el premio del día y por la tarde lo cobré de nuevo»): con dos guardados a la vez, si el viejo llegaba el último, el
     servidor decía «conflicto» y se volvía a mandar ENCIMA del nuevo. Ahora un guardado con otro más nuevo detrás nunca se repite,
     y si el conflicto es de otro aparato en el que se jugó después, manda esa partida (js/tk-aparatos.js). */
  var enVuelo = 0, tBien = 0;
  function otroGuardo(nv) { /* true = otro aparato manda y esta copia se para */
    if (!window.TkAparatos) { v = nv; return Promise.resolve(false); }
    return TkAparatos.mirar(tBien).then(function (otro) { if (otro) { TkAparatos.pausar(); return true; } v = Math.max(v || 0, nv); return false; });
  }
  function esperarMio(nv) { var n = 0; return new Promise(function (ok) { (function m() { if (v != null && v >= nv) ok(true); else if (enVuelo < 2 || ++n > 10) ok(false); else setTimeout(m, 150); })(); }); } /* ¿el que guardó antes fui yo, hace un instante? */
  function reintentarPend(ms) { if (tPend) return; tPend = setTimeout(function () { tPend = null; var d = pend, s = pendSeq; if (!d) return; pend = null; guardar(d, s).catch(function () {}); }, ms); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && pend) { if (tPend) { clearTimeout(tPend); tPend = null; } reintentarPend(0); } });
  function guardar(doc, deAntes) {
    var op = opId(), intentos = 0, miSeq = deAntes || ++seq;
    function viejo() { return miSeq < seq; }
    function uno() {
      if (window.TkAparatos && TkAparatos.pausado()) return 'servidor';
      if ((intentos || deAntes) && viejo()) return 'servidor'; /* ya salió uno más nuevo */
      intentos++; enVuelo++; var fuera = false; function llego() { if (!fuera) { fuera = true; enVuelo--; } }
      return llamar({ accion: 'guardar', partida: doc.partida, usuario: doc.usuario, op: op, v: v }).then(function (r) { if (r.codigo !== 'conflicto') llego(); return r; }, function (e) { llego(); throw e; }).then(function (r) {
        if (r.ok) { v = Math.max(v || 0, r.v); tBien = Date.now(); if (miSeq > okSeq) okSeq = miSeq; if (pend && pendSeq <= miSeq) pend = null; aplicarFix(r.fix); return 'servidor'; }
        if (r.codigo === 'conflicto') { if (viejo()) { llego(); return 'servidor'; }
          if (intentos < 4) return esperarMio(r.v).then(function (mio) { llego(); return mio ? false : otroGuardo(r.v); }).then(function (parar) { return parar ? 'servidor' : uno(); }); llego(); }
        if (r.codigo === 'despacio') { if (miSeq > okSeq && miSeq >= pendSeq) { pend = doc; pendSeq = miSeq; } reintentarPend(61000 - (Date.now() % 60000)); return 'servidor'; } /* v12.64: queda pendiente y se manda en el minuto siguiente */
        if (r.codigo === 'appcheck') avisoActualizar(); /* fase 5: app vieja o modificada */
        throw new Error(r.codigo || 'no guardado');
      }, function (e) {
        if (e.noPublicada) return modo === 'aplicar' ? Promise.reject(e) : 'directo';
        if (!e.servidor && intentos < 2) return new Promise(function (ok) { setTimeout(ok, 3000); }).then(uno); /* se cortó: el mismo id, no cuenta doble */
        if (modo !== 'aplicar' && !e.servidor) return 'directo';
        throw e;
      });
    }
    return (v == null ? hora().catch(function (e) { if (e.noPublicada) { modo = 'apagado'; return null; } throw e; }) : Promise.resolve()).then(function () { return modo === 'apagado' ? 'directo' : uno(); });
  }

  /* fases 2 y 4: una acción que hace el servidor (envíos, puntos de torneos, donaciones). 'servidor' = hecha; 'directo' = el guardián aún no está publicado */
  function pedir(datos) {
    var intentos = 0; datos.op = datos.op || opId(); /* el mismo id en los reintentos: no cuenta doble */
    function uno() { intentos++;
      return llamar(datos).then(function (r) { if (r.ok) return 'servidor'; var x = new Error(r.codigo === 'sin-recursos' ? L('El servidor no ve esos recursos en tu reino.', 'The server does not see those resources in your kingdom.') : (r.codigo || 'no hecho')); x.servidor = true; throw x; },
        function (x) { if (x.noPublicada) return modo === 'aplicar' ? Promise.reject(x) : 'directo'; if (!x.servidor && intentos < 2) return new Promise(function (ok) { setTimeout(ok, 3000); }).then(uno); throw x; }); }
    return (modo == null ? hora().catch(function (x) { if (x.noPublicada) { modo = 'apagado'; return null; } throw x; }) : Promise.resolve()).then(function () { return modo === 'apagado' ? 'directo' : uno(); });
  }
  function enviar(e) { return pedir({ accion: 'enviar', envio: e }); }
  function puntos(col, id, d) { return pedir({ accion: 'puntos', col: col, id: String(id), datos: d }); }
  function donar(tag, r) { return pedir({ accion: 'donar', tag: tag, r: r }); }
  /* fase 5: el puesto final de un torneo lo dice el servidor (una sola vez). Devuelve el resultado o 'directo' si aún no está publicado. */
  function puesto(col, id) { return (modo == null ? hora().catch(function (x) { if (x.noPublicada) { modo = 'apagado'; return null; } throw x; }) : Promise.resolve())
    .then(function () { return modo === 'apagado' ? 'directo' : llamar({ accion: 'puesto', col: col, id: String(id) }).catch(function (x) { if (x.noPublicada && modo !== 'aplicar') return 'directo'; throw x; }); }); }

  /* ---------- PANEL DEL DUEÑO: modo, topes e incidencias ---------- */
  var TIPOS = { gemas: '💎 Gemas imposibles', dueno: '👑 Marcas de dueño', numeros: '🔢 Números rotos', hora: '⏰ Reloj adelantado', sospecha: '⚠️ Subida sospechosa', ritmo: '🔁 Demasiadas peticiones', appcheck: '🔐 Sin App Check', entreno: '⚔️ Entrenamiento demasiado rápido', revisar: '🔎 Revisar saldo', tropas: '⚔️ Tropas que no tiene', envio: '🛒 Envío sin recursos', acelerar: '⏩ Acelerar sin pagar', obras: '🏗️ Obra o investigación imposible', puntos: '🏆 Puntos de torneo imposibles', poder: '💪 Poder inventado', donar: '🤝 Donación sin recursos' };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function panel() {
    var d = document.getElementById('tk-seg'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'tk-seg'; d.innerHTML = '<div class="tks-caja"><div class="tks-cab"><b>🛡️ ' + L('Seguridad', 'Security') + '</b><button data-x="1">✕</button></div><div class="tks-cuerpo">⏳</div></div>'; /* v11.39 (dueño: «no puedo salir de ahí»): en el iPhone la caja medía más que la pantalla y la ✕ quedaba escondida arriba; ahora cabe y abajo hay un botón Cerrar */
    if (!document.getElementById('tks-css')) { var s = document.createElement('style'); s.id = 'tks-css';
      s.textContent = '#tk-seg{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom))}.tks-caja{width:100%;max-width:520px;max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px);max-height:calc(100dvh - 24px);min-height:0;display:flex;flex-direction:column;background:#f3e6c8;color:#3a2410;border:3px solid #6b4a22;border-radius:14px;box-shadow:0 6px 24px #000}' +
        '.tks-cab{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#6b4a22;color:#ffe9b8;font-size:18px;border-radius:10px 10px 0 0}.tks-cab{flex:0 0 auto}.tks-cab button{background:none;border:0;color:#fff;font-size:22px;min-width:44px;min-height:44px}.tks-cerrar{display:block;width:100%;min-height:44px;margin:12px 0 4px;border-radius:10px;border:2px solid #6b4a22;background:#fff7e0;color:#3a2410;font:inherit;font-weight:700}.tks-cuerpo{overflow:auto;padding:10px 12px;font-size:14px}' +
        '.tks-modo{display:flex;gap:6px;margin:6px 0}.tks-modo button{flex:1;min-height:44px;border-radius:10px;border:2px solid #6b4a22;background:#fff7e0;font:inherit;font-weight:700}.tks-modo button.on{background:#3f8a26;color:#fff}' +
        '.tks-inc{margin:6px 0;padding:8px;border-radius:10px;background:#fffaf0;border:1px solid #c9a86a}.tks-inc.grave{border-color:#b3261e;background:#fdeceb}.tks-inc.visto{opacity:.55}.tks-inc small{display:block;color:#7a5a30}.tks-inc button{margin-top:4px;min-height:34px;border-radius:8px;border:1px solid #6b4a22;background:#fff;font:inherit}' +
        '.tks-num{display:flex;justify-content:space-between;align-items:center;margin:6px 0}.tks-num input{width:110px;min-height:40px;font:inherit;background:#fff;color:#3a2410;border:2px solid #6b4a22;border-radius:8px;padding:4px 8px}.tks-gu{width:100%;min-height:44px;border-radius:10px;border:2px solid #6b4a22;background:#3f8a26;color:#fff;font:inherit;font-weight:700}'; document.head.appendChild(s); }
    document.body.appendChild(d);
    var cuerpo = d.querySelector('.tks-cuerpo');
    function pintar(r) {
      var a = r.ajustes || {};
      cuerpo.innerHTML = '<p>' + L('Modo del guardián:', 'Guardian mode:') + '</p><div class="tks-modo"><button data-modo="observar" class="' + (a.modo !== 'aplicar' ? 'on' : '') + '">👁️ ' + L('Observar', 'Observe') + '</button><button data-modo="aplicar" class="' + (a.modo === 'aplicar' ? 'on' : '') + '">🛡️ ' + L('Aplicar', 'Enforce') + '</button></div>' +
        '<p><small>' + L('Observar: guarda todo y solo apunta lo sospechoso. Aplicar: corrige gemas, marcas de dueño y números rotos, y nadie puede escribir su partida sin pasar por el servidor (los jugadores con la app vieja dejan de guardar hasta que actualicen).', 'Observe: saves everything and only logs. Enforce: fixes gems, owner flags and broken numbers, and nobody can write their save without the server (old app versions stop saving until updated).') + '</small></p>' +
        '<label class="tks-num">' + L('Gemas ganadas jugando por día (máx.)', 'Gems earned by playing per day (max)') + ' <input type="number" min="1" id="tks-tope" value="' + (a.topeGemasDia || 600) + '"></label>' +
        [['recHora', L('Recursos por hora (cada uno)', 'Resources per hour (each)'), 5e7], ['objHora', L('Relojes nuevos por hora', 'New speed-ups per hour'), 60], ['obrasVel', L('Obras a la vez (velocidad máx.)', 'Works at once (max speed)'), 5], ['invVel', L('Velocidad máx. de investigación', 'Max research speed'), 3], ['vipMin', L('Minutos gratis por obra (VIP)', 'Free minutes per work (VIP)'), 30], ['ptsMain', L('Torneo semanal: puntos extra por hora', 'Weekly tournament: extra points per hour'), 20000], ['ptsP', L('Torneo de poder: extra por hora', 'Power tournament: extra per hour'), 20000], ['ptsCamp', L('Campaña: puntos por hora', 'Campaign: points per hour'), 5000], ['ptsTemp', L('Temporada: puntos extra por hora', 'Season: extra points per hour'), 20000], ['poderExtra', L('Poder extra (equipo, caballeros…)', 'Extra power (gear, knights…)'), 3e6]].map(function (c) { return '<label class="tks-num">' + c[1] + ' <input type="number" min="1" data-aj="' + c[0] + '" value="' + (a[c[0]] || c[2]) + '"></label>'; }).join('') + '<p><small>' + L('Ritmo máximo que el servidor da por bueno (entrenar, producir, abrir cofres…). Lo que suba más rápido no cuenta para atacar, enviar ni acelerar, y sale aquí como incidencia.', 'Max rate the server accepts (training, producing, opening chests…). Anything faster does not count for attacking, sending or speeding up, and shows here as an incident.') + '</small></p><button data-guardar="1" class="tks-gu">💾 ' + L('Guardar', 'Save') + '</button>' +
        (function () { var h = (r.appcheck || {}).hoy || {}, y = (r.appcheck || {}).ayer || {}; return '<h3>🔐 App Check</h3><p><small>' + L('Jugadores que guardan con App Check (la app de verdad) / sin él: hoy ', 'Players saving with App Check (the real app) / without: today ') + '<b>' + (h.con || 0) + ' / ' + (h.sin || 0) + '</b> · ' + L('ayer ', 'yesterday ') + '<b>' + (y.con || 0) + ' / ' + (y.sin || 0) + '</b>. ' +
          L('Exígelo solo cuando casi todos lo tengan (las apps del móvil necesitan Play Integrity y App Attest dados de alta en Firebase).', 'Require it only when almost everyone has it (phone apps need Play Integrity and App Attest set up in Firebase).') + '</small></p>' +
          '<div class="tks-modo"><button data-ac="0" class="' + (a.exigirAppCheck ? '' : 'on') + '">' + L('No exigir', 'Do not require') + '</button><button data-ac="1" class="' + (a.exigirAppCheck ? 'on' : '') + '">🔐 ' + L('Exigir', 'Require') + '</button></div>'; })() +
        '<h3>' + L('Incidencias', 'Incidents') + ' (' + (r.lista || []).length + ')</h3>' +
        ((r.lista || []).map(function (x) { return '<div class="tks-inc' + (x.grave ? ' grave' : '') + (x.visto ? ' visto' : '') + '"><b>' + esc(TIPOS[x.tipo] || x.tipo) + '</b> · ' + esc(x.nombre || x.uid) + '<small>' + esc(new Date(x.t).toLocaleString()) + ' · ' + esc(x.uid) + '</small><div>' + esc(x.det) + '</div>' + (x.visto ? '' : '<button data-visto="' + esc(x.id) + '">✓ ' + L('Revisado', 'Reviewed') + '</button>') + '</div>'; }).join('') || '<p>' + L('Nada sospechoso todavía.', 'Nothing suspicious yet.') + '</p>') +
        '<p><small>' + L('No se expulsa a nadie automáticamente: revisa y decide tú.', 'Nobody is banned automatically: review and decide.') + '</small></p>' + '<button data-x="1" class="tks-cerrar">✕ ' + L('Cerrar', 'Close') + '</button>';
    }
    function cargar() { return llamar({ accion: 'dueno', que: 'ver' }).then(pintar, function (e) { cuerpo.innerHTML = '<p>⚠️ ' + esc(e.noPublicada ? L('El guardián aún no está publicado en el servidor.', 'The guardian is not published yet.') : e.message) + '</p>' + '<button data-x="1" class="tks-cerrar">✕ ' + L('Cerrar', 'Close') + '</button>'; }); }
    d.addEventListener('click', function (ev) {
      var t = ev.target; if (t === d || t.getAttribute('data-x')) { d.remove(); return; }
      var m = t.closest('[data-modo]'), g = t.closest('[data-guardar]'), vi = t.closest('[data-visto]'), acb = t.closest('[data-ac]');
      if (acb) { if (acb.getAttribute('data-ac') === '1' && !window.confirm(L('¿Exigir App Check? Quien no lo tenga (apps viejas, web sin reCAPTCHA) no podrá guardar.', 'Require App Check? Anyone without it (old apps, web without reCAPTCHA) cannot save.'))) return;
        llamar({ accion: 'dueno', que: 'ajustes', ajustes: { exigirAppCheck: acb.getAttribute('data-ac') === '1' } }).then(cargar); return; }
      if (m) { if (m.getAttribute('data-modo') === 'aplicar' && !window.confirm(L('¿Activar «Aplicar»? Los jugadores con una versión vieja de la app no podrán guardar hasta que actualicen.', 'Enable «Enforce»? Players on an old app version cannot save until they update.'))) return;
        llamar({ accion: 'dueno', que: 'ajustes', ajustes: { modo: m.getAttribute('data-modo') } }).then(cargar); }
      else if (g) llamar({ accion: 'dueno', que: 'ajustes', ajustes: (function () { var a = { topeGemasDia: +(document.getElementById('tks-tope') || {}).value || 600 }; d.querySelectorAll('[data-aj]').forEach(function (i) { a[i.getAttribute('data-aj')] = +i.value || 0; }); return a; })() }).then(cargar);
      else if (vi) { vi.disabled = true; llamar({ accion: 'dueno', que: 'visto', id: vi.getAttribute('data-visto') }).then(cargar); }
    });
    cargar();
  }
  window.TkSeguridad = { llamar: llamar, puesto: puesto, pedir: pedir, guardar: guardar, enviar: enviar, puntos: puntos, donar: donar, hora: hora, panel: panel, modo: function () { return modo; }, _reiniciar: function () { v = null; modo = null; tBien = 0; } };
})();
