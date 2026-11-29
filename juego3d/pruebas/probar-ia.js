/* Prueba la función soporteIA como un jugador de prueba (usuario temporal que se borra al terminar). Solo imprime si contestó. */
const path = require('path');
const admin = require(path.join(__dirname, '../nube/functions/node_modules/firebase-admin'));
admin.initializeApp({ projectId: 'tiny-kingdom-pegao' });
const KEY = 'AIzaSyDcsJEfuN-lZkQwRBPZjS-x_aonIXaQKRA', UID = 'prueba-soporte-ia';
(async () => {
  const ct = await admin.auth().createCustomToken(UID);
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://tinykingdom-pegao.web.app/' }, body: JSON.stringify({ token: ct, returnSecureToken: true }) });
  const j = await r.json(); if (!j.idToken) throw new Error('No se pudo entrar: ' + JSON.stringify(j.error || j).slice(0, 200));
  for (const datos of [{ modo: 'soporte', texto: '¿Cómo ataco a otro jugador?', tipo: 'jugador', jugador: 'Prueba' }, { modo: 'traducir', texto: 'Hola, ¿vienes a la guerra?', a: 'en' }]) {
    const f = await fetch('https://us-central1-tiny-kingdom-pegao.cloudfunctions.net/soporteIA', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j.idToken }, body: JSON.stringify({ data: datos }) });
    const x = await f.json(); console.log(datos.modo + ':', f.status, JSON.stringify(x.result || x.error).slice(0, 400));
  }
  await admin.auth().deleteUser(UID).catch(() => {}); await admin.firestore().collection('iaUso').doc(UID).delete().catch(() => {});
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
