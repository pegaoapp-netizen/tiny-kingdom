/* Brother Kingdom · AVISOS AL TELÉFONO (v14.95), solo dentro de la app (no en la web).
 *  - «Obra terminada» y «Tropas listas»: los programa el propio teléfono al salir del juego y se borran al volver (LocalNotifications).
 *  - «Te atacan»: lo manda el servidor (nube/functions/social/avisos.js). Solo sale si la app se compiló con PushNotifications
 *    (Android con app/google-services.json; ver codemagic.yaml). Sin ese módulo, el interruptor no se enseña.
 * Interruptor del servidor: TK_SRV.activo('avisos'). Lo que elige el jugador se guarda en el teléfono (el permiso también es del teléfono). */
(function () {
  'use strict';
  var CL = 'bk_avisos', IDS = [9101, 9102, 9103, 9104, 9105, 9106, 9107, 9108, 9109];
  function B() { return window.__tkAyu; }
  function L(a, b) { return B() ? B().L(a, b) : a; }
  function nativa() { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { return false; } }
  function mod(n) { try { return nativa() && Capacitor.isPluginAvailable(n) ? (Capacitor.Plugins && Capacitor.Plugins[n]) || (Capacitor.registerPlugin && Capacitor.registerPlugin(n)) : null; } catch (e) { return null; } }
  function LN() { return mod('LocalNotifications'); }
  function PN() { return nativa() && Capacitor.getPlatform() === 'android' ? mod('PushNotifications') : null; }
  function activo() { try { return !!(window.TK_SRV && TK_SRV.activo('avisos')); } catch (e) { return false; } }
  function pref() { try { return JSON.parse(localStorage.getItem(CL) || '{}') || {}; } catch (e) { return {}; } }
  function pon(p) { try { localStorage.setItem(CL, JSON.stringify(p)); } catch (e) {} }

  function lista() { /* lo que va a terminar: cada obra o investigación, y un solo aviso cuando acaba todo el entrenamiento */
    var p = pref(), l = [], ent = 0, ahora = Date.now();
    B().cosas().forEach(function (c) {
      var f = B().falta(c.que); if (!(f > 60) || !isFinite(f)) return;
      if (c.que.indexOf('entreno') === 0) { ent = Math.max(ent, f); return; }
      if (p.obra) l.push({ f: f, t: c.que === 'invest' ? '📚 ' + L('Investigación terminada', 'Research finished') : '🔨 ' + L('Obra terminada', 'Build finished'), b: c.que === 'invest' ? L('Tu Academia ya puede investigar otra cosa.', 'Your Academy can research something else now.') : c.nom });
    });
    if (p.tropas && ent) l.push({ f: ent, t: '⚔️ ' + L('Tropas listas', 'Troops ready'), b: L('Tu entrenamiento ha terminado.', 'Your training is done.') });
    return l.sort(function (a, b) { return a.f - b.f; }).slice(0, IDS.length).map(function (x, i) { return { id: IDS[i], title: x.t, body: x.b, channelId: 'reino', schedule: { at: new Date(ahora + x.f * 1000), allowWhileIdle: true } }; });
  }
  function borrar() { var n = LN(); return n ? n.cancel({ notifications: IDS.map(function (i) { return { id: i }; }) }).catch(function () {}) : Promise.resolve(); }
  function programar() { var n = LN(), p = pref(); if (!n || !activo() || !(p.obra || p.tropas) || !B() || !B().listo()) return; var l = lista(); borrar().then(function () { if (l.length && document.hidden) n.schedule({ notifications: l }).catch(function () {}); }); }
  document.addEventListener('visibilitychange', function () { if (!LN()) return; if (document.hidden) programar(); else borrar(); });

  /* «te atacan» */
  var tel = '', oyendo = false;
  function llamar(d) { d.accion = 'aviso'; return TkSeguridad.llamar(d); }
  function registrar() { var n = PN(); if (!n) return; if (!oyendo) { oyendo = true;
      n.addListener('registration', function (r) { tel = r.value; if (pref().ataque) llamar({ que: 'alta', tel: tel, en: L('es', 'en') === 'en' }).catch(function () {}); });
      n.addListener('registrationError', function () {}); }
    n.createChannel({ id: 'ataques', name: L('Te atacan', 'Attacks'), importance: 5, visibility: 1 }).catch(function () {}).then(function () { n.register(); }); }
  /* al mandar un ataque, se le pide al servidor que avise al otro (no cambia el ataque; si falla, no pasa nada) */
  function engancharAtaque() {
    if (!window.Cuentas || !Cuentas.atacar || Cuentas.atacar.__av) return;
    var antes = Cuentas.atacar;
    Cuentas.atacar = function () { var r = antes.apply(this, arguments); if (activo() && r && r.then) r.then(function (ref) { if (ref && ref.id) llamar({ que: 'ataque', id: ref.id }).catch(function () {}); }, function () {}); return r; };
    Cuentas.atacar.__av = 1;
  }
  engancharAtaque();

  function html(sec, fila, sw) {
    if (!activo()) return '';
    if (!LN()) return sec('🔔', L('Avisos', 'Notifications'), fila(L('Avisos al teléfono', 'Phone notifications'), nativa() ? L('Actualiza la app para recibirlos.', 'Update the app to receive them.') : L('Funcionan en la app de Android y iPhone, no en la web.', 'They work in the Android and iPhone app, not on the web.'), ''));
    var p = pref();
    return sec('🔔', L('Avisos', 'Notifications'),
      (PN() ? fila(L('Te atacan', 'You are attacked'), L('Aunque tengas el juego cerrado.', 'Even with the game closed.'), sw('av-ataque', !!p.ataque)) : '') +
      fila(L('Obra terminada', 'Build finished'), L('Edificios, castillo, muralla e investigación.', 'Buildings, castle, wall and research.'), sw('av-obra', !!p.obra)) +
      fila(L('Tropas listas', 'Troops ready'), L('Cuando termina el entrenamiento.', 'When training ends.'), sw('av-tropas', !!p.tropas)));
  }
  function pinta(b, on) { b.classList.toggle('aj-on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); var s = b.querySelector('span'); if (s) s.textContent = on ? 'ON' : 'OFF'; }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-accion^="av-"]'); if (!b) return; ev.stopPropagation(); ev.preventDefault();
    var k = b.getAttribute('data-accion').slice(3), p = pref(); if (['obra', 'tropas', 'ataque'].indexOf(k) < 0) return; B().sonar('click');
    if (p[k]) { p[k] = 0; pon(p); pinta(b, false); if (k === 'ataque' && tel) llamar({ que: 'baja', tel: tel }).catch(function () {}); return; }
    var n = k === 'ataque' ? PN() : LN(); if (!n) return;
    n.requestPermissions().then(function (r) {
      if ((r.display || r.receive) !== 'granted') { B().consejo(L('Tu teléfono tiene los avisos apagados para el juego. Actívalos en los ajustes del teléfono.', 'Notifications for the game are off on your phone. Turn them on in your phone settings.')); return; }
      p = pref(); p[k] = 1; pon(p); pinta(b, true);
      if (k === 'ataque') registrar(); else if (Capacitor.getPlatform() === 'android') LN().createChannel({ id: 'reino', name: L('Tu reino', 'Your kingdom'), importance: 4 }).catch(function () {});
    }).catch(function () { B().consejo(L('No se pudieron activar los avisos.', 'Could not turn on notifications.')); });
  }, true);
  var esp = setInterval(function () { if (!(window.__tkInv && __tkInv.cuenta() && __tkInv.listo())) return; clearInterval(esp); borrar(); if (activo() && pref().ataque) registrar(); }, 3000);
  window.TkAvisos = { html: html, _lista: lista };
})();
