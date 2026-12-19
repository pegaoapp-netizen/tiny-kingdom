/* Brother Kingdom · CABALLEROS EN EL SERVIDOR (v11.06). El teléfono manda su Salón (caballeros, piezas y quién defiende) a la función
 * caballerosV2, que guarda solo lo posible, y avisa de qué caballeros van en cada marcha. El juez calcula sus bonos con ese registro. */
(function () {
  'use strict';
  var defTxt = null, ultimoTxt = '', ultimoT = 0, enviando = null, caido = 0;
  function B() { return window.__tkCab; }
  function llamar(d, vivo) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser; if (!u) return Promise.reject(new Error('sin sesión'));
    var proyecto = (firebase.app().options || {}).projectId;
    return u.getIdToken().then(function (tok) { return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/caballerosV2', { method: 'POST', keepalive: !!vivo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: d }) }); })
      .then(function (r) { if (r.status === 404) { caido = Date.now(); throw new Error('sin función'); } return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || 'HTTP ' + r.status); return j.result; }); });
  }
  /* manda el Salón si cambió (o cada 10 min); devuelve una promesa que acaba cuando está guardado */
  function sync(forzar) {
    var b = B(); if (!b || !b.listo() || (caido && Date.now() - caido < 600000)) return Promise.resolve(false);
    var d = b.datos(), txt = JSON.stringify(d); if (!forzar && txt === ultimoTxt && Date.now() - ultimoT < 600000) return Promise.resolve(true);
    if (enviando) return enviando;
    enviando = llamar(Object.assign({ accion: 'sync' }, d)).then(function (r) { enviando = null; if (r && r.espera) return false; ultimoTxt = txt; ultimoT = Date.now(); defTxt = JSON.stringify(d.def); return true; }, function () { enviando = null; return false; });
    return enviando;
  }
  setInterval(function () { sync(false); }, 20000);
  /* v14.68: si cambias quién defiende (Comandante o héroe defensor), el servidor lo sabe enseguida: antes tardaba hasta 20 s y, si cerrabas el juego, no llegaba.
     keepalive: el envío termina aunque salgas del juego. */
  function defensa() {
    var b = B(); if (defTxt === null || enviando || !b || !b.def || !b.listo() || (caido && Date.now() - caido < 600000)) return;
    var d = b.def(), txt = JSON.stringify(d); if (txt === defTxt) return; var antes = defTxt; defTxt = txt;
    enviando = llamar({ accion: 'defensa', def: d }, true).then(function (r) { enviando = null; if (r && r.falta) { defTxt = antes; return sync(true); } return true; }, function () { enviando = null; defTxt = antes; return false; });
  }
  setInterval(defensa, 1500);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') defensa(); }); window.addEventListener('pagehide', defensa);
  function alMarchar(id, um) {
    var b = B(); if (!b || !um) return; var l = um.heroe && b.esCab(um.heroe) ? um.heroe : null; if (!l) return;
    var x = (um.extra || []).filter(function (q) { return q && q !== l && b.esCab(q); }).slice(0, 2);
    var marcha = function () { return llamar({ accion: 'marcha', ataque: id, l: l, x: x }); };
    sync(false).then(marcha).catch(function () { setTimeout(function () { sync(true).then(marcha).catch(function () {}); }, 16000); });
  }
  function alCancelar(id) { llamar({ accion: 'liberar', ataque: id }).catch(function () {}); }
  window.TkCab2 = { sync: sync, alMarchar: alMarchar, alCancelar: alCancelar };
})();
