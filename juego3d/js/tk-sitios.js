/* Brother Kingdom · SITIOS: un castillo (o villa) por casilla (v10.36).
 * Error del dueño: dos reinos en la misma casilla (143, 89). Causas: la casilla inicial sale de un número de la cuenta (dos cuentas
 * pueden dar la misma), al mudarse solo se miraban los 300 reinos cargados, y dos jugadores podían elegir la misma casilla a la vez.
 * Ahora cada casilla con castillo o villa tiene su reserva en la nube: sitios/{x_y} = { uid, tipo, t }.
 * Las reglas solo dejan CREARLA si no existe (nadie puede quitarte la tuya) y borrarla a su dueño. Quien llega segundo no la consigue.
 * reservar() → true si la casilla es (o pasa a ser) tuya; false si es de otro; error si no hay conexión. */
(function () {
  function db() { return window.firebase && firebase.apps && firebase.apps.length ? firebase.firestore() : null; }
  function uid() { try { var u = firebase.auth().currentUser; return u ? u.uid : null; } catch (e) { return null; } }
  function id(x, y) { return Math.floor(x) + '_' + Math.floor(y); }
  function dueno(x, y) { var d = db(); if (!d) return Promise.reject(new Error('sin nube')); return d.collection('sitios').doc(id(x, y)).get().then(function (s) { return s.exists ? s.data().uid : null; }); }
  function reservar(x, y, tipo) {
    var d = db(), yo = uid(); if (!d || !yo) return Promise.reject(new Error('sin cuenta'));
    var ref = d.collection('sitios').doc(id(x, y));
    return d.runTransaction(function (t) {
      return t.get(ref).then(function (s) { if (s.exists) return s.data().uid === yo; t.set(ref, { uid: yo, tipo: tipo === 'villa' ? 'villa' : 'castillo', t: Date.now() }); return true; });
    }).catch(function (e) { /* si otro la creó justo a la vez, las reglas rechazan la nuestra: se mira de quién quedó */ return dueno(x, y).then(function (u) { if (u == null) throw e; return u === yo; }); });
  }
  function soltar(x, y) { var d = db(), yo = uid(); if (!d || !yo) return Promise.resolve(); var ref = d.collection('sitios').doc(id(x, y));
    return ref.get().then(function (s) { if (s.exists && s.data().uid === yo) return ref.delete(); }).catch(function () {}); }
  window.TkSitios = { reservar: reservar, soltar: soltar, dueno: dueno, id: id };
})();
