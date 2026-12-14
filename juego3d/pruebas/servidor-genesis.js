// Brother Kingdom · Todos entran en Génesis; al servidor de pruebas (s0) solo pasa el equipo desde Génesis (v14.27). No se publica. Uso: node pruebas/servidor-genesis.js
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert');
var COD = fs.readFileSync(path.join(__dirname, '../js/tk-servidores.js'), 'utf8'), n = 0;
function ok(a, b, m) { A.strictEqual(a, b, m); n++; }
function Storage() { this.m = {}; }
Storage.prototype = { getItem: function (k) { return k in this.m ? this.m[k] : null; }, setItem: function (k, v) { this.m[k] = String(v); }, removeItem: function (k) { delete this.m[k]; }, key: function (i) { return Object.keys(this.m)[i] || null; } };
Object.defineProperty(Storage.prototype, 'length', { get: function () { return Object.keys(this.m).length; } });
var EQUIPO = { dueno: 1, felix: 1, cris: 1 };
/* abre el juego en un teléfono (tel = lo guardado) con una cuenta (o null); «sube» dice qué contesta la nube */
function abrir(tel, uid, op) {
  op = op || {}; var recargas = 0, oyente = null, yo = uid ? { uid: uid, displayName: uid, getIdToken: function () { return Promise.resolve('x'); } } : null, pintado = '';
  function el() { return { style: {}, classList: { contains: function () { return false; } }, appendChild: function () {}, remove: function () {}, addEventListener: function () {}, setAttribute: function () {}, querySelector: function () { var q = { addEventListener: function () {} }; Object.defineProperty(q, 'innerHTML', { set: function (v) { pintado = v; q.v = v; }, get: function () { return q.v; } }); return q; } }; }
  var ls = new Storage(); ls.m = tel; var w = { Storage: Storage, localStorage: ls, console: console, Promise: Promise, JSON: JSON, Date: Date, Object: Object, navigator: { language: 'es' },
    setTimeout: function (f, t) { return setTimeout(f, Math.min(t || 0, 2)); }, location: { pathname: '/', search: op.url || '', hash: '', reload: function () { recargas++; }, set href(v) { recargas++; } }, history: { replaceState: function () {} },
    document: { documentElement: {}, head: el(), body: el(), getElementById: function () { return null; }, createElement: el }, MutationObserver: function () { this.observe = function () {}; } };
  w.fetch = function (u, o) {
    if (op.sinRed) return Promise.reject(new Error('sin red'));
    var d = JSON.parse(o.body).data, eq = !!EQUIPO[uid], aut = !!op.autorizado, l = [{ id: 'reino-1', nombre: 'S01 – GÉNESIS', estado: 'abierto', puedes: true, orden: 1 }]; if (eq || aut) l.unshift({ id: 's0', nombre: 'Servidor de pruebas', estado: 'privado', puedes: true, orden: 0 });
    var si = d.srv !== 's0' || eq || aut; return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ result: { ok: si, motivo: si ? null : 'privado', nombre: d.srv, estado: 'abierto', equipo: eq, lista: l } }); } });
  };
  var fs0 = function () { return 'default'; }; fs0.Firestore = function () {};
  w.firebase = { apps: [1], app: function () { return { options: { projectId: 'p' } }; }, firestore: fs0, auth: function () { return { currentUser: yo, onAuthStateChanged: function (f) { oyente = f; f(yo); } }; } };
  w.window = w; vm.createContext(w); vm.runInContext(COD, w);
  return { w: w, srv: w.TK_SRV.actual(), recargas: function () { return recargas; }, pintado: function () { return pintado; }, salir: function () { yo = null; oyente(null); }, otra: function (u) { uid = u; yo = { uid: u, displayName: u, getIdToken: yo ? yo.getIdToken : function () { return Promise.resolve('x'); } }; oyente(yo); }, espera: function () { return new Promise(function (r) { setTimeout(r, 40); }); } };
}
(async function () {
  var t, j;
  /* 1 · lo que pasó: teléfono que quedó en el servidor de pruebas (versión vieja) y entra otra cuenta, el dueño o nadie → Génesis */
  for (var u of ['nuevo', 'dueno', null]) { t = { bk_servidor: 's0', bk_srv_elegido: '1', tinykingdom_v1_x: '{}' }; j = abrir(t, u); await j.espera(); ok(j.srv, 'reino-1', 'teléfono viejo con ' + u); ok(j.recargas(), 0); ok(t.tinykingdom_v1_x, '{}', 'la partida de pruebas no se borra'); }
  /* 2 · teléfono limpio o con una partida de antes */
  for (var d of [{}, { tinykingdom_v1_a: '{}' }]) { j = abrir(d, 'dueno'); await j.espera(); ok(j.srv, 'reino-1'); ok(j.recargas(), 0, 'el equipo no salta solo al de pruebas'); }
  /* 3 · el enlace ?servidor=s0 no abre la puerta; el de reino-2 sigue valiendo */
  ok(abrir({}, 'nuevo', { url: '?servidor=s0' }).srv, 'reino-1'); ok(abrir({}, 'nuevo', { url: '?servidor=reino-2' }).srv, 'reino-2');
  /* 4 · un jugador no puede cambiar, ni con la cuenta autorizada de antes ni sin cuenta */
  for (var v of [['nuevo', {}], ['amigo', { autorizado: true }], [null, {}]]) { t = {}; j = abrir(t, v[0], v[1]); await j.espera(); j.w.TK_SRV.cambiar('s0'); ok(j.recargas(), 0); ok(t.bk_servidor, undefined); }
  /* 5 · cada uno de los tres sí puede desde Génesis, y al volver a abrir sigue ahí */
  for (var e of Object.keys(EQUIPO)) {
    t = {}; j = abrir(t, e); await j.espera(); j.w.TK_SRV.cambiar('s0'); ok(j.recargas(), 1); j = abrir(t, e); await j.espera(); ok(j.srv, 's0', e); ok(j.recargas(), 0);
    var t2 = Object.assign({}, t), t3 = Object.assign({}, t), t4 = Object.assign({}, t), t5 = Object.assign({}, t);
    j = abrir(t5, e, { sinRed: true }); await j.espera(); ok(j.srv, 's0'); ok(j.recargas(), 0, 'sin red no lo echa');
    /* 6 · cierra sesión → Génesis; entra otro → Génesis; vuelve el mismo → Génesis hasta que cambie él */
    j = abrir(t, e); j.salir(); await j.espera(); ok(j.recargas(), 1); ok(t.bk_servidor, 'reino-1'); ok(t.bk_srv_permiso, undefined); ok(abrir(t, e).srv, 'reino-1'); ok(abrir(t, 'nuevo').srv, 'reino-1');
    j = abrir(t2, 'nuevo'); await j.espera(); ok(j.recargas(), 1); ok(t2.bk_servidor, 'reino-1'); ok(abrir(t2, 'nuevo').srv, 'reino-1');
    j = abrir(t3, null); await j.espera(); ok(j.recargas(), 1); ok(t3.bk_servidor, 'reino-1');
    /* 7 · vuelve a Génesis desde la lista */
    j = abrir(t4, e); await j.espera(); j.w.TK_SRV.cambiar('reino-1'); ok(t4.bk_srv_permiso, undefined); ok(abrir(t4, e).srv, 'reino-1');
  }
  /* 8 · alguien que deja de ser del equipo con el permiso guardado */
  t = { bk_servidor: 's0', bk_srv_permiso: 'ex' }; j = abrir(t, 'ex'); await j.espera(); ok(j.recargas(), 1); ok(t.bk_servidor, 'reino-1'); t = { bk_servidor: 's0', bk_srv_permiso: 'ex' }; j = abrir(t, 'ex', { autorizado: true }); await j.espera(); ok(t.bk_servidor, 'reino-1');
  /* 9 · dentro de Génesis, cerrar sesión y entrar con otra cuenta no recarga nada, y la lista solo enseña el de pruebas al equipo */
  t = {}; j = abrir(t, 'dueno'); await j.espera(); j.salir(); j.otra('nuevo'); await j.espera(); ok(j.recargas(), 0); j.w.TK_SRV.cambiar('s0'); ok(j.recargas(), 0);
  for (var q of [['amigo', { autorizado: true }, false], ['dueno', {}, true]]) { j = abrir({}, q[0], q[1]); await j.espera(); var caja = { innerHTML: '' }; j.w.TK_SRV.dominio(caja); await j.espera(); ok(/Servidor de pruebas/.test(caja.innerHTML), q[2]); ok(/GÉNESIS/.test(caja.innerHTML), true); }
  console.log('✓ todos a Génesis: ' + n + ' comprobaciones bien');
})().catch(function (e) { console.error('✗ servidor-genesis: ' + e.message); process.exit(1); });
