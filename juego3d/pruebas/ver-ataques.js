/* Solo lee (no cambia nada): lista los ataques de las últimas horas donde aparece un nombre.
   Uso (en GitHub Actions, con la cuenta de servicio): node pruebas/ver-ataques.js <nombre> [horas] */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const db = admin.firestore();
const nombre = String(process.argv[2] || '').toLowerCase(), horas = +process.argv[3] || 48, ahora = Date.now();
function hora(t) { return t ? new Date(t).toLocaleString('es-ES', { timeZone: 'America/New_York', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'; }
(async () => {
  const q = await db.collection('ataques').where('llega', '>', ahora - horas * 3600000).get();
  const l = q.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(a => !nombre || String(a.atacanteNombre || '').toLowerCase().includes(nombre) || String(a.defensorNombre || '').toLowerCase().includes(nombre)).sort((a, b) => a.llega - b.llega);
  console.log('Ataques en las últimas ' + horas + ' h con «' + nombre + '»: ' + l.length + ' (ahora: ' + hora(ahora) + ', hora de Nueva York)');
  for (const a of l) {
    const estado = a.cancelado ? 'CANCELADO' : a.resuelto ? 'terminado (' + (a.resultado || (a.gano ? 'ganó el atacante' : 'ganó el defensor')) + ', juez: ' + (a.juez || '?') + ')' : a.llega > ahora ? 'EN CAMINO (llega en ' + Math.round((a.llega - ahora) / 60000) + ' min)' : 'SIN RESOLVER (llegó hace ' + Math.round((ahora - a.llega) / 60000) + ' min)';
    const tropas = Object.values(a.tropasA || {}).reduce((s, v) => s + (+v || 0), 0);
    console.log('- ' + a.id.slice(-6).toUpperCase() + ' · ' + (a.atacanteNombre || '?') + ' → ' + (a.defensorNombre || '?') + ' · salió ' + hora(a.sale || a.creado) + ' · llega ' + hora(a.llega) + ' · ' + tropas + ' tropas · ' + estado + (a.tipo ? ' · tipo ' + a.tipo : '') + (a.prueba ? ' · PRUEBA' : ''));
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
