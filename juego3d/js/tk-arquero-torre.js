/* v14.87 · ARQUERO DE TRIPO EN LAS TORRES (dueño, 21-dic-2026: «ese muñequito cabezón» encima de la Torre de defensa).
   El arquero de la torre era el muñeco dibujado con bloques (verde y de cabeza grande). Ahora se pone encima el arquero
   que hicimos con Tripo (modelos/arquero.glb). El grupo del arquero sigue igual (gira y dispara como antes): solo se
   esconden sus piezas de bloques y se le añade el modelo. Capa aparte: no toca edificios, parcelas ni el guardado. */
(function () {
  var T = window.THREE, modelo = null, pidiendo = false, espera = 0, ALTO = 1.5;
  function cargar() {
    if (pidiendo || !T || !T.GLTFLoader) return; pidiendo = true;
    var v = '?v=' + (window.VERSION_MODELOS || window.VERSION_JUEGO || 1) + '-1487';
    new T.GLTFLoader().load('modelos/arquero.glb' + v, function (gl) {
      var m = gl.scene;
      m.traverse(function (o) {
        if (!o.isMesh) return;
        var vie = o.material, mp = vie && vie.map;
        var nu = new T.MeshLambertMaterial({ map: mp || null, color: mp ? 0xffffff : (vie && vie.color ? vie.color.getHex() : 0xffffff) });
        if (mp) { nu.emissive = new T.Color(0x4a4a4a); nu.emissiveMap = mp; }
        o.material = nu; o.castShadow = true; o.raycast = function () {};
      });
      var b = new T.Box3().setFromObject(m), s = new T.Vector3(); b.getSize(s); m.scale.multiplyScalar(ALTO / s.y);
      b.setFromObject(m); var c = new T.Vector3(); b.getCenter(c); m.position.x -= c.x; m.position.z -= c.z; m.position.y -= b.min.y;
      modelo = new T.Group(); modelo.add(m);
    }, undefined, function () { pidiendo = false; espera = -60; });
  }
  function cambiar(arq) {
    var gr = arq && arq.grupo; if (!gr || gr.userData.arqTripo) return;
    gr.children.forEach(function (ch) { if (!ch.userData.esTripo) ch.visible = false; });
    var cl = modelo.clone(true); cl.userData.esTripo = true; gr.add(cl); gr.userData.arqTripo = true;
  }
  function revisar() {
    var x = window.__tkExtras; if (!x || !x.escena) return;
    if (!modelo) { cargar(); return; }
    x.escena.traverse(function (o) { if (o.userData && o.userData.arquero) cambiar(o.userData.arquero); });
  }
  (function enganchar() {
    if (!window.TKExtras) window.TKExtras = { cadaFotograma: function () {} };
    var antes = TKExtras.cadaFotograma;
    TKExtras.cadaFotograma = function (dt) { antes(dt); espera += dt || 0; if (espera < 1.5) return; espera = 0; try { revisar(); } catch (e) { if (!enganchar.av) { enganchar.av = 1; console.warn('TKArqueroTorre', e); } } };
  })();
  window.TKArqueroTorre = { listo: function () { return !!modelo; } };
})();
