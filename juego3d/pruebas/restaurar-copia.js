/* Brother Kingdom · RESTAURAR una copia hecha con copia-completa.js (solo si el dueño lo pide).
 * Sin «hacer» solo cuenta lo que cambiaría. Con «hacer» vuelve a escribir cada documento tal como estaba en la copia
 * (no borra documentos nuevos). Se puede limitar a una colección: node pruebas/restaurar-copia.js <etiqueta> [hacer] [coleccion]
 */
'use strict';
const path = require('path'), zlib = require('zlib');
const admin = require(require.resolve('firebase-admin', { paths: [path.join(__dirname, '..', 'nube', 'functions')] }));
admin.initializeApp();
const db = admin.firestore();
const [etq, hacer, solo] = process.argv.slice(2);
function vuelta(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(vuelta);
  if ('__ts' in v) return admin.firestore.Timestamp.fromMillis(v.__ts);
  if ('__ref' in v) return db.doc(v.__ref);
  if ('__geo' in v) return new admin.firestore.GeoPoint(v.__geo[0], v.__geo[1]);
  if ('__bytes' in v) return Buffer.from(v.__bytes, 'base64');
  const o = {}; for (const k of Object.keys(v)) o[k] = vuelta(v[k]); return o;
}
(async function () {
  if (!etq) { console.log('Falta la etiqueta de la copia (copias_seguridad/<etiqueta>)'); process.exit(1); }
  const ps = await db.collection('copias_seguridad').doc(etq).collection('partes').orderBy('i').get();
  if (ps.empty) { console.log('No existe esa copia.'); process.exit(1); }
  const lineas = zlib.gunzipSync(Buffer.from(ps.docs.map((d) => d.data().datos).join(''), 'base64')).toString('utf8').split('\n').filter(Boolean);
  let n = 0;
  for (const l of lineas) {
    const x = JSON.parse(l); if (!x.ruta) continue;
    if (solo && x.ruta.split('/')[0] !== solo) continue;
    n++; if (hacer === 'hacer') await db.doc(x.ruta).set(vuelta(x.datos));
  }
  console.log((hacer === 'hacer' ? 'Restaurados ' : 'Se restaurarían ') + n + ' documentos de la copia ' + etq + (solo ? ' (solo ' + solo + ')' : ''));
})().catch((e) => { console.error(e); process.exit(1); });
