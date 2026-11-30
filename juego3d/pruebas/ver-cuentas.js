/* Solo lee: lista las cuentas (Auth) y los reinos del mapa (aldeas/jugadores). No muestra correos (el registro de Actions es público). */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const QUEDAN = ['centinelareal', 'maikelramirez55', 'cristhiant', 'guardiadelreino', 'user98765', 'isaias'];
function f(t) { return t ? new Date(t).toLocaleString('es-ES', { timeZone: 'America/New_York', day: '2-digit', month: '2-digit', year: '2-digit' }) : '—'; }
(async () => {
  const db = admin.firestore(), usuarios = [];
  let pag; do { const r = await admin.auth().listUsers(1000, pag); usuarios.push(...r.users); pag = r.pageToken; } while (pag);
  const [al, ju] = await Promise.all([db.collection('aldeas').get(), db.collection('jugadores').get()]);
  const A = {}, J = {}; al.docs.forEach(d => A[d.id] = d.data()); ju.docs.forEach(d => J[d.id] = d.data());
  const uids = new Set([...usuarios.map(u => u.uid), ...Object.keys(A), ...Object.keys(J)]);
  const filas = [...uids].map(uid => { const u = usuarios.find(x => x.uid === uid), a = A[uid], j = J[uid] || {};
    const nombre = (a && a.nombre) || j.nombre || j.nombrePublico || (u && u.displayName) || '(sin nombre)';
    const tipo = !u ? 'sin cuenta' : u.providerData.length ? u.providerData.map(p => p.providerId.replace('.com', '')).join('+') : 'invitado';
    return { uid, nombre, tipo, alta: u && u.metadata.creationTime, ult: u && (u.metadata.lastRefreshTime || u.metadata.lastSignInTime), a };
  }).sort((x, y) => String(x.nombre).localeCompare(String(y.nombre)));
  const q = filas.filter(r => QUEDAN.includes(String(r.nombre).toLowerCase())), b = filas.filter(r => !QUEDAN.includes(String(r.nombre).toLowerCase()));
  const linea = r => '- ' + r.nombre + ' · uid ' + r.uid.slice(0, 6) + ' · ' + r.tipo + ' · alta ' + f(r.alta) + ' · última vez ' + f(r.ult) + (r.a ? ' · reino en ' + r.a.x + ',' + r.a.y + ' · nivel ' + (r.a.nivel || '?') + ' · poder ' + (r.a.poder || 0) : ' · sin reino en el mapa');
  console.log('SE QUEDAN (' + q.length + '):'); q.forEach(r => console.log(linea(r)));
  console.log('\nOTRAS (' + b.length + '):'); b.forEach(r => console.log(linea(r)));
  const c = filas.find(r => String(r.nombre).toLowerCase() === 'cristhiant');
  if (c && c.a) { const x = Object.assign({}, c.a); delete x.espia; console.log('\nReino de CristhianT tal como está guardado:', JSON.stringify(x)); }
  for (const nom of ['centinelareal', 'maikelramirez55', 'guardiadelreino']) { const r = filas.find(z => String(z.nombre).toLowerCase() === nom), j = r && J[r.uid];
    if (!j) { console.log('sin partida', nom); continue; }
    console.log('== ' + r.nombre + ' · guardada ' + f(j.actualizado || j.fecha) + ' · campos: ' + Object.keys(j).join(' '));
    try { const e = JSON.parse(j.partida || '{}'); const v = e.villas || {};
      console.log('  versión ' + (e.version || e.ver || '?') + ' · castillo ' + e.castillo + ' · lugar ' + (e.lugar ? e.lugar.x + '-' + e.lugar.y : '?') + ' · villas.lista: ' + ((v.lista || []).length) + ' · activa ' + v.activa);
      (v.lista || []).forEach(function (x, i) { const d = x && x.datos; console.log('    villa ' + (i + 1) + ': ' + (x && x.nombre || '') + ' en ' + (x && x.lugar ? x.lugar.x + '-' + x.lugar.y : '?') + ' · castillo ' + (d ? d.castillo : '(activa)') + ' · pt ' + (d ? d.pt : '-') + ' · pe ' + (d ? d.pe : '-')); });
      const nt = Object.values(e.reserva || {}).reduce((a, b) => a + (+b || 0), 0); console.log('  tropas en reserva: ' + nt + ' · dueno ' + !!e.dueno);
    } catch (er) { console.log('  partida ilegible', er.message); } }
  for (const nom of ['centinelareal', 'maikelramirez55']) { const r = filas.find(z => String(z.nombre).toLowerCase() === nom); if (!r) continue;
    const d = await db.collection('respaldos').doc(r.uid).get();
    if (!d.exists) { console.log('RESPALDO ' + r.nombre + ': no hay'); continue; }
    const x = d.data(); let e = {}; try { e = JSON.parse(x.partida); } catch (er) {}
    const v = e.villas || {}; const nt = Object.values(e.reserva || {}).reduce((a, b) => a + (+b || 0), 0);
    console.log('RESPALDO ' + r.nombre + ': del ' + new Date(x.actualizado).toLocaleString('es-ES', { timeZone: 'America/New_York' }) + ' · progreso ' + x.progreso + ' · castillo ' + e.castillo + ' · lugar ' + (e.lugar ? e.lugar.x + '-' + e.lugar.y : '?') + ' · villas ' + ((v.lista || []).length) + ' · xp ' + e.xp + ' · tropas reserva ' + nt + ' · héroes ' + Object.keys(e.heroes || {}).length);
  }
  for (const nom of []) { const r = filas.find(z => String(z.nombre).toLowerCase() === nom), j = r && J[r.uid];
    if (j && j.partida) { try { const e = JSON.parse(j.partida); console.log('Partida guardada de ' + r.nombre + ': lugar', JSON.stringify(e.lugar), '· villas', JSON.stringify(Object.entries(e.villas || {}).map(([k, v]) => [k, v && (v.lugar || { x: v.x, y: v.y })])), '· favoritos', JSON.stringify(e.favoritos || null).slice(0, 900)); } catch (er) { console.log('partida ilegible', er.message); } } }
  const otros = Object.keys(A).filter(k => k.includes('_')); if (otros.length) console.log('Otros documentos de aldeas (villas):', otros.length, otros.slice(0, 10).join(', '));
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
