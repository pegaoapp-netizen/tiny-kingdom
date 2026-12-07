/* Brother Kingdom · Texturas más ligeras en iPhone (v12.96)
 * Dueño: «El teléfono cerró el juego de golpe con Torneos abierto (falta de memoria)» y antes con Investigación.
 * Cada modelo 3D trae su dibujo de 1024 × 1024 (unos 5 MB de memoria cada uno, y la ciudad carga decenas).
 * En iPhone/iPad, Safari se queda sin memoria y cierra el juego al abrir cualquier ventana.
 * Aquí, SOLO en iPhone/iPad, el dibujo de cada modelo (los que vienen dentro del .glb, con dirección «blob:»)
 * se achica a 512 × 512 antes de subirlo a la tarjeta gráfica: gasta 4 veces menos memoria y en la pantalla del
 * teléfono casi no se nota. Los demás dibujos (iconos, sprites 2D) no se tocan. En PC y Android no cambia nada.
 * Va justo después de GLTFLoader.js y antes de modelos.js.
 */
(function () {
  'use strict';
  var ES_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ES_IOS || !window.THREE || !THREE.ImageLoader) return;
  var MAX = 512, cargar = THREE.ImageLoader.prototype.load;
  function achicar(im) {
    try {
      var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
      if (!(w > MAX || h > MAX)) return im;
      var k = MAX / Math.max(w, h), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, 0, c.width, c.height);
      return c;
    } catch (e) { return im; } /* si algo falla, el dibujo original */
  }
  THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    if (typeof url !== 'string' || url.indexOf('blob:') !== 0 || typeof onLoad !== 'function') return cargar.apply(this, arguments);
    return cargar.call(this, url, function (im) { onLoad(achicar(im)); }, onProgress, onError);
  };
  /* v12.99: abierto desde el icono de la pantalla de inicio, el iPhone no dice «Safari» y GLTFLoader carga los dibujos
     con ImageBitmapLoader (no con ImageLoader): sin esto la v12.96 no hacía nada en la app guardada. Mismo achicado. */
  if (THREE.ImageBitmapLoader) {
    var cargarBM = THREE.ImageBitmapLoader.prototype.load;
    THREE.ImageBitmapLoader.prototype.load = function (url, onLoad, onProgress, onError) {
      if (typeof url !== 'string' || url.indexOf('blob:') !== 0 || typeof onLoad !== 'function') return cargarBM.apply(this, arguments);
      return cargarBM.call(this, url, function (bm) { var c = achicar(bm); if (c !== bm) { try { bm.close(); } catch (e) {} } onLoad(c); }, onProgress, onError);
    };
  }
  window.TKTexturasIOS = { max: MAX };
})();
