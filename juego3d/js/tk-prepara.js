// PREPARAR LA LUZ POR PARTES (v15.16, 25-dic-2026). Trabaja junto a tk-arranque.js (v15.14), que ordena las descargas
// Antes: los ~110 programas de luz se preparaban de golpe, con el juego congelado (al abrir y otra vez al tocar «Empezar ahora»). Ahora:
//  1. ENSAYO: con el jugador en el menú, los adornos, luces y antorchas se montan detrás como si ya estuviera en la ciudad (solo lo visual: ni partida ni reglas).
//  2. POR PARTES: se piden de dos en dos, sin congelar. La ciudad se dibuja en cuanto lo grande (suelo, castillo, muralla, agua) está listo; lo pequeño va apareciendo.
// ?arranque=0 vuelve al arranque de antes.
(function () {
  'use strict';
  if (/[?&]arranque=0/.test(location.search)) return;
  var LOTE = 6, GRANDE = 25, VIGILA = 45000;
  var cuadros = 0, t0 = 0, valla = null, tValla = 0, vueltas = 0, antesMenu = true, vigilaHasta = Infinity, sinGrande = 0, ocultos = [], hechos = new WeakMap(), progs = new WeakSet(), esf = null, postHecho = false;
  function menu() { return !!(window.__tkExtras && __tkExtras.menuDeVerdad && __tkExtras.menuDeVerdad()); }
  function premiumListo() { var P = window.TKPremium; return !P || P.estado().listo; }
  function lista(m) { return Array.isArray(m) ? m : [m]; }
  function preparado(render, m) {
    if (m.visible === false) return true;
    var v = hechos.get(m); if (v === undefined) return false;
    if (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) return true; /* three cambia su versión en cada dibujo: con una vez basta */
    return v === m.version;
  }
  function radio(o) {
    var g = o.geometry; if (!g || o.isSprite) return 0; if (!g.boundingSphere) g.computeBoundingSphere();
    esf = esf || new THREE.Sphere(); return o.isInstancedMesh ? 0 : esf.copy(g.boundingSphere).applyMatrix4(o.matrixWorld).radius;
  }
  /* las capas de cada material (detalle, ventanas y nieve) se ponen todas juntas ANTES de prepararlo: antes llegaban por separado y cada una obligaba a prepararlo otra vez */
  var vestidos = new WeakSet();
  function vestir(escena) { ['TKPremium', 'TKDiaNoche', 'TKNavidad2'].forEach(function (k) { var P = window[k]; if (P && P._vestir) try { P._vestir(escena); } catch (e) { console.warn('TKPrepara', k, e); } }); }
  function acabar() { ocultos.forEach(function (o) { o.layers.enable(0); }); ocultos = []; vigilaHasta = 0; T.completa = Math.round(performance.now()); }
  /* fotos para los menús y otros trabajos que no corren prisa: de uno en uno, cuando la ciudad ya está completa (o a los 25 s de entrar) */
  var pend = [], ritmo = null, entro = 0;
  function atender() { ritmo = null; if (!pend.length) return; if (!menu() && (T.completa || (entro && performance.now() - entro > 25000))) { var f = pend.shift(); try { f.f(); } catch (e) {} } ritmo = setTimeout(atender, 500); }
  var T = window.TKPrepara = {
    despues: function (clave, f) { if (!vigilaHasta && !pend.length) { f(); return; } pend = pend.filter(function (q) { return q.k !== clave; }); pend.push({ k: clave, f: f }); if (!ritmo) ritmo = setTimeout(atender, 500); },
    fin: false, ensayo: false, completa: 0, faltan: 0,
    /* juego.js llama aquí a los añadidos visuales; en el menú creen que ya están en la ciudad */
    cuadro: function (dt) {
      T.ensayo = menu() && premiumListo(); if (T.ensayo) cuadros++;
      try { TKExtras.cadaFotograma(dt); } finally { T.ensayo = false; }
    },
    /* ¿ya se puede dibujar la ciudad? (se pregunta justo antes de dibujar, en cada fotograma) */
    puede: function (render, escena, camara) {
      var ahora = performance.now(), m = menu();
      if (antesMenu && !m) { vigilaHasta = ahora + VIGILA; entro = ahora; } antesMenu = m;
      if (!vigilaHasta) return true;
      try {
        if (document.readyState === 'loading') return false;
        if (!t0) t0 = ahora;
        if (ahora - t0 < 4000 && (!premiumListo() || (m && cuadros < 6))) return false;
        /* ¿acabó la tarjeta gráfica con los últimos pedidos? Se pregunta sin esperar */
        var gl = render.getContext();
        if (valla) vueltas++;
        if (valla && (gl.getSyncParameter(valla.s, gl.SYNC_STATUS) === gl.SIGNALED || ahora - tValla > 4000)) { var tardo = ahora - tValla; LOTE = tardo < 180 || vueltas < 3 ? Math.min(16, LOTE * 2) : tardo > 450 && vueltas > 8 ? Math.max(4, LOTE >> 1) : LOTE; vueltas = 0; /* pocas vueltas = el parón fue de otra cosa, no de la tarjeta */ /* teléfonos rápidos o ya preparados: lotes grandes */ gl.deleteSync(valla.s); valla.l.forEach(function (q) { hechos.set(q[0], q[1]); if (q[2]) progs.add(q[2]); }); valla = null; }
        ocultos.forEach(function (o) { o.layers.enable(0); }); ocultos = [];
        var cola = [], grandes = 0, nuevoM = false;
        escena.traverseVisible(function (o) { if (o.material) lista(o.material).forEach(function (q) { if (q && !vestidos.has(q)) { vestidos.add(q); nuevoM = true; } }); });
        if (nuevoM) vestir(escena);
        escena.traverseVisible(function (o) {
          if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
          var ms = lista(o.material), falta = false; for (var i = 0; i < ms.length; i++) if (ms[i] && !preparado(render, ms[i])) falta = true;
          if (!falta) return;
          var r = radio(o); if (r >= GRANDE) grandes++; cola.push([r, o]); o.layers.disable(0); ocultos.push(o);
        });
        T.faltan = cola.length;
        if (!valla && cola.length) {
          cola.sort(function (a, b) { return b[0] - a[0]; });
          var n0 = render.info.programs.length, l = [], vistos = new Set();
          for (var i = 0; i < cola.length && render.info.programs.length - n0 < LOTE && performance.now() - ahora < 30; i++) {
            var o = cola[i][1], nuevos = lista(o.material).filter(function (q) { return q && !preparado(render, q); }); if (nuevos.every(function (q) { return vistos.has(q); })) continue;
            (window.TKPremium && TKPremium.preparar ? TKPremium.preparar : function (e, c) { render.compile(e, c); })(escena, camara, o, !postHecho); postHecho = true;
            var visto = true;
            nuevos.forEach(function (q) { var p = render.properties.get(q).currentProgram; vistos.add(q); if (p && progs.has(p)) hechos.set(q, q.version); /* usa un programa que ya estaba listo */ else { l.push([q, q.version, p]); visto = false; } });
            if (visto) { o.layers.enable(0); if (cola[i][0] >= GRANDE) grandes--; }
          }
          if (!l.length) { /* nada nuevo que esperar */ } else if (gl.fenceSync) { valla = { s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), l: l }; tValla = ahora; gl.flush(); } else l.forEach(function (q) { hechos.set(q[0], q[1]); });
        }
        if (grandes && !T.fin) { /* una vez que la ciudad se vio, no se vuelve a tapar */ sinGrande = sinGrande || ahora; if (ahora - sinGrande < 8000) return false; } else sinGrande = 0;
        T.fin = true;
        if (ahora > vigilaHasta && !cola.length) acabar(); else if (!cola.length && !T.completa && !m) T.completa = Math.round(ahora);
      } catch (e) { console.warn('TKPrepara', e); T.fin = true; acabar(); }
      return true;
    }
  };
})();
