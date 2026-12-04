/* Brother Kingdom · crear la base de datos de un servidor nuevo (Reino 2, Reino 3…) desde el panel del dueño.
 * 1) crea la base de Firestore «reino-N» en la misma ubicación que la (default);
 * 2) le pone las mismas reglas que reino-1 (la versión publicada de firestore.reinos.rules);
 * 3) le copia los índices de reino-1.
 * Necesita que la cuenta de servicio de las funciones tenga permiso de Firestore (datastore.owner) y de reglas (firebaserules.admin).
 * Si falta un permiso, se avisa con el motivo y el servidor no se crea a medias (el registro no se escribe).
 * Después, el trabajo «Publicar en Firebase» vuelve a publicar las reglas en TODAS las bases reino-* cada vez que cambian.
 */
'use strict';
const { GoogleAuth } = require('google-auth-library');

function proyecto() { return process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId; }
let cliente = null;
async function pedir(url, op) {
  if (!cliente) cliente = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] }).getClient();
  const r = await cliente.request(Object.assign({ url: url, validateStatus: function () { return true; } }, op || {}));
  if (r.status >= 300) { const e = new Error('Google ' + r.status + ': ' + JSON.stringify(r.data).slice(0, 300)); e.status = r.status; throw e; }
  return r.data;
}
const espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

async function crearBase(id) {
  const { Fallo } = require('./servidores.js');
  const p = proyecto(), FS = 'https://firestore.googleapis.com/v1/projects/' + p + '/databases', RU = 'https://firebaserules.googleapis.com/v1/projects/' + p;
  try {
    const def = await pedir(FS + '/(default)');
    let existe = true; try { await pedir(FS + '/' + id); } catch (e) { if (e.status === 404) existe = false; else throw e; }
    if (!existe) {
      let op = await pedir(FS + '?databaseId=' + encodeURIComponent(id), { method: 'POST', data: { type: 'FIRESTORE_NATIVE', locationId: def.locationId } });
      for (let i = 0; i < 40 && op && op.name && !op.done; i++) { await espera(3000); op = await pedir('https://firestore.googleapis.com/v1/' + op.name); }
    }
    /* reglas: las mismas que reino-1 */
    const rel = await pedir(RU + '/releases/cloud.firestore/reino-1');
    const nombreRel = 'projects/' + p + '/releases/cloud.firestore/' + id;
    try { await pedir(RU + '/releases', { method: 'POST', data: { name: nombreRel, rulesetName: rel.rulesetName } }); }
    catch (e) { if (e.status === 409) await pedir('https://firebaserules.googleapis.com/v1/' + nombreRel, { method: 'PATCH', data: { release: { name: nombreRel, rulesetName: rel.rulesetName } } }); else throw e; }
    /* índices compuestos de reino-1 */
    const idx = await pedir(FS + '/reino-1/collectionGroups/-/indexes');
    for (const x of (idx.indexes || [])) {
      const grupo = x.name.split('/collectionGroups/')[1].split('/')[0];
      try { await pedir(FS + '/' + id + '/collectionGroups/' + grupo + '/indexes', { method: 'POST', data: { queryScope: x.queryScope, fields: (x.fields || []).filter(function (f) { return f.fieldPath !== '__name__'; }) } }); }
      catch (e) { if (e.status !== 409) throw e; }
    }
    return { base: id, ubicacion: def.locationId, reglas: rel.rulesetName, indices: (idx.indexes || []).length };
  } catch (e) {
    if (e instanceof Fallo) throw e;
    console.error('crearBase', id, e.message);
    throw new Fallo('failed-precondition', 'No se pudo crear la base de datos de ' + id + ': ' + String(e.message).slice(0, 200));
  }
}
module.exports = { crearBase: crearBase };
