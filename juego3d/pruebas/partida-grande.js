// Brother Kingdom · v14.53: una partida con 13.000 armaduras se guarda en la nube, vuelve entera en otro teléfono y el guardado sale enseguida. Uso: node juego3d/pruebas/partida-grande.js
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert'), lee = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const G = require('../js/tk-guardado.js'), { BaseFalsa } = require('./servidor-combate-v2.js'), Gu = require('../nube/functions/seguridad/guardian.js');
const T = ['arma', 'casco', 'pechera', 'guantes', 'botas', 'amuleto'], R = ['comun', 'raro', 'legendario', 'mitico'], S = [null, 'sol', 'luna', 'dragon'];
function partida(n) { const l = []; for (let i = 0; i < n; i++) { const p = { i: (1797640000000 + i * 977).toString(36) + Math.random().toString(36).slice(2, 6), t: T[i % 6], r: R[i % 4], n: i % 400 ? 1 : 1 + i % 20, h: i < 18 ? 'cb_' + (i / 6 | 0) : null }; if (S[i % 4]) p.s = S[i % 4]; if (p.s === 'dragon') p.temp = 1; if (i === 50) p.raro = 'x'; l.push(p); }
  return { monedas: 5, gemas: 3, castillo: 16, muralla: 15, xp: 2743466, eqItems: l, edificios: [], buzon: [{ id: 'm1', titulo: 'Hola', cuerpo: 'x'.repeat(9000), premio: { oro: 1 }, reclamado: false }], mochila: { acel_1h: 2 }, actualizado: Date.now() }; }
const orden = l => l.map(p => JSON.stringify(Object.keys(p).sort().map(k => [k, p[k]]))).sort();
function movil(tam) { const env = [], reloj = { t: 1e12 }, cola = []; let cb; const doc = { visibilityState: 'visible' };
  class F extends Date { static now() { return reloj.t; } }
  const q = { get: async () => ({ exists: false }), set: async () => {} }, fb = { initializeApp() {}, app: () => ({ options: {} }), auth: () => ({ onAuthStateChanged(f) { cb = f; } }), firestore: () => ({ settings() {}, collection: () => ({ doc: () => q }) }) };
  const ctx = { firebase: fb, FIREBASE_CONFIG: {}, document: doc, location: { protocol: 'https:', hostname: 'x.app', search: '' }, console, JSON, Promise, Math, Object, Array, String, Number, isFinite, Error, RegExp, Date: F, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, TkMapa800: { aldea: x => x },
    setTimeout(f, ms) { const id = cola.length + 1; cola.push({ id, f, en: reloj.t + ms }); return id; }, clearTimeout(id) { const x = cola.find(y => y.id === id); if (x) x.f = null; }, TkSeguridad: { _reiniciar() {}, hora: async () => ({}), guardar: async d => { env.push({ t: reloj.t, d }); return 'servidor'; } } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(lee('tk-guardado.js') + lee('cuentas.js') + ';this.Cuentas=Cuentas;', ctx); cb({ uid: 'A', email: 'a@x.y', displayName: 'A' });
  return { C: ctx.Cuentas, env, doc, t0: reloj.t, pasa(ms) { const fin = reloj.t + ms; for (;;) { const x = cola.filter(y => y.f && y.en <= fin).sort((a, b) => a.en - b.en)[0]; if (!x) break; reloj.t = Math.max(reloj.t, x.en); const f = x.f; x.f = null; f(); } reloj.t = fin; } }; }
(async () => {
  const e = partida(13000), antes = JSON.stringify(e); console.log('  partida de ' + Math.round(antes.length / 1024) + ' KB');
  const m = movil(); await m.C.cargarPartida(); m.C.guardarPartida(e, true); assert.strictEqual(m.env.length, 1, 'lo importante sube al momento'); const txt = m.env[0].d.partida;
  console.log('  sube con ' + Math.round(txt.length / 1024) + ' KB'); assert.ok(txt.length < 400000); assert.strictEqual(JSON.stringify(e), antes, 'la partida que se está jugando no se toca');
  const db = BaseFalsa({ config: {}, jugadores: {}, seguridad: {}, aldeas: {}, incidencias: {} });
  await assert.rejects(Gu.guardar(db, 'A', '', { partida: antes, op: 'op12345678', usuario: 'A', v: 0 }, Date.now()), /grande/); console.log('✓ antes: el servidor la rechazaba por grande');
  const r = await Gu.guardar(db, 'A', '', { partida: txt, op: 'op12345679', usuario: 'A', v: 0 }, Date.now()); assert.ok(r.ok); console.log('✓ ahora: el guardián del servidor la guarda');
  const otro = G.desempacar(JSON.parse(db.datos.jugadores.A.partida)); assert.ok(!otro.eqPack); assert.deepStrictEqual(orden(otro.eqItems), orden(e.eqItems)); assert.strictEqual(otro.buzon.length, 1); console.log('✓ en otro teléfono vuelven las 13.000 piezas, iguales y sin repetir');
  const dos = JSON.parse(txt); dos.eqItems.push({ i: dos.eqPack.g[0][1].split(',')[0], t: 'arma', r: 'comun', n: 1, h: null }); assert.strictEqual(G.desempacar(dos).eqItems.length, 13000, 'nunca se duplica');
  const chica = partida(200); assert.strictEqual(G.empacar(chica, JSON.stringify(chica).length), chica); console.log('✓ las partidas normales se guardan como siempre');
  const n = movil(); await n.C.cargarPartida(); for (let i = 0; i < 60; i++) { n.C.guardarPartida({ i }, false); n.pasa(1000); } n.pasa(4000);
  const esp = n.env.map((x, i) => x.t - (i ? n.env[i - 1].t : n.t0)); assert.ok(Math.max(...esp) <= 4100, 'esperas ' + esp); assert.strictEqual(JSON.parse(n.env[n.env.length - 1].d.partida).i, 59); console.log('✓ jugando sin parar sube cada 3-4 s (antes podía no subir)');
  const k = movil(); await k.C.cargarPartida(); for (let i = 0; i < 300; i++) { k.C.guardarPartida({ i }, true); k.pasa(200); } k.pasa(3000);
  assert.ok(k.env.length <= 30, k.env.length + ' en un minuto'); assert.strictEqual(JSON.parse(k.env[k.env.length - 1].d.partida).i, 299); console.log('✓ tocando muy rápido: ' + k.env.length + ' guardados por minuto (tope 30) y llega lo último');
  k.C.guardarPartida({ i: 'a' }, true); k.doc.visibilityState = 'hidden'; const c = k.env.length; k.C.guardarPartida({ i: 'fin' }, true); assert.strictEqual(k.env.length, c + 1); assert.ok(/fin/.test(k.env[c].d.partida)); console.log('✓ al salir del juego sube al momento');
})().catch(er => { console.error('✗', er.message); process.exit(1); });
