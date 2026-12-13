/* Brother Kingdom · RECORDAR (v14.20)
 * Dueño: «no se me queda grabado el user cuando entro ni tampoco cuando quito el sonido y selecciono la calidad».
 * 1) El usuario con el que entraste sale ya escrito en la pantalla de entrar (la contraseña NUNCA se guarda aquí: eso lo hace el teléfono).
 * 2) Sonido, música y volúmenes van también en tu partida (estado.ajustes), una para teléfono y otra para computadora, igual que la calidad
 *    (estado.grafico, js/tk-premium.js): si el teléfono borra lo guardado o entras desde otra aplicación, vuelven al entrar con tu cuenta. Gana lo último que tocaste.
 * 3) Si la memoria del navegador está llena, borra copias que se vuelven a bajar solas para que tus ajustes quepan.
 */
(function () {
  'use strict';
  var USUARIO = 'bk_usuario', AJ = 'bk_ajustes', DOM = '@jugador.tinykingdom.app';
  var CLASE = /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'm' : 'c';
  function lee(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function hacerSitio() { try { Object.keys(localStorage).forEach(function (k) { if (/(^|:)tk_alc_/.test(k)) Storage.prototype.removeItem.call(localStorage, k.replace(/^srv:[^:]+:/, '')); }); } catch (e) {} }
  function pon(k, v) { try { localStorage.setItem(k, v); } catch (e) { hacerSitio(); try { localStorage.setItem(k, v); } catch (e2) {} } }
  function X() { return window.__tkExtras; }
  function firma(a) { return [a.s ? 1 : 0, a.m ? 1 : 0, a.vm, a.ve].join('|'); }
  var DE_FABRICA = '1|1|medio|alto', reg = null;
  try { reg = JSON.parse(lee(AJ) || 'null'); } catch (e) {}
  function mirar() {
    var x = X(); if (!x || !x.sonidos) return;
    var a = x.sonidos(), f = firma(a);
    if (!reg || typeof reg.f !== 'string') { reg = { f: f, t: f === DE_FABRICA ? 0 : 1 }; pon(AJ, JSON.stringify(reg)); }
    else if (reg.f !== f) { reg = { f: f, t: Date.now() }; pon(AJ, JSON.stringify(reg)); }
    var C = window.Cuentas, R = window.__tkRet;
    if (!C || !C.usuario || !C.usuario()) return;
    var c = String(C.correo() || '').replace(DOM, ''); if (c && lee(USUARIO) !== c) pon(USUARIO, c);
    if (!R || !R.listo || !R.listo()) return;
    var e = R.estado(), q = e.ajustes && e.ajustes[CLASE], tq = q && typeof q.vm === 'string' ? +q.t || 0 : 0;
    if (tq > reg.t) { x.ponerSonidos(q); reg = { f: firma(x.sonidos()), t: tq }; pon(AJ, JSON.stringify(reg)); }
    else if (reg.t > tq) { if (!e.ajustes || typeof e.ajustes !== 'object') e.ajustes = {}; e.ajustes[CLASE] = { s: a.s ? 1 : 0, m: a.m ? 1 : 0, vm: a.vm, ve: a.ve, t: reg.t }; R.guardar(); }
  }
  function seguro() { try { mirar(); } catch (e) {} }
  setInterval(seguro, 2000);
  document.addEventListener('click', function () { setTimeout(seguro, 60); }, true); /* se guarda al momento, aunque cierres enseguida */
  window.TkRecordar = {
    usuario: function () { return lee(USUARIO); },
    olvidar: function () { try { localStorage.removeItem(USUARIO); } catch (e) {} },
    mirar: seguro
  };
})();
