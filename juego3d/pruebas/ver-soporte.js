/* Solo lee: los últimos mensajes de Soporte y si la IA (Gemini) les contestó. No muestra el texto (el registro de Actions es público). */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
function hora(t) { return t ? new Date(t).toLocaleString('es-ES', { timeZone: 'America/New_York', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'; }
(async () => {
  const q = await admin.firestore().collection('soporte').orderBy('fecha', 'desc').limit(25).get();
  let conIA = 0; console.log('Últimos ' + q.size + ' mensajes de Soporte:');
  q.docs.forEach(d => { const x = d.data(); if (x.iaResp) conIA++;
    console.log('- ' + hora(x.fecha) + ' · v' + (x.version || '?') + ' · ' + (x.tipo || '?') + ' · ' + (/Android/.test(x.equipo||'') ? 'Android' : /iPhone|iPad/.test(x.equipo||'') ? 'iPhone' : 'otro') + (/; wv\)|Capacitor/.test(x.equipo||'') ? ' app' : '') + ' · IA: ' + (x.iaResp ? 'SÍ contestó' : 'NO') + (x.iaPremio ? ' (pide revisar premio)' : '') + ' · dueño: ' + (x.respondido ? 'respondió' : 'sin responder')); });
  console.log('La IA contestó ' + conIA + ' de ' + q.size + '.');
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
