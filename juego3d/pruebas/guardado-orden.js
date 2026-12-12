// Brother Kingdom · v14.13: dos guardados a la vez, varios aparatos y cobros del día. Uso: node juego3d/pruebas/guardado-orden.js
// Servidor de mentira con las mismas reglas que nube/functions/seguridad/guardian.js (versión v, «conflicto», op repetida).
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const lee = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), espera = ms => new Promise(r => setTimeout(r, ms));
function servidor() { return { v: 0, partida: null, op: '', retraso: [], async atender(d) {
  const ms = this.retraso.length && d.accion === 'guardar' ? this.retraso.shift() : 1; await espera(ms);
  if (d.accion === 'hora') return { ok: true, v: this.v, modo: 'aplicar' };
  if (d.op === this.op) return { ok: true, repetida: true, v: this.v };
  if (d.v != null && +d.v !== this.v) return { ok: false, codigo: 'conflicto', v: this.v };
  this.v++; this.op = d.op; this.partida = d.partida; return { ok: true, v: this.v }; } }; }
function aparato(srv, nombre) {
  const oy = {}; const ctx = { console, setTimeout, clearTimeout, Promise, JSON, Math, Date, Uint8Array, Object, Error,
    crypto: { getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256; } },
    document: { addEventListener: (n, f) => (oy[n] = oy[n] || []).push(f), visibilityState: 'visible', querySelector: () => null, body: { appendChild() { ctx.aviso = true; } }, createElement: () => ({ style: {}, querySelector: () => ({ addEventListener() {} }) }) }, location: {},
    firebase: { firestore: () => ({ collection: () => ({ doc: () => ({ get: async () => { srv.lecturas = (srv.lecturas || 0) + 1; return { exists: !!srv.partida, data: () => ({ partida: srv.partida }) }; } }) }) }), auth: () => ({ currentUser: { uid: 'u1', getIdToken: async () => 't' } }), app: () => ({ options: { projectId: 'p' } }) },
    fetch: async (u, o) => { const r = await srv.atender(JSON.parse(o.body).data); return { status: 200, ok: true, json: async () => ({ result: r }) }; } };
  ctx.window = ctx; ctx.window.__tkAppCheck = {}; ctx.__tkSeg = { L: a => a, pausar() { ctx.parado = true; }, otroAparato: async () => { ctx.recargo = true; } };
  vm.createContext(ctx); vm.runInContext(lee('tk-aparatos.js') + lee('tk-seguridad.js'), ctx); ctx.nombre = nombre;
  ctx.tocar = () => oy.pointerdown.forEach(f => f()); ctx.guarda = x => ctx.TkSeguridad.guardar(doc(Object.assign({ sesG: ctx.TkAparatos.sesion, sesT: ctx.TkAparatos.toque() }, x))); return ctx;
}
const doc = x => ({ partida: JSON.stringify(x), usuario: 'u' });
(async () => {
  const s = servidor(), a = aparato(s, 'A'); await a.TkSeguridad.hora();
  s.retraso = [60, 5]; /* el guardado viejo (sin cobrar) sale primero y llega más tarde que el nuevo (ya cobrado) */
  const p1 = a.TkSeguridad.guardar(doc({ cobrado: 0 })), p2 = a.TkSeguridad.guardar(doc({ cobrado: 1 })); await Promise.all([p1, p2]);
  assert.strictEqual(JSON.parse(s.partida).cobrado, 1, 'el guardado viejo pisó al nuevo: el premio del día vuelve a salir');
  console.log('✓ orden de guardados: lo último que hiciste es lo que queda');

  /* la computadora quedó abierta; se juega y se cobra en el teléfono; la computadora guarda después */
  const s2 = servidor(), pc = aparato(s2, 'pc'), tel = aparato(s2, 'tel');
  await pc.TkSeguridad.hora(); pc.tocar(); await pc.guarda({ cobrado: 0 }); await espera(10);
  await tel.TkSeguridad.hora(); await espera(5); tel.tocar(); await tel.guarda({ cobrado: 1 });
  await pc.guarda({ cobrado: 0 });
  assert.strictEqual(JSON.parse(s2.partida).cobrado, 1, 'la copia vieja pisó a la del teléfono'); assert.ok(pc.parado && pc.aviso, 'la copia vieja no avisó');
  await pc.guarda({ cobrado: 0 }); assert.strictEqual(JSON.parse(s2.partida).cobrado, 1, 'parada, ya no guarda más');
  console.log('✓ otro aparato abierto: manda la partida en la que jugaste');

  /* al volver al juego (hora) también se nota, antes de cobrar nada */
  const s3 = servidor(), x = aparato(s3, 'x'), y = aparato(s3, 'y'); await x.TkSeguridad.hora(); await x.guarda({ n: 1 }); await espera(10);
  await y.TkSeguridad.hora(); await espera(5); y.tocar(); await y.guarda({ n: 2 }); await x.TkSeguridad.hora(); await espera(30); assert.ok(x.parado, 'al volver no se dio cuenta');
  await espera(1400); assert.ok(x.recargo, 'al volver no se cargó sola');
  console.log('✓ al volver a una copia vieja, carga la buena sola');

  /* un aparato que nadie toca no echa al que juega */
  const s4 = servidor(), j = aparato(s4, 'j'), q = aparato(s4, 'q'); await j.TkSeguridad.hora(); await q.TkSeguridad.hora(); await espera(5); j.tocar(); await j.guarda({ n: 1 });
  s4.v++; s4.partida = JSON.stringify({ sesG: 'otro', sesT: 0 }); await j.guarda({ n: 3 }); assert.strictEqual(JSON.parse(s4.partida).n, 3); assert.ok(!j.parado);
  console.log('✓ un aparato sin tocar no para al que juega');

  /* la respuesta se perdió (iPhone en segundo plano): es mío, no se para ni se recarga */
  const s5 = servidor(), z = aparato(s5, 'z'); await z.TkSeguridad.hora(); await espera(5); z.tocar();
  s5.v++; s5.partida = JSON.stringify({ sesG: z.TkAparatos.sesion, sesT: Date.now() }); await z.TkSeguridad.hora(); await espera(30); assert.ok(!z.parado); await z.guarda({ n: 9 }); assert.strictEqual(JSON.parse(s5.partida).n, 9);
  console.log('✓ respuesta perdida: sigue igual, sin recargar');

  /* muchos guardados seguidos con retrasos al azar: siempre queda el último, sin leer la nube a cada rato */
  for (let k = 0; k < 30; k++) { const s6 = servidor(), m = aparato(s6, 'm'); await m.TkSeguridad.hora(); m.tocar(); const ps = [];
    for (let i = 1; i <= 6; i++) { s6.retraso.push(Math.random() * 40); ps.push(m.guarda({ n: i })); if (Math.random() < .5) await espera(Math.random() * 20); }
    await Promise.all(ps); assert.strictEqual(JSON.parse(s6.partida).n, 6, 'vuelta ' + k + ' quedó ' + s6.partida); assert.ok(!m.parado); }
  console.log('✓ 30 rachas de 6 guardados al azar: siempre queda el último');
})().catch(e => { console.log('✗', e.message); process.exit(1); });
