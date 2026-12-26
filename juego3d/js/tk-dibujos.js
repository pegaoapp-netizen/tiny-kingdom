/* Brother Kingdom · EDIFICIOS QUE SALEN NEGROS (v15.16, dueño, en iPhone: «¿por qué sale negro el almacén y la torre?»)
 * Con poca memoria, el iPhone puede entregar vacío el dibujo de un modelo, o borrar el lienzo donde se pintó su tejado, y el edificio quedaba negro hasta recargar.
 * Aquí se mira el dibujo que de verdad llegó a la tarjeta gráfica (una vez por dibujo, y otra si la tarjeta se reinicia). Si está vacío, se saca otra vez del
 * modelo (ya está en el teléfono) y se vuelve a pintar. No cambia nada de lo que sale bien.
 * v15.20 (castillo medio negro en Android): a veces la pintura llega A MEDIAS (faltaba un triángulo, la mitad justa). Como no estaba toda negra, se daba por buena.
 * Ahora también se compara con la original y, si falta un trozo, se vuelve a subir (la original está bien: no hace falta sacarla del modelo).
 * Va después de tk-arranque.js y antes de modelos.js.
 */
(function () {
  'use strict';
  var T = window.THREE; if (!T || !T.GLTFLoader) return;
  var MAX = window.TKTexturasIOS ? TKTexturasIOS.max : 4096, VIGILA = /_tripo(_\d)?\.glb|castillo_/;
  var lista = new Set(), vistas = new WeakMap(), pintores = new WeakMap(), ocupado = false, dato = { miradas: 0, negras: 0, rehechas: 0, fallos: 0, medias: 0, lienzos: 0 };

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

  // 1b) v15.20: los lienzos que pinta el propio juego (el suelo de las casas, por ejemplo) también pueden llegar a medias. Se apuntan sin retenerlos en la memoria.
  var lienzos = [], Lienzo = T.CanvasTexture;
  if (typeof WeakRef !== 'undefined') T.CanvasTexture = new Proxy(Lienzo, { construct: function (C, datos, nuevo) { var t = Reflect.construct(C, datos, nuevo); lienzos.push(new WeakRef(t)); return t; } });
  function mirarLienzos(render) {
    var n = 0, muertos = false;
    for (var i = 0; i < lienzos.length && n < 3; i++) {
      var t = lienzos[i].deref(); if (!t) { muertos = true; continue; }
      var q = render.properties.get(t), wt = q.__webglTexture;
      if (lista.has(t) || !wt || vistas.get(t) === wt || q.__version !== t.version || !t.image || !t.image.width) continue;
      vistas.set(t, wt); n++; dato.lienzos++;
      if ((t.userData.subidas || 0) < 6 && aMedias(render, t)) { t.userData.subidas = (t.userData.subidas || 0) + 1; dato.medias++; vistas.delete(t); t.needsUpdate = true; } else t.userData.subidas = 0;
    }
    if (muertos) lienzos = lienzos.filter(function (r) { return r.deref(); });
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

  // 2b) ¿llegó a medias? Se compara en una cuadrícula de 16 × 16 con el dibujo original: ¿hay trozos con color en el original y negros en la tarjeta?
  var LADO = 16, lienzo = null;
  function aMedias(render, tex) {
    var im = tex.image, gl = render.getContext(), wt = render.properties.get(tex).__webglTexture, mip = tex.generateMipmaps && tex.minFilter !== T.LinearFilter && tex.minFilter !== T.NearestFilter;
    if (!mip || Math.min(im.width, im.height) < LADO) return false;
    var nivel = Math.max(0, Math.floor(Math.log2(Math.min(im.width, im.height))) - 4), w = im.width >> nivel, h = im.height >> nivel, p = new Uint8Array(w * h * 4);
    if (!lienzo) lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    lienzo.canvas.width = w; lienzo.canvas.height = h; lienzo.drawImage(im, 0, 0, w, h); var o = lienzo.getImageData(0, 0, w, h).data;
    var antes = gl.getParameter(gl.FRAMEBUFFER_BINDING), fb = gl.createFramebuffer(), leido = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wt, nivel);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); leido = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, antes); gl.deleteFramebuffer(fb);
    if (!leido) return false;
    var claras = 0, malas = 0, vuelta = tex.flipY && !(typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var a = (y * w + x) * 4, b = ((vuelta ? h - 1 - y : y) * w + x) * 4; if (o[b] + o[b + 1] + o[b + 2] < 72) continue;
      claras++; if (p[a] + p[a + 1] + p[a + 2] < 12) malas++;
    }
    return malas >= 4 && malas > claras * 0.03;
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
    try { for (var t of lista) { var v = vacia(x.render, t); if (v === null) continue; if (v) { rehacer(t); return; }
      if ((t.userData.subidas || 0) < 6 && aMedias(x.render, t)) { t.userData.subidas = (t.userData.subidas || 0) + 1; dato.medias++; vistas.delete(t); t.needsUpdate = true; return; } /* v15.20: se sube otra vez y se vuelve a mirar */
      t.userData.veces = 0; t.userData.subidas = 0; if (++n >= 3) return; } if (x.render.getContext().createVertexArray) mirarLienzos(x.render); } catch (e) { console.warn('dibujos', e); }
  }, 250);

  window.TKDibujos = { pintado: pintado, dato: dato, lista: lista };
})();
