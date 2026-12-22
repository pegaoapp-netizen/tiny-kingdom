/* v14.93 (dueño): en la ficha del caballero (servidor de pruebas, «cabManiqui»), tocar dos veces una pieza pintada sobre el caballero la quita.
   Mira qué capa tiene color justo debajo del dedo (de arriba abajo) y pide al juego quitar esa pieza. El maniquí no se quita. */
(function () {
  'use strict';
  var lienzos = {}, ultimo = { t: 0, x: 0, y: 0 };
  function alfa(img, x, y) {
    var k = img.currentSrc || img.src, c = lienzos[k];
    if (!c) { if (!img.complete || !img.naturalWidth) return 0; c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      try { c.getContext('2d').drawImage(img, 0, 0); c.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) { return 0; } lienzos[k] = c; }
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return 0;
    return c.getContext('2d').getImageData(x | 0, y | 0, 1, 1).data[3];
  }
  function piezaEn(visor, cx, cy) {
    var imgs = Array.prototype.slice.call(visor.querySelectorAll('.cabv-capas img[data-t]')).reverse();
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i], t = im.getAttribute('data-t'); if (t === 'maniqui') continue;
      var r = im.getBoundingClientRect(), nw = im.naturalWidth, nh = im.naturalHeight; if (!nw) continue;
      var cs = getComputedStyle(im), pos = (cs.objectPosition || '50% 50%').split(' '), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      var s = cs.objectFit === 'contain' ? Math.min(r.width / nw, r.height / nh) : Math.max(r.width / nw, r.height / nh);
      var ox = (r.width - nw * s) * (isNaN(px) ? 0.5 : px), oy = (r.height - nh * s) * (isNaN(py) ? 0.5 : py);
      if (alfa(im, (cx - r.left - ox) / s, (cy - r.top - oy) / s) > 60) return t;
    }
    return null;
  }
  /* v14.94 (dueño): los datos y los % salen solo al tocar el Poder; otro toque los esconde. Se recuerda mientras juegas */
  document.addEventListener('click', function (ev) {
    var p = ev.target && ev.target.closest && ev.target.closest('.cabv-ficha .cbf-poder'); if (!p) return;
    ev.preventDefault(); ev.stopPropagation(); document.body.classList.toggle('cbf-ver');
  }, true);
  document.addEventListener('pointerup', function (ev) {
    var v = ev.target && ev.target.closest && ev.target.closest('.cabv-ficha .cabv-visor'); if (!v) return;
    var ahora = Date.now(), dos = ahora - ultimo.t < 500 && Math.abs(ev.clientX - ultimo.x) < 30 && Math.abs(ev.clientY - ultimo.y) < 30;
    ultimo = { t: dos ? 0 : ahora, x: ev.clientX, y: ev.clientY }; if (!dos) return;
    var t = piezaEn(v, ev.clientX, ev.clientY), hueco = document.querySelector('.cabv-ficha .cabv-hueco'), id = hueco && hueco.getAttribute('data-id');
    if (!t || !id) return;
    var b = document.createElement('button'); b.style.display = 'none'; b.setAttribute('data-accion', 'cab-quitar'); b.setAttribute('data-id', id); b.setAttribute('data-t', t);
    var cuerpo = document.getElementById('panel-cuerpo') || document.body; cuerpo.appendChild(b); b.click(); if (b.parentNode) b.parentNode.removeChild(b);
  }, true);
})();
