// Brother Kingdom · v14.15: premios por invitar amigos, con tramposos, contra el MISMO código del servidor. Uso: node juego3d/pruebas/invitar-pruebas.js
'use strict';
const assert = require('assert'), I = require('../nube/functions/seguridad/invitar.js'), G = require('../nube/functions/seguridad/guardian.js'), { Base } = require('./seguridad-pruebas.js');
const H = 3600000, DIA = 24 * H, T0 = Date.UTC(2026, 11, 12, 10), J = 'x@jugador.tinykingdom.app', DUENO = 'maikelr@jugador.tinykingdom.app';
let mal = 0; async function prueba(n, f) { try { await f(); console.log('✓ ' + n); } catch (e) { mal++; console.log('✗ ' + n + ' → ' + (e && e.stack || e)); } }
const ap = k => ('aparato' + k + 'xxxxxxxxxxxx').toLowerCase().slice(0, 20);
function mundo() { G._olvidarAjustes(); const cr = { host: T0 - 90 * DIA }; const db = Base({ config: { seguridad: { modo: 'aplicar' } }, aldeas: { host: { nombre: 'Felix' } }, jugadores: { host: { partida: '{}' } }, seguridad: {} });
  const m = { db, cr, crea(u, t, nom) { cr[u] = t; db.datos.jugadores[u] = { partida: '{}' }; db.datos.aldeas[u] = { nombre: nom || u }; }, cas(u, n) { db.datos.seguridad[u] = { ob: { 0: { cas: { n } }, 1: { cas: { n: 30 } } } }; },
    pide: (u, d, t, c) => I.accion(db, u, c || J, d, t, async x => { if (!cr[x]) throw new Error('no hay'); return cr[x]; }), estado: (u, t) => m.pide(u, { que: 'estado', ap: ap(u) }, t), usar: (u, cod, t, a, c) => m.pide(u, { que: 'usar', cod, ap: a || ap(u) }, t, c),
    cartas: u => Object.keys(db.datos.compensaciones || {}).filter(k => db.datos.compensaciones[k].para === u) }; return m; }
(async () => {
  await prueba('camino bueno: código fijo, castillo 6 y 10, cada premio una sola vez', async () => {
    const m = mundo(), c = (await m.estado('host', T0)).cod; assert.ok(/^[A-Z2-9]{7}$/.test(c)); assert.strictEqual((await m.estado('host', T0 + 1)).cod, c);
    m.crea('ana', T0, 'Ana'); assert.strictEqual((await m.usar('ana', c.toLowerCase(), T0 + H)).deNom, 'Felix'); assert.ok((await m.usar('ana', c, T0 + H)).repetida);
    m.cas('ana', 5); await m.estado('ana', T0 + 3 * DIA); assert.strictEqual(m.cartas('ana').length, 0);
    m.cas('ana', 6); assert.strictEqual((await m.estado('ana', T0 + 3 * DIA + H)).dados, 1); assert.strictEqual(m.cartas('ana').length, 1); assert.strictEqual(m.cartas('host').length, 1);
    for (let i = 0; i < 4; i++) { await m.estado('ana', T0 + 4 * DIA + i * H); await m.estado('host', T0 + 4 * DIA + i * H); } assert.strictEqual(m.cartas('host').length, 1);
    m.cas('ana', 11); const e = await m.estado('host', T0 + 9 * DIA); assert.strictEqual(m.cartas('host').length, 2); assert.strictEqual(m.cartas('ana').length, 2); assert.deepStrictEqual(e.lista[0].h, [6, 10]); assert.strictEqual(e.lista[0].n, 'Ana'); });
  await prueba('antes de 2 días no paga, aunque el castillo ya esté', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod; m.crea('b', T0); await m.usar('b', c, T0); m.cas('b', 10);
    await m.estado('b', T0 + 2 * DIA - 1); assert.strictEqual(m.cartas('b').length, 0); await m.estado('b', T0 + 2 * DIA + H); assert.strictEqual(m.cartas('b').length, 2); });
  await prueba('trampas: su propio código, cuenta vieja, mismo teléfono, teléfono repetido, dos códigos, código falso', async () => {
    const m = mundo(), c = (await m.estado('host', T0)).cod, cod = async p => (await p).codigo;
    assert.strictEqual(await cod(m.usar('host', c, T0)), 'tuyo'); m.crea('vieja', T0 - 4 * DIA); assert.strictEqual(await cod(m.usar('vieja', c, T0)), 'no-nueva');
    m.crea('clon', T0); assert.strictEqual(await cod(m.usar('clon', c, T0, ap('host'))), 'aparato'); assert.ok((await m.usar('clon', c, T0)).ok);
    m.crea('clon2', T0 - H); assert.strictEqual(await cod(m.usar('clon2', c, T0, ap('clon'))), 'aparato');
    const c2 = (await m.estado('clon2', T0)).cod; assert.strictEqual(await cod(m.usar('clon', c2, T0)), 'ya-tienes'); assert.strictEqual(await cod(m.usar('clon2', 'ZZZZZZZ', T0)), 'no-existe');
    await assert.rejects(m.usar('clon2', '<b>', T0)); await assert.rejects(m.usar('clon2', c, T0, 'x'));
    m.cr.mayor = T0 + 10; m.crea('mayor', T0 + 10); const c3 = (await m.estado('mayor', T0 + 20)).cod; m.crea('antes', T0 + 5); assert.strictEqual(await cod(m.usar('antes', c3, T0 + 30)), 'no-nueva', 'invitar en círculo');
    m.crea('eq', T0); assert.strictEqual(await cod(m.usar('eq', c, T0, null, DUENO)), 'equipo'); });
  await prueba('solo cuenta el castillo de la villa principal', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod; m.crea('v', T0); await m.usar('v', c, T0); m.cas('v', 2); await m.estado('v', T0 + 5 * DIA); assert.strictEqual(m.cartas('v').length, 0); });
  await prueba('tope de 20 amigos con premio: el 21 cobra lo suyo, quien invita ya no', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod;
    for (let i = 0; i < 22; i++) { const u = 'am' + i; m.crea(u, T0); assert.ok((await m.usar(u, c, T0)).ok); m.cas(u, 6); await m.estado(u, T0 + 3 * DIA); }
    assert.strictEqual(m.cartas('host').length, 20); assert.strictEqual(m.cartas('am21').length, 1); m.cas('am3', 10); await m.estado('am3', T0 + 4 * DIA); assert.strictEqual(m.cartas('host').length, 21); });
  await prueba('a la vez desde dos teléfonos: un solo premio', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod; m.crea('d', T0); await Promise.all([m.usar('d', c, T0), m.usar('d', c, T0)]); m.cas('d', 6);
    await Promise.all([m.estado('d', T0 + 3 * DIA), m.estado('host', T0 + 3 * DIA), m.estado('d', T0 + 3 * DIA)]); assert.strictEqual(m.cartas('host').length, 1); assert.strictEqual((await m.estado('host', T0 + 4 * DIA)).lista.length, 1); });
  await prueba('nunca gemas, y el premio se cobra por el camino de siempre', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod; m.crea('e', T0); await m.usar('e', c, T0); m.cas('e', 10); await m.estado('e', T0 + 3 * DIA);
    Object.values(m.db.datos.compensaciones).forEach(x => { assert.deepStrictEqual(Object.keys(x.premio), ['objetos']); assert.ok(!/gema/.test(JSON.stringify(x))); });
    for (const k of m.cartas('e')) { const r = await G.compensacion(m.db, 'e', { id: k }, T0 + 3 * DIA); assert.ok(r.ok && !r.repetida); assert.ok((await G.compensacion(m.db, 'e', { id: k }, T0 + 3 * DIA)).repetida); }
    assert.strictEqual(m.db.datos.seguridad.e.cr.obj.acel_8h, 2); await assert.rejects(G.compensacion(m.db, 'host', { id: m.cartas('e')[0] }, T0 + 3 * DIA)); });
  await prueba('castillo falso en el teléfono: el guardián no lo cree y no hay premio', async () => { const m = mundo(), c = (await m.estado('host', T0)).cod; m.crea('f', T0); await m.usar('f', c, T0); delete m.db.datos.jugadores.f;
    await G.guardar(m.db, 'f', J, { accion: 'guardar', partida: JSON.stringify({ gemas: 0, castillo: 1, mochila: {}, tropas: {} }), op: 'op111111111' }, T0);
    await G.guardar(m.db, 'f', J, { accion: 'guardar', partida: JSON.stringify({ gemas: 0, castillo: 12, mochila: {}, tropas: {} }), op: 'op222222222' }, T0 + 3 * DIA); await m.estado('f', T0 + 3 * DIA + H); assert.strictEqual(m.cartas('f').length, 0); });
  console.log(mal ? '✗ ' + mal + ' fallos' : '✓ invitar: todo bien'); process.exit(mal ? 1 : 0);
})();
