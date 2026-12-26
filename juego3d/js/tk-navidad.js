/* v14.82 (antes v14.72) · NAVIDAD en la Villa Principal (dueño, 21-dic-2026): un árbol de Navidad grande en una esquina de la primera villa,
   con un trineo, Papá Noel y sus renos, regalos y muñecos de nieve; y por la villa pinitos con luces y bastones de caramelo.
   Todo dibujado aquí con formas propias (nada copiado). Capa aparte: no toca edificios, parcelas, calles ni el guardado.
   Sale del 1 de diciembre al 6 de enero y se quita sola el 7 de enero. Solo en la villa 1 (la principal).
   Para probar: ?navidad=1 (siempre) o ?navidad=0 (nunca). TKNavidad.estado() en la consola. */
(function () {
  var forzar = (location.search.match(/[?&]navidad=([01])(?:&|$)/) || [])[1];
  function temporada() {
    if (forzar === '1') return true; if (forzar === '0') return false;
    var d = new Date(), m = d.getMonth(), dia = d.getDate();
    return m === 11 || (m === 0 && dia <= 6); // diciembre entero y hasta el 6 de enero; el 7 ya no sale
  }
  var G = null, intentos = 0, t = 0, luces = [], estrella = null, nariz = null, renos = [], luzNoche = null, pinos = 0;
  var T = window.THREE;

  // ---------- materiales ----------
  var MAT = {};
  function mat(nombre, color, extra) {
    if (MAT[nombre]) return MAT[nombre];
    var o = { color: color, roughness: 0.75, metalness: 0 }; if (extra) for (var k in extra) o[k] = extra[k];
    return (MAT[nombre] = new T.MeshStandardMaterial(o));
  }
  function malla(geo, m, x, y, z, sombra) { var me = new T.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0); if (sombra !== false) { me.castShadow = true; me.receiveShadow = true; } return me; }
  function esfera(r, m, x, y, z, sx, sy, sz) { var e = malla(new T.SphereGeometry(r, 18, 14), m, x, y, z); if (sx) e.scale.set(sx, sy, sz); return e; }
  function cil(r1, r2, h, m, x, y, z, seg) { return malla(new T.CylinderGeometry(r1, r2, h, seg || 14), m, x, y, z); }

  // bastón de caramelo con rayas (textura pintada aquí)
  var texRayas = null;
  function rayas() {
    if (texRayas) return texRayas;
    var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; var x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d0142a';
    for (var i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, 0); x.lineTo(i + 8 + 64, 64); x.lineTo(i + 64, 64); x.fill(); }
    texRayas = new T.CanvasTexture(cv); texRayas.wrapS = texRayas.wrapT = T.RepeatWrapping; texRayas.repeat.set(1, 6);
    return texRayas;
  }

  // ---------- el ÁRBOL grande ----------
  function arbolGrande(alto) {
    var g = new T.Group(), verde = mat('pino', 0x1d5a2c), verde2 = mat('pino2', 0x24703a);
    g.add(cil(0.42, 0.55, 1.6, mat('tronco', 0x5a3a1e), 0, 0.8, 0));
    // maceta de madera con aros dorados
    g.add(cil(1.1, 0.95, 1.0, mat('maceta', 0x7b2d1a), 0, 0.5, 0, 16));
    g.add(malla(new T.TorusGeometry(1.08, 0.06, 8, 24), mat('oro', 0xe2b04a, { metalness: 0.7, roughness: 0.3 }), 0, 0.9, 0)).rotation.x = Math.PI / 2;
    var pisos = 6, base = 1.2, alturaPiso = (alto - 2.2) / pisos, puntos = [];
    for (var i = 0; i < pisos; i++) {
      var r = 3.3 * (1 - i / (pisos + 0.6)), h = alturaPiso * 1.75, y = base + i * alturaPiso + h / 2;
      var cono = malla(new T.ConeGeometry(r, h, 22, 1), i % 2 ? verde2 : verde, 0, y, 0); cono.rotation.y = i * 0.7; g.add(cono);
      // sitios para bolas y luces en la falda de cada piso
      var n = Math.round(6 + r * 4);
      for (var k = 0; k < n; k++) { var a = (k / n) * Math.PI * 2 + i * 0.5, rr = r * 0.92, yy = y - h * 0.38; puntos.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]); }
    }
    // bolas de colores (brillan un poco)
    var cols = [0xd1192e, 0xf2c230, 0x2a62d8, 0xe8e8f0, 0xb01ed0];
    var bolaGeo = new T.SphereGeometry(0.22, 12, 10);
    var bolas = new T.InstancedMesh(bolaGeo, new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.55 }), puntos.length);
    var m4 = new T.Matrix4(), c = new T.Color();
    puntos.forEach(function (p, j) { m4.makeTranslation(p[0], p[1], p[2]); bolas.setMatrixAt(j, m4); bolas.setColorAt(j, c.setHex(cols[j % cols.length])); });
    bolas.castShadow = true; g.add(bolas);
    // guirnalda de luces en espiral (dos grupos que se encienden por turnos)
    var lucesG = [[], []], vueltas = 5.5, N = 120, top = alto - 1.6;
    for (var s = 0; s < N; s++) {
      var f = s / N, yl = base + 0.6 + f * (top - base - 0.6), rl = 3.25 * (1 - (yl - base) / (alto - base)) + 0.15, al = f * vueltas * Math.PI * 2;
      lucesG[s % 2].push([Math.cos(al) * rl, yl, Math.sin(al) * rl]);
    }
    var colL = [0xfff1b0, 0xff4040, 0x55ff77, 0x66a8ff, 0xffd24a];
    lucesG.forEach(function (lista, gi) {
      var im = new T.InstancedMesh(new T.SphereGeometry(0.1, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), lista.length);
      lista.forEach(function (p, j) { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(j, m4); im.setColorAt(j, c.setHex(colL[(j * 2 + gi) % colL.length])); });
      im.raycast = function () {}; g.add(im); luces.push(im);
    });
    // estrella dorada arriba
    var sh = new T.Shape(); for (var e = 0; e < 10; e++) { var ra = e % 2 ? 0.32 : 0.75, an = e / 10 * Math.PI * 2 + Math.PI / 2; if (e) sh.lineTo(Math.cos(an) * ra, Math.sin(an) * ra); else sh.moveTo(Math.cos(an) * ra, Math.sin(an) * ra); }
    var est = malla(new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }),
      new T.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffb000, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3 }), 0, alto + 0.15, -0.1);
    g.add(est); estrella = est;
    return g;
  }

  // pinito decorado (para repartir por la villa)
  function pinito(az) {
    var g = new T.Group(); g.add(cil(0.14, 0.18, 0.6, mat('tronco', 0x5a3a1e), 0, 0.3, 0));
    [[1.1, 1.4, 1.0], [0.85, 1.2, 1.7], [0.55, 1.0, 2.35]].forEach(function (p, i) { g.add(malla(new T.ConeGeometry(p[0], p[1], 14), mat(i % 2 ? 'pino2' : 'pino', i % 2 ? 0x24703a : 0x1d5a2c), 0, p[2], 0)); });
    var cols = [0xff4040, 0xffd24a, 0x66a8ff, 0x55ff77], im = new T.InstancedMesh(new T.SphereGeometry(0.08, 6, 5), new T.MeshBasicMaterial({ toneMapped: false }), 14), m4 = new T.Matrix4(), c = new T.Color();
    for (var j = 0; j < 14; j++) { var f = j / 14, y = 0.7 + f * 2.0, r = 1.05 * (1 - f * 0.85), a = f * 3 * Math.PI * 2 + az; m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); im.setMatrixAt(j, m4); im.setColorAt(j, c.setHex(cols[j % 4])); }
    im.raycast = function () {}; g.add(im); luces.push(im);
    g.add(malla(new T.OctahedronGeometry(0.2), new T.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffb000, emissiveIntensity: 0.7 }), 0, 2.95, 0));
    return g;
  }

  // regalo con cinta y lazo
  function regalo(w, h, d, color, cinta) {
    var g = new T.Group(), mc = mat('cinta' + cinta, cinta, { roughness: 0.4, metalness: 0.3 });
    g.add(malla(new T.BoxGeometry(w, h, d), mat('caja' + color, color, { roughness: 0.55 }), 0, h / 2, 0));
    g.add(malla(new T.BoxGeometry(w + 0.02, h + 0.02, d * 0.18), mc, 0, h / 2, 0));
    g.add(malla(new T.BoxGeometry(w * 0.18, h + 0.02, d + 0.02), mc, 0, h / 2, 0));
    var l1 = malla(new T.TorusGeometry(Math.min(w, d) * 0.16, 0.035, 6, 14), mc, -0.08, h + 0.08, 0); l1.rotation.y = Math.PI / 2; l1.rotation.z = 0.6; g.add(l1);
    var l2 = l1.clone(); l2.position.x = 0.08; l2.rotation.z = -0.6; g.add(l2);
    return g;
  }

  // muñeco de nieve
  function muneco() {
    var g = new T.Group(), nieve = mat('nieve', 0xf4f7fb, { roughness: 0.95 }), negro = mat('carbon', 0x1a1a1a);
    g.add(esfera(0.62, nieve, 0, 0.55, 0)); g.add(esfera(0.45, nieve, 0, 1.38, 0)); g.add(esfera(0.32, nieve, 0, 1.98, 0));
    g.add(esfera(0.05, negro, -0.11, 2.06, 0.28)); g.add(esfera(0.05, negro, 0.11, 2.06, 0.28));
    var nar = malla(new T.ConeGeometry(0.06, 0.32, 8), mat('zanahoria', 0xff7a1a), 0, 1.98, 0.42); nar.rotation.x = Math.PI / 2; g.add(nar);
    [1.25, 1.42, 1.6].forEach(function (y) { g.add(esfera(0.045, negro, 0, y, 0.44)); });
    var bufanda = malla(new T.TorusGeometry(0.3, 0.07, 8, 18), mat('bufanda', 0xc81d2a), 0, 1.72, 0); bufanda.rotation.x = Math.PI / 2; g.add(bufanda);
    g.add(cil(0.22, 0.22, 0.34, negro, 0, 2.4, 0)); g.add(cil(0.34, 0.34, 0.04, negro, 0, 2.24, 0));
    var brazo = cil(0.03, 0.03, 0.8, mat('tronco', 0x5a3a1e), -0.7, 1.5, 0); brazo.rotation.z = 1.0; g.add(brazo);
    var brazo2 = brazo.clone(); brazo2.position.x = 0.7; brazo2.rotation.z = -1.0; g.add(brazo2);
    return g;
  }

  // bastón de caramelo
  function baston() {
    var cur = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(0, 1.2, 0), new T.Vector3(0, 1.6, 0), new T.Vector3(0.18, 1.85, 0), new T.Vector3(0.4, 1.7, 0), new T.Vector3(0.42, 1.45, 0)]);
    return malla(new T.TubeGeometry(cur, 30, 0.09, 8), new T.MeshStandardMaterial({ map: rayas(), roughness: 0.4 }));
  }

  // ---------- PAPÁ NOEL ----------
  function papaNoel() {
    var g = new T.Group(), rojo = mat('noelRojo', 0xc0141f, { roughness: 0.6 }), blanco = mat('piel', 0xfafafa, { roughness: 0.95 }), negro = mat('cuero', 0x1b1b1b, { roughness: 0.5 }), cara = mat('cara', 0xf0c2a0);
    g.add(esfera(0.55, rojo, 0, 0.7, 0, 1, 1.05, 0.95));                       // barriga
    var cinto = malla(new T.TorusGeometry(0.52, 0.07, 8, 22), negro, 0, 0.62, 0); cinto.rotation.x = Math.PI / 2; g.add(cinto);
    g.add(malla(new T.BoxGeometry(0.2, 0.16, 0.06), mat('oro', 0xe2b04a, { metalness: 0.7, roughness: 0.3 }), 0, 0.62, 0.55));
    g.add(cil(0.07, 0.07, 0.75, blanco, 0, 0.85, 0.47)).rotation.x = 0.35;     // tira blanca del abrigo
    g.add(esfera(0.3, cara, 0, 1.42, 0.02));                                    // cabeza
    g.add(esfera(0.3, blanco, 0, 1.24, 0.12, 1.05, 1.15, 0.85));               // barba
    g.add(esfera(0.07, mat('nariz', 0xe8957a), 0, 1.44, 0.3));
    g.add(esfera(0.035, negro, -0.1, 1.52, 0.27)); g.add(esfera(0.035, negro, 0.1, 1.52, 0.27));
    g.add(esfera(0.12, blanco, -0.09, 1.36, 0.27, 1.3, 0.6, 0.8)); g.add(esfera(0.12, blanco, 0.09, 1.36, 0.27, 1.3, 0.6, 0.8)); // bigote
    var gorro = malla(new T.ConeGeometry(0.29, 0.62, 16), rojo, 0, 1.86, -0.04); gorro.rotation.x = -0.35; gorro.rotation.z = 0.3; g.add(gorro);
    var borde = malla(new T.TorusGeometry(0.27, 0.07, 8, 20), blanco, 0, 1.62, 0); borde.rotation.x = Math.PI / 2; g.add(borde);
    g.add(esfera(0.09, blanco, 0.17, 2.08, -0.22));                            // pompón
    [-1, 1].forEach(function (s) {                                             // brazos hacia las riendas
      var b = cil(0.12, 0.11, 0.62, rojo, s * 0.48, 0.95, 0.22); b.rotation.x = -1.1; b.rotation.z = s * 0.35; g.add(b);
      g.add(esfera(0.11, negro, s * 0.36, 0.86, 0.52));
    });
    return g;
  }

  // ---------- TRINEO ----------
  function trineo() {
    var g = new T.Group(), rojo = mat('trineoRojo', 0xa8121c, { roughness: 0.45, metalness: 0.15 }), oro = mat('oro', 0xe2b04a, { metalness: 0.7, roughness: 0.3 });
    // perfil de lado con la punta curva delante
    var p = new T.Shape();
    p.moveTo(-1.5, 0.35); p.lineTo(1.0, 0.35); p.quadraticCurveTo(1.75, 0.35, 1.8, 1.0); p.quadraticCurveTo(1.85, 1.45, 1.5, 1.45);
    p.quadraticCurveTo(1.3, 1.45, 1.3, 1.15); p.lineTo(0.6, 0.95); p.lineTo(-0.9, 0.95); p.quadraticCurveTo(-1.2, 1.9, -1.55, 1.85); p.lineTo(-1.5, 0.35);
    var cuerpo = malla(new T.ExtrudeGeometry(p, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 14 }), rojo);
    cuerpo.rotation.y = -Math.PI / 2; cuerpo.position.x = -0.75; g.add(cuerpo);  // la punta mira hacia +z
    // filo dorado arriba
    [-0.8, 0.8].forEach(function (x) { var f = cil(0.05, 0.05, 2.5, oro, x, 1.0, -0.3); f.rotation.x = Math.PI / 2; g.add(f); });
    // asiento (cojín) y respaldo
    g.add(malla(new T.BoxGeometry(1.4, 0.2, 1.0), mat('cojin', 0x2c5d2f), 0, 0.98, -0.75));
    // patines dorados
    [-0.65, 0.65].forEach(function (x) {
      var cur = new T.CatmullRomCurve3([new T.Vector3(x, 0.08, -1.7), new T.Vector3(x, 0.05, 0), new T.Vector3(x, 0.08, 1.6), new T.Vector3(x, 0.4, 2.1), new T.Vector3(x, 0.75, 1.95), new T.Vector3(x, 0.6, 1.7)]);
      g.add(malla(new T.TubeGeometry(cur, 40, 0.07, 8), oro));
      [-1.0, 0.0, 1.0].forEach(function (z) { g.add(cil(0.04, 0.04, 0.32, oro, x, 0.22, z)); });
    });
    // saco de regalos detrás
    var saco = esfera(0.6, mat('saco', 0x7a4a24, { roughness: 0.95 }), 0.05, 1.55, -1.25, 1, 1.15, 0.95); g.add(saco);
    g.add(cil(0.1, 0.18, 0.3, mat('saco', 0x7a4a24), 0.05, 2.25, -1.25));
    g.add(regalo(0.45, 0.4, 0.45, 0x2a62d8, 0xf2c230).translateX(-0.3).translateY(1.6).translateZ(-0.55));
    var rg = regalo(0.35, 0.35, 0.35, 0x2c8a3e, 0xd1192e); rg.position.set(0.4, 1.95, -0.8); rg.rotation.y = 0.5; g.add(rg);
    var pn = papaNoel(); pn.position.set(0, 0.95, -0.25); g.add(pn);
    return g;
  }

  // ---------- RENO ----------
  function reno(guia) {
    var g = new T.Group(), cafe = mat('reno', 0x8a5a33, { roughness: 0.85 }), claro = mat('renoClaro', 0xd9b48a), oscuro = mat('asta', 0x4b3420), oro = mat('oro', 0xe2b04a, { metalness: 0.7, roughness: 0.3 });
    g.add(esfera(0.42, cafe, 0, 1.0, 0, 0.85, 0.8, 1.6));
    g.add(esfera(0.3, claro, 0, 0.92, 0.25, 0.7, 0.6, 0.9));                   // pecho claro
    [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]].forEach(function (q) { g.add(cil(0.07, 0.05, 0.8, cafe, q[0], 0.4, q[1])); g.add(cil(0.07, 0.07, 0.08, oscuro, q[0], 0.04, q[1])); });
    var cuello = cil(0.15, 0.2, 0.6, cafe, 0, 1.38, 0.55); cuello.rotation.x = 0.6; g.add(cuello);
    g.add(esfera(0.22, cafe, 0, 1.68, 0.78, 0.85, 0.85, 1.25));
    g.add(esfera(0.12, claro, 0, 1.62, 1.0, 0.9, 0.8, 1));
    var n = esfera(guia ? 0.09 : 0.06, guia ? new T.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff0000, emissiveIntensity: 1.2 }) : oscuro, 0, 1.64, 1.1); g.add(n); if (guia) nariz = n;
    [-1, 1].forEach(function (s) {                                             // astas ramificadas
      var a = cil(0.025, 0.035, 0.5, oscuro, s * 0.13, 1.98, 0.7); a.rotation.z = -s * 0.4; g.add(a);
      var b = cil(0.02, 0.025, 0.3, oscuro, s * 0.3, 2.2, 0.68); b.rotation.z = -s * 1.0; g.add(b);
      var d = cil(0.02, 0.025, 0.25, oscuro, s * 0.2, 2.18, 0.82); d.rotation.x = 0.7; g.add(d);
      var o = esfera(0.07, cafe, s * 0.17, 1.82, 0.68, 0.6, 1, 0.4); g.add(o);
    });
    var collar = malla(new T.TorusGeometry(0.2, 0.04, 6, 16), mat('collar', 0xa8121c), 0, 1.28, 0.42); collar.rotation.x = 1.0; g.add(collar);
    g.add(esfera(0.06, oro, 0, 1.15, 0.55));                                   // cascabel
    g.add(esfera(0.07, mat('renoClaro', 0xd9b48a), 0, 1.15, -0.68));            // colita
    return g;
  }

  // ---------- manchas de NIEVE en el suelo (textura pintada aquí, borde irregular) ----------
  function texNieve() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d'), sem = 77;
    var az = function () { sem = (Math.imul(1664525, sem) + 1013904223) >>> 0; return sem / 4294967296; };
    for (var i = 0; i < 70; i++) {
      var a = az() * Math.PI * 2, d = Math.pow(az(), 0.7) * 40, r = 10 + az() * 18, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d;
      var gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(250,252,255,0.75)'); gr.addColorStop(1, 'rgba(250,252,255,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    var t = new T.CanvasTexture(cv); return t;
  }
  function nieve(c, rincon) {
    var mt = new T.MeshLambertMaterial({ map: texNieve(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, color: 0xf6f9ff });
    var geo = new T.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    var sitios = [], sem = 2512, az = function () { sem = (Math.imul(1664525, sem) + 1013904223) >>> 0; return sem / 4294967296; };
    // bajo el árbol y el trineo: nieve espesa
    var base = [[0, 0, 11], [5, 0.3, 9], [10.5, 0.5, 8.5], [15, 0, 7]];
    base.forEach(function (q) { var v = new T.Vector3(q[0], 0, q[1]); rincon.updateMatrixWorld(true); v.applyMatrix4(rincon.matrixWorld); sitios.push([v.x, v.z, q[2], az() * 6]); });
    // por toda la villa: manchas sueltas en el pasto y a los lados de las calles (no encima de los edificios)
    for (var i = 0; i < 2500 && sitios.length < 150; i++) {
      var la = (az() - 0.5) * 2 * c.R, lb = (az() - 0.5) * 2 * c.R, p = c.aMundo(la, lb);
      var mx = (p[0] - c.forma.cx) / c.forma.rx, mz = (p[1] - c.forma.cz) / c.forma.rz; if (c.formaD2(mx, mz) > 0.97) continue;
      if (Math.hypot(la, lb) < c.COLINA.foso1 + 1) continue;
      var lejos = true; for (var s = 0; s < c.slots.length; s++) { var sl = c.slots[s]; if (sl.campo) continue; if (Math.hypot(sl.pos.x - p[0], sl.pos.z - p[1]) < 5.2) { lejos = false; break; } }
      if (!lejos) continue;
      sitios.push([p[0], p[1], 2.5 + az() * 4.5, az() * 6]);
    }
    var im = new T.InstancedMesh(geo, mt, sitios.length), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e = new T.Euler(), v3 = new T.Vector3(), sc = new T.Vector3();
    sitios.forEach(function (q, j) { e.set(0, q[3], 0); q4.setFromEuler(e); v3.set(q[0], 0.07 + (j % 5) * 0.004, q[1]); sc.set(q[2] * (0.8 + az() * 0.5), 1, q[2]); m4.compose(v3, q4, sc); im.setMatrixAt(j, m4); });
    im.receiveShadow = true; im.raycast = function () {}; im.renderOrder = 1; G.add(im);
  }

  // ---------- v14.82: modelos 3D hechos en Tripo (árbol, trineo con Papá Noel, reno). Mientras cargan (o si fallan) se ven los dibujados aquí ----------
  var PROC = { arbol: null, trineo: null, riendas: [] }, modelosListos = 0, matsArbol = [];
  function ver(VER) { return '?v=' + (window.VERSION_MODELOS || window.VERSION_JUEGO || 1) + '-' + VER; }
  function aLambert(raiz) {
    raiz.traverse(function (o) {
      if (!o.isMesh) return;
      var vie = o.material, mp = vie && vie.map;
      var nu = new T.MeshLambertMaterial({ map: mp || null, color: mp ? 0xffffff : (vie && vie.color ? vie.color.getHex() : 0xffffff) });
      if (mp) { nu.emissive = new T.Color(0x4a4a4a); nu.emissiveMap = mp; }
      o.material = nu; o.castShadow = true; o.receiveShadow = true; o.raycast = function () {};
      if (vie && vie.dispose) vie.dispose();
    });
  }
  // escala el modelo a un alto (o largo) y lo deja parado sobre el suelo, centrado
  function ajustar(raiz, medida, eje) {
    var b = new T.Box3().setFromObject(raiz), s = new T.Vector3(); b.getSize(s);
    var k = medida / (eje === 'largo' ? Math.max(s.x, s.z) : s.y); raiz.scale.multiplyScalar(k);
    b.setFromObject(raiz); var cen = new T.Vector3(); b.getCenter(cen);
    raiz.position.x -= cen.x; raiz.position.z -= cen.z; raiz.position.y -= b.min.y;
    var env = new T.Group(); env.add(raiz); return env;
  }
  function cargarModelos() {
    if (!T.GLTFLoader) return;
    var ld = new T.GLTFLoader(), VER = '1482';
    ld.load('modelos/navidad_arbol.glb' + ver(VER), function (gl) {
      var m = gl.scene; aLambert(m); m.traverse(function (o) { if (o.isMesh) matsArbol.push(o.material); }); var e = ajustar(m, 11.5);
      var pa = PROC.arbol; pa.visible = false; e.position.copy(pa.position); pa.parent.add(e); modelosListos++; // aparte: el dibujado está girado
      luces = luces.filter(function (im) { for (var o = im; o; o = o.parent) if (o === pa) return false; return true; }); estrella = null;
    }, undefined, function () {});
    ld.load('modelos/navidad_trineo.glb' + ver(VER), function (gl) {
      var m = gl.scene; aLambert(m);
      var b = new T.Box3().setFromObject(m), s = new T.Vector3(); b.getSize(s); if (s.x > s.z) m.rotation.y = -Math.PI / 2; // su largo a lo largo de +z, como el trineo dibujado
      var e = ajustar(m, 4.6, 'largo');
      PROC.trineo.children.forEach(function (ch) { ch.visible = false; }); PROC.trineo.add(e); modelosListos++;
    }, undefined, function () {});
    ld.load('modelos/navidad_reno.glb' + ver(VER), function (gl) {
      var m = gl.scene; aLambert(m); var e = ajustar(m, 2.3);
      renos.forEach(function (r, i) { r.g.children.forEach(function (ch) { ch.visible = false; }); var cl = e.clone(); cl.rotation.y = (i % 2 ? 0.08 : -0.08); r.g.add(cl); });
      PROC.riendas.forEach(function (rd) { rd.visible = false; }); modelosListos++;
    }, undefined, function () {});
  }

  // halos: un brillo suave alrededor de cada foquito, que de noche se enciende (luz que "alumbra")
  var halos = [];
  function halo(base, r, color) {
    var im = new T.InstancedMesh(new T.SphereGeometry(r, 8, 6), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), base.count);
    var m4 = new T.Matrix4(), col = new T.Color();
    for (var i = 0; i < base.count; i++) { base.getMatrixAt(i, m4); im.setMatrixAt(i, m4); if (base.instanceColor) { base.getColorAt(i, col); im.setColorAt(i, col); } }
    im.raycast = function () {}; im.renderOrder = 3; im.frustumCulled = false; base.parent.add(im); halos.push(im); return im;
  }
  // ---------- v14.82: renos de luces (esculturas de alambre dorado con foquitos) en el pasto de la villa ----------
  var focos = [], grande = false, ultC = null; // v15.02: con la Navidad medieval (tk-navidad2.js) los renos de luces salen más grandes
  function renoDeLuz(pasta) {
    var g = new T.Group(), trazos = [], V = function (x, y, z) { return new T.Vector3(x, y, z); };
    [-0.26, 0.26].forEach(function (z) { var pts = []; for (var i = 0; i <= 16; i++) { var a = i / 16 * Math.PI * 2; pts.push(V(Math.cos(a) * 0.85, 1.35 + Math.sin(a) * 0.36, z)); } trazos.push(pts); });
    [[0.55, 0.24], [0.55, -0.24], [-0.6, 0.24], [-0.6, -0.24]].forEach(function (q) { trazos.push([V(q[0], 1.1, q[1]), V(q[0] + 0.05, 0.55, q[1]), V(q[0] - 0.02, 0, q[1])]); });
    var cab = [V(0.7, 1.5, 0), V(0.95, 1.95, 0), V(1.05, 2.12, 0), V(1.45, 2.0, 0), V(1.42, 2.16, 0), V(1.08, 2.28, 0), V(0.92, 2.1, 0)];
    var astas = [];
    [-1, 1].forEach(function (s) {
      astas.push([V(1.05, 2.26, s * 0.1), V(1.0, 2.6, s * 0.22), V(0.92, 2.95, s * 0.34)]);
      astas.push([V(1.0, 2.5, s * 0.18), V(1.25, 2.72, s * 0.26)]);
      astas.push([V(0.96, 2.78, s * 0.29), V(0.7, 2.98, s * 0.3)]);
    });
    var cola = [V(-0.85, 1.48, 0), V(-1.02, 1.62, 0)];
    var cabeza = new T.Group(); cabeza.position.set(0.7, 1.5, 0); g.add(cabeza);
    var orilla = function (lista, padre, off) {
      lista.forEach(function (pts) {
        var p2 = pts.map(function (p) { return off ? p.clone().sub(off) : p; });
        var cur = new T.CatmullRomCurve3(p2), largo = cur.getLength();
        padre.add(new T.Mesh(new T.TubeGeometry(cur, Math.max(4, Math.round(largo * 8)), grande ? 0.05 : 0.022, 5), grande ? mat('alambreG', 0xf0a81c, { metalness: 0.1, roughness: 0.4 }) : mat('alambre', 0xc89a3a, { metalness: 0.6, roughness: 0.4 })));
        var n = Math.max(2, Math.round(largo / 0.1)); for (var i = 0; i <= n; i++) focos.push({ padre: padre, p: cur.getPoint(i / n) });
      });
    };
    orilla(trazos.concat([cola]), g); orilla([cab].concat(astas), cabeza, cabeza.position);
    if (pasta) cabeza.rotation.z = -0.75; // este baja la cabeza a comer pasto
    return g;
  }
  function renosDeLuz(c) {
    ultC = c;
    // en la franja de pasto del otro lado del castillo, frente al árbol (lado +b), mirando hacia el castillo
    var giroBase = Math.atan2(-c.ejeU.z, c.ejeU.x), hechos = 0;
    [[-44, 18.5, 0], [-39.5, 20, 1], [-35, 17.5, 0], [-30.5, 19, 1]].forEach(function (q, k) {
      var p = c.aMundo(q[0], q[1]); if (!c.libre(p[0], p[1])) return;
      var rn = renoDeLuz(q[2] === 1); rn.position.set(p[0], 0.02, p[1]); rn.rotation.y = giroBase + (k % 2 ? 0.35 : -0.25); rn.scale.setScalar((1.0 + (k % 3) * 0.08) * (grande ? 1.75 : 1)); rn.userData.renosLuz = 1; G.add(rn); hechos++;
    });
    if (!focos.length) return;
    G.updateMatrixWorld(true);
    var geo = new T.SphereGeometry(0.06, 6, 5), m4 = new T.Matrix4(), v = new T.Vector3();
    focosIM = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xffe9b0, toneMapped: false }), focos.length);
    var inv = new T.Matrix4().copy(G.matrixWorld).invert();
    focos.forEach(function (f, j) { f.padre.updateMatrixWorld(true); v.copy(f.p).applyMatrix4(f.padre.matrixWorld).applyMatrix4(inv); m4.makeTranslation(v.x, v.y, v.z); focosIM.setMatrixAt(j, m4); });
    focosIM.raycast = function () {}; focosIM.userData.renosLuz = 1; G.add(focosIM); halo(focosIM, 0.15, 0xc77a10).userData.renosLuz = 1;
  }
  var focosIM = null;
  function renosGrandes(v) { // rehace solo los renos de luces con el otro tamaño
    if (!G || !ultC || grande === !!v) return; grande = !!v;
    G.children.filter(function (o) { return o.userData.renosLuz; }).forEach(function (o) { G.remove(o); var i = halos.indexOf(o); if (i >= 0) halos.splice(i, 1); o.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); });
    focos = []; focosIM = null; renosDeLuz(ultC); G.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) o.raycast = function () {}; });
  }

  // ---------- v14.82: guirnaldas de pino con lazos rojos y foquitos colgando por dentro de la muralla ----------
  var guirnalda = null, murallaVista = null;
  function guirnaldas(c) {
    var mu = c.muralla && c.muralla(); if (!mu || mu === murallaVista) return; murallaVista = mu;
    if (guirnalda) { G.remove(guirnalda); guirnalda = null; }
    var f = c.forma, rc = new T.Raycaster(), abajo = new T.Vector3(0, -1, 0), o = new T.Vector3();
    mu.updateMatrixWorld(true);
    var ms = []; mu.traverse(function (o3) { if (o3.isMesh) ms.push(o3); }); // solo mallas: los sprites piden cámara
    var anclas = [], tramos = [], N = 120;
    // v15.14: las 2.520 alturas del muro de una sola pasada (antes, un rayo por cada una: paraba el juego varios segundos al entrar)
    var MS = [], PT = [], AL = null; for (var m0 = 0.94; m0 <= 1.18; m0 += 0.012) MS.push(m0);
    if (window.TKArranque) { for (var i0 = 0; i0 < N; i0++) { var t0 = i0 / N * Math.PI * 2; MS.forEach(function (q) { PT.push(f.cx + formaX(t0) * f.rx * q, f.cz + formaZ(t0) * f.rz * q); }); } AL = TKArranque.alturas(ms, PT, 60); }
    for (var i = 0; i < N; i++) {
      var t = i / N * Math.PI * 2;
      if ((f.puertas || []).some(function (pt) { var d = Math.atan2(Math.sin(t - pt), Math.cos(t - pt)); return Math.abs(d) < 0.16; })) { if (anclas.length) { tramos.push(anclas); anclas = []; } continue; }
      var alto = -1, mIn = 0, hits = [];
      if (AL) for (var j0 = 0; j0 < MS.length; j0++) { var y0 = AL[i * MS.length + j0]; hits.push([MS[j0], y0 > -Infinity ? y0 : -1]); if (y0 > alto) alto = y0; }
      else for (var m = 0.94; m <= 1.18; m += 0.012) {
        o.set(f.cx + formaX(t) * f.rx * m, 60, f.cz + formaZ(t) * f.rz * m); rc.set(o, abajo);
        var h = rc.intersectObjects(ms, false)[0]; hits.push([m, h ? h.point.y : -1]); if (h && h.point.y > alto) alto = h.point.y;
      }
      if (alto < 1) { if (anclas.length) { tramos.push(anclas); anclas = []; } continue; }
      for (var k = 0; k < hits.length; k++) if (hits[k][1] > alto - 0.6) { mIn = hits[k][0]; break; }
      mIn -= 0.006;
      anclas.push(new T.Vector3(f.cx + formaX(t) * f.rx * mIn, alto - 0.35, f.cz + formaZ(t) * f.rz * mIn));
    }
    if (anclas.length) tramos.push(anclas);
    guirnalda = new T.Group(); guirnalda.name = 'guirnaldas';
    var verde = mat('guirn', 0x2f7d3a, { roughness: 0.9 }), rojo = mat('lazo', 0xc8142a, { roughness: 0.6 }), bombi = [], lazos = [];
    tramos.forEach(function (an) {
      if (an.length < 2) return;
      var pts = [];
      for (var j = 0; j < an.length - 1; j++) {
        var a = an[j], b = an[j + 1]; pts.push(a);
        var mid = a.clone().lerp(b, 0.5); mid.y -= 0.65; pts.push(mid);
      }
      pts.push(an[an.length - 1]);
      var cur = new T.CatmullRomCurve3(pts), n = pts.length * 6;
      guirnalda.add(new T.Mesh(new T.TubeGeometry(cur, n, 0.24, 7), verde));
      an.forEach(function (p) { lazos.push(p); });
      for (var q = 0; q < n; q++) if (q % 2) bombi.push(cur.getPoint(q / n));
    });
    var m4 = new T.Matrix4(), q4 = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    var ala = new T.SphereGeometry(0.42, 8, 6); ala.scale(1, 0.62, 0.45);
    var lz = new T.InstancedMesh(ala, rojo, lazos.length * 2);
    lazos.forEach(function (p, j) {
      var ang = Math.atan2(p.x - f.cx, p.z - f.cz);
      [-1, 1].forEach(function (s, k) {
        var e = new T.Euler(0, ang + Math.PI / 2, s * 0.5); q4.setFromEuler(e);
        var off = new T.Vector3(s * 0.36, 0.05, 0).applyEuler(new T.Euler(0, ang + Math.PI / 2, 0));
        m4.compose(p.clone().add(off), q4, sc); lz.setMatrixAt(j * 2 + k, m4);
      });
    });
    guirnalda.add(lz);
    var bulbo = new T.InstancedMesh(new T.SphereGeometry(0.12, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), bombi.length), col = new T.Color(), colL = [0xffd27a, 0xff5a4a, 0x7ad0ff, 0x8aff8a, 0xffd27a];
    bombi.forEach(function (p, j) { m4.makeTranslation(p.x, p.y - 0.2, p.z); bulbo.setMatrixAt(j, m4); bulbo.setColorAt(j, col.setHex(colL[j % colL.length])); });
    guirnalda.add(bulbo); luces.push(bulbo); halo(bulbo, 0.36, 0xffffff);
    guirnalda.traverse(function (o2) { if (o2.isMesh) { o2.raycast = function () {}; o2.castShadow = false; } });
    G.add(guirnalda);
  }

  // ---------- escena de Navidad en la esquina ----------
  function montar(c, escena) {
    G = new T.Group(); G.name = 'navidad';
    // v14.72 (dueño, con foto): en el pasto vacío detrás del castillo, junto a la muralla (lado sin parcela al fondo).
    // El árbol va al fondo y el trineo con los renos sigue la franja de pasto hacia el castillo.
    var A = -45, B = -18, w = c.aMundo(A, B);
    var rincon = new T.Group(); rincon.position.set(w[0], 0.02, w[1]); rincon.rotation.y = Math.atan2(-c.ejeU.z, c.ejeU.x); G.add(rincon); // su +x = hacia el castillo
    var arb = arbolGrande(11); rincon.add(arb); PROC.arbol = arb;
    // regalos alrededor del árbol
    [[1.9, 1.3, 0.8, 0.7, 0.8, 0xd1192e, 0xf2c230], [-1.4, 1.9, 0.6, 0.55, 0.6, 0x2a62d8, 0xe8e8f0], [2.2, -0.9, 0.55, 0.9, 0.55, 0x2c8a3e, 0xd1192e],
     [-1.9, -1.4, 0.9, 0.5, 0.7, 0xf2c230, 0xd1192e], [0.4, 2.4, 0.5, 0.45, 0.5, 0xb01ed0, 0xf2c230], [1.3, 2.5, 0.4, 0.35, 0.4, 0xe8e8f0, 0x2a62d8], [0.5, -2.5, 0.7, 0.6, 0.6, 0xd1192e, 0x2c8a3e], [3.0, 0.4, 0.45, 0.4, 0.45, 0x2a62d8, 0xd1192e]]
      .forEach(function (q, i) { var r = regalo(q[2], q[3], q[4], q[5], q[6]); r.position.set(q[0], 0, q[1]); r.rotation.y = i * 0.8; rincon.add(r); });
    // trineo con Papá Noel junto al árbol, y los renos tirando hacia el castillo
    var tr = trineo(); tr.position.set(6.2, 0, 0.6); tr.rotation.y = Math.PI / 2; rincon.add(tr); PROC.trineo = tr;
    [0, 1].forEach(function (fila) {
      [-0.55, 0.55].forEach(function (lado, k) {
        var r = reno(fila === 1 && k === 0); r.position.set(9.4 + fila * 2.0, 0, 0.6 + lado); r.rotation.y = Math.PI / 2; rincon.add(r); renos.push({ g: r, f: fila * 2 + k });
      });
    });
    [-0.55, 0.55].forEach(function (lado) {
      var cur = new T.CatmullRomCurve3([new T.Vector3(7.6, 1.0, 0.6 + lado * 0.6), new T.Vector3(8.8, 1.25, 0.6 + lado), new T.Vector3(11.5, 1.25, 0.6 + lado)]);
      var rd = malla(new T.TubeGeometry(cur, 20, 0.03, 6), mat('oro', 0xe2b04a, { metalness: 0.7, roughness: 0.3 })); rincon.add(rd); PROC.riendas.push(rd);
    });
    var m1 = muneco(); m1.position.set(4.0, 0, -3.2); m1.rotation.y = 1.2; rincon.add(m1);
    var m2 = muneco(); m2.scale.setScalar(0.75); m2.position.set(14.5, 0, -2.6); m2.rotation.y = 1.6; rincon.add(m2);
    [[-2.8, 3.0], [3.2, 3.3], [13.8, 3.0], [16.5, 0.4]].forEach(function (q, i) { var b = baston(); b.position.set(q[0], 0, q[1]); b.rotation.y = i * 1.3; rincon.add(b); });
    nieve(c, rincon);
    // luz cálida del árbol de noche
    if (luzNoche) { luzNoche.position.set(rincon.position.x, rincon.position.y + 5, rincon.position.z); } /* arranque rápido: la luz ya existe desde el menú (ver prepararLuz) */
    else { luzNoche = new T.PointLight(0xffc070, 0, 22, 1.6); luzNoche.position.set(0, 5, 0); rincon.add(luzNoche); }

    // pinitos con luces y bastones por la villa (en pasto libre, sin tapar nada)
    var sem = 1225, azar = function () { sem = (Math.imul(1664525, sem) + 1013904223) >>> 0; return sem / 4294967296; }, w2 = c.aMundo(-37, -18), puestos = [[w[0], w[1], 9], [w2[0], w2[1], 9]];
    for (var i = 0; i < 900 && pinos < 14; i++) {
      var la = (azar() - 0.5) * 2 * c.R * 0.9, lb = (azar() - 0.5) * 2 * c.R * 0.9, p = c.aMundo(la, lb);
      if (!c.libre(p[0], p[1]) || !c.libre(p[0] + 1.2, p[1]) || !c.libre(p[0] - 1.2, p[1]) || !c.libre(p[0], p[1] + 1.2) || !c.libre(p[0], p[1] - 1.2)) continue;
      if (puestos.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + 6; })) continue;
      var pi = pinito(azar() * 6); pi.position.set(p[0], 0.02, p[1]); pi.scale.setScalar(1.15 + azar() * 0.35); G.add(pi); puestos.push([p[0], p[1], 0]); pinos++;
      if (pinos % 3 === 0) { var bb = baston(); bb.position.set(p[0] + 1.3, 0.02, p[1] + 0.4); bb.scale.setScalar(0.8); G.add(bb); }
      if (pinos % 4 === 1) { var rr = regalo(0.5, 0.4, 0.5, [0xd1192e, 0x2a62d8, 0x2c8a3e][pinos % 3], 0xf2c230); rr.position.set(p[0] - 1.0, 0.02, p[1] + 0.7); G.add(rr); }
    }
    G.updateMatrixWorld(true); luces.slice().forEach(function (im) { halo(im, 0.26, 0xffffff); }); // pinitos y árbol: sus foquitos también alumbran
    renosDeLuz(c, puestos, azar);
    G.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) o.raycast = function () {}; }); // no se pueden tocar: no estorban a los edificios
    escena.add(G);
    cargarModelos();
    return true;
  }

  /* arranque rápido: la luz del árbol existe desde el menú (apagada). Si aparecía al entrar, había que preparar otra vez todos los programas de luz */
  function prepararLuz(x) { luzNoche = new T.PointLight(0xffc070, 0, 22, 1.6); luzNoche.position.set(0, 5, 0); x.escena.add(luzNoche); }
  function cadaFotograma(dt) {
    var x = window.__tkExtras, c = x && x.ciudad; if (!c || !T) return;
    if (window.TKPrepara && !luzNoche && !G && temporada()) prepararLuz(x);
    if (luzNoche && G && !G.visible) luzNoche.intensity = 0;
    var quiere = temporada() && !c.enMenu() && !c.enMundo() && (c.villa() || 0) === 0;
    if (!G) { if (!quiere) return; if (intentos++ > 600) return; try { montar(c, x.escena); } catch (e) { intentos = 9999; console.warn('TKNavidad', e); return; } }
    G.visible = quiere; if (!quiere) return;
    if (c.muralla && c.muralla() !== murallaVista) guirnaldas(c);
    t = (t + Math.max(0, Math.min(0.05, dt || 0))) % 10000;
    var k = c.noche ? c.noche() || 0 : 0, turno = Math.floor(t * 1.6) % 2;
    luces.forEach(function (im, i) { im.visible = (i % 2 === turno) || i >= 2 || Math.sin(t * 3 + i) > -0.6; });
    if (focosIM) { var br = 0.8 + k * 0.25 + Math.sin(t * 2.4) * 0.1; focosIM.material.color.setRGB(1 * br, 0.72 * br, 0.28 * br); }
    halos.forEach(function (h, i) { h.visible = k > 0.03; h.material.opacity = k * (0.5 + Math.sin(t * 3 + i) * 0.12); });
    if (matsArbol.length) { var em = 0x4a / 255 + k * (0.5 + Math.sin(t * 2) * 0.05); matsArbol.forEach(function (mt) { mt.emissive.setRGB(em * 1.1, em, em * 0.8); }); } // de noche el árbol brilla con sus faroles
    if (estrella) { estrella.rotation.y = Math.sin(t * 0.8) * 0.5; estrella.material.emissiveIntensity = 0.7 + k * 1.2 + Math.sin(t * 3) * 0.2; }
    if (nariz) nariz.material.emissiveIntensity = 0.8 + Math.max(0, Math.sin(t * 4)) * 1.5;
    renos.forEach(function (r) { r.g.position.y = Math.max(0, Math.sin(t * 2.2 + r.f)) * 0.04; });
    if (luzNoche) luzNoche.intensity = k * (x.calidad && x.calidad() === 'alta' ? 3.2 : 2.4); // v14.82: el árbol alumbra su rincón de noche
  }
  (function enganchar() {
    if (!window.TKExtras) window.TKExtras = { cadaFotograma: function () {} };
    var antes = TKExtras.cadaFotograma;
    TKExtras.cadaFotograma = function (dt) { antes(dt); try { cadaFotograma(dt); } catch (e) { if (!enganchar.av) { enganchar.av = 1; console.warn('TKNavidad', e); } } };
  })();
  window.TKNavidad = { estado: function () { return { temporada: temporada(), montado: !!G, visible: !!(G && G.visible), pinos: pinos, luces: luces.length }; }, renosGrandes: renosGrandes, grupo: function () { return G; } };
})();
