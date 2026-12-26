/* Brother Kingdom · LAS COPIAS DE SEGURIDAD CADUCAN (dic 2026, dueño: «que se borren antes de 30 días»)
 * pruebas/copia-completa.js guarda copias enteras de la base (con cuentas ya borradas dentro). Cada día se borran las que tienen 25 días o más,
 * así ninguna llega a 30. Mira los dos sitios donde se guardan: copias_seguridad/{etiqueta}/partes y, si algún día se activa, el almacén de archivos.
 * No toca nada más: ni partidas ni «respaldos» de los jugadores. */
'use strict';
const DIAS = 25, DIA = 86400000;
/* cuándo se hizo: el campo «fecha» o la fecha de la etiqueta (antes-servidores-20261204-1651) */
function fechaDe(id, d) {
  if (d && +d.fecha > 0) return +d.fecha;
  const m = String(id).match(/(20\d\d)(\d\d)(\d\d)-(\d\d)(\d\d)$/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : 0;
}
async function borrarCopiasViejas(db, ahora) {
  const r = { borradas: 0, quedan: 0, sinFecha: 0 };
  for (const ref of await db.collection('copias_seguridad').listDocuments()) {
    const f = fechaDe(ref.id, (await ref.get()).data());
    if (!f) { r.sinFecha++; continue; } if (f > ahora - DIAS * DIA) { r.quedan++; continue; }
    await db.recursiveDelete(ref); r.borradas++;
  }
  return r;
}
async function borrarArchivosViejos(bucket, ahora) {
  const [hay] = await bucket.exists(); if (!hay) return 0; let n = 0;
  const [l] = await bucket.getFiles({ prefix: 'respaldos/' });
  for (const a of l) if (Date.parse(a.metadata.timeCreated) <= ahora - DIAS * DIA) { await a.delete(); n++; }
  return n;
}
module.exports = { borrarCopiasViejas: borrarCopiasViejas, borrarArchivosViejos: borrarArchivosViejos, fechaDe: fechaDe, DIAS: DIAS };
