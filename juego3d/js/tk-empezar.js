/* v14.16 (dueño: «sí, empieza»): LA ENTRADA DE UN JUGADOR NUEVO.
   En un teléfono donde nunca entró nadie con cuenta, la primera pantalla ya no es «Iniciar sesión»: es «Empezar ahora» (juega al momento, sin cuenta),
   «Crear cuenta» y «Ya tengo cuenta». Donde ya se usó una cuenta sale la pantalla de entrar de siempre.
   Sin cuenta el castillo llega al nivel 3: para el 4 se pide crear la cuenta gratis. Es a propósito: el servidor acepta enteros los reinos de hasta
   castillo 3 al crear la cuenta; uno más grande lo vería como una trampa y lo devolvería al nivel 1 (nube/functions/seguridad/obras.js). */
(function () {
  'use strict';
  var TOPE = 3, PLAZO = 'tk_emp_aviso';
  function B() { return window.__tkEmp; }
  function L(a, b) { return B().L(a, b); }
  function lee(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  /* ¿aquí ya entró alguien con cuenta? (hay una partida guardada con su uid, de cualquier servidor) */
  function huboCuenta() { try { for (var i = 0; i < localStorage.length; i++) if (/(^|:)tinykingdom_v1_[A-Za-z0-9]{10,}/.test(localStorage.key(i) || '')) return true; } catch (e) {} return false; }
  function invitacion() { return /^[A-Z0-9]{7}$/.test(lee('bk_inv')); }
  function css() { if (document.getElementById('tk-emp-css')) return; var s = document.createElement('style'); s.id = 'tk-emp-css';
    s.textContent = 'html body #pantalla.bk-nuevo #bk-srv-login{display:none!important}html body #pantalla.bk-nuevo #pantalla-logo{display:none!important}html body #pantalla.bk-nuevo #pantalla-titulo{font-size:24px!important}html body #pantalla.bk-nuevo #pantalla-botones{border-top:0!important;margin-top:6px!important;padding-top:6px!important;gap:12px!important}' +
      'html body #pantalla.bk-nuevo #pantalla-botones .comprar.bk-prin{height:62px!important;font-size:22px!important}html body #pantalla.bk-nuevo .tarjeta{margin-top:calc(min(177.8vw,100vh)*.44)!important}' +
      'html body #pantalla.bk-login #pantalla-form p.emp-txt{margin:0 0 10px;font:500 16px/1.45 system-ui,sans-serif;color:#efe6cf!important;text-align:center}html body #pantalla.bk-login #pantalla-form p.emp-inv{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#1f4a12;border:1px solid #7fc25e;color:#fff!important;font:600 15px/1.4 system-ui,sans-serif;text-align:center}' +
      '.emp-hist{margin-top:16px}@media (min-aspect-ratio:3/4){html body #pantalla.bk-nuevo .tarjeta{margin-top:calc(100vh*.42)!important}}';
    document.head.appendChild(s); }
  function cartaInv() { return invitacion() ? '<p class="emp-inv">🤝 ' + L('Un amigo te invitó. Crea tu cuenta y los dos ganan premio cuando tu castillo crezca.', 'A friend invited you. Create your account and you both win a prize as your castle grows.') + '</p>' : ''; }
  /* guardar el reino en una cuenta: la ventana del castillo 4 y el aviso suave al llegar al castillo 2 */
  function pedirCuenta(titulo, texto) { B().preguntar('🏰 ' + titulo, texto + (invitacion() ? ' ' + L('Además, cuenta para el premio de tu amigo y el tuyo.', 'It also counts for your friend’s prize and yours.') : ''), L('Crear cuenta gratis', 'Create free account'), function () { B().crear(); }); }
  window.TkEmpezar = {
    huboCuenta: huboCuenta, css: css, cartaInv: cartaInv,
    formulario: function () { css(); return cartaInv() + '<p class="emp-txt">' + (B().hayReino() ? L('Tu reino te está esperando en este teléfono.', 'Your kingdom is waiting on this phone.') : L('Entra ya, sin cuenta ni correo. Podrás guardar tu reino cuando quieras.', 'Jump right in, no account or email. You can save your kingdom whenever you want.')) + '</p>'; },
    /* true = no se puede subir todavía */
    frena: function (nivel) { if (nivel <= TOPE || !B().sinCuenta()) return false;
      pedirCuenta(L('Guarda tu reino para seguir', 'Save your kingdom to continue'), L('Para subir el castillo al nivel ' + nivel + ' crea tu cuenta gratis. Conservas todo lo que construiste y ya no lo pierdes si cambias de teléfono.', 'To upgrade the castle to level ' + nivel + ' create your free account. You keep everything you built and will not lose it if you change phones.')); return true; }
  };
  setInterval(function () { var b = B(); if (!b || !b.tranquilo() || !b.sinCuenta() || b.castillo() < 2 || lee(PLAZO)) return; try { localStorage.setItem(PLAZO, '1'); } catch (e) {}
    pedirCuenta(L('¡Tu reino ya crece!', 'Your kingdom is growing!'), L('Ahora solo está en este teléfono. Crea tu cuenta gratis y no lo pierdes nunca.', 'Right now it only lives on this phone. Create your free account and never lose it.')); }, 4000);
})();
