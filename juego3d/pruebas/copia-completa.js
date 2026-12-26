/* Brother Kingdom · COPIA DE SEGURIDAD COMPLETA (solo lee; no cambia nada del juego)
 * Copia TODOS los documentos de la base (default) de tiny-kingdom-pegao (también subcolecciones: chat, torneos…)
 * y la lista de cuentas (sin contraseñas) a un archivo .ndjson.gz, y lo sube al almacenamiento PRIVADO del proyecto
 * (Cloud Storage del propio Firebase, nunca a GitHub: el repositorio es público).
 * Uso (en GitHub Actions, con la clave de servicio): node pruebas/copia-completa.js <etiqueta>
 * Escribe un resumen (solo recuentos, sin datos de nadie) en $RESUMEN.
 * CADUCA: la función limpiarCopias (nube/functions/seguridad/copias.js) la borra sola a los 25 días.
 * Restaurar: cada línea es {"ruta":"coleccion/doc/sub/doc","datos":{…}} (las fechas de Firestore van como {"__ts":ms}).
 */
'use strict';
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const FN = path.join(__dirname, '..', 'nube', 'functions');
const admin = require(require.resolve('firebase-admin', { paths: [FN] }));
admin.initializeApp();
const db = admin.firestore();
const etiqueta = (process.argv[2] || new Date().toISOString().slice(0, 10)).replace(/[^a-z0-9_-]/gi, '-');

function limpio(v) {
  if (v === null || typeof v !== 'object') return v;
  if (v instanceof admin.firestore.Timestamp) return { __ts: v.toMillis() };
  if (v instanceof admin.firestore.DocumentReference) return { __ref: v.path };
  if (v instanceof admin.firestore.GeoPoint) return { __geo: [v.latitude, v.longitude] };
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return { __bytes: Buffer.from(v).toString('base64') };
  if (Array.isArray(v)) return v.map(limpio);
  const o = {}; for (const k of Object.keys(v)) o[k] = limpio(v[k]); return o;
}

(async function () {
  const tmp = path.join(process.env.RUNNER_TEMP || '/tmp', 'copia-' + etiqueta + '.ndjson.gz');
  const gz = zlib.createGzip(), out = fs.createWriteStream(tmp); gz.pipe(out);
  const cuenta = {}; let total = 0;
  async function colec(ref, nombre) {
    let ultimo = null;
    for (;;) {
      let q = ref.orderBy(admin.firestore.FieldPath.documentId()).limit(500); if (ultimo) q = q.startAfter(ultimo);
      const s = await q.get(); if (s.empty) break;
      for (const d of s.docs) {
        gz.write(JSON.stringify({ ruta: d.ref.path, datos: limpio(d.data()) }) + '\n'); total++;
        cuenta[nombre] = (cuenta[nombre] || 0) + 1;
        for (const sub of await d.ref.listCollections()) await colec(sub, nombre + '/*/' + sub.id);
      }
      ultimo = s.docs[s.docs.length - 1];
    }
  }
  /* documentos «fantasma» (sin datos pero con subcolecciones, p. ej. torneos/{semana}) también se recorren */
  async function fantasmas(col, nombre) { for (const d of await col.listDocuments()) { const g = await d.get(); if (!g.exists) for (const sub of await d.listCollections()) await colec(sub, nombre + '/*/' + sub.id); } }
  for (const c of await db.listCollections()) { if (c.id === 'copias_seguridad') continue; await colec(c, c.id); await fantasmas(c, c.id); }
  /* cuentas (sin contraseñas ni datos de acceso) */
  let cuentas = 0, tok;
  do { const r = await admin.auth().listUsers(1000, tok); r.users.forEach(function (u) { gz.write(JSON.stringify({ cuenta: { uid: u.uid, email: u.email || '', nombre: u.displayName || '', creada: u.metadata.creationTime, ultimo: u.metadata.lastSignInTime, desactivada: !!u.disabled } }) + '\n'); cuentas++; }); tok = r.pageToken; } while (tok);
  gz.end(); await new Promise(function (r) { out.on('finish', r); });
  const tam = fs.statSync(tmp).size;
  /* almacenamiento privado del proyecto */
  const proj = process.env.GCLOUD_PROJECT || JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8')).project_id;
  let subido = '';
  for (const b of [proj + '.firebasestorage.app', proj + '.appspot.com']) {
    try { const bucket = admin.storage().bucket(b); const [ex] = await bucket.exists(); if (!ex) continue;
      await bucket.upload(tmp, { destination: 'respaldos/' + etiqueta + '/firestore-default.ndjson.gz', resumable: false, metadata: { contentType: 'application/gzip' } });
      subido = 'gs://' + b + '/respaldos/' + etiqueta + '/firestore-default.ndjson.gz'; break; }
    catch (e) { console.log('No se pudo subir a ' + b + ': ' + e.message); }
  }
  let errSubir = '';
  if (!subido) {
    /* sin almacenamiento disponible: la copia se guarda en la propia base, en una colección CERRADA (las reglas no dejan a ningún teléfono leerla ni escribirla).
       Partes de 700 KB en base64; se juntan en orden y se descomprimen con gunzip. No toca ningún otro documento. */
    try {
      const bytes = fs.readFileSync(tmp).toString('base64'), TROZO = 700000, n = Math.ceil(bytes.length / TROZO);
      const ref = db.collection('copias_seguridad').doc(etiqueta);
      for (let i = 0; i < n; i++) await ref.collection('partes').doc(String(i).padStart(4, '0')).set({ i: i, datos: bytes.slice(i * TROZO, (i + 1) * TROZO) });
      await ref.set({ fecha: Date.now(), documentos: total, cuentas: cuentas, partes: n, bytes: tam, formato: 'ndjson.gz en base64 por partes', colecciones: cuenta });
      subido = 'Firestore (default) › copias_seguridad/' + etiqueta + ' (' + n + ' partes)';
    } catch (e) { errSubir = e.message; }
  }
  const resumen = ['Copia de seguridad: ' + etiqueta, 'Documentos: ' + total, 'Cuentas: ' + cuentas, 'Tamaño comprimido: ' + Math.round(tam / 1024) + ' KB',
    'Guardada en: ' + (subido || 'NO GUARDADA: ' + errSubir), '', 'Documentos por colección:'].concat(Object.keys(cuenta).sort().map(function (k) { return '  ' + k + ': ' + cuenta[k]; })).join('\n');
  console.log(resumen);
  if (process.env.RESUMEN) fs.writeFileSync(process.env.RESUMEN, resumen + '\n');
  if (process.env.COPIA_LOCAL) fs.copyFileSync(tmp, process.env.COPIA_LOCAL);
  process.exit(subido ? 0 : 2);
})().catch(function (e) { console.error(e); if (process.env.RESUMEN) fs.writeFileSync(process.env.RESUMEN, 'ERROR en la copia: ' + e.message + '\n'); process.exit(1); });
