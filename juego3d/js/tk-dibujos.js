/* Brother Kingdom · EDIFICIOS QUE SALEN NEGROS (v15.16, dueño, en iPhone: «¿por qué sale negro el almacén y la torre?»)
 * Con poca memoria, el iPhone puede entregar vacío el dibujo de un modelo, o borrar el lienzo donde se pintó su tejado, y el edificio quedaba negro hasta recargar.
 * Aquí se mira el dibujo que de verdad llegó a la tarjeta gráfica (una vez por dibujo, y otra si la tarjeta se reinicia). Si está vacío, se saca otra vez del
 * modelo (ya está en el teléfono) y se vuelve a pintar. No cambia nada de lo que sale bien.
 * Va después de tk-arranque.js y antes de modelos.js.
 */
(function () {
  'use strict';
  var T = window.THREE; if (!T || !T.GLTFLoader) return;
  var MAX = window.TKTexturasIOS ? TKTexturasIOS.max : 4096, VIGILA = /_tripo(_\d)?\.glb|castillo_/;
  var lista = new Set(), vistas = new WeakMap(), pintores = new WeakMap(), ocupado = false, dato = { miradas: 0, negras: 0, rehechas: 0, fallos: 0 };

  // 1) apuntar de qué modelo salió cada dibujo
  var cargar = T.GLTFLoader.prototype.load;
  T.GLTFLoader.prototype.load = function (url, bien, avance, mal) {
    var u = String(url);
    return cargar.call(this, url, !VIGILA.test(u) ? bien : function (gl) {
      try {
        gl.scene.traverse(function (o) {
          var m = o.isMesh && o.material && o.material.map; if (!m) return;
          var a = gl.parser.associations.get(m), n = a && a.textures !== undefined ? gl.parser.json.textures[a.textures].source : 0;
          m.userData.glb = u; m.userData.dibujo = n || 0; lista.add(m);
        });
      } catch (e) {}
      if (bien) bien(gl);
    }, avance, mal);
  };
  // modelos.js avisa cuando pinta el tejado en un lienzo nuevo: ese es el dibujo que se usa
  function pintado(nuevo, viejo, pintar) {
    if (!viejo.userData.glb) return;
    nuevo.userData.glb = viejo.userData.glb; nuevo.userData.dibujo = viejo.userData.dibujo; pintores.set(nuevo, pintar); lista.add(nuevo); lista.delete(viejo);
  }

  // 2) ¿está vacío? Se lee una copia pequeñita (la que la tarjeta ya hizo para verlo de lejos)
  function vacia(render, tex) {
    var gl = render.getContext(), wt = render.properties.get(tex).__webglTexture, im = tex.image;
    if (!wt || !im || !im.width || vistas.get(tex) === wt || typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return null;
    var mip = tex.generateMipmaps && tex.minFilter !== T.LinearFilter && tex.minFilter !== T.NearestFilter;
    var nivel = mip ? Math.max(0, Math.floor(Math.log2(Math.max(im.width, im.height))) - 3) : 0;
    var w = Math.max(1, im.width >> nivel), h = Math.max(1, im.height >> nivel), p = new Uint8Array(w * h * 4);
    var antes = gl.getParameter(gl.FRAMEBUFFER_BINDING), fb = gl.createFramebuffer(), mx = 255;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wt, nivel);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); mx = 0; for (var i = 0; i < p.length; i += 4) mx = Math.max(mx, p[i], p[i + 1], p[i + 2]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, antes); gl.deleteFramebuffer(fb);
    vistas.set(tex, wt); dato.miradas++;
    return mx < 6;
  }

  // 3) sacarlo otra vez del modelo
  function sacar(url, n) {
    return fetch(url).then(function (r) { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(function (b) {
      var d = new DataView(b), l = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, l))), im = j.images[n], v = j.bufferViews[im.bufferView];
      var dir = URL.createObjectURL(new Blob([new Uint8Array(b, 28 + l + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType })), i = new Image();
      function fin() { URL.revokeObjectURL(dir); }
      i.src = dir; return i.decode().then(function () {
        var k = Math.min(1, MAX / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); fin(); return c;
      }, function (e) { fin(); throw e; });
    });
  }
  function hayDibujo(c) {
    var q = document.createElement('canvas'); q.width = q.height = 8; var x = q.getContext('2d'); x.drawImage(c, 0, 0, 8, 8);
    var p = x.getImageData(0, 0, 8, 8).data; for (var i = 0; i < p.length; i += 4) if (p[i] > 5 || p[i + 1] > 5 || p[i + 2] > 5) return true;
    return false;
  }
  function rehacer(tex) {
    var u = tex.userData, veces = u.veces = (u.veces || 0) + 1; ocupado = true; dato.negras++;
    sacar(u.glb, u.dibujo).then(function (c) {
      var pintar = pintores.get(tex); if (pintar) c = pintar({ image: c, userData: {} }).image;
      if (!hayDibujo(c)) throw Error('vacío');
      tex.image = c; tex.needsUpdate = true; dato.rehechas++; vistas.delete(tex);
      setTimeout(function () { ocupado = false; }, 150);
    }).catch(function (e) { dato.fallos++; console.warn('dibujo', u.glb, e); setTimeout(function () { ocupado = false; if (veces < 5) vistas.delete(tex); }, 1500 * veces); });
  }

  // 4) de uno en uno, con la ciudad ya a la vista
  setInterval(function () {
    var x = window.__tkExtras; if (ocupado || document.hidden || !x || !x.render || x.menuDeVerdad() || window.TKPrepara && !TKPrepara.fin || x.render.getContext().isContextLost()) return;
    var n = 0;
    try { for (var t of lista) { var v = vacia(x.render, t); if (v === null) continue; if (v) { rehacer(t); return; } t.userData.veces = 0; if (++n >= 3) return; } } catch (e) { console.warn('dibujos', e); }
  }, 250);

  window.TKDibujos = { pintado: pintado, dato: dato, lista: lista };
})();
