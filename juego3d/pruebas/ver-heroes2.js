/* Solo lee (no cambia nada): la Fortaleza de héroes de cada jugador (heroes2) y su configuración, para encontrar fallos.
   No muestra correos (el registro de Actions es público): solo si la cuenta es del dueño por su huella. */
const path = require('path'), crypto = require('crypto');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
function J(o) { return JSON.stringify(o || {}).replace(/[{}"]/g, '').replace(/:/g, '=') || '(vacío)'; }
const HUELLAS = ['04ffb008e35525eb03d5dea75e79bb0d8217c5aab3a3a8953ed15953563508c4', 'fd78fd09b2cd76c82a80675a4c758b65306b2309aaff68e598a4e344e7024bad', 'bc81ce5c754b6d193233a82763f34d3c63953a8f9f05d9060e46d2a9111790e2'];
(async () => {
  /* v14.56: también en otro servidor: NOMBRE=reino-1 (Génesis). Sin eso, el de pruebas. */
  const base = /^reino-\d+$/.test(process.env.NOMBRE || '') ? process.env.NOMBRE : '', db = base ? require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin/lib/firestore')).getFirestore(admin.app(), base) : admin.firestore();
  console.log('servidor: ' + (base || 's0 (pruebas)'));
  { const sg = await db.doc('config/seguridad').get(), x = sg.exists ? sg.data() : {}, sv = await db.doc('config/servidor').get(); console.log('seguridad: modo=' + (x.modo || 'observar (por defecto)') + ' · estado del servidor=' + ((sv.exists && sv.data().estado) || '?'));
    const q = await db.collection('incidencias').where('t', '>=', Date.now() - 7 * 86400000).get(), c = {}; q.docs.forEach(d => { const i = d.data(), k = i.tipo + (i.grave ? ' (grave)' : ''); c[k] = (c[k] || 0) + 1; }); console.log('avisos de los últimos 7 días por tipo:', JSON.stringify(c)); }
  const [c2, ch, cs, h2, al] = await Promise.all([db.doc('config/heroes2').get(), db.doc('config/heroes').get(), db.doc('config/socios').get(), db.collection('heroes2').get(), db.collection('aldeas').get()]);
  const x2 = c2.exists ? c2.data() : {}; console.log('config/heroes2: activo=' + x2.activo + ' cabOblig=' + x2.cabObligatorio + ' exped=' + (x2.exped || []).join('/') + ' ajustes=[' + J(x2.ajustes) + ']');
  console.log('héroes lanzados:', JSON.stringify((ch.exists && ch.data().lanzados) || []));
  const xs = cs.exists ? cs.data() : {}; console.log('socios:', (xs.uids || []).length, '· dueños por uid:', (xs.duenos || []).length);
  const nom = {}; al.docs.forEach(d => nom[d.id] = d.data().nombre);
  for (const d of h2.docs) {
    const f = d.data(); let dueno = false; try { const u = await admin.auth().getUser(d.id); const c = String(u.email || '').toLowerCase(); dueno = !!c && HUELLAS.includes(crypto.createHash('sha256').update(c).digest('hex')); } catch (e) {}
    console.log('\n- ' + (nom[d.id] || '?') + ' · uid ' + d.id.slice(0, 6) + (dueno ? ' · DUEÑO por huella' : '') + ' · probador ' + !!f.pr);
    let enPartida = '?'; try { const j = await db.doc('jugadores/' + d.id).get(); const e = JSON.parse((j.data() || {}).partida || '{}'); enPartida = Object.keys(e.heroes || {}).join(', ') + ' (' + Object.keys(e.heroes || {}).length + ')'; } catch (x) {}
    console.log('  héroes en su partida: ' + enPartida);
    console.log('  héroes (' + Object.keys(f.h || {}).length + '):', Object.keys(f.h || {}).map(k => k + ' nv' + f.h[k].nv).join(', '));
    console.log('  ciudad: [' + J(f.ciu) + '] · def: [' + J(f.def) + '] · gob: [' + J(f.gob) + '] · marchas: [' + J(Object.keys(f.marchas || {})) + '] · exps: ' + Object.keys(f.exps || {}).length + ' · sync hace ' + Math.round((Date.now() - (f.sync || 0)) / 60000) + ' min · t hace ' + Math.round((Date.now() - (f.t || 0)) / 60000) + ' min');
    console.log('  ocupados:', JSON.stringify(Object.keys(f.oc || {}).map(k => k + ':' + f.oc[k].q + (f.oc[k].hasta > Date.now() ? '' : '(vencido)'))), '· historial:', JSON.stringify((f.hist || []).slice(-6).map(x => x.tipo + ' ' + x.txt)));
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
