/* v14.15 (dueño: «prepáralo»): INVITAR AMIGOS. Menú › Invitar: tu enlace, tu código, tus amigos y los premios de cada uno.
   El enlace es brotherkingdom.com/?inv=CODIGO; index.html guarda el código en el teléfono (bk_inv) antes de ir a la página de bienvenida
   y aquí se manda al servidor cuando el amigo entra con su cuenta nueva. Quién cobra y cuándo lo decide el servidor
   (nube/functions/seguridad/invitar.js); los premios llegan por el Correo. Nunca gemas. */
(function () {
  'use strict';
  var WEB = 'https://brotherkingdom.com/', datos = null, pidiendo = false, probado = '', ultCas = 0;
  function B() { return window.__tkInv; }
  function L(a, b) { return B().L(a, b); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lee(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function pon(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function aparato() { var a = lee('bk_aparato'); if (!/^[a-z0-9]{12,40}$/.test(a)) { a = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 30); pon('bk_aparato', a); } return a; }
  function pedir(d) { if (!window.TkSeguridad || !TkSeguridad.llamar) return Promise.reject(new Error('sin nube')); d.accion = 'invitar'; d.ap = aparato(); return TkSeguridad.llamar(d); }
  function pruebas() { try { return window.TK_SRV && TK_SRV.actual() === 's0'; } catch (e) { return false; } }
  function enlace() { return WEB + '?inv=' + datos.cod; }
  function texto() { return L('🏰 ¡Únete a mi reino en Brother Kingdom! Es gratis y se juega desde el teléfono, sin descargar nada. Entra con mi enlace y los dos ganamos premio.', '🏰 Join my realm in Brother Kingdom! It is free and runs on your phone, nothing to download. Use my link and we both win a prize.'); }

  function css() { if (document.getElementById('tk-inv-css')) return; var s = document.createElement('style'); s.id = 'tk-inv-css';
    s.textContent = '.inv{display:flex;flex-direction:column;gap:12px;padding:2px 2px 14px;color:#3a2410}.inv p{margin:0}.inv .inv-caja{background:#fff6df;border:2px solid #c39a56;border-radius:12px;padding:12px;color:#3a2410}.inv h4{margin:0 0 6px;color:#6b2f0c!important;font-size:17px}' +
      '.inv .inv-cod{display:block;text-align:center;font:800 30px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:3px;color:#3a2410;margin:8px 0 12px;user-select:all;-webkit-user-select:all}.inv .inv-bts{display:flex;gap:8px;flex-wrap:wrap}.inv button{min-height:48px;border-radius:10px;font:800 16px system-ui,sans-serif;color:#fff!important;border:2px solid #23500f;background:#347a1d!important;flex:1 1 120px;padding:8px 10px}.inv button.seg{background:#5c3a18!important;border-color:#3a2410}.inv button:disabled{opacity:.6}' +
      '.inv small{color:#54381a!important;font-size:14px;line-height:1.4;display:block}.inv .inv-quien{font-weight:800;margin:10px 0 6px;color:#3a2410}.inv .inv-pr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.inv .inv-pr .tq-pr{width:auto!important;min-width:0!important;max-width:none!important;margin:0!important;background:#f3e0b4!important;border:1px solid #d3b06d!important;box-sizing:border-box}.inv .inv-pr .tq-pr small{font-size:12px!important;line-height:1.25;overflow-wrap:anywhere}.inv .inv-pr .tq-pr b{color:#3a2410!important}' +
      '.inv ul{list-style:none;margin:0;padding:0}.inv li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #e0c48c}.inv li:first-child{border-top:0}.inv li b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.inv li span{font-size:14px;text-align:right;flex:none;color:#54381a!important}.inv li span.ok{color:#23610c!important;font-weight:700}' +
      '.inv input{flex:1 1 120px;min-width:0;min-height:48px;box-sizing:border-box;border-radius:10px;border:2px solid #8a6430;background:#fff;color:#3a2410;font:800 18px ui-monospace,Menlo,monospace;letter-spacing:2px;text-align:center;text-transform:uppercase}';
    document.head.appendChild(s); }
  function estadoAmigo(x) {
    var sig = datos.metas.filter(function (m) { return x.h.indexOf(m.nv) < 0; })[0]; if (!sig) return ['ok', '✓ ' + L('Completo', 'Complete')];
    if (x.c >= sig.nv && datos.ahora - x.t < datos.espera) return ['', L('Premio en camino', 'Prize on its way')];
    return [x.h.length ? 'ok' : '', L('Castillo ', 'Castle ') + x.c + ' / ' + sig.nv];
  }
  function html() {
    if (!datos) return '<div class="inv"><p class="inv-caja">' + L('Cargando…', 'Loading…') + '</p></div>';
    var h = '<div class="inv">';
    if (pruebas()) h += '<p class="inv-caja">🧪 ' + L('Estás en el servidor de pruebas: este código solo sirve aquí. Para invitar jugadores, entra en tu reino de Génesis.', 'You are on the test server: this code only works here. To invite players, open your Genesis kingdom.') + '</p>';
    h += '<div class="inv-caja"><h4>' + L('Tu enlace', 'Your link') + '</h4><small>' + L('Mándalo a quien nunca haya jugado. Cuando suba su castillo, los dos ganan premio.', 'Send it to someone who has never played. When they level up their castle, you both win a prize.') + '</small><b class="inv-cod">' + esc(datos.cod) + '</b><div class="inv-bts"><button data-inv="mandar">' + L('Mandar a un amigo', 'Send to a friend') + '</button><button class="seg" data-inv="copiar">' + L('Copiar enlace', 'Copy link') + '</button></div></div>';
    if (datos.de) h += '<div class="inv-caja">🤝 ' + L('Te invitó ', 'You were invited by ') + '<b>' + esc(datos.de.n || L('un amigo', 'a friend')) + '</b>. ' + (datos.de.h.length < datos.metas.length ? L('Sube tu castillo y te llega tu premio al Correo.', 'Level up your castle and your prize arrives in your Mail.') : L('Ya recibiste todos tus premios.', 'You already got all your prizes.')) + '</div>';
    else if (datos.nueva) h += '<div class="inv-caja"><h4>' + L('¿Te invitó alguien?', 'Did someone invite you?') + '</h4><small>' + L('Escribe su código. Solo se puede en los primeros 3 días.', 'Type their code. Only possible during your first 3 days.') + '</small><div class="inv-bts" style="margin-top:8px"><input id="inv-cod" maxlength="9" autocomplete="off" autocapitalize="characters" aria-label="' + L('Código de tu amigo', 'Your friend’s code') + '"><button data-inv="usar">' + L('Usar código', 'Use code') + '</button></div></div>';
    h += '<div class="inv-caja"><h4>' + L('Tus amigos', 'Your friends') + ' · ' + datos.cobrados + ' / ' + datos.max + '</h4>' + (datos.lista.length ? '<ul>' + datos.lista.map(function (x) { var e = estadoAmigo(x); return '<li><b>' + esc(x.n || L('Jugador nuevo', 'New player')) + '</b><span class="' + e[0] + '">' + esc(e[1]) + '</span></li>'; }).join('') + '</ul>' : '<small>' + L('Todavía no ha entrado nadie con tu enlace.', 'Nobody has joined with your link yet.') + '</small>') + '</div>';
    datos.metas.forEach(function (m) { h += '<div class="inv-caja"><h4>🏰 ' + L('Cuando llegue al castillo ', 'When they reach castle ') + m.nv + '</h4><p class="inv-quien">' + L('Tú recibes', 'You get') + '</p><div class="inv-pr">' + B().premios({ objs: m.yo }) + '</div><p class="inv-quien">' + L('Tu amigo recibe', 'Your friend gets') + '</p><div class="inv-pr">' + B().premios({ objs: m.amigo }) + '</div></div>'; });
    return h + '<small>' + L('Cómo funciona: la cuenta tiene que ser nueva y entrar desde otro teléfono. Los premios llegan al Correo a partir de los 2 días, hasta ' + datos.max + ' amigos.', 'How it works: the account must be new and join from another phone. Prizes arrive in your Mail after 2 days, for up to ' + datos.max + ' friends.') + '</small></div>';
  }
  function pintar() { if (!B().abierto()) return; B().pintar(html()); }
  function compartirSimple() { B().compartir(WEB, L('🏰 ¡Juega conmigo a Brother Kingdom! Es gratis y se juega desde el teléfono, sin descargar nada.', '🏰 Play Brother Kingdom with me! It is free and runs on your phone, nothing to download.')); }
  function cargar() { if (pidiendo) return Promise.resolve(); pidiendo = true; return pedir({ que: 'estado' }).then(function (r) { pidiendo = false; if (r && r.cod) datos = r; if (r && r.dados) B().mirarCorreo(); return r; }, function (e) { pidiendo = false; throw e; }); }
  function abrir() {
    if (!B().cuenta()) { compartirSimple(); return; } /* sin cuenta: se comparte el juego, sin código */
    css(); B().abrir(L('Invitar amigos', 'Invite friends'), html());
    cargar().then(pintar).catch(function () { if (!datos && B().abierto()) { B().pintar('<div class="inv"><p class="inv-caja">' + L('No se pudo cargar tu código. Revisa tu internet y vuelve a abrir esta ventana.', 'Could not load your code. Check your internet and open this window again.') + '</p><div class="inv-bts"><button data-inv="simple">' + L('Mandar el enlace sin código', 'Send the link without a code') + '</button></div></div>'); } });
  }
  var MOTIVO = { 'no-existe': ['Ese código no existe. Míralo bien.', 'That code does not exist. Check it again.'], tuyo: ['Ese es tu propio código.', 'That is your own code.'], 'no-nueva': ['El código es solo para cuentas nuevas (los primeros 3 días).', 'Codes are only for new accounts (first 3 days).'],
    'ya-tienes': ['Ya usaste el código de otro amigo.', 'You already used another friend’s code.'], aparato: ['Desde este teléfono ya se usó una invitación.', 'An invitation was already used on this phone.'], lleno: ['Tu amigo ya no puede invitar a más gente.', 'Your friend cannot invite more people.'], equipo: ['Las cuentas del equipo no usan códigos.', 'Team accounts cannot use codes.'] };
  function usar(cod, callado) {
    return pedir({ que: 'usar', cod: cod }).then(function (r) { pon('bk_inv', '');
      if (r.ok) { B().aviso('🤝 ' + L('¡Listo! Te invitó ', 'Done! You were invited by ') + (r.deNom || L('tu amigo', 'your friend')) + L('. Sube tu castillo y ganan premio los dos.', '. Level up your castle and you both win a prize.')); B().sonar('moneda'); datos = null; pintar(); return cargar().then(pintar); }
      if (!callado) { var m = MOTIVO[r.codigo] || ['No se pudo usar el código.', 'Could not use the code.']; B().aviso(L(m[0], m[1])); B().sonar('error'); } });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-inv]'); if (!b) return; var a = b.getAttribute('data-inv'); B().sonar('click');
    if (a === 'simple') compartirSimple();
    else if (a === 'mandar') B().compartir(enlace(), texto());
    else if (a === 'copiar') B().copiar(enlace(), texto());
    else if (a === 'usar') { var i = document.getElementById('inv-cod'), c = String(i && i.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 7) { B().aviso(L('El código tiene 7 letras y números.', 'The code has 7 letters and numbers.')); B().sonar('error'); return; }
      b.disabled = true; usar(c).catch(function () { B().aviso(L('No se pudo. Revisa tu internet e inténtalo otra vez.', 'It failed. Check your internet and try again.')); }).then(function () { b.disabled = false; }); }
  });
  /* solo: manda el código que trajo el enlace, y al llegar a una meta avisa al servidor para que salga el premio */
  setInterval(function () {
    var b = B(); if (!b || !b.cuenta() || !b.listo()) return;
    var cod = lee('bk_inv'), u = b.uid();
    if (/^[A-Z0-9]{7}$/.test(cod) && probado !== u + cod) { probado = u + cod; setTimeout(function () { if (probado === u + cod && lee('bk_inv')) probado = ''; }, 90000); usar(cod, true).catch(function () {}); return; } /* sin internet: otra vez en 90 s */
    var c = b.castillo(), k = u + ':' + c; if (c < 6 || ultCas === k) return; ultCas = k; setTimeout(function () { cargar().then(pintar).catch(function () {}); }, 12000); /* deja que se guarde la partida */
  }, 5000);
  window.TkInvitar = { abrir: abrir, _datos: function (d) { datos = d; } };
})();
