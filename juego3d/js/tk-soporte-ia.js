/* Brother Kingdom · Mensajes a Soporte (v15.20: SIN IA)
 * Dueño: «mantén 13+, apaga Gemini». Antes una IA contestaba aquí; ahora el mensaje va al equipo y el jugador ve la ayuda
 * automática de siempre (textos fijos de juego.js). El servidor solo mira si falta por entregar una compra.
 */
(function () {
  'use strict';
  function servidor(datos, ms) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sin sesión'));
    var proyecto = (firebase.app().options || {}).projectId;
    return conTiempo(u.getIdToken().then(function (tok) {
      return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/soporteIA', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: datos }) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && (j.error.status + ': ' + j.error.message)) || ('HTTP ' + r.status)); return j.result; }); }), ms);
  }
  function conTiempo(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('tiempo')); }, ms); })]); }
  // devuelve { necesitaPremio, motivoPremio } (nota de compras para el equipo) o null. Solo pregunta al servidor si se habla de una compra.
  var RE_COMPRA = /compr|pag[oóué]|cobr|gema|pack|paquete|dinero|tarjeta|purchas|paid|pay|bought|money|refund|reembols/i;
  function preguntar(texto, tipo) {
    if (!RE_COMPRA.test(String(texto || '') + ' ' + String(tipo || ''))) return Promise.resolve(null);
    return servidor({ modo: 'soporte', texto: String(texto || '').slice(0, 600), tipo: tipo || 'otro' }, 12000).then(function (d) {
      return d && d.necesitaPremio ? { respuesta: '', necesitaPremio: true, motivoPremio: String(d.motivoPremio || '').slice(0, 400) } : null;
    }).catch(function (e) { console.warn('Soporte (compras):', e && e.message); return null; });
  }
  window.TKSoporteIA = { preguntar: preguntar };
})();
