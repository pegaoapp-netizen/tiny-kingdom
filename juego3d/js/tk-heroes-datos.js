/* Brother Kingdom · HÉROES v2 (rama mejora-heroes-v2, dic 2026) · DATOS Y CUENTAS COMPARTIDAS
 * Este archivo lo usan el teléfono (js/tk-heroes2.js) y el servidor (nube/functions/heroes/datos.js es una copia exacta:
 * la prueba pruebas/heroes-v2-pruebas.js falla si no son iguales). Así el teléfono enseña lo mismo que el servidor aplica.
 *
 * Los HÉROES son estrategas: no llevan armaduras (eso es de los caballeros). Suben con experiencia de batallas y expediciones.
 * Cada héroe tiene una especialidad con ventajas y una limitación, 3 pasivas que se desbloquean por nivel y su habilidad activa
 * (la misma que ya usa el motor de combate: grito, escudo, lluvia…).
 * TODOS los números de equilibrio están en AJUSTES: el dueño los puede cambiar (config/heroes2.ajustes) sin tocar el motor.
 */
(function (raiz, fabrica) {
  var D = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = D; else raiz.TkH2D = D;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var AJUSTES = {
    nivelMax: 60,
    nivelBase: 10,       // v11.02: los bonos de especialidad cuentan como si el héroe tuviera 10 niveles más (a nivel 1 ya se notan)
    tope: 40,            // % máximo de ataque o de vida que suman TODOS los héroes a una clase de tropa (las tropas siguen mandando)
    topeMalus: 15,       // % máximo que restan las limitaciones
    topeMuro: 50,        // % de muralla que se puede ignorar
    topeEco: 20,         // % máximo de producción / obras por ciudad
    topePremio: 75,      // % extra de premio de expedición
    topeTiempo: 30,      // % menos de tiempo de expedición
    apila: [1, 0.5, 0.25], // el 2.º héroe de la misma especialidad cuenta la mitad, el 3.º un cuarto
    maxAtaque: 3, maxDefensa: 3, maxGobierno: 2,
    maxCiudad: 3,        // v11.04 (dueño): cada ciudad tiene 3 héroes en su Fortaleza; solo esos defienden, gobiernan, marchan y exploran desde ella
    maxExpediciones: 2,
    recGana: 10, recPierde: 15, // minutos de recuperación del atacante después de la batalla (v11.44: el dueño pidió 15 min como mucho)
    expBatalla: 120, expPorMil: 4, expBatallaMax: 2500, // experiencia de batalla: base + 4 por cada 1.000 de poder enemigo vencido
    rareza: { comun: 0.7, raro: 0.85, legendario: 1, mitico: 1.15 }, // mítico = +15 % (regla del dueño)
    poderNivel: 60
  };
  /* Especialidades. «a» = cuando ataca, «d» = cuando defiende. Valores por nivel (% × nivel). «menos» = limitación (fija, negativa). */
  var ESPEC = {
    ataque:     { ico: '⚔️', es: 'Ataque', en: 'Offense', des_es: 'Mucho ataque al atacar; en defensa casi no aporta.', des_en: 'Big attack when attacking; little on defense.' },
    defensa:    { ico: '🛡️', es: 'Defensa', en: 'Defense', des_es: 'Mucha vida al defender la ciudad; al atacar casi no aporta.', des_en: 'Big health when defending; little on offense.' },
    infanteria: { ico: '🗡️', es: 'Infantería', en: 'Infantry', des_es: 'Refuerza la infantería; los tiradores quedan algo más expuestos.', des_en: 'Boosts infantry; ranged troops are a bit more exposed.' },
    caballeria: { ico: '🐎', es: 'Caballería', en: 'Cavalry', des_es: 'Caballería más letal; la infantería pierde algo de vida.', des_en: 'Deadlier cavalry; infantry loses some health.' },
    arqueros:   { ico: '🏹', es: 'Arqueros', en: 'Archers', des_es: 'Tiradores más precisos; pero más frágiles.', des_en: 'More accurate ranged troops; but more fragile.' },
    asedio:     { ico: '🪨', es: 'Asedio', en: 'Siege', des_es: 'Máquinas más fuertes e ignora parte de la muralla; la infantería pega menos.', des_en: 'Stronger engines and ignores part of the wall; infantry hits less.' },
    exploracion:{ ico: '🧭', es: 'Exploración', en: 'Scouting', des_es: 'Expediciones más cortas y con más premio; en batalla aporta poco.', des_en: 'Shorter, richer expeditions; little in battle.' },
    economia:   { ico: '💰', es: 'Economía', en: 'Economy', des_es: 'Gobierna una ciudad: más producción u obras más rápidas. No pelea.', des_en: 'Governs a city: more production or faster works. Does not fight.' }
  };
  /* Los héroes que ya existen en el juego, con su especialidad. Para añadir uno nuevo basta una línea aquí (y lanzarlo desde el panel del dueño). */
  var H = {
    sol:    { esp: 'infanteria', rz: 'legendario', hab: 'grito',  a: { 'inf.atk': 0.25, 'inf.vida': 0.15 }, d: { 'inf.atk': 0.15, 'inf.vida': 0.25 }, menos: { 'dist.vida': -4 },
      pas: [[10, 'Línea firme', 'Steady line', { 'inf.vida': 4 }], [25, 'Acero templado', 'Tempered steel', { 'inf.atk': 5 }], [45, 'Juramento', 'Oath', { 'todo.atk': 3 }]] },
    trueno: { esp: 'ataque', rz: 'comun', hab: 'golpe', a: { 'todo.atk': 0.22 }, d: { 'todo.atk': 0.04 }, menos: { 'todo.vida': -5 },
      pas: [[10, 'Carga ciega', 'Blind charge', { 'asedio.atk': 4 }], [25, 'Furia', 'Fury', { 'todo.atk': 4 }], [45, 'Martillo', 'Hammer', { 'cab.atk': 5 }]] },
    fenix:  { esp: 'ataque', rz: 'mitico', hab: 'bomba', a: { 'todo.atk': 0.25, 'dist.atk': 0.05 }, d: { 'todo.atk': 0.05 }, menos: { 'todo.vida': -6 },
      pas: [[10, 'Brasas', 'Embers', { 'dist.atk': 4 }], [25, 'Ceniza', 'Ash', { 'todo.atk': 4 }], [45, 'Renacer', 'Rebirth', { 'todo.vida': 4 }]] },
    roble:  { esp: 'defensa', rz: 'comun', hab: 'escudo', a: { 'todo.vida': 0.04 }, d: { 'todo.vida': 0.22, 'inf.vida': 0.05 }, menos: { 'todo.atk': -3 },
      pas: [[10, 'Raíces', 'Roots', { 'inf.vida': 4 }], [25, 'Corteza', 'Bark', { 'todo.vida': 4 }], [45, 'Bosque vivo', 'Living forest', { 'dist.vida': 5 }]] },
    titan:  { esp: 'defensa', rz: 'mitico', hab: 'escudo', a: { 'todo.vida': 0.05 }, d: { 'todo.vida': 0.25, 'inf.vida': 0.08 }, menos: { 'todo.atk': -4 },
      pas: [[10, 'Roca', 'Rock', { 'inf.vida': 5 }], [25, 'Montaña', 'Mountain', { 'todo.vida': 4 }], [45, 'Inamovible', 'Immovable', { 'asedio.vida': 6 }]] },
    leon:   { esp: 'caballeria', rz: 'mitico', hab: 'grito', a: { 'cab.atk': 0.3, 'cab.vida': 0.15 }, d: { 'cab.atk': 0.15, 'cab.vida': 0.2 }, menos: { 'inf.vida': -4 },
      pas: [[10, 'Galope', 'Gallop', { 'cab.atk': 4 }], [25, 'Melena', 'Mane', { 'cab.vida': 5 }], [45, 'Rey del campo', 'King of the field', { 'todo.atk': 3 }]] },
    brisa:  { esp: 'arqueros', rz: 'raro', hab: 'lluvia', a: { 'dist.atk': 0.3 }, d: { 'dist.atk': 0.25, 'dist.vida': 0.05 }, menos: { 'dist.vida': -5 },
      pas: [[10, 'Viento a favor', 'Tailwind', { 'dist.atk': 4 }], [25, 'Ojo de halcón', 'Hawk eye', { 'dist.atk': 4 }], [45, 'Tormenta', 'Storm', { 'cab.vida': 4 }]] },
    aguila: { esp: 'arqueros', rz: 'mitico', hab: 'lluvia', a: { 'dist.atk': 0.32, 'dist.vida': 0.05 }, d: { 'dist.atk': 0.28, 'dist.vida': 0.08 }, menos: { 'inf.atk': -3 },
      pas: [[10, 'Altura', 'Height', { 'dist.vida': 4 }], [25, 'Picado', 'Dive', { 'dist.atk': 5 }], [45, 'Reina del cielo', 'Queen of the sky', { 'todo.atk': 3 }]] },
    /* v13.62 (dueño: «de los dos nuevos… uno cualquiera»): SIR NIEVE pasa de Ataque a DEFENSA (Rey Noel sigue de Ataque). Más fuerte que Titán (+25 %) y Bastión sigue un 20 % por encima */
    sirnieve: { esp: 'defensa', rz: 'mitico', hab: 'escudo', a: { 'todo.vida': 0.05 }, d: { 'todo.vida': 0.35, 'inf.vida': 0.07 }, menos: { 'todo.atk': -4 },
      pas: [[10, 'Escarcha', 'Frost', { 'inf.vida': 5 }], [25, 'Ventisca', 'Blizzard', { 'todo.vida': 5 }], [45, 'Invierno eterno', 'Eternal winter', { 'dist.vida': 5 }]] },
    reynoel: { esp: 'ataque', rz: 'mitico', hab: 'golpe', a: { 'todo.atk': 0.36, 'inf.atk': 0.072 }, d: { 'todo.atk': 0.072 }, menos: { 'todo.vida': -5 }, /* v13.24: un 20 % más que Sir Nieve */
      pas: [[10, 'Estrella de Navidad', 'Christmas star', { 'inf.atk': 6 }], [25, 'Trineo de guerra', 'War sleigh', { 'todo.atk': 6 }], [45, 'Corona de acebo', 'Holly crown', { 'todo.vida': 6 }]] },
    /* v13.59 (dueño: «unos héroes buenos de defensa»): BASTIÓN, mítico de Defensa. Un 15 % más que el mejor de antes (Rey Noel +36 % → +42 %), pero en vida al defender */
    bastion: { esp: 'defensa', rz: 'mitico', hab: 'escudo', a: { 'todo.vida': 0.06 }, d: { 'todo.vida': 0.42, 'inf.vida': 0.084 }, menos: { 'todo.atk': -4 },
      pas: [[10, 'Portón de roble', 'Oak gate', { 'inf.vida': 6 }], [25, 'Torre vigía', 'Watchtower', { 'todo.vida': 6 }], [45, 'Corazón de piedra', 'Stone heart', { 'dist.vida': 6 }]] },
    ancla:  { esp: 'asedio', rz: 'legendario', hab: 'canon', a: { 'asedio.atk': 0.4, muro: 0.5 }, d: { 'asedio.atk': 0.2, 'asedio.vida': 0.2 }, menos: { 'inf.atk': -3 },
      pas: [[10, 'Pólvora', 'Gunpowder', { 'asedio.atk': 5 }], [25, 'Abordaje', 'Boarding', { muro: 10 }], [45, 'Andanada', 'Broadside', { 'asedio.vida': 6 }]] },
    luna:   { esp: 'exploracion', rz: 'legendario', hab: 'rayo', a: { 'todo.atk': 0.03 }, d: { 'todo.vida': 0.03 }, menos: {}, exp: { premio: 0.8, tiempo: 0.3 },
      pas: [[10, 'Mapa estelar', 'Star map', { 'exp.premio': 8 }], [25, 'Sendas ocultas', 'Hidden paths', { 'exp.tiempo': 5 }], [45, 'Vidente', 'Seer', { 'exp.premio': 12 }]] },
    chispa: { esp: 'economia', rz: 'raro', hab: 'bomba', a: {}, d: {}, menos: {}, eco: { obras: 0.25, canteros: 0.12 },
      pas: [[10, 'Andamios', 'Scaffolds', { 'eco.obras': 2 }], [25, 'Ingenio', 'Ingenuity', { 'eco.canteros': 3 }], [45, 'Maestro de obras', 'Master builder', { 'eco.obras': 3 }]] },
    pluma:  { esp: 'economia', rz: 'comun', hab: 'curar', a: {}, d: {}, menos: {}, eco: { cosecha: 0.25, lenadores: 0.2, impuestos: 0.1 },
      pas: [[10, 'Cosecha', 'Harvest', { 'eco.cosecha': 3 }], [25, 'Bosques', 'Woods', { 'eco.lenadores': 3 }], [45, 'Tesoro', 'Treasury', { 'eco.impuestos': 3 }]] }
  };
  /* Sinergias: si en el mismo ejército hay héroes de estas dos especialidades, suman esto (una vez cada una). */
  var SINERGIAS = [
    { id: 'muro_hierro', es: 'Muro de hierro', en: 'Iron wall', esp: ['infanteria', 'defensa'], b: { 'inf.vida': 5 } },
    { id: 'yunque', es: 'Martillo y yunque', en: 'Hammer and anvil', esp: ['caballeria', 'arqueros'], b: { 'cab.atk': 4, 'dist.atk': 4 } },
    { id: 'brecha', es: 'Brecha', en: 'Breach', esp: ['asedio', 'infanteria'], b: { 'asedio.atk': 5, muro: 10 } },
    { id: 'emboscada', es: 'Emboscada', en: 'Ambush', esp: ['ataque', 'exploracion'], b: { 'todo.atk': 3 } },
    { id: 'baluarte', es: 'Baluarte', en: 'Bulwark', esp: ['defensa', 'arqueros'], b: { 'dist.vida': 5 } }
  ];
  /* Expediciones: dificultad, minutos, nivel mínimo, héroes máximos, experiencia, recursos base, objetos (probabilidad) y pieza de armadura para caballeros */
  var EXPED = {
    bosque: { dif: 1, min: 30, nvMin: 1, max: 2, exp: 300, rec: 15000, obj: [['libro_peq', 0.5], ['acel_15m', 0.4]], pieza: [0.05, 'comun'], es: 'Bosque de los Lobos', en: 'Wolf Woods' },
    ruinas: { dif: 2, min: 120, nvMin: 10, max: 2, exp: 1200, rec: 60000, obj: [['libro_peq', 0.8], ['acel_1h', 0.3], ['cofre_plata', 0.15]], pieza: [0.2, 'raro'], es: 'Ruinas del Vigía', en: 'Watcher Ruins' },
    paso: { dif: 3, min: 360, nvMin: 25, max: 3, exp: 4000, rec: 180000, obj: [['libro_gra', 0.5], ['acel_1h', 0.5], ['cofre_plata', 0.3]], pieza: [0.4, 'raro'], es: 'Paso de la Niebla', en: 'Mist Pass' },
    cripta: { dif: 4, min: 720, nvMin: 40, max: 3, exp: 10000, rec: 400000, obj: [['libro_gra', 0.8], ['cofre_oro', 0.2]], pieza: [0.6, 'legendario'], es: 'Cripta del Rey Olvidado', en: 'Forgotten King Crypt' }
  };
  var CLASES = ['inf', 'cab', 'dist', 'asedio'];
  var ECO = ['cosecha', 'lenadores', 'canteros', 'impuestos', 'obras'];
  var PIEZAS = ['arma', 'casco', 'pechera', 'guantes', 'botas', 'amuleto'];

  function aj(a) { var o = {}; for (var k in AJUSTES) o[k] = AJUSTES[k]; if (a) for (var q in a) if (q in AJUSTES && typeof a[q] === typeof AJUSTES[q]) o[q] = a[q]; o.recGana = Math.max(0, Math.min(15, +o.recGana || 0)); o.recPierde = Math.max(0, Math.min(15, +o.recPierde || 0)); return o; } /* v11.44: el descanso nunca pasa de 15 min */
  function expNivel(n) { return Math.round(50 * Math.pow(Math.max(1, n), 1.6)); }
  function nivelOk(n, A) { n = Math.floor(+n || 1); return Math.max(1, Math.min((A || AJUSTES).nivelMax, n)); }
  /* suma experiencia y sube de nivel; devuelve los niveles ganados */
  function darExp(e, cant, A) { A = A || AJUSTES; e.nv = nivelOk(e.nv, A); e.exp = Math.max(0, Math.floor(+e.exp || 0)) + Math.max(0, Math.floor(cant)); var s = 0;
    while (e.nv < A.nivelMax && e.exp >= expNivel(e.nv)) { e.exp -= expNivel(e.nv); e.nv++; s++; } if (e.nv >= A.nivelMax) e.exp = 0; return s; }
  function pasivasDe(id, nv) { var h = H[id]; if (!h) return []; return h.pas.filter(function (p) { return nv >= p[0]; }); }
  function proxPasiva(id, nv) { var h = H[id]; if (!h) return null; for (var i = 0; i < h.pas.length; i++) if (nv < h.pas[i][0]) return h.pas[i]; return null; }
  /* lo que da UN héroe en un modo ('A' ataque, 'D' defensa, 'E' economía, 'X' expedición), en % */
  function bonosHeroe(id, nv, modo, A) {
    A = A || AJUSTES; var h = H[id], o = {}; if (!h) return o; nv = nivelOk(nv, A); var rz = A.rareza[h.rz] || 1;
    function sum(k, v) { o[k] = (o[k] || 0) + v; }
    var tabla = modo === 'A' ? h.a : modo === 'D' ? h.d : null;
    if (tabla) { for (var k in tabla) sum(k, tabla[k] * (nv + A.nivelBase) * rz); var fm = 0.2 + 0.8 * nv / A.nivelMax; /* v11.02: desde el nivel 1 ya aportan (base de 10 niveles) */ for (var m in h.menos) sum(m, Math.round(h.menos[m] * fm * 10) / 10); } /* la limitación crece con el nivel (a nivel 1 casi no se nota) */
    if (modo === 'E' && h.eco) for (var e in h.eco) sum('eco.' + e, h.eco[e] * nv * rz);
    if (modo === 'X' && h.exp) for (var x in h.exp) sum('exp.' + x, h.exp[x] * nv * rz);
    pasivasDe(id, nv).forEach(function (p) { for (var q in p[3]) { var es = q.indexOf('eco.') === 0 ? 'E' : q.indexOf('exp.') === 0 ? 'X' : 'C';
      if ((es === 'E' && modo === 'E') || (es === 'X' && modo === 'X') || (es === 'C' && (modo === 'A' || modo === 'D'))) sum(q, p[3][q]); } });
    return o;
  }
  /* lo que da un GRUPO de héroes (ataque o defensa): apila con rendimiento decreciente, suma sinergias y aplica topes */
  function bonosGrupo(lista, modo, A) {
    A = A || AJUSTES; var bruto = {}, det = [], porEsp = {}, vistos = {};
    (lista || []).forEach(function (x) { if (!x || !H[x.id] || vistos[x.id]) return; vistos[x.id] = 1; var e = H[x.id].esp; (porEsp[e] = porEsp[e] || []).push(x); });
    Object.keys(porEsp).forEach(function (e) { porEsp[e].sort(function (p, q) { return (q.nv || 1) - (p.nv || 1); }).forEach(function (x, i) {
      var f = A.apila[Math.min(i, A.apila.length - 1)], b = bonosHeroe(x.id, x.nv, modo, A), ap = {};
      for (var k in b) { var v = b[k] > 0 ? b[k] * f : b[k]; ap[k] = Math.round(v * 10) / 10; bruto[k] = (bruto[k] || 0) + v; }
      det.push({ id: x.id, nv: nivelOk(x.nv, A), esp: e, peso: f, aporta: ap, hab: H[x.id].hab });
    }); });
    var sin = [];
    if (modo === 'A' || modo === 'D') SINERGIAS.forEach(function (s) { if (porEsp[s.esp[0]] && porEsp[s.esp[1]]) { sin.push(s.id); for (var k in s.b) bruto[k] = (bruto[k] || 0) + s.b[k]; } });
    var res = { modo: modo, det: det, sin: sin, cls: {}, muro: 0, eco: {}, exp: {}, habs: det.map(function (d) { return d.hab; }).filter(Boolean).slice(0, 3), topado: false };
    function cap(v, top) { var r = Math.max(-A.topeMalus, Math.min(top, v)); if (r !== v) res.topado = true; return Math.round(r * 10) / 10; }
    CLASES.forEach(function (c) { res.cls[c] = { atk: cap((bruto['todo.atk'] || 0) + (bruto[c + '.atk'] || 0), A.tope), vida: cap((bruto['todo.vida'] || 0) + (bruto[c + '.vida'] || 0), A.tope) }; });
    res.muro = Math.max(0, Math.min(A.topeMuro, Math.round(bruto.muro || 0)));
    ECO.forEach(function (e) { if (bruto['eco.' + e]) res.eco[e] = Math.min(A.topeEco, Math.round(bruto['eco.' + e] * 10) / 10); });
    if (bruto['exp.premio']) res.exp.premio = Math.min(A.topePremio, Math.round(bruto['exp.premio'])); if (bruto['exp.tiempo']) res.exp.tiempo = Math.min(A.topeTiempo, Math.round(bruto['exp.tiempo']));
    return res;
  }
  /* ¿el grupo da algo en batalla? (para no mandar al motor un objeto vacío) */
  function hayBonos(g) { if (!g) return false; if (g.muro) return true; return CLASES.some(function (c) { return g.cls[c] && (g.cls[c].atk || g.cls[c].vida); }); }
  function poderHeroe(id, nv, A) { A = A || AJUSTES; var h = H[id]; if (!h) return 0; nv = nivelOk(nv, A); var b = 0, t = [bonosHeroe(id, nv, 'A', A), bonosHeroe(id, nv, 'D', A), bonosHeroe(id, nv, 'E', A), bonosHeroe(id, nv, 'X', A)];
    t.forEach(function (o) { for (var k in o) b += Math.abs(o[k]); }); return Math.round((nv * A.poderNivel + b * 40) * (A.rareza[h.rz] || 1)); }
  /* azar con semilla (el mismo número en el teléfono y en el servidor) */
  function azar(semilla) { var h = 1779033703 ^ String(semilla).length; for (var i = 0; i < String(semilla).length; i++) { h = Math.imul(h ^ String(semilla).charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  /* minutos que dura una expedición con estos héroes */
  function minutosExp(cual, lista, A) { var e = EXPED[cual]; if (!e) return 0; var g = bonosGrupo(lista, 'X', A); return Math.max(5, Math.round(e.min * (1 - (g.exp.tiempo || 0) / 100))); }
  /* el premio lo decide la semilla (id de la expedición): el teléfono no puede cambiarlo */
  function premioExp(cual, lista, semilla, A) {
    A = A || AJUSTES; var e = EXPED[cual]; if (!e) return null; var r = azar('exp:' + semilla), g = bonosGrupo(lista, 'X', A), mas = 1 + (g.exp.premio || 0) / 100;
    var nvs = (lista || []).map(function (x) { return nivelOk(x.nv, A); }), med = nvs.length ? nvs.reduce(function (a, b) { return a + b; }, 0) / nvs.length : 1, escala = (1 + med / A.nivelMax) * mas;
    var rec = {}; ['oro', 'comida', 'madera', 'piedra'].forEach(function (k) { if (r() < 0.75) rec[k] = Math.round(e.rec * escala * (0.6 + r() * 0.8)); }); if (!Object.keys(rec).length) rec.oro = Math.round(e.rec * escala);
    var obj = {}; e.obj.forEach(function (o) { if (r() < Math.min(0.95, o[1] * mas)) obj[o[0]] = (obj[o[0]] || 0) + 1; });
    var pieza = r() < Math.min(0.9, e.pieza[0] * mas) ? { t: PIEZAS[Math.floor(r() * PIEZAS.length)], r: e.pieza[1] } : null;
    var exp = {}; (lista || []).forEach(function (x) { exp[x.id] = Math.round(e.exp * (0.9 + r() * 0.2)); });
    return { exp: exp, rec: rec, obj: obj, pieza: pieza };
  }
  /* experiencia de una batalla para cada héroe que pelea */
  function expBatalla(poderVencido, gano, A) { A = A || AJUSTES; var x = A.expBatalla + Math.floor(Math.max(0, +poderVencido || 0) / 1000) * A.expPorMil; return Math.round(Math.min(A.expBatallaMax, x) * (gano ? 1.5 : 1)); }
  return { AJUSTES: AJUSTES, ESPEC: ESPEC, H: H, SINERGIAS: SINERGIAS, EXPED: EXPED, CLASES: CLASES, ECO: ECO, aj: aj, expNivel: expNivel, nivelOk: nivelOk, darExp: darExp,
    pasivasDe: pasivasDe, proxPasiva: proxPasiva, bonosHeroe: bonosHeroe, bonosGrupo: bonosGrupo, hayBonos: hayBonos, poderHeroe: poderHeroe, azar: azar, minutosExp: minutosExp, premioExp: premioExp, expBatalla: expBatalla };
});
