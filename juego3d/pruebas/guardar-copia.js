/* Brother Kingdom · GUARDAR UNA COPIA DE SEGURIDAD EN LA MAC DEL DUEÑO, sin cuentas borradas y sin correos (dic 2026).
 * Trabaja en el EMULADOR: no se conecta a la nube de verdad ni borra nada allí. Desde juego3d/nube:
 *   firebase emulators:exec --only firestore --project demo-bk "node ../pruebas/guardar-copia.js <entrada> <vivas.txt> <salida.ndjson.gz> [documentos] [cuentas]"
 * entrada: la copia (.ndjson.gz) o su texto en base64 · vivas.txt: los identificadores de las cuentas que existen hoy, uno por línea
 * documentos y cuentas: cuántos tiene que haber; si no coincide, se para y no guarda nada.
 * Si más tarde se borra una cuenta de las que están dentro, se pasa otra vez usando la copia guardada como entrada.
 * Nunca escribe nombres ni identificadores en pantalla. La copia NUNCA va dentro del repositorio (es público). */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), RAIZ = path.resolve(__dirname, '..', '..');
if (!process.env.FIRESTORE_EMULATOR_HOST) { console.error('Solo en el emulador.'); process.exit(1); }
const FN = path.join(__dirname, '..', 'nube', 'functions'), admin = require(require.resolve('firebase-admin', { paths: [FN] })); admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-bk' });
const db = admin.firestore(), B = require('../nube/functions/seguridad/borrar.js'), [ent, fv, sal, nd, nc] = process.argv.slice(2);
function vuelta(v) {
  if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(vuelta);
  if ('__ts' in v) return admin.firestore.Timestamp.fromMillis(v.__ts); if ('__ref' in v) return db.doc(v.__ref);
  if ('__geo' in v) return new admin.firestore.GeoPoint(v.__geo[0], v.__geo[1]); if ('__bytes' in v) return Buffer.from(v.__bytes, 'base64');
  const o = {}; for (const k of Object.keys(v)) o[k] = vuelta(v[k]); return o;
}
function limpio(v) {
  if (v === null || typeof v !== 'object') return v; if (v instanceof admin.firestore.Timestamp) return { __ts: v.toMillis() };
  if (v instanceof admin.firestore.DocumentReference) return { __ref: v.path }; if (v instanceof admin.firestore.GeoPoint) return { __geo: [v.latitude, v.longitude] };
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return { __bytes: Buffer.from(v).toString('base64') }; if (Array.isArray(v)) return v.map(limpio);
  const o = {}; for (const k of Object.keys(v)) o[k] = limpio(v[k]); return o;
}
async function volcar(col, l) { for (const r of await col.listDocuments()) { const d = await r.get(); if (d.exists) l.push({ ruta: r.path, datos: limpio(d.data()) }); for (const s of await r.listCollections()) await volcar(s, l); } }
const orden = function (v) { return v && typeof v === 'object' ? Array.isArray(v) ? v.map(orden) : Object.keys(v).sort().reduce(function (o, k) { o[k] = orden(v[k]); return o; }, {}) : v; }, igual = function (a, b) { return JSON.stringify(orden(a)) === JSON.stringify(orden(b)); };

/* quita cualquier dirección de correo, también dentro de la partida (que va guardada como texto) */
const CORREO = /[\w.+-]+@[\w-]+(?:\.[a-z]{2,})+/gi;
function sinCorreos(v) { if (typeof v === 'string') return v.replace(CORREO, ''); if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(sinCorreos); const o = {}; Object.keys(v).forEach(function (k) { o[k] = sinCorreos(v[k]); }); return o; }

(async function () {
  if (!ent || !fv || !sal) throw new Error('Faltan la entrada, la lista de cuentas vivas o la salida.');
  if ((path.resolve(sal) + path.sep).indexOf(RAIZ + path.sep) === 0) throw new Error('La salida está dentro del repositorio, que es público.');
  if (fs.existsSync(sal)) throw new Error('La salida ya existe: no la piso.');
  if ((await db.listCollections()).length) throw new Error('El emulador no está vacío.');
  let b = fs.readFileSync(ent); if (b[0] !== 0x1f || b[1] !== 0x8b) b = Buffer.from(b.toString('utf8').replace(/\s+/g, ''), 'base64');
  const l = zlib.gunzipSync(b).toString('utf8').split('\n').filter(Boolean).map(function (x) { return JSON.parse(x); }), docs = l.filter(function (x) { return x.ruta; }), ctas = l.filter(function (x) { return x.cuenta; });
  console.log('Copia leída entera: ' + docs.length + ' documentos y ' + ctas.length + ' cuentas');
  if ((nd && docs.length !== +nd) || (nc && ctas.length !== +nc)) throw new Error('No coincide con lo esperado (' + nd + ' y ' + nc + '): no guardo nada.');
  const vivas = new Set(fs.readFileSync(fv, 'utf8').split(/\s+/).filter(Boolean)); if (!vivas.size) throw new Error('La lista de cuentas vivas está vacía.');
  /* las que ya no existen: de la lista de cuentas y de los sitios donde el documento lleva la cuenta por nombre */
  const muertas = new Set(); ctas.forEach(function (x) { if (!vivas.has(x.cuenta.uid)) muertas.add(x.cuenta.uid); });
  docs.forEach(function (x) { const p = x.ruta.split('/'); if (/^(jugadores|aldeas|respaldos|seguridad|defensas|formaciones|heroes2|caballeros2|iaUso)$/.test(p[0]) && /^[A-Za-z0-9]{28}$/.test(p[1]) && !vivas.has(p[1])) muertas.add(p[1]);
    if (x.datos && /^canales\//.test(x.ruta) && /^[A-Za-z0-9]{28}$/.test(x.datos.uid || '') && !vivas.has(x.datos.uid)) muertas.add(x.datos.uid); });
  for (let i = 0; i < docs.length; i += 100) { const w = db.batch(); docs.slice(i, i + 100).forEach(function (x) { w.set(db.doc(x.ruta), vuelta(x.datos)); }); await w.commit(); }
  const leer = async function () { const o = []; for (const c of await db.listCollections()) await volcar(c, o); return o; }, antes = new Map((await leer()).map(function (x) { return [x.ruta, x.datos]; }));
  if (antes.size !== docs.length || docs.some(function (x) { return !igual(x.datos, antes.get(x.ruta)); })) throw new Error('Al cargarla algo cambió: no guardo nada.');
  console.log('Se puede restaurar: los ' + docs.length + ' documentos vuelven idénticos');
  for (const u of muertas) await B.borrarEnServidor(db, u, Date.now());
  const fin = await leer(); fin.forEach(function (x) { x.datos = sinCorreos(x.datos); }); const out = fin.concat(ctas.filter(function (x) { return !muertas.has(x.cuenta.uid); }).map(function (x) { return { cuenta: Object.assign({}, x.cuenta, { email: '' }) }; }));
  fs.mkdirSync(path.dirname(sal), { recursive: true, mode: 0o700 }); fs.writeFileSync(sal, zlib.gzipSync(out.map(function (x) { return JSON.stringify(x); }).join('\n') + '\n'), { mode: 0o600, flag: 'wx' });
  const otra = zlib.gunzipSync(fs.readFileSync(sal)).toString('utf8').split('\n').filter(Boolean).length; if (otra !== out.length) throw new Error('El archivo guardado no se lee bien.');
  console.log('Cuentas ya borradas que se quitaron: ' + muertas.size + ' · documentos guardados: ' + fin.length + ' · cuentas guardadas: ' + (out.length - fin.length) + ' (sin correo)');
})().then(function () { process.exit(0); }, function (e) { console.error('ERROR: ' + e.message); process.exit(1); });
