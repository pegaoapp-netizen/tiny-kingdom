// v10.25 (combate, fase 1): EL SERVIDOR ES EL JUEZ DE LAS BATALLAS.
// Le pide a la Cloud Function «resolverAtaque» que decida un ataque que ya llegó. El teléfono no decide nada:
// después solo lee lo que el servidor guardó en ataques/{id}. Si el servidor no contesta, el reloj del servidor
// (resolverAtaquesPendientes, cada minuto) lo resuelve igual.
(function () {
  function pedir(id) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sin sesión'));
    var proyecto = (firebase.app().options || {}).projectId;
    return u.getIdToken().then(function (tok) {
      return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/resolverAtaque', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: { id: String(id) } }) });
    }).then(function (r) {
      if (r.status === 404) { marcarCaido(); throw new Error('El servidor aún no tiene el juez publicado'); }
      return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.result; });
    }, function (e) { marcarCaido(); throw e; }); /* sin respuesta (función sin publicar o sin internet) */
  }
  /* v10.28: si el juez del servidor no está, el juego usa el sistema anterior; se vuelve a probar a los 5 minutos */
  function marcarCaido() { window.TkJuez.caido = true; clearTimeout(marcarCaido.t); marcarCaido.t = setTimeout(function () { window.TkJuez.caido = false; }, 300000); }
  /* ranking de Liquidación con los puntos que suma SOLO el servidor; mientras no haya ninguno (antes de publicar el servidor), el de siempre */
  function rankingLiquidacion() {
    var viejo = function () { return Cuentas.rankingLiquidacion(); };
    try {
      return firebase.firestore().collection('liquidacion').orderBy('kp', 'desc').limit(100).get().then(function (q) {
        if (q.empty) return viejo();
        return q.docs.map(function (d) { var x = d.data(); return { uid: d.id, nombre: x.nombre || '?', alianza: x.alianza || null, kp: x.kp || 0, kpt: x.kpt || 0 }; });
      }).catch(viejo);
    } catch (e) { return viejo(); }
  }
  /* v10.26: deja puesta la formación de defensa y la habilidad del héroe defensor (solo si cambió) */
  var ultimaForm = '';
  function publicarFormacion(form, hab, habs) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser; if (!u) return;
    habs = (habs || []).slice(0, 3); var clave = form + '|' + (hab || '') + '|' + habs.join(','); if (clave === ultimaForm) return;
    firebase.firestore().collection('formaciones').doc(u.uid).set({ form: form, hab: hab || null, habs: habs, t: Date.now() }).then(function () { ultimaForm = clave; }).catch(function () {});
  }
  window.TkJuez = { pedir: pedir, rankingLiquidacion: rankingLiquidacion, publicarFormacion: publicarFormacion };
})();
