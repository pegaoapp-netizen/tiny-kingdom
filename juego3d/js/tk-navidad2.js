/* v15.02 · NAVIDAD MEDIEVAL (dueño, 24-dic-2026, documento «Decoración Navidad»): abeto grande junto a la fuente con cinta granate, bolas granates y
   doradas y estrella; telas granates, guirnaldas de abeto y coronas en muralla, castillo y edificios; faroles con llama, abetos nevados y puestos
   festivos; nieve en tejados y bordes; copos y Papá Noel volando. Todas las luces son doradas y suaves.
   Va APARTE: objetos sueltos en el grupo «navidad2». No toca edificios, parcelas, cámara ni la partida. Al apagarla todo vuelve a verse igual que antes
   (la nieve es un tinte con fuerza 0 y los adornos de tk-navidad.js reaparecen).
   Encender / apagar / fechas: dueño › Ajustes › «Decoración de Navidad» (usa los interruptores que ya existen, TK_SRV «funciones»: navidad2 y navidad2_MMDD_MMDD).
   v15.07 (dueño): sale encendida en todos los servidores, salvo donde se apague. Pruebas: ?navidad2=1 / ?navidad2=0 · TKNavidad2.estado() */
(function () {
  var T = window.THREE; if (!T) return;
  var forzar = (location.search.match(/[?&]navidad2=([01])(?:&|$)/) || [])[1];
  function funciones() { var i = window.TK_SRV && TK_SRV.info && TK_SRV.info(); return (i && i.funciones) || {}; }
  function fechasDe(f) { for (var k in f) { var m = /^navidad2_(\d{4})_(\d{4})$/.exec(k); if (m && f[k]) return [m[1], m[2]]; } return ['1201', '0106']; }
  function enFecha(r, d) { var h = ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); return r[0] <= r[1] ? h >= r[0] && h <= r[1] : h >= r[0] || h <= r[1]; }
  function toca() {
    if (forzar === '1') return true; if (forzar === '0') return false;
    return !!(window.TK_SRV && TK_SRV.activo('navidad2')) && enFecha(fechasDe(funciones()), new Date());
  }
  var U = { nieve: { value: 0 }, t: { value: 0 }, alfa: { value: 0 }, escala: { value: 1 }, noche: { value: 0 }, alto: { value: 800 } };
  var G = null, t = 0, fallos = 0, espera = 0, tareas = [], sem = 2412;
  function az() { sem = (Math.imul(1664525, sem) + 1013904223) >>> 0; return sem / 4294967296; }
  function X() { return window.__tkExtras; }
  function V(x, y, z) { return new T.Vector3(x, y, z); }

  // ---------- 1. NIEVE sobre todo lo que mira al cielo ----------
  var vistos = new WeakMap(), nParches = 0;
  var RUIDO = 'float nvH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
    'float nvN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nvH(i), nvH(i + vec2(1.0, 0.0)), f.x), mix(nvH(i + vec2(0.0, 1.0)), nvH(i + vec2(1.0, 1.0)), f.x), f.y); }\n';
  function parchar(m, agua) {
    var calle = !agua && m.polygonOffset && m.polygonOffsetFactor <= -2; // losas y bordillos: casi sin nieve, para que los caminos se lean
    var antes = m.onBeforeCompile, claveAntes = m.customProgramCacheKey, propia = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    var clave = (propia ? String(claveAntes.call(m)) : String(antes)) + (agua ? '|nvA' : calle ? '|nvC' : '|nv');
    m.onBeforeCompile = function (sh, r) {
      antes.call(this, sh, r);
      sh.uniforms.uNieve = U.nieve;
      sh.vertexShader = 'varying vec3 vNvP; varying vec3 vNvN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' +
        ' vec4 nvP = vec4(transformed, 1.0); vec3 nvN0 = objectNormal;\n#ifdef USE_INSTANCING\n nvP = instanceMatrix * nvP; nvN0 = mat3(instanceMatrix) * nvN0;\n#endif\n' +
        ' vNvP = (modelMatrix * nvP).xyz; vNvN = mat3(modelMatrix) * nvN0;');
      sh.fragmentShader = 'uniform float uNieve; varying vec3 vNvP; varying vec3 vNvN;\n' + RUIDO + sh.fragmentShader.replace(agua ? '#include <output_fragment>' : '#include <color_fragment>', agua ?
        // hielo: agua clara y quieta, con vetas blancas y nieve en las orillas
        ' float nvA = nvN(vNvP.xz * 0.55) * 0.6 + nvN(vNvP.xz * 1.7 + 9.0) * 0.4; float nvV = 1.0 - smoothstep(0.0, 0.05, abs(nvN(vNvP.xz * 0.8 + 31.0) - 0.5));\n' +
        ' vec3 nvHielo = mix(vec3(0.42, 0.66, 0.82), vec3(0.86, 0.94, 1.0), smoothstep(0.35, 0.75, nvA)) + nvV * 0.12;\n' +
        ' outgoingLight = mix(outgoingLight, nvHielo * clamp(dot(outgoingLight, vec3(0.45)) + 0.32, 0.25, 1.0), 0.4 * uNieve);\n#include <output_fragment>' :
        '#include <color_fragment>\n float nvG = nvN(vNvP.xz * 0.13) * 0.55 + nvN(vNvP.xz * 0.47 + 5.0) * 0.3 + nvN(vNvP.xz * 2.1) * 0.15;\n' +
        ' float nvUp = vNvN.y / max(length(vNvN), 0.0001); float nvAlto = step(0.75, vNvP.y);\n' +
        // suelo: a manchas grandes, se deja ver algo de pasto y las calles; en alto (tejados, almenas, copas): arriba blanco y abajo su color
        ' float nvS = mix(smoothstep(' + (calle ? '0.60, 0.80' : '0.47, 0.62') + ', nvG) * smoothstep(0.75, 0.95, nvUp) * 0.93, smoothstep(0.45, 0.8, nvUp + (nvN(vNvP.xz * 1.6 + vNvP.y) - 0.5) * 0.6) * 0.82, nvAlto);\n' +
        ' diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.97, 1.22) * (0.93 + 0.1 * nvN(vNvP.xz * 5.0)), nvS * uNieve);');
    };
    m.customProgramCacheKey = function () { return clave; };
    m.needsUpdate = true; nParches++;
  }
  function nevar(escena) {
    (function baja(o) {
      if (o.name === 'navidad' || o.name === 'navidad2' || o.isSkinnedMesh || o.isSprite) return;
      if (o.isMesh && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        var v = vistos.get(m) || 0; if (v === 2) return;
        if (!(m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial)) { vistos.set(m, 2); return; }
        if (v === 0) { vistos.set(m, 1); return; } // la primera vez solo se apunta: así los gráficos premium le ponen antes lo suyo
        vistos.set(m, 2);
        var agua = /^agua/.test(String(Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''));
        if (!agua && m.transparent && m.opacity < 0.9) return;
        parchar(m, agua);
      });
      for (var i = 0; i < o.children.length; i++) baja(o.children[i]);
    })(escena);
  }

  // ---------- piezas: todo lo macizo va fundido con color por vértice (una llamada) y todo lo de agujas de abeto con una textura (otra) ----------
  var GRANATE = 0x64101a, ORO = 0xd9a13a, MADERA = 0x6b4526, HIERRO = 0x2b2723, PIEDRA = 0x8d867a, CREMA = 0xe9dcc0;
  var M_SOLIDO = null, M_AGUJA = null, M_NEVADO = null;
  function quieta(o, sombra) { o.raycast = function () {}; o.castShadow = sombra !== false; o.receiveShadow = true; return o; }
  function Lote() { this.p = []; this.n = []; this.c = []; this.uv = []; }
  var _c = new T.Color();
  Lote.prototype.geo = function (g, color, m4) { // añade una geometría con un color
    var a = g.index ? g.toNonIndexed() : g; if (m4) a.applyMatrix4(m4); var p = a.attributes.position.array, n = a.attributes.normal.array; _c.setHex(color);
    for (var i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(_c.r, _c.g, _c.b); } g.dispose(); a.dispose();
  };
  Lote.prototype.tri = function (a, b, c, n, ca, cb, cc) { var s = this; [[a, ca], [b, cb], [c, cc]].forEach(function (q) { s.p.push(q[0].x, q[0].y, q[0].z); s.n.push(n.x, n.y, n.z); s.c.push(q[1].r, q[1].g, q[1].b); }); };
  // rama de abeto: tarjeta que nace en «o», va hacia «d» (largo) con ancho «w»; «luz» es la normal que da volumen suave
  Lote.prototype.rama = function (o, d, lado, w, luz, tono) {
    var a = o.clone().addScaledVector(lado, -w / 2), b = o.clone().addScaledVector(lado, w / 2), e = b.clone().add(d), f = a.clone().add(d), s = this;
    [[a, 0, 0], [b, 1, 0], [e, 1, 1], [a, 0, 0], [e, 1, 1], [f, 0, 1]].forEach(function (q) { s.p.push(q[0].x, q[0].y, q[0].z); s.n.push(luz.x, luz.y, luz.z); s.c.push(tono, tono, tono); s.uv.push(q[1], q[2]); });
  };
  Lote.prototype.fin = function () {
    var b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); b.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (this.uv.length) b.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); return b;
  };
  function M4(x, y, z, rx, ry, rz, sx, sy, sz) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), V(sx || 1, sy || sx || 1, sz || sx || 1)); }
  // textura de una rama con agujas (pintada aquí); nieve = cuánta lleva encima
  function texRama(nieve) {
    var L = 256, cv = document.createElement('canvas'); cv.width = cv.height = L; var x = cv.getContext('2d'); x.lineCap = 'round';
    function ramita(x0, y0, an, largo, k) {
      var n = Math.round(largo / 2.6);
      x.strokeStyle = '#3d2a18'; x.lineWidth = 3 * k; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(an) * largo, y0 + Math.sin(an) * largo); x.stroke();
      for (var i = 0; i < n; i++) { var f = i / n, px = x0 + Math.cos(an) * largo * f, py = y0 + Math.sin(an) * largo * f, l = (17 - 8 * f) * k * (0.8 + az() * 0.4);
        [-1, 1].forEach(function (s) { var b = an + s * (0.45 + az() * 0.95), v = 44 + az() * 62; x.strokeStyle = 'rgb(' + Math.round(v * 0.36) + ',' + Math.round(v) + ',' + Math.round(v * 0.5) + ')'; x.lineWidth = 2.6 * k; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); });
        if (az() < nieve * (0.35 + 1.1 * f)) { x.fillStyle = 'rgba(' + (228 + az() * 20 | 0) + ',' + (236 + az() * 14 | 0) + ',250,.95)'; x.beginPath(); x.ellipse(px, py, (5 + az() * 9) * k, (4 + az() * 6) * k, an, 0, 6.3); x.fill(); } }
    }
    // el tallo sube desde abajo (v=0 es el tronco) y saca ramitas a los lados
    for (var j = 0; j < 9; j++) { var y = L - 14 - j * 25, w = Math.min(108, 46 + Math.sin((j + 1) / 10 * 3.1416) * 78); ramita(L / 2, y + az() * 16 - 8, -0.35 - az() * 0.6, w * (0.75 + az() * 0.4), 0.8 + az() * 0.5); ramita(L / 2, y + az() * 16 - 8, -3.1416 + 0.35 + az() * 0.6, w * (0.75 + az() * 0.4), 0.8 + az() * 0.5); }
    ramita(L / 2, L - 2, -1.5708, L - 26, 1.25);
    var tx = new T.CanvasTexture(cv); tx.anisotropy = 4; return tx;
  }
  function materiales() {
    M_SOLIDO = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    M_AGUJA = new T.MeshLambertMaterial({ vertexColors: true, map: texRama(0.1), alphaTest: 0.35, side: T.DoubleSide });
    M_NEVADO = new T.MeshLambertMaterial({ vertexColors: true, map: texRama(0.5), alphaTest: 0.35, side: T.DoubleSide });
    // las dos caras de la aguja reciben la misma luz (si no, la de atrás sale negra)
    M_AGUJA.emissiveMap = M_AGUJA.map; [M_AGUJA, M_NEVADO].forEach(function (m) { m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif'); }; m.customProgramCacheKey = function () { return 'nv2Aguja'; }; });
  }
  // abeto con pisos de ramas caídas; devuelve además su perfil para colgarle adornos
  function abeto(L, S, x, y, z, alto, radio, pisos, porPiso) {
    var base = alto * 0.1;
    S.geo(new T.CylinderGeometry(alto * 0.012, alto * 0.03, alto * 0.95, 7), 0x4a3220, M4(x, y + alto * 0.475, z));
    S.geo(new T.ConeGeometry(radio * 0.55, alto * 0.8, 9), 0x12301b, M4(x, y + base + alto * 0.42, z));
    for (var i = 0; i < pisos; i++) {
      var f = i / (pisos - 1), r = radio * Math.pow(1 - f, 0.92) + radio * 0.07, yy = y + base + (alto - base) * f * 0.96, n = Math.max(5, Math.round(porPiso * (1 - f * 0.62)));
      for (var j = 0; j < n; j++) {
        var a = (j + (i % 2) * 0.5 + (az() - 0.5) * 0.35) / n * 6.2832, cx = Math.cos(a), cz = Math.sin(a), rr = r * (0.88 + az() * 0.22), cae = f > 0.9 ? -0.5 : 0.36 + az() * 0.16;
        var d = V(cx * rr, -rr * cae, cz * rr), luz = V(cx * 0.62, 0.78, cz * 0.62);
        L.rama(V(x, yy + rr * cae * 0.55, z), d, V(-cz, (az() - 0.5) * 0.4, cx), rr * 0.86 + 0.12, luz, 0.72 + az() * 0.35);
      }
    }
    return function (yy) { var f = Math.max(0, Math.min(1, (yy - y - base) / ((alto - base) * 0.96))); return radio * Math.pow(1 - f, 0.92) + radio * 0.07; };
  }
  // tira de tela granate entre dos puntos, con pliegues; fuera = hacia dónde mira
  function tela(S, a, b, caida, ancho, fuera) {
    var N = 12, K = 3, fila = []; var base = new T.Color(GRANATE);
    for (var i = 0; i <= N; i++) { var f = i / N, arco = 4 * f * (1 - f), p = a.clone().lerp(b, f), col = []; p.y -= caida * arco; var w = ancho * (0.42 + 0.58 * arco);
      for (var k = 0; k <= K; k++) { var g = k / K, pl = Math.sin(g * 9.4 + f * 5) * 0.5 + 0.5; col.push([p.clone().add(V(0, -w * g, 0)).addScaledVector(fuera, 0.1 + 0.12 * pl + 0.12 * arco * Math.sin(g * 3.14)), base.clone().multiplyScalar(0.62 + 0.62 * pl)]); } fila.push(col); }
    var n = fuera.clone().add(V(0, 0.55, 0)).normalize();
    for (i = 0; i < N; i++) for (k = 0; k < K; k++) { var q = fila[i][k], r = fila[i + 1][k], u = fila[i + 1][k + 1], v = fila[i][k + 1]; S.tri(q[0], r[0], u[0], n, q[1], r[1], u[1]); S.tri(q[0], u[0], v[0], n, q[1], u[1], v[1]); }
    // filo dorado
    for (i = 0; i < N; i++) { var e1 = fila[i][K][0], e2 = fila[i + 1][K][0], o = new T.Color(ORO), h = V(0, -0.09, 0); S.tri(e1, e2, e2.clone().add(h), n, o, o, o); S.tri(e1, e2.clone().add(h), e1.clone().add(h), n, o, o, o); }
  }
  function lazo(S, m, k) { // lazo de tela, mira a +z
    [-1, 1].forEach(function (s) {
      S.geo(new T.SphereGeometry(0.36 * k, 8, 6), GRANATE, m.clone().multiply(M4(s * 0.36 * k, 0.05 * k, 0, 0, 0, s * 0.42, 1, 0.6, 0.36)));
      S.geo(new T.BoxGeometry(0.2 * k, 0.95 * k, 0.05 * k), 0x520c15, m.clone().multiply(M4(s * 0.24 * k, -0.55 * k, 0, 0, 0, s * 0.3)));
    });
    S.geo(new T.SphereGeometry(0.16 * k, 7, 6), ORO, m.clone().multiply(M4(0, 0.04 * k, 0.1 * k)));
  }
  // guirnalda de abeto siguiendo puntos: matas de agujas alrededor de un cordón
  function mata(L, p, dir, k) { for (var q = 0; q < 2; q++) { var a = az() * 6.28, lat = V(Math.cos(a), Math.sin(a), Math.cos(a * 1.7)).normalize(), d = dir.clone().multiplyScalar(0.65).addScaledVector(lat, 0.75).normalize(); var side = V().crossVectors(d, lat); if (side.lengthSq() < 0.01) side.set(0, 1, 0); L.rama(p.clone().addScaledVector(d, -0.3 * k), d.clone().multiplyScalar(k), side.normalize(), k * 0.8, V(0.2, 0.95, 0.2), 1.1 + az() * 0.5); } }
  function guirnalda(L, S, pts, k, luces, cada) {
    if (pts.length < 2) return; var cur = new T.CatmullRomCurve3(pts), largo = cur.getLength(), n = Math.max(2, Math.round(largo / (k * 0.42)));
    S.geo(new T.TubeGeometry(cur, Math.max(4, Math.round(largo * 1.2)), k * 0.16, 5), 0x1b3f24);
    for (var i = 0; i <= n; i++) { var u = i / n, p = cur.getPointAt(u); mata(L, p, cur.getTangentAt(u), k); if (luces && i % cada === 0) luces.push([p.x, p.y - k * 0.12, p.z, 0.5]); }
  }
  function corona(L, S, m, r) { // corona de agujas con bayas y lazo, mira a +z
    var n = 22, sub = new Lote();
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832, p = V(Math.cos(a) * r, Math.sin(a) * r, 0), tg = V(-Math.sin(a), Math.cos(a), 0); for (var q = 0; q < 2; q++) { var d = tg.clone().multiplyScalar(0.8).add(V(Math.cos(a) * (q ? 0.5 : -0.4), Math.sin(a) * (q ? 0.5 : -0.4), 0.25)).normalize().multiplyScalar(r * 0.62); sub.rama(p.clone().addScaledVector(d, -0.4), d, V(Math.cos(a), Math.sin(a), 0.5).normalize(), r * 0.5, V(0, 0.75, 0.65), 1.35 + az() * 0.5); }
      if (i % 3 === 0) S.geo(new T.SphereGeometry(r * 0.12, 6, 5), i % 2 ? ORO : GRANATE, m.clone().multiply(M4(Math.cos(a) * r, Math.sin(a) * r, r * 0.2))); }
    S.geo(new T.TorusGeometry(r, r * 0.21, 6, 18), 0x2f6a3a, m.clone());
    var g = sub.fin(); g.applyMatrix4(m); var P = g.attributes.position.array, Q = g.attributes.normal.array; for (i = 0; i < P.length; i++) { L.p.push(P[i]); L.n.push(Q[i]); } L.c = L.c.concat(sub.c); L.uv = L.uv.concat(sub.uv); g.dispose();
    lazo(S, m.clone().multiply(M4(0, -r * 0.95, r * 0.3)), r * 0.85);
  }

  // ---------- luces doradas: TODAS en una nube de puntos (una llamada). De día, una gota de oro; de noche, además un resplandor suave que respira ----------
  // cada luz: [x, y, z, tamaño, llama(0/1)]
  function nubeLuces(l, padre) {
    if (!l.length) return null; var p = [], d = []; l.forEach(function (q) { p.push(q[0], q[1], q[2]); d.push(q[3], q[4] || 0, az()); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('dato', new T.Float32BufferAttribute(d, 3));
    var o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: U.t, n: U.noche, h: U.alto },
      vertexShader: 'attribute vec3 dato; uniform float t; uniform float n; uniform float h; varying float b; varying float ll; varying float fr; void main(){ ll = dato.y; b = mix(0.86 + 0.14 * sin(t * 1.3 + dato.z * 30.0), 0.82 + 0.1 * sin(t * 9.0 + dato.z * 40.0) + 0.08 * sin(t * 15.3 + dato.z * 90.0), ll); vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz *= 1.0 - 0.35 / max(-mv.z, 1.0); gl_Position = projectionMatrix * mv; float r = dato.x * mix(1.0, 2.6, n) * mix(1.0, 1.7, ll); fr = mix(1.0, 0.385, n); gl_PointSize = max(r * h * projectionMatrix[1][1] / gl_Position.w, 2.0); }',
      fragmentShader: 'uniform float n; varying float b; varying float ll; varying float fr; void main(){ vec2 q = gl_PointCoord - 0.5; q.y *= mix(1.0, 0.8, ll); float d = length(q) * 2.0; float nu = smoothstep(fr * 0.75, fr * 0.2, d); float ha = pow(max(0.0, 1.0 - d), 2.2) * (0.05 + 0.5 * n); vec3 oro = mix(vec3(1.0, 0.66, 0.22), vec3(1.0, 0.52, 0.14), ll); vec3 c = mix(oro, vec3(1.0, 0.92, 0.66), smoothstep(fr * 0.5, 0.0, d)); gl_FragColor = vec4((c * nu * (0.95 + 0.7 * n) + oro * ha) * b, nu); }' }));
    o.frustumCulled = false; o.raycast = function () {}; o.renderOrder = 4; (padre || G).add(o); return o;
  }
  // charcos de luz cálida en el suelo, solo de noche (una llamada)
  var charcos = null;
  function hacerCharcos(l) {
    var g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    charcos = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { n: U.noche, t: U.t },
      vertexShader: 'varying vec2 q; varying float f; void main(){ q = uv - 0.5; f = instanceMatrix[3][0] + instanceMatrix[3][2]; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float n; uniform float t; varying vec2 q; varying float f; void main(){ float d = max(0.0, 1.0 - length(q) * 2.0); gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * d * d * 0.8 * n * (0.93 + 0.07 * sin(t * 7.0 + f * 5.0)), 1.0); }' }), l.length);
    var m = new T.Matrix4(); l.forEach(function (q, i) { m.makeScale(q[3], 1, q[3]); m.setPosition(q[0], q[1], q[2]); charcos.setMatrixAt(i, m); });
    charcos.frustumCulled = false; charcos.raycast = function () {}; charcos.renderOrder = 2; G.add(charcos);
  }

  // ---------- 2. PLAZA: abeto grande junto a la fuente, regalos discretos y puestos festivos ----------
  var ARBOL = [33.6, 8.3], PUESTOS = [[28.9, 9.0], [45.6, 8.4], [45.6, -8.4]];
  function regalo(S, x, y, z, a, h, c1, c2, giro) {
    var m = M4(x, y, z, 0, giro);
    S.geo(new T.BoxGeometry(a, h, a), c1, m.clone().multiply(M4(0, h / 2, 0))); S.geo(new T.BoxGeometry(a * 1.03, h * 1.02, a * 0.14), c2, m.clone().multiply(M4(0, h / 2, 0))); S.geo(new T.BoxGeometry(a * 0.14, h * 1.02, a * 1.03), c2, m.clone().multiply(M4(0, h / 2, 0)));
    [-1, 1].forEach(function (s) { S.geo(new T.SphereGeometry(a * 0.14, 6, 5), c2, m.clone().multiply(M4(s * a * 0.13, h + a * 0.06, 0, 0, 0, s * 0.4, 1, 0.55, 0.5))); });
  }
  function granArbol(c, L, S, luces) {
    var w = c.aMundo(ARBOL[0], ARBOL[1]), x = w[0], z = w[1], H = 13.5, R = 3.7, i;
    S.geo(new T.CylinderGeometry(1.75, 1.95, 0.55, 12), PIEDRA, M4(x, 0.27, z)); S.geo(new T.CylinderGeometry(1.5, 1.5, 0.2, 12), 0xe8eef6, M4(x, 0.6, z));
    var perfil = abeto(L, S, x, 0.55, z, H, R, 19, 22), y0 = 2.0, y1 = H - 0.5;
    // cinta granate en espiral, con filo de oro
    var N = 170, vu = 5.2, ant = null, cg = new T.Color(GRANATE), co = new T.Color(ORO);
    for (i = 0; i <= N; i++) { var f = i / N, y = y0 + (y1 - y0) * Math.pow(f, 0.88), a = f * vu * 6.2832, r = perfil(y) * 1.0 + 0.05, an = 0.56 * (1 - f * 0.45), cx = Math.cos(a), cz = Math.sin(a), on = Math.sin(a * 5) * 0.09;
      var p = [V(x + cx * r, y + on, z + cz * r), V(x + cx * (r + 0.13), y + on - an, z + cz * (r + 0.13)), V(x + cx * (r + 0.14), y + on - an - 0.09, z + cz * (r + 0.14))], n = V(cx * 0.8, 0.6, cz * 0.8), br = cg.clone().multiplyScalar(0.9 + 0.35 * Math.sin(a * 5));
      if (ant) { S.tri(ant.p[0], p[0], p[1], n, ant.b, br, br); S.tri(ant.p[0], p[1], ant.p[1], n, ant.b, br, ant.b); S.tri(ant.p[1], p[1], p[2], n, co, co, co); S.tri(ant.p[1], p[2], ant.p[2], n, co, co, co); } ant = { p: p, b: br }; }
    // bolas granates y doradas, y luces
    for (i = 0; i < 92; i++) { var fb = (i + 0.5) / 92, yb = 1.5 + (H - 2.6) * (1 - Math.sqrt(1 - fb * 0.985)), ab = i * 2.39996, rb = perfil(yb) * 0.98; S.geo(new T.SphereGeometry(0.17 + az() * 0.07, 9, 7), i % 5 < 2 ? ORO : i % 5 < 4 ? 0x74121e : 0xb8862c, M4(x + Math.cos(ab) * rb, yb - 0.12, z + Math.sin(ab) * rb)); }
    for (i = 0; i < 230; i++) { var fl = (i + 0.5) / 230, yl = 1.3 + (H - 1.9) * (1 - Math.sqrt(1 - fl * 0.99)), al = i * 2.39996 + 1, rl = perfil(yl) * (0.94 + az() * 0.1); luces.push([x + Math.cos(al) * rl, yl, z + Math.sin(al) * rl, 0.3]); }
    // estrella de ocho puntas
    var ye = H + 1.15, az0 = c.cam.az;
    [0, Math.PI / 2].forEach(function (g2) { var sh = new T.Shape(); for (var e = 0; e < 10; e++) { var ra = e % 2 ? 0.38 : 0.98, an2 = e / 10 * 6.2832 + 1.5708; sh[e ? 'lineTo' : 'moveTo'](Math.cos(an2) * ra, Math.sin(an2) * ra); } S.geo(new T.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 1 }), 0xffc53d, M4(x, ye, z, 0, az0 + g2)); });
    luces.push([x + Math.sin(az0) * 0.4, ye, z + Math.cos(az0) * 0.4, 1.5]);
    // regalos discretos alrededor de la base
    var CR = [[0x7d1220, ORO], [0xd8c9a6, GRANATE], [0x24452d, ORO], [0x9a7a3a, GRANATE]];
    for (i = 0; i < 13; i++) { var ar = i / 13 * 6.2832 + az() * 0.2, q = CR[i % 4], ta = 0.5 + az() * 0.38, rr = 2.35 + az() * 0.55; regalo(S, x + Math.cos(ar) * rr, 0.08, z + Math.sin(ar) * rr, ta, ta * (0.6 + az() * 0.45), q[0], q[1], az() * 3); }
  }
  function puesto(S, L, x, z, giro, luces) { // puesto de madera con toldo a rayas granates y crema
    var m = M4(x, 0.05, z, 0, giro), P = function (g, col, a, b, d, rx, ry, rz) { S.geo(g, col, m.clone().multiply(M4(a, b, d, rx, ry, rz))); };
    [[-1.35, -0.8], [1.35, -0.8], [-1.35, 0.8], [1.35, 0.8]].forEach(function (q) { P(new T.BoxGeometry(0.15, q[1] < 0 ? 2.55 : 2.1, 0.15), MADERA, q[0], q[1] < 0 ? 1.27 : 1.05, q[1]); });
    P(new T.BoxGeometry(2.7, 0.12, 0.75), 0x8a5f36, 0, 1.0, 0.62); P(new T.BoxGeometry(2.6, 0.85, 0.08), MADERA, 0, 0.5, 0.92); for (var i = 0; i < 6; i++) P(new T.BoxGeometry(0.05, 0.85, 0.1), 0x4c301a, -1.2 + i * 0.48, 0.5, 0.94);
    for (i = 0; i < 9; i++) { var col = i % 2 ? CREMA : GRANATE, xx = -1.44 + i * 0.36; P(new T.BoxGeometry(0.362, 0.05, 2.3), col, xx, 2.36, 0.08, 0.24); P(new T.BoxGeometry(0.362, 0.26, 0.04), col, xx, 1.96, 1.2); }
    P(new T.BoxGeometry(3.3, 0.07, 0.7), 0xe8eef6, 0, 2.6, -0.78, 0.24); // nieve en la parte alta del toldo
    // género: panes, cajas, tarros y una cesta
    for (i = 0; i < 8; i++) P(i % 3 ? new T.SphereGeometry(0.13, 7, 5) : new T.CylinderGeometry(0.1, 0.12, 0.26, 7), [0xb8752e, 0x74121e, ORO, 0x7a4a24][i % 4], -1.1 + i * 0.31, 1.17, 0.55 + (i % 2) * 0.17);
    P(new T.CylinderGeometry(0.32, 0.28, 0.7, 10), 0x74491f, 1.85, 0.35, 0.5); P(new T.BoxGeometry(0.6, 0.5, 0.6), 0x7c5530, -1.85, 0.25, 0.6, 0, 0.3);
    var a = V(-1.55, 2.05, 1.28).applyMatrix4(m), b = V(0, 1.78, 1.3).applyMatrix4(m), d = V(1.55, 2.05, 1.28).applyMatrix4(m); guirnalda(L, S, [a, b, d], 0.34, luces, 2);
    var l = V(0, 1.72, 0.2).applyMatrix4(m); luces.push([l.x, l.y, l.z, 0.55, 1]);
  }

  // ---------- 3. FAROLES y ABETOS por la villa (repetidos con instancias) ----------
  function geoFarol() {
    var S = new Lote(); S.geo(new T.CylinderGeometry(0.24, 0.32, 0.35, 8), PIEDRA, M4(0, 0.17, 0)); S.geo(new T.CylinderGeometry(0.06, 0.085, 2.1, 7), HIERRO, M4(0, 1.35, 0)); S.geo(new T.CylinderGeometry(0.21, 0.12, 0.12, 6), HIERRO, M4(0, 2.42, 0));
    for (var i = 0; i < 6; i++) { var a = i / 6 * 6.2832; S.geo(new T.BoxGeometry(0.035, 0.46, 0.035), HIERRO, M4(Math.cos(a) * 0.19, 2.7, Math.sin(a) * 0.19)); }
    S.geo(new T.ConeGeometry(0.31, 0.26, 6), HIERRO, M4(0, 3.05, 0)); S.geo(new T.ConeGeometry(0.22, 0.12, 6), 0xe8eef6, M4(0, 3.14, 0)); lazo(S, M4(-0.09, 2.2, -0.09, 0, -Math.PI * 0.75), 0.42); return S.fin();
  }
  function instancias(g, m, l, sombra) { var im = new T.InstancedMesh(g, m, l.length); l.forEach(function (q, i) { im.setMatrixAt(i, M4(q[0], q[1], q[2], 0, q[4] || 0, 0, q[3])); }); im.frustumCulled = false; G.add(quieta(im, sombra)); return im; }
  function repartir(c, L, S, luces) {
    var ocup = [c.aMundo(ARBOL[0], ARBOL[1]).concat(6)], faroles = [], piscinas = [], pinos = [], i, K = c.COLINA;
    PUESTOS.forEach(function (q) { ocup.push(c.aMundo(q[0], q[1]).concat(4)); });
    [[-44, 18.5], [-39.5, 20], [-35, 17.5], [-30.5, 19]].forEach(function (q) { ocup.push(c.aMundo(q[0], q[1]).concat(4.5)); }); // sitio de los renos de luces
    function lejos(p, d) { return !ocup.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.max(d, q[2]); }); }
    // faroles en el borde de las calles (en pasto libre pegado a una calle)
    for (var pasada = 0; pasada < 2600 && faroles.length < 30; pasada++) {
      var a = (az() - 0.42) * 1.75 * c.R, b = (az() - 0.5) * 1.75 * c.R, p = c.aMundo(a, b); if (!c.libre(p[0], p[1])) continue;
      var borde = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { var q = c.aMundo(a + d[0] * 0.9, b + d[1] * 0.9); return !c.libre(q[0], q[1]); }); if (!borde || !lejos(p, 9)) continue;
      ocup.push([p[0], p[1], 0]); faroles.push([p[0], 0.03, p[1], 1.25, 0]);
    }
    // en la colina del castillo, uno en cada esquina, y dos a la entrada de la rampa
    for (i = 0; i < 8; i++) { var th = i / 8 * 6.2832 + Math.PI / 8; faroles.push([Math.sin(th) * (K.r - 0.5), K.alto + 0.08, Math.cos(th) * (K.r - 0.5), 1.35, 0]); }
    [-1, 1].forEach(function (s) { var q = c.aMundo(K.rampa + 0.6, s * (K.anchoRampa + 1)); faroles.push([q[0], 0.05, q[1], 1.35, 0]); q = c.aMundo(38, s * 5.4); faroles.push([q[0], 0.05, q[1], 1.35, 0]); });
    instancias(geoFarol(), M_SOLIDO, faroles);
    faroles.forEach(function (q) { luces.push([q[0], q[1] + 2.72 * q[3], q[2], 0.62, 1]); piscinas.push([q[0], q[1] + 0.12, q[2], 8.5]); });
    var ar = c.aMundo(ARBOL[0], ARBOL[1]); piscinas.push([ar[0], 0.2, ar[1], 17]); PUESTOS.forEach(function (q) { var w = c.aMundo(q[0], q[1]); piscinas.push([w[0], 0.2, w[1], 8]); });
    hacerCharcos(piscinas);
    // abetos: dentro de la villa (pocos, con luces) y un bosque nevado fuera de la muralla
    for (i = 0; i < 2600 && pinos.length < 16; i++) { var a2 = (az() - 0.45) * 1.7 * c.R, b2 = (az() - 0.5) * 1.75 * c.R, p2 = c.aMundo(a2, b2); if (!c.libre(p2[0], p2[1]) || !c.libre(p2[0] + 1.1, p2[1]) || !c.libre(p2[0] - 1.1, p2[1]) || !c.libre(p2[0], p2[1] + 1.1) || !c.libre(p2[0], p2[1] - 1.1) || !lejos(p2, 4.2)) continue; ocup.push([p2[0], p2[1], 0]); pinos.push([p2[0], 0, p2[1], 0.85 + az() * 0.3, az() * 6]); }
    var dentro = pinos.length; dentro && pinos.forEach(function (q) { for (var j = 0; j < 15; j++) { var f = (j + 0.5) / 15, al = j * 2.4 + q[4], h = 0.75 + 3.4 * f, r = 1.28 * (1 - f) + 0.1; luces.push([q[0] + Math.cos(al) * r * q[3], h * q[3], q[2] + Math.sin(al) * r * q[3], 0.24]); } });
    for (i = 0; i < 900 && pinos.length < dentro + 46; i++) { var an = az() * 6.2832, r3 = c.R * (1.25 + az() * 0.1), x3 = Math.cos(an) * r3, z3 = Math.sin(an) * r3, l3 = c.aLocal(x3, z3); if (l3.a < -c.R * 0.95 || Math.abs(l3.b) < 8 || Math.abs(l3.a) < 8 || !lejos([x3, z3], 3.6)) continue; ocup.push([x3, z3, 0]); pinos.push([x3, -0.1, z3, 1.2 + az() * 0.9, az() * 6]); }
    var Lp = new Lote(), Sp = new Lote(); abeto(Lp, Sp, 0, 0, 0, 4.6, 1.45, 8, 9); instancias(Lp.fin(), M_NEVADO, pinos); instancias(Sp.fin(), M_SOLIDO, pinos, false);
  }

  // ---------- rayos para apoyar los adornos en los muros (aunque la malla tenga el toque apagado) ----------
  var rc = new T.Raycaster();
  function mallasDe(o) { var l = []; o.updateMatrixWorld(true); o.traverse(function (x) { if (x.isMesh && x.visible && !x.isSkinnedMesh && x.geometry && x.geometry.attributes.position) l.push(x); }); return l; }
  function tiro(ms, o, d, max) { rc.set(o, d); rc.far = max; var h = []; ms.forEach(function (m) { try { (m.isInstancedMesh ? T.InstancedMesh : T.Mesh).prototype.raycast.call(m, rc, h); } catch (e) {} }); h.sort(function (a, b) { return a.distance - b.distance; }); return h[0] || null; }
  function cerrar(L, S, luces, g) { if (S.p.length) g.add(quieta(new T.Mesh(S.fin(), M_SOLIDO))); if (L.p.length) g.add(quieta(new T.Mesh(L.fin(), M_AGUJA), false)); nubeLuces(luces, g); }
  function tirar(g) { if (!g) return; G.remove(g); g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.isPoints) o.material.dispose(); }); }

  // ---------- 4. MURALLA: telas granates, guirnaldas y coronas, por dentro y por fuera ----------
  var muroVisto = null, grupoMuro = null;
  function vestirMuralla(c) {
    var mu = c.muralla && c.muralla(); if (!mu || mu === muroVisto) return; muroVisto = mu; tirar(grupoMuro); grupoMuro = new T.Group(); G.add(grupoMuro);
    var g = grupoMuro, ms = mallasDe(mu), f = c.forma, N = 116, ab = V(0, -1, 0), an = [], altos = [], Y = 0, L = new Lote(), S = new Lote(), luces = [];
    function altura(i) { var a = i / N * 6.2832, alto = 0; for (var k = 0.95; k <= 1.12; k += 0.02) { var h = tiro(ms, V(f.cx + formaX(a) * f.rx * k, 50, f.cz + formaZ(a) * f.rz * k), ab, 60); if (h) alto = Math.max(alto, h.point.y); } return alto; }
    function ancla(i) { // todos a la misma altura (la del muro, no la de las torres): la guirnalda rodea también las torres
      var a = i / N * 6.2832, ux = formaX(a) * f.rx, uz = formaZ(a) * f.rz, ra = Math.hypot(ux, uz), dir = V(ux / ra, 0, uz / ra);
      if ((f.puertas || []).some(function (q) { return Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < 0.13; })) return null;
      var y = Y, o = V(f.cx + ux * 1.35, y, f.cz + uz * 1.35), fu = tiro(ms, o, dir.clone().negate(), ra * 0.45), de = tiro(ms, V(f.cx + ux * 0.8, y, f.cz + uz * 0.8), dir, ra * 0.35);
      return { fu: fu && fu.point, de: de && de.point, dir: dir };
    }
    for (var i = 0; i < N; i += 4) (function (i) { tareas.push(function () { var h = altura(i); if (h > 1.2) altos.push(h); }); })(i);
    tareas.push(function () { altos.sort(function (a, b) { return a - b; }); var m = altos[altos.length >> 2] || 0; Y = m - Math.min(1.15, m * 0.28); });
    for (i = 0; i < N; i++) (function (i) { tareas.push(function () { if (mu === muroVisto && Y > 0.5) an[i] = ancla(i); }); })(i);
    tareas.push(function () {
      if (mu !== muroVisto) return;
      for (var i = 0; i < N; i++) { var A = an[i], B = an[(i + 1) % N]; if (!A) continue;
        ['fu', 'de'].forEach(function (k) { var p = A[k]; if (!p) return; var s = k === 'fu' ? 1 : -1, n = A.dir.clone().multiplyScalar(s), giro = Math.atan2(n.x, n.z), P = p.clone().addScaledVector(n, 0.12);
          if (i % 9 === 4) corona(L, S, M4(P.x, P.y - 0.55, P.z, 0, giro).multiply(M4(0, 0, 0.2)), 0.85); else if (i % 2) lazo(S, M4(P.x, P.y, P.z, 0, giro).multiply(M4(0, 0, 0.22)), 0.7);
          if (!B || !B[k] || B[k].distanceTo(p) > 6.5) return; var Q = B[k].clone().addScaledVector(B.dir, 0.12 * s);
          if (i % 2 === 0) tela(S, P, Q, 0.6, 0.7, n); var mid = P.clone().lerp(Q, 0.5); mid.y -= i % 2 ? 0.5 : 0.3; mid.addScaledVector(n, 0.12); guirnalda(L, S, [P.clone().addScaledVector(n, 0.1), mid, Q.clone().addScaledVector(n, 0.1)], 0.62, luces, 2);
        }); }
      // coronas grandes sobre las puertas
      (f.puertas || []).forEach(function (a) { var ux = formaX(a), uz = formaZ(a), r = Math.hypot(ux * f.rx, uz * f.rz), d = V(ux, 0, uz).normalize(); [1, -1].forEach(function (s) { for (var y = 7.5; y > 2.4; y -= 0.4) { var h = tiro(ms, V(f.cx + d.x * (r + s * 12), y, f.cz + d.z * (r + s * 12)), d.clone().multiplyScalar(-s), 15); if (h) { corona(L, S, M4(h.point.x, y - 1.55, h.point.z, 0, Math.atan2(d.x * s, d.z * s)).multiply(M4(0, 0, 0.25)), 1.15); break; } } }); });
      cerrar(L, S, luces, g);
    });
  }

  // ---------- 5. CASTILLO: anillos de guirnalda con luces en muros y torres, corona en la fachada, telas en la colina ----------
  var castVisto = null, grupoCast = null;
  function vestirCastillo(c) {
    var ca = c.castillo && c.castillo(), ob = ca && (ca.isObject3D ? ca : ca.grupo || ca.modelo); if (!ob || !ob.isObject3D) return;
    var ms = mallasDe(ob), firma = ob.uuid + ':' + ms.length; if (!ms.length || firma === castVisto) return; castVisto = firma; tirar(grupoCast); grupoCast = new T.Group(); G.add(grupoCast);
    var g = grupoCast, b = new T.Box3(); ms.forEach(function (m) { b.expandByObject(m); }); var base = Math.max(b.min.y, c.COLINA.alto), alto = b.max.y - base, cen = b.getCenter(V()); if (alto < 2) return;
    var L = new Lote(), S = new Lote(), luces = [], N = 170;
    [0.2, 0.36, 0.52].forEach(function (f) { var pts = [], y = base + alto * f;
      for (var bl = 0; bl < 10; bl++) (function (bl) { tareas.push(function () { if (firma !== castVisto) return; for (var i = bl * N / 10; i < (bl + 1) * N / 10; i++) { var a = i / N * 6.2832, d = V(-Math.sin(a), 0, -Math.cos(a)), h = tiro(ms, V(cen.x - d.x * 32, y, cen.z - d.z * 32), d, 32); pts[i] = h ? h.point.clone().addScaledVector(d, -0.18) : null; } }); })(bl);
      tareas.push(function () { if (firma !== castVisto) return; var tr = [], cierra = function () { if (tr.length > 3) guirnalda(L, S, tr, 0.68, luces, 3); tr = []; };
        for (var i = 0; i <= N; i++) { var p = pts[i % N]; if (!p || (tr.length && p.distanceTo(tr[tr.length - 1]) > 1.9)) cierra(); if (p) { var q = p.clone(); q.y -= Math.abs(Math.sin(i * 0.52)) * 0.35; tr.push(q); } } cierra(); }); });
    tareas.push(function () { if (firma !== castVisto) return;
      var d = V(-c.ejeU.x, 0, -c.ejeU.z), lat = V(c.ejeV.x, 0, c.ejeV.z), giro = Math.atan2(-d.x, -d.z);
      [[0, 0.3, 1.5], [-8, 0.27, 1.05], [8, 0.27, 1.05]].forEach(function (q) { var o = V(cen.x, base + alto * q[1], cen.z).addScaledVector(lat, q[0]).addScaledVector(d, -32), h = tiro(ms, o, d, 34); if (h) corona(L, S, M4(h.point.x, h.point.y, h.point.z, 0, giro).multiply(M4(0, 0, 0.35)), q[2]); });
      cerrar(L, S, luces, g); });
  }
  function colina(c, L, S, luces) { // borde de la meseta: tela granate y guirnalda, con hueco en la rampa
    var K = c.COLINA, R = K.r + 0.8, an = [], n = 40;
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832, sec = Math.PI / 4, r = R * Math.cos(sec / 2) / Math.cos((a % sec) - sec / 2), th = a + Math.PI / 8; an.push(V(Math.sin(th) * r, K.alto - 0.2, Math.cos(th) * r)); }
    var libre = function (p) { var la = p.x * c.ejeU.x + p.z * c.ejeU.z, lb = p.x * c.ejeV.x + p.z * c.ejeV.z; return !(la > 0 && Math.abs(lb) < K.anchoRampa + 0.5); };
    for (i = 0; i < n; i++) { var p = an[i], q = an[(i + 1) % n], nn = V(p.x + q.x, 0, p.z + q.z).normalize(); if (!libre(p)) continue; lazo(S, M4(p.x, p.y, p.z, 0, Math.atan2(p.x, p.z)).multiply(M4(0, 0, 0.25)), 0.72); if (!libre(q)) continue;
      if (i % 2) tela(S, p, q, 0.7, 0.62, nn); var m = p.clone().lerp(q, 0.5); m.y -= i % 2 ? 0.4 : 0.6; m.addScaledVector(nn, 0.2); guirnalda(L, S, [p.clone().addScaledVector(nn, 0.12), m, q.clone().addScaledVector(nn, 0.12)], 0.6, luces, 2); }
  }

  // ---------- 6. CORONAS en los edificios (dos mallas con instancias para toda la villa) ----------
  var puestas = {}, imC = null, sucias = false, MAXC = 48;
  function coronas(c) {
    if (!imC) { var L = new Lote(), S = new Lote(); corona(L, S, new T.Matrix4(), 0.75); imC = [new T.InstancedMesh(L.fin(), M_AGUJA, MAXC), new T.InstancedMesh(S.fin(), M_SOLIDO, MAXC)]; imC.forEach(function (m) { m.count = 0; m.frustumCulled = false; G.add(quieta(m, false)); }); }
    var d = V(-c.ejeU.x, 0, -c.ejeU.z);
    c.slots.forEach(function (s, i) {
      if (s.campo) return; var mo = s.edificio && s.modelo, cl = mo ? mo.uuid + ':' + s.edificio.nivel + ':' + mo.children.length : ''; if ((puestas[i] ? puestas[i].cl : '') === cl) return;
      var e = puestas[i] = { cl: cl, m: null }; sucias = true; if (!cl) return;
      tareas.push(function () { if (puestas[i] !== e || !mo.parent) return; var ms = mallasDe(mo); if (!ms.length) return; var b = new T.Box3(); ms.forEach(function (m) { b.expandByObject(m); }); var cen = b.getCenter(V()), tam = b.getSize(V()); if (tam.y < 1.5) return;
        var h = null; [0.4, 0.33, 0.48].some(function (f) { return !!(h = tiro(ms, V(cen.x - d.x * 12, b.min.y + tam.y * f, cen.z - d.z * 12), d, 14)); }); if (!h) return;
        var p = h.point.clone().addScaledVector(d, -0.22); e.m = M4(p.x, p.y, p.z, 0, Math.atan2(-d.x, -d.z), 0, Math.max(0.75, Math.min(1.15, tam.y * 0.15))); sucias = true; });
    });
    if (sucias) { sucias = false; var n = 0; for (var k in puestas) if (puestas[k].m && n < MAXC) { imC[0].setMatrixAt(n, puestas[k].m); imC[1].setMatrixAt(n, puestas[k].m); n++; } imC.forEach(function (m) { m.count = n; m.instanceMatrix.needsUpdate = true; }); }
  }

  // ---------- 5. COPOS (una sola llamada de dibujo; los mueve la tarjeta gráfica) ----------
  var copos = null;
  function hacerCopos(n) {
    var p = new Float32Array(n * 3), g = new T.BufferGeometry(); for (var i = 0; i < n * 3; i++) p[i] = az();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    copos = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: U.t, a: U.alfa, k: U.escala },
      vertexShader: 'uniform float t; uniform float k; varying float z; void main(){ z = position.z; float y = fract(position.y - t * (0.035 + 0.06 * z)); float x = fract(position.x + t * 0.012 * z + sin(t * (0.5 + z) + position.y * 40.0) * 0.012); gl_Position = vec4(x * 2.0 - 1.0, y * 2.1 - 1.05, 0.0, 1.0); gl_PointSize = (2.5 + 7.0 * z * z) * k; }',
      fragmentShader: 'uniform float a; varying float z; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.12, d) * (0.55 + 0.4 * z) * a); }' }));
    copos.frustumCulled = false; copos.renderOrder = 50; copos.raycast = function () {}; G.add(copos);
  }

  // ---------- 6. TRINEO volando con su estela ----------
  var vuelo = null, estela = null, VUELTA = 34, CRUCE = 13;
  function hacerVuelo(c) {
    if (!T.GLTFLoader) return; var ld = new T.GLTFLoader(), v = '?v=' + (window.VERSION_MODELOS || window.VERSION_JUEGO || 1) + '-1482', g = new T.Group(), partes = {};
    function listo(n, medida) { return function (gl) {
      var m = gl.scene; m.traverse(function (o) { if (!o.isMesh) return; var mp = o.material.map; o.material = new T.MeshLambertMaterial({ map: mp, color: n === 're' ? 0xa8b4b4 : 0xffffff, emissive: n === 're' ? 0x2c3a3c : 0x5a5a5a, emissiveMap: mp }); o.raycast = function () {}; o.castShadow = false; });
      var b = new T.Box3().setFromObject(m), s = b.getSize(new T.Vector3()); if (n === 'tr' && s.x > s.z) m.rotation.y = -Math.PI / 2;
      m.scale.multiplyScalar(medida / (n === 'tr' ? Math.max(s.x, s.z) : s.y)); b.setFromObject(m); var q = b.getCenter(new T.Vector3()); m.position.sub(q); m.position.y += q.y - b.min.y;
      partes[n] = new T.Group(); partes[n].add(m); if (partes.tr && partes.re) armar();
    }; }
    function armar() {
      g.add(partes.tr); for (var i = 0; i < 6; i++) { var r = partes.re.clone(); r.position.set(i % 2 ? 1.5 : -1.5, 0.1, 5.0 + Math.floor(i / 2) * 4.1); g.add(r); }
      var oro = new T.MeshBasicMaterial({ color: 0x5a3216 });
      [-1.5, 1.5].forEach(function (x) { var l = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 11.8, 5), oro); l.rotation.x = Math.PI / 2; l.position.set(x, 1.9, 7.3); g.add(l); });
      // estela: chispas doradas y rosas que se abren y se apagan detrás
      var n = 190, p = new Float32Array(n * 3), e = new T.BufferGeometry(); for (var j = 0; j < n * 3; j++) p[j] = az(); e.setAttribute('position', new T.BufferAttribute(p, 3));
      var es = new T.Points(e, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, k: U.escala },
        vertexShader: 'uniform float t; uniform float k; varying float f; varying float c; void main(){ f = fract(position.x + t * 0.35); c = position.z; float an = position.y * 6.283; float r = (0.3 + f * 1.9) * fract(position.z * 7.3); vec4 mv = modelViewMatrix * vec4(cos(an) * r, 0.7 + sin(an) * r - f * 1.2, -1.5 - f * 17.0, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (1.0 - f * 0.6) * (4.0 + 8.0 * fract(position.z * 3.7)) * k * (0.65 + 0.35 * sin(t * 9.0 + position.y * 50.0)); }',
        fragmentShader: 'varying float f; varying float c; void main(){ float d = length(gl_PointCoord - 0.5); vec3 q = mix(vec3(1.0, 0.72, 0.16), vec3(1.0, 0.36, 0.5), step(0.6, c)); gl_FragColor = vec4(q, smoothstep(0.5, 0.0, d) * pow(1.0 - f, 1.3)); }' }));
      es.frustumCulled = false; es.raycast = function () {}; g.add(es); estela = es;
      g.scale.setScalar(1.85); g.visible = false; G.add(g); vuelo = g;
    }
    ld.load('modelos/navidad_trineo.glb' + v, listo('tr', 4.6), undefined, function () {}); ld.load('modelos/navidad_reno.glb' + v, listo('re', 3.1), undefined, function () {});
  }
  function mover(c) { // cruza la ciudad por detrás del castillo, una vez de cada lado
    if (!vuelo) return; var ciclo = Math.floor(t / VUELTA), f = (t - ciclo * VUELTA - 4) / CRUCE; vuelo.visible = f > 0 && f < 1; if (!vuelo.visible) return;
    var s = ciclo % 2 ? -1 : 1, u = f * 2 - 1, k = Math.SQRT1_2, dx = -s; // de lado a lado de la pantalla
    var ld = u * 70 * s, la = 9 + u * 5, y = 19 + Math.sin(f * 3.1416) * 4 + Math.sin(t * 1.7) * 0.4;
    // la pantalla mira la ciudad en diagonal: «derecha» y «fondo» salen de la cámara
    var az2 = c.cam.az + (c.camv ? c.camv.giro : 0), rx = Math.cos(az2), rz = -Math.sin(az2), fx = Math.sin(az2), fz = Math.cos(az2);
    vuelo.position.set(rx * ld + fx * la, y, rz * ld + fz * la);
    vuelo.rotation.set(-Math.cos(f * 3.1416) * 0.14, Math.atan2(rx * s, rz * s), 0, 'YXZ');
  }

  // ---------- montar y apagar ----------
  function montar(c, escena) {
    materiales(); G = new T.Group(); G.name = 'navidad2'; escena.add(G);
    var L = new Lote(), S = new Lote(), luces = [], giro = c.cam.az;
    granArbol(c, L, S, luces); colina(c, L, S, luces);
    PUESTOS.forEach(function (q) { var w = c.aMundo(q[0], q[1]); puesto(S, L, w[0], w[1], q[2] === undefined ? giro : q[2], luces); });
    repartir(c, L, S, luces); cerrar(L, S, luces, G); hacerCopos(240); hacerVuelo(c);
  }
  // con esta decoración, de la anterior solo se quedan los renos de luces (más grandes); al apagarla vuelve todo como estaba
  function anterior(oculta) {
    var N1 = window.TKNavidad, g = N1 && N1.grupo && N1.grupo(); if (!g) return; if (N1.renosGrandes) N1.renosGrandes(oculta);
    g.children.forEach(function (o) { var v = !oculta || !!o.userData.renosLuz; if (o.visible !== v) o.visible = v; });
  }
  var puesta = false;
  function apagar() { puesta = false; U.nieve.value = 0; if (G) G.visible = false; anterior(false); }
  function cadaFotograma(dt) {
    var x = X(), c = x && x.ciudad; if (!c || fallos > 2) return;
    if (c.enMenu() || c.enMundo() || (c.villa() || 0) !== 0 || !toca()) { if (puesta) apagar(); return; }
    if (!G) montar(c, x.escena);
    if (!puesta) { puesta = true; G.visible = true; espera = 0; } U.nieve.value = 1;
    dt = Math.max(0, Math.min(0.05, dt || 0)); t = (t + dt) % 100000; U.t.value = t; U.noche.value = c.noche ? c.noche() || 0 : 0;
    M_AGUJA.emissive.setRGB(0.95 * U.noche.value, 0.62 * U.noche.value, 0.2 * U.noche.value); var alta = x.calidad() === 'alta', pr = x.render.getPixelRatio(); U.escala.value = pr; U.alto.value = x.render.domElement.height / 2;
    var clima = window.TKClima && TKClima.estado && TKClima.estado().actual !== 'nada'; // si el jugador ya puso lluvia o nieve, no se dobla
    U.alfa.value += ((clima ? 0 : 0.85) - U.alfa.value) * Math.min(1, dt * 1.5);
    copos.visible = alta && U.alfa.value > 0.02; charcos.visible = alta && U.noche.value > 0.03; if (estela) estela.visible = alta; // calidad baja: sin partículas ni charcos de luz
    mover(c);
    if (tareas.length) { var fin = performance.now() + 5; do tareas.shift()(); while (tareas.length && performance.now() < fin); } // poco a poco, sin tirones
    if ((espera -= dt) <= 0) { espera = 1.2; anterior(true); nevar(x.escena); vestirMuralla(c); vestirCastillo(c); coronas(c); }
  }
  (function enganchar() {
    if (!window.TKExtras) window.TKExtras = { cadaFotograma: function () {} };
    var antes = TKExtras.cadaFotograma;
    TKExtras.cadaFotograma = function (dt) { antes(dt); try { cadaFotograma(dt); } catch (e) { fallos++; tareas = []; console.warn('TKNavidad2', e); if (fallos > 2) try { apagar(); } catch (e2) {} } };
  })();

  // ---------- MODO DUEÑO: Ajustes › Decoración de Navidad (encender, apagar y fechas) ----------
  function aTxt(md) { return md.slice(2) + '/' + md.slice(0, 2); }
  function aMd(s) { var m = /^\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*$/.exec(s || ''); if (!m) return null; var d = +m[1], me = +m[2]; return me >= 1 && me <= 12 && d >= 1 && d <= new Date(2028, me, 0).getDate() ? ('0' + me).slice(-2) + ('0' + d).slice(-2) : null; }
  function guardarInterruptores(cambios) { // usa la función del panel de servidores que ya existe: no hay nada nuevo en la nube
    return TK_SRV.llamar({ accion: 'funciones', id: TK_SRV.actual(), cambios: cambios }).then(function (r) { var i = TK_SRV.info(); i.funciones = (r && r.servidor && r.servidor.funciones) || Object.assign({}, i.funciones, cambios); for (var k in i.funciones) if (i.funciones[k] === null) delete i.funciones[k]; try { localStorage.setItem('bk_srv_info', JSON.stringify(i)); } catch (e) {} });
  }
  function cartaDueno(d) {
    var L = (X() && X().L) || function (a) { return a; }, on = TK_SRV.activo('navidad2'), f = fechasDe(funciones());
    d.innerHTML = '<h3>🎄 ' + L('Decoración de Navidad (dueño)', 'Christmas decoration (owner)') + '</h3><p class="nota">' + L('En este servidor', 'On this server') + ' (' + String(TK_SRV.nombre()).replace(/[<>&]/g, '') + '): <b>' + (on ? (toca() ? L('encendida', 'on') : L('programada, fuera de fechas', 'scheduled, out of dates')) : L('apagada', 'off')) + '</b>. ' + L('Solo cambia el aspecto de la ciudad.', 'It only changes how the city looks.') + '</p>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0">' + L('Del', 'From') + ' <input id="nv2-de" inputmode="numeric" maxlength="5" value="' + aTxt(f[0]) + '" style="width:74px;padding:9px;border-radius:8px;font-size:16px;text-align:center"> ' + L('al', 'to') + ' <input id="nv2-a" inputmode="numeric" maxlength="5" value="' + aTxt(f[1]) + '" style="width:74px;padding:9px;border-radius:8px;font-size:16px;text-align:center"> <small>' + L('día/mes', 'day/month') + '</small></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="comprar azul" type="button" data-nv="fechas">' + L('Guardar fechas', 'Save dates') + '</button><button class="comprar" type="button" data-nv="' + (on ? 'off' : 'on') + '">' + (on ? L('Apagar', 'Turn off') : L('Encender', 'Turn on')) + '</button></div><p class="nota" id="nv2-msg"></p>';
    d.onclick = function (ev) {
      var b = ev.target.closest('[data-nv]'); if (!b) return; var q = b.getAttribute('data-nv'), msg = d.querySelector('#nv2-msg'), cam = {};
      if (q === 'fechas') { var a = aMd(d.querySelector('#nv2-de').value), z = aMd(d.querySelector('#nv2-a').value); if (!a || !z) { msg.textContent = L('Escribe las fechas así: 01/12', 'Write dates like 01/12'); return; } for (var k in funciones()) if (/^navidad2_/.test(k)) cam[k] = null; cam['navidad2_' + a + '_' + z] = true; }
      else cam.navidad2 = q === 'on';
      msg.textContent = '⏳'; guardarInterruptores(cam).then(function () { cartaDueno(d); d.querySelector('#nv2-msg').textContent = '✅ ' + L('Guardado. Los demás lo ven la próxima vez que entren.', 'Saved. Others see it the next time they enter.'); }, function (e) { msg.textContent = '⚠️ ' + ((e && e.message) || L('No se pudo guardar', 'Could not save')); });
    };
  }
  setInterval(function () {
    var ref = document.querySelector('#panel-cuerpo [data-accion="servidores"]'); if (!ref || !window.TK_SRV || !TK_SRV.llamar || document.getElementById('nv2-ajustes')) return; // ese botón solo le sale al dueño
    var d = document.createElement('div'); d.className = 'carta'; d.id = 'nv2-ajustes'; d.style.margin = '4px 12px 14px'; cartaDueno(d); var c = ref.closest('.carta') || ref.closest('.aj-fila') || ref; /* v15.08: en los Ajustes nuevos va debajo de la fila «Servidor», no dentro de sus botones (salía aplastado y cortado) */ c.parentNode.insertBefore(d, c.nextSibling);
  }, 600);
  window.TKNavidad2 = { _vestir: function (escena) { var c = X() && X().ciudad; if (!c || fallos > 2 || (c.villa() || 0) !== 0 || !toca()) return; nevar(escena); nevar(escena); }, /* arranque rápido: dos pasadas, la primera solo apunta */ estado: function () { return { toca: toca(), puesta: puesta, materiales: nParches, coronas: imC ? imC[0].count : 0, tareas: tareas.length, vuelo: !!vuelo, fallos: fallos }; }, irA: function (s) { t = s; }, _forzar: function (v) { forzar = v; }, _fechas: function (r, d) { return enFecha(r, d); }, _md: aMd, _carta: cartaDueno, grupo: function () { return G; } };
})();
