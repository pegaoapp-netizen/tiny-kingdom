/* Brother Kingdom · ENTRAR MÁS RÁPIDO (v15.14, dueño: «el juego al entrar es muy lento»)
 * Va justo después de tk-texturas-ios.js (necesita GLTFLoader) y antes de modelos.js. No cambia cómo se ve nada: solo el orden y el coste de cargar.
 *  1) COLA DE MODELOS: el castillo baja y se prepara primero (es lo que espera la portada); luego los edificios y al final figuras y adornos, de 4 en 4.
 *  2) CASTILLO RECORDADO: se empieza a pedir el castillo que tenías la última vez sin esperar a que conteste la nube.
 *  3) TAPADO: mientras la portada tapa la pantalla, la ciudad 3D no se dibuja (juego.js pregunta aquí antes de dibujar).
 *  4) ALTURAS: altura del muro en muchos puntos de una sola pasada. Da lo mismo que tirar un rayo hacia abajo en cada punto, sin repasar todo el muro cada vez.
 *  5) FOTOS: las miniaturas de los paneles se guardan en el teléfono y no se rehacen en cada entrada (se rehacen con cada versión del juego).
 */
(function () {
  'use strict';
  var T = window.THREE; if (!T) return;

  // ---------- 1) cola de modelos ----------
  var cola = [], enCurso = 0, edif = 0, ultEdif = 0, castillos = 0, huboCastillo = false, t0 = Date.now(), MAX = 4;
  function clase(url) { return /modelos\/castillo_/.test(url) ? 0 : /_tripo(_\d)?\.glb/.test(url) ? 1 : 2; }
  function abierto() { return !castillos && (huboCastillo || Date.now() - t0 > 2500) || Date.now() - t0 > 9000; }
  function seguir() {
    if (!abierto()) return;
    while (cola.length) {
      var k = 0; for (var i = 1; i < cola.length; i++) if (cola[i].c < cola[k].c) k = i;
      if (cola[k].c === 2 ? edif || enCurso >= MAX : enCurso >= 12) return; /* figuras y adornos: cuando ya estén los edificios */
      cola.splice(k, 1)[0].ir();
    }
  }
  if (T.GLTFLoader) {
    var cargar = T.GLTFLoader.prototype.load;
    T.GLTFLoader.prototype.load = function (url, bien, avance, mal) {
      var yo = this, c = clase(String(url)); if (c === 1) edif++;
      function ir() {
        var fin = false; if (c) enCurso++; else castillos++;
        function ya() { if (fin) return; fin = true; if (c) enCurso--; if (c === 1) { edif--; ultEdif = Date.now(); } if (!c) { castillos--; huboCastillo = true; } setTimeout(seguir, 0); }
        setTimeout(ya, 15000); /* uno que no contesta no para a los demás */
        cargar.call(yo, url, function (g) { ya(); if (bien) bien(g); }, avance, function (e) { ya(); if (mal) mal(e); else console.warn('modelo', url, e); });
      }
      if (!c) { ir(); return; }
      cola.push({ c: c, ir: ir }); setTimeout(seguir, 0);
    };
    var reloj = setInterval(function () { seguir(); if (Date.now() - t0 > 12000) clearInterval(reloj); }, 250);
  }

  // ---------- 2) castillo recordado ----------
  var CL = 'bk_nivel_castillo';
  document.addEventListener('DOMContentLoaded', function () {
    setInterval(function () { try { var x = window.__tkExtras; if (!x || !x.activo() || !window.__juego) return; var n = String(__juego.estado().castillo || 1); if (localStorage.getItem(CL) !== n) localStorage.setItem(CL, n); } catch (e) {} }, 7000);
  });
  function adelantarCastillo() { try { var n = +localStorage.getItem(CL) || 0; if (n > 10 && window.M && M.castilloEtapa) M.castilloEtapa(n); } catch (e) {} }

  // ---------- 3) tapado ----------
  function tapado() {
    var p = document.getElementById('tk-portada'); if (!p || p.classList.contains('fuera')) return false;
    var pa = document.getElementById('pantalla');
    if (!(pa && pa.classList.contains('oculto'))) return true;
    if (faltanEdificios()) return true;
    dibujos++; return false; /* ya dentro de la ciudad: se dibuja detrás de la portada, para que salga hecha */
  }
  // dentro de la ciudad, la portada espera un instante a que tus edificios estén puestos (como mucho 1,5 s; con los modelos ya en el teléfono es menos)
  var dentroDesde = 0, dibujos = 0, TOPE = 1500;
  function faltanEdificios() {
    if (window.__castilloListo === false) return false; /* esa espera ya la lleva la portada */
    if (!dentroDesde) dentroDesde = Date.now();
    if (Date.now() - dentroDesde > TOPE) return false;
    return Date.now() - dentroDesde < 60 || edif > 0 || Date.now() - ultEdif < 380; /* 380: la ciudad los coloca 300 ms después de llegar */
  }
  function falta() { return !!dentroDesde && !!window.TKPrepara && !TKPrepara.fin /* la luz de la ciudad aún se prepara (tk-prepara.js, 8 s como mucho) */ || !!dentroDesde && dibujos < 1 && Date.now() - dentroDesde < TOPE + 4000 || !dentroDesde && Date.now() - t0 < 30000; }

  // ---------- 4) alturas ----------
  // puntos: [x, z, x, z, …]. Devuelve la altura del primer choque de un rayo hacia abajo desde y0 en cada punto (o -Infinity)
  function alturas(mallas, puntos, y0, largo) {
    var n = puntos.length / 2, sal = new Float64Array(n).fill(-Infinity), suelo = largo ? y0 - largo : -Infinity;
    if (!n) return sal;
    var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, i;
    for (i = 0; i < n; i++) { x0 = Math.min(x0, puntos[2 * i]); x1 = Math.max(x1, puntos[2 * i]); z0 = Math.min(z0, puntos[2 * i + 1]); z1 = Math.max(z1, puntos[2 * i + 1]); }
    var G = 96, ax = (x1 - x0) / G || 1, az = (z1 - z0) / G || 1, celdas = new Array(G * G);
    function cel(v, o, a) { return Math.max(0, Math.min(G - 1, Math.floor((v - o) / a))); }
    for (i = 0; i < n; i++) { var q = cel(puntos[2 * i + 1], z0, az) * G + cel(puntos[2 * i], x0, ax); (celdas[q] || (celdas[q] = [])).push(i); }
    var mI = new T.Matrix4(), v = new T.Vector3();
    function malla(o, mw) {
      var g = o.geometry, pa = g && g.attributes.position, mt = o.material; if (!pa || !mt) return;
      var cn = pa.count, P = new Float64Array(cn * 3), k;
      for (k = 0; k < cn; k++) { v.fromBufferAttribute(pa, k).applyMatrix4(mw); P[3 * k] = v.x; P[3 * k + 1] = v.y; P[3 * k + 2] = v.z; }
      var ix = g.index, tot = ix ? ix.count : cn, dr = g.drawRange, d0 = Math.max(0, dr.start), d1 = Math.min(tot, dr.start + dr.count), giro = mw.determinant() < 0 ? -1 : 1;
      var gr = Array.isArray(mt) ? g.groups.map(function (r) { return [Math.max(r.start, d0), Math.min(tot, r.start + r.count, d1), mt[r.materialIndex]]; }) : [[d0, d1, mt]];
      gr.forEach(function (r) {
        if (!r[2]) return; var lado = r[2].side; /* 0 delante · 1 detrás · 2 los dos: igual que Raycaster */
        for (var t = r[0]; t + 2 < r[1]; t += 3) {
          var a = 3 * (ix ? ix.getX(t) : t), b = 3 * (ix ? ix.getX(t + 1) : t + 1), c = 3 * (ix ? ix.getX(t + 2) : t + 2);
          var Ax = P[a], Az = P[a + 2], Bx = P[b], Bz = P[b + 2], Cx = P[c], Cz = P[c + 2];
          var mx = Math.min(Ax, Bx, Cx), Mx = Math.max(Ax, Bx, Cx), mz = Math.min(Az, Bz, Cz), Mz = Math.max(Az, Bz, Cz);
          if (Mx < x0 || mx > x1 || Mz < z0 || mz > z1) continue;
          var ny = (Bz - Az) * (Cx - Ax) - (Bx - Ax) * (Cz - Az); if (!ny) continue; /* hacia dónde mira: arriba si es positivo */
          if (lado !== 2 && ny * giro * (lado === 1 ? -1 : 1) < 0) continue;
          var i0 = cel(mx, x0, ax), i1 = cel(Mx, x0, ax), j0 = cel(mz, z0, az), j1 = cel(Mz, z0, az);
          for (var j = j0; j <= j1; j++) for (var w = i0; w <= i1; w++) {
            var l = celdas[j * G + w]; if (!l) continue;
            for (var s = 0; s < l.length; s++) {
              var e = l[s], px = puntos[2 * e], pz = puntos[2 * e + 1];
              var u1 = ((Bz - pz) * (Cx - px) - (Bx - px) * (Cz - pz)) / ny, u2 = ((Cz - pz) * (Ax - px) - (Cx - px) * (Az - pz)) / ny, u3 = 1 - u1 - u2;
              if (u1 < 0 || u2 < 0 || u3 < 0) continue;
              var y = u1 * P[a + 1] + u2 * P[b + 1] + u3 * P[c + 1];
              if (y <= y0 && y >= suelo && y > sal[e]) sal[e] = y;
            }
          }
        }
      });
    }
    mallas.forEach(function (o) {
      if (o.isInstancedMesh) { if (o.raycast !== T.InstancedMesh.prototype.raycast) return; for (var k = 0; k < o.count; k++) { o.getMatrixAt(k, mI); malla(o, mI.premultiply(o.matrixWorld)); } }
      else if (o.raycast === T.Mesh.prototype.raycast) malla(o, o.matrixWorld);
    });
    return sal;
  }

  // ---------- 5) fotos guardadas ----------
  var BD = 'bk_fotos', MARCA = 'bk_fotos_v';
  function version() { return typeof VERSION_JUEGO !== 'undefined' ? VERSION_JUEGO : ''; }
  function base(hacer) {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(BD, 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onerror = r.onblocked = no;
      r.onsuccess = function () { var d = r.result; try { var t = d.transaction('f', 'readwrite'), p = hacer(t.objectStore('f')); t.oncomplete = function () { d.close(); ok(p.result); }; t.onerror = t.onabort = function () { d.close(); no(); }; } catch (e) { d.close(); no(e); } };
    });
  }
  // «crear» las dibuja de verdad (llena «fotos»). Si las de esta versión ya están guardadas, se leen y no se dibuja nada
  function conFotos(fotos, crear) {
    var hay = false; try { hay = !!version() && !!window.indexedDB && localStorage.getItem(MARCA) === version(); } catch (e) {}
    if (hay) {
      base(function (s) { return s.get('todas'); }).then(function (g) {
        if (!g || g.v !== version()) throw 0;
        for (var k in g.f) if (!fotos[k]) fotos[k] = g.f[k];
      }).catch(function () { try { localStorage.removeItem(MARCA); } catch (e) {} var ya = Object.assign({}, fotos); crear(); Object.assign(fotos, ya); });
      return;
    }
    function guardar() {
      var copia = Object.assign({}, fotos), n = Object.keys(copia).length;
      if (n < 20 || !version()) return; /* si falló alguna, no se guarda */
      setTimeout(function () { try { base(function (s) { return s.put({ v: version(), f: copia }, 'todas'); }).then(function () { localStorage.setItem(MARCA, version()); }).catch(function () {}); } catch (e) {} }, 6000);
    }
    if (crear.despues) { crear(guardar); return; } /* tk-prepara.js: se dibujan de una en una después de entrar y se guardan al acabar */
    crear(); guardar();
  }

  window.TKArranque = { tapado: tapado, falta: falta, alturas: alturas, conFotos: conFotos, adelantarCastillo: adelantarCastillo, cola: function () { return { espera: cola.length, curso: enCurso, castillos: castillos }; } };
})();
