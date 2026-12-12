/* v14.13 (dueño y Felix: «cobré el premio del día y por la tarde lo cobré de nuevo»): UN SOLO APARATO MANDA.
   Si el juego queda abierto en otro teléfono, pestaña o computadora, esa copia vieja guardaba su partida encima de la nueva y los
   premios ya cobrados volvían a salir. Ahora, cuando el servidor dice «otro guardó antes» (conflicto), se mira en la nube quién fue:
   - fui yo mismo (la respuesta se perdió) o un aparato que nadie toca: se guarda encima, como siempre;
   - alguien JUGÓ en otro aparato después de mi último guardado: esta copia es la vieja. No guarda más y carga la partida buena.
   Cada partida guardada lleva sesG (qué apertura del juego la guardó) y sesT (cuándo se tocó esa pantalla por última vez). Lo usa tk-seguridad.js. */
(function () {
  'use strict';
  var SES = Math.random().toString(36).slice(2, 10) + Date.now().toString(36), toque = 0, pausado = false, visible = Date.now(), mirando = null;
  function L(a, b) { try { return window.__tkSeg && __tkSeg.L ? __tkSeg.L(a, b) : a; } catch (e) { return a; } }
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { toque = Date.now(); }, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible') return; visible = Date.now(); if (pausado) recargar(); });

  /* ¿la partida de la nube es de otro aparato en el que se jugó después de «desde» (mi último guardado bueno)? */
  function esDeOtro(p, desde) { return !!(p && p.sesG && p.sesG !== SES && +p.sesT > desde); }
  function mirar(desde) {
    if (mirando) return mirando;
    mirando = Promise.resolve().then(function () {
      var u = firebase.auth().currentUser; if (!u) return false;
      return firebase.firestore().collection('jugadores').doc(u.uid).get({ source: 'server' }).then(function (d) { return d.exists && esDeOtro(JSON.parse(d.data().partida), desde); });
    }).then(function (r) { mirando = null; return !!r; }, function () { mirando = null; return false; }); /* sin internet: como antes */
    return mirando;
  }
  function recargar() { if (!window.__tkSeg || !__tkSeg.otroAparato) return; var b = document.querySelector('#tk-aparato button'); if (b) { b.disabled = true; b.textContent = '⏳'; }
    __tkSeg.otroAparato().catch(function () { if (b) { b.disabled = false; b.textContent = L('Reintentar', 'Try again'); } }); }
  function pausar() {
    if (pausado) return; pausado = true; if (window.__tkSeg && __tkSeg.pausar) __tkSeg.pausar();
    var d = document.createElement('div'); d.id = 'tk-aparato';
    d.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:20px';
    d.innerHTML = '<div style="max-width:340px;background:#f3e6c8;color:#3a2410;border:3px solid #6b4a22;border-radius:14px;padding:18px;text-align:center;font:600 16px/1.4 system-ui,sans-serif"><b style="display:block;font-size:19px;margin-bottom:6px">📱 ' + L('Jugaste en otro aparato', 'You played on another device') + '</b>' +
      L('Aquí estaba una partida más vieja. Cargamos la buena para que no pierdas nada.', 'This screen had an older game. We load the right one so you lose nothing.') +
      '<button type="button" style="display:block;width:100%;min-height:48px;margin-top:14px;border-radius:10px;border:2px solid #2c5a1a;background:#3f8a26;color:#fff;font:inherit;font-weight:800">' + L('Seguir aquí', 'Continue here') + '</button></div>';
    d.querySelector('button').addEventListener('click', recargar); document.body.appendChild(d);
    if (document.visibilityState === 'visible' && Date.now() - visible < 20000) setTimeout(recargar, 1200); /* acabas de volver: se carga sola */
  }
  window.TkAparatos = { sesion: SES, toque: function () { return toque; }, esDeOtro: esDeOtro, mirar: mirar, pausar: pausar, pausado: function () { return pausado; } };
})();
