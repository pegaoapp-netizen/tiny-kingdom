// v12.21 (dueño, vídeo del Canciller): alianza «solo con permiso» (Modo reclutamiento Off).
// El jugador pide entrar (su línea en «solicitudes») y el Canciller o el Vicecanciller acepta o rechaza («aceptados»).
// Las reglas de la nube (nube/firestore.rules) solo dejan entrar a una alianza cerrada a quien está en «aceptados».
(function () {
  function db() { return firebase.firestore(); }
  function yo() { var u = window.Cuentas && Cuentas.usuario && Cuentas.usuario(); return u && u.uid; }
  window.TkAlRecl = {
    pedir: function (tag, poder) {
      var u = yo(); if (!u) return Promise.reject(new Error('sin usuario'));
      var d = {}; d['solicitudes.' + u] = { n: String(Cuentas.nombrePublico() || '?').slice(0, 30), p: Math.max(0, Math.floor(poder || 0)), t: Date.now() };
      return db().collection('alianzas').doc(tag).update(d);
    },
    quitar: function (tag) {
      var u = yo(); if (!u) return Promise.resolve();
      var d = {}; d['solicitudes.' + u] = firebase.firestore.FieldValue.delete();
      return db().collection('alianzas').doc(tag).update(d).catch(function () {});
    },
    responder: function (tag, uid, aceptar, estabaExpulsado) {
      var FV = firebase.firestore.FieldValue, d = {}; d['solicitudes.' + uid] = FV.delete();
      if (aceptar) { d['aceptados.' + uid] = Date.now(); if (estabaExpulsado) d['expulsados.' + uid] = FV.delete(); }
      return db().collection('alianzas').doc(tag).update(d);
    }
  };
})();
