// v11.88 (dueño: «que no se repitan los nombres, eso está prohibido; que pongan un asterisco, algo, pero que no sea el mismo nombre»):
// NOMBRES ÚNICOS. Cada nombre queda apartado en «nombres/{clave}» con el ID de su dueño. La clave no mira mayúsculas, acentos ni espacios
// (janier = Janier = JANIER = Jänier). Con un símbolo o un número ya es otro nombre (Janier* o Janier2 sí se pueden).
// - Al cambiar el nombre: si otro jugador ya lo tiene, no se cambia y se avisa.
// - Al crear la cuenta: si el nombre ya lo usa otro (porque se lo puso al cambiar el nombre), se le pone un * al final.
// - Al entrar: tu nombre de ahora se aparta para ti si está libre (así se llena la lista con los jugadores que ya existían).
(function () {
  if (!window.Cuentas || !window.firebase || !firebase.firestore) return;
  function clave(n) {
    var t = String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
    return encodeURIComponent(t).slice(0, 120) || '_';
  }
  function db() { return firebase.firestore(); }
  function yo() { var u = Cuentas.usuario(); return u ? u.uid : ''; }
  /* Variantes de mayúsculas para buscar en «aldeas» a los jugadores de antes que aún no apartaron su nombre */
  function variantes(n) {
    var t = String(n || '').trim(), m = t.toLowerCase(), l = [t, m, t.toUpperCase(), m.charAt(0).toUpperCase() + m.slice(1),
      m.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); })];
    return l.filter(function (x, i) { return x && l.indexOf(x) === i; }).slice(0, 10);
  }
  /* ¿Lo puede usar este jugador? true = libre o ya es suyo */
  function libre(n) {
    var mio = yo(), k = clave(n);
    var p1 = db().collection('nombres').doc(k).get().then(function (d) { return !d.exists || d.data().uid === mio; }).catch(function () { return true; });
    var p2 = db().collection('aldeas').where('nombre', 'in', variantes(n)).limit(10).get().then(function (q) {
      return !q.docs.some(function (d) { return d.id !== mio && clave(d.data().nombre) === k; });
    }).catch(function () { return true; });
    return Promise.all([p1, p2]).then(function (r) { return r[0] && r[1]; });
  }
  /* Apartar el nombre para mí (y soltar el que tenía antes) */
  function apartar(n, anterior) {
    var mio = yo(); if (!mio) return Promise.resolve(false);
    var k = clave(n), ref = db().collection('nombres').doc(k);
    return ref.get().then(function (d) {
      if (d.exists) return d.data().uid === mio;
      return ref.set({ uid: mio, nombre: String(n).slice(0, 30), fecha: Date.now() }).then(function () { return true; });
    }).then(function (ok) {
      if (ok && anterior && clave(anterior) !== k) {
        var r2 = db().collection('nombres').doc(clave(anterior));
        r2.get().then(function (d) { if (d.exists && d.data().uid === mio) r2.delete().catch(function () {}); }).catch(function () {});
      }
      return ok;
    }).catch(function () { return false; });
  }
  /* Cambiar el nombre: primero se mira que nadie más lo tenga */
  var cambiarOrig = Cuentas.cambiarNombre;
  Cuentas.cambiarNombre = function (n) {
    var antes = Cuentas.nombrePublico();
    return libre(n).then(function (ok) {
      if (!ok) { var e = new Error('nombre usado'); e.code = 'tk/nombre-usado'; throw e; }
      return cambiarOrig.call(Cuentas, n).then(function (r) { apartar(n, antes); return r; });
    });
  };
  /* Crear la cuenta: si el nombre ya lo usa otro, se le pone * (o *2, *3...) */
  var crearOrig = Cuentas.crear;
  Cuentas.crear = function (texto, c) {
    return crearOrig.apply(Cuentas, arguments).then(function (r) {
      var base = String(texto || '').trim(); if (!base || base.indexOf('@') >= 0) return r;
      function probar(i) {
        var n = i === 0 ? base : base.slice(0, 18) + '*' + (i > 1 ? i : '');
        return libre(n).then(function (ok) {
          if (!ok && i < 9) return probar(i + 1);
          if (i === 0) { apartar(n); return r; }
          return cambiarOrig.call(Cuentas, n).then(function () { apartar(n); window.TkNombres.cambiado = n; return r; });
        });
      }
      return probar(0).catch(function () { return r; });
    });
  };
  /* Al entrar: apartar mi nombre si está libre (una vez por visita) */
  var hecho = '';
  setInterval(function () {
    var mio = yo(); if (!mio || hecho === mio) return; hecho = mio;
    var n = Cuentas.nombrePublico(); if (!n || n === '?') return;
    libre(n).then(function (ok) { if (ok) apartar(n); });
  }, 15000);
  window.TkNombres = { clave: clave, libre: libre, apartar: apartar };
})();
