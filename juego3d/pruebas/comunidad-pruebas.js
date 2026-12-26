// Brother Kingdom · PRUEBAS de la Plaza del Reino, en el simulador (nunca en la nube). No se publica.
// 1) cd nube && firebase emulators:start --only auth,firestore,functions --project tiny-kingdom-pegao --config firebase.comunidad.json
// 2) node pruebas/comunidad-pruebas.js
'use strict';
const path = require('path'), MOD = path.join(__dirname, '../nube/comunidad/node_modules/');
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'; process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'; process.env.GCLOUD_PROJECT = 'tiny-kingdom-pegao';
const { initializeApp } = require(MOD + 'firebase-admin/lib/app'), { getFirestore } = require(MOD + 'firebase-admin/lib/firestore'), { getAuth } = require(MOD + 'firebase-admin/lib/auth');
const app = initializeApp({ projectId: 'tiny-kingdom-pegao' }), db = getFirestore(app, 'comunidad'), reino = getFirestore(app, 'reino-1');
const FN = 'http://127.0.0.1:5001/tiny-kingdom-pegao/us-central1/comunidadV1', FS = 'http://127.0.0.1:8080/v1/projects/tiny-kingdom-pegao/databases/comunidad/documents/';
let bien = 0, mal = 0; const ok = (c, t, x) => { c ? bien++ : mal++; console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
const N = Date.now().toString(36);
async function cuenta(u, correo) {
  const r = await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: correo || u + N + '@jugador.tinykingdom.app', password: 'prueba-' + N, returnSecureToken: true }) })).json();
  if (!r.idToken) throw Error(JSON.stringify(r)); await reino.collection('aldeas').doc(r.localId).set({ nombre: u, nivel: 12, alianza: 'SOL' }); return { t: r.idToken, uid: r.localId, u };
}
async function ll(c, accion, d) { const r = await (await fetch(FN, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, c ? { authorization: 'Bearer ' + c.t } : {}), body: JSON.stringify({ data: Object.assign({ accion }, d) }) })).json(); return r.error ? { mal: r.error.message, st: r.error.status, x: r.error.details } : r.result; }
const leer = async (p, c) => (await fetch(FS + p, { headers: c ? { authorization: 'Bearer ' + c.t } : {} })).status;
const escribir = async (p, c, f) => (await fetch(FS + p, { method: 'PATCH', headers: Object.assign({ 'content-type': 'application/json' }, c ? { authorization: 'Bearer ' + c.t } : {}), body: JSON.stringify({ fields: f }) })).status;
/* un JPEG mínimo de 64×64 con ubicación escondida */
function jpegConGPS() {
  const seg = (m, b) => { const h = Buffer.alloc(4); h[0] = 255; h[1] = m; h.writeUInt16BE(b.length + 2, 2); return Buffer.concat([h, b]); };
  return Buffer.concat([Buffer.from([255, 216]), seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')), seg(0xe1, Buffer.from('Exif\0\0GPSLatitude 25.7617 GPSLongitude -80.1918')), seg(0xfe, Buffer.from('comentario secreto')), seg(0xc0, Buffer.from([8, 0, 64, 0, 64, 1, 1, 17, 0])), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.alloc(300, 17), Buffer.from([255, 217]), Buffer.from('GPS pegado detras')]);
}
(async () => {
  const dueno = await cuenta('Dueno', process.env.CORREO_DUENO), ana = await cuenta('Ana'), beto = await cuenta('Beto'), v = []; for (const n of ['V1', 'V2', 'V3']) v.push(await cuenta(n));
  let r;
  console.log('\n— Invitados'); r = await ll(null, 'publicar', { seccion: 'ideas', titulo: 'Hola a todos', texto: 'x' }); ok(r.st === 'UNAUTHENTICATED', 'sin cuenta no se publica', r);
  r = await ll(null, 'votar', { id: 'apertura-bienvenida', si: true }); ok(r.st === 'UNAUTHENTICATED', 'sin cuenta no se vota', r);
  console.log('\n— Dueño'); r = await ll(dueno, 'yo'); ok(r.mod && r.dueno, 'la cuenta del dueño es moderador', r);
  r = await ll(ana, 'yo'); ok(!r.mod && r.nombre === 'Ana' && r.nueva, 'un jugador normal no, y sale con el nombre de su reino', r);
  r = await ll(ana, 'apertura'); ok(r.st === 'PERMISSION_DENIED', 'un jugador no puede usar las acciones de moderador', r);
  r = await ll(dueno, 'apertura'); ok(r.n >= 0 && (await db.collection('posts').where('oficial', '==', true).get()).size >= 5, 'las 5 publicaciones de apertura', r);
  r = await ll(dueno, 'apertura'); ok(r.n === 0, 'pulsarlo otra vez no las repite', r);
  console.log('\n— Primeras publicaciones en revisión'); const foto = jpegConGPS().toString('base64');
  const p1 = await ll(ana, 'publicar', { seccion: 'fotos', titulo: 'Mi reino en Navidad ' + N, texto: 'Con el árbol encendido', foto }); ok(p1.estado === 'revision', 'la primera queda en revisión', p1);
  ok(await leer('posts/' + p1.id) === 403 && await leer('posts/' + p1.id, beto) === 403, 'nadie más la ve todavía'); ok(await leer('fotos/' + p1.id, beto) === 403, 'su foto tampoco');
  ok(await leer('posts/' + p1.id, ana) === 200 && await leer('posts/' + p1.id, dueno) === 200, 'su autora y el moderador sí');
  const guardada = Buffer.from((await db.collection('fotos').doc(p1.id).get()).data().datos).toString('latin1'); ok(!/GPS|Exif|secreto/.test(guardada) && guardada.length > 300, 'la foto se guardó sin ubicación ni datos escondidos');
  r = await ll(beto, 'votar', { id: p1.id, si: true }); ok(r.mal === 'no-existe', 'no se vota algo en revisión', r);
  r = await ll(dueno, 'aprobar', { id: p1.id }); ok(r.ok && await leer('posts/' + p1.id) === 200 && await leer('fotos/' + p1.id) === 200, 'aprobada: la ven todos, también sin cuenta', r);
  const p2 = await ll(ana, 'publicar', { seccion: 'ideas', titulo: 'Barcos para la alianza ' + N, texto: 'Que se pueda navegar' }); await ll(dueno, 'aprobar', { id: p2.id });
  const p3 = await ll(ana, 'publicar', { seccion: 'ideas', titulo: 'Un faro en el puerto ' + N, texto: 'Para ver de lejos' }); ok(p2.estado === 'revision' && p3.estado === 'visible', 'la tercera ya sale sola', [p2, p3]);
  console.log('\n— Comentar y votar'); r = await ll(beto, 'comentar', { id: p1.id, texto: '¡Qué bonito quedó!' }); const c1 = r; ok(r.estado === 'revision', 'comentario de cuenta nueva: en revisión', r);
  await ll(dueno, 'aprobar', { id: p1.id, com: c1.id }); r = await ll(beto, 'comentar', { id: p1.id, texto: 'Yo también quiero un árbol así' }); ok(r.estado === 'visible', 'con uno aprobado, el siguiente sale solo', r);
  ok((await db.collection('posts').doc(p1.id).get()).data().ncom === 2, 'cuenta de comentarios: 2');
  r = await ll(beto, 'votar', { id: p1.id, si: true }); ok(r.votos === 1, '«Me gusta»: 1', r); r = await ll(beto, 'votar', { id: p1.id, si: true }); ok(r.votos === 1, 'el mismo jugador no suma dos veces', r);
  r = await ll(beto, 'votar', { id: p1.id, si: false }); ok(r.votos === 0, 'se puede quitar', r); r = await ll(ana, 'votar', { id: p1.id, si: true }); ok(r.mal === 'voto-propio', 'no puedes votar lo tuyo', r);
  console.log('\n— Ideas y fijadas'); r = await ll(ana, 'avance', { id: p2.id, avance: 'hecha' }); ok(r.st === 'PERMISSION_DENIED', 'un jugador no cambia el estado de una idea', r);
  for (const e of ['camino', 'hecha', 'pendiente']) { await ll(dueno, 'avance', { id: p2.id, avance: e }); ok((await db.collection('posts').doc(p2.id).get()).data().avance === e, 'el dueño la marca: ' + e); }
  await ll(dueno, 'fijar', { id: p1.id, si: true }); ok((await db.collection('posts').doc(p1.id).get()).data().fijada, 'fijar una publicación');
  console.log('\n— Filtro y límites'); for (const [t, m] of [['eres un idiota', 'groseria'], ['entra en trampas-gratis.com', 'enlace'], ['escríbeme al 786 555 01 23', 'personal'], ['jajajajaaaaaaaaaaaaaaaaaaa', 'spam']]) { r = await ll(beto, 'comentar', { id: p1.id, texto: t }); ok(r.mal === m, 'se rechaza: ' + m, r); }
  r = await ll(beto, 'comentar', { id: p1.id, texto: 'Yo también quiero un árbol así' }); ok(r.mal === 'repetido', 'no se repite el mismo texto', r);
  r = await ll(ana, 'publicar', { seccion: 'fotos', titulo: 'Sin foto', texto: 'nada' }); ok(r.mal === 'falta-foto', 'en Fotos hace falta foto', r);
  r = await ll(ana, 'publicar', { seccion: 'ayuda', titulo: 'Foto falsa', texto: 'x', foto: Buffer.from('<script>alert(1)</script>'.repeat(20)).toString('base64') }); ok(r.mal === 'foto-mala', 'un archivo que no es foto se rechaza', r);
  r = await ll(ana, 'publicar', { seccion: 'ayuda', titulo: 'Foto enorme', texto: 'x', foto: Buffer.alloc(400000, 1).toString('base64') }); ok(r.mal === 'foto-grande', 'una foto de más de 300 KB se rechaza', r);
  let ult; for (let i = 0; i < 4; i++) ult = await ll(ana, 'publicar', { seccion: 'ayuda', titulo: 'Pregunta ' + i + N, texto: 'Duda número ' + i }); ok(ult.mal === 'limite' && ult.x.minutos > 0, 'la sexta en una hora se frena', ult);
  console.log('\n— Reportar'); r = await ll(ana, 'reportar', { id: p3.id, motivo: 'spam' }); ok(r.mal === 'reporte-propio', 'no puedes reportarte a ti', r);
  r = await ll(v[0], 'reportar', { id: p3.id, motivo: 'insulto' }); ok(r.ok, 'reportar', r); r = await ll(v[0], 'reportar', { id: p3.id, motivo: 'spam' }); ok(r.mal === 'ya-reportado', 'una vez por jugador', r);
  ok(await leer('posts/' + p3.id) === 200, 'con un reporte se sigue viendo'); await ll(v[1], 'reportar', { id: p3.id, motivo: 'spam' }); await ll(v[2], 'reportar', { id: p3.id, motivo: 'trampa' }); ok(await leer('posts/' + p3.id) === 403, 'con tres personas se quita hasta que la mires');
  r = (await db.collection('cola').doc(p3.id).get()).data(); ok(r.abierta && r.n === 3 && r.motivos.length === 3, 'sale en tu panel con los 3 motivos', r); ok(await leer('cola/' + p3.id, ana) === 403 && await leer('cola/' + p3.id, dueno) === 200, 'el panel solo lo leen los moderadores');
  await ll(dueno, 'aprobar', { id: p3.id }); ok(await leer('posts/' + p3.id) === 200, 'si la apruebas, vuelve');
  console.log('\n— Ocultar, borrar y bloquear'); await ll(dueno, 'ocultar', { id: p3.id }); ok(await leer('posts/' + p3.id) === 403, 'ocultar');
  r = await ll(beto, 'borrarMio', { id: p1.id }); ok(r.mal === 'no-es-tuyo', 'nadie borra lo de otro', r);
  r = await ll(dueno, 'borrar', { id: p1.id }); const q = await Promise.all([db.collection('posts').doc(p1.id).get(), db.collection('fotos').doc(p1.id).get(), db.collection('posts').doc(p1.id).collection('comentarios').get()]); ok(r.ok && !q[0].exists && !q[1].exists && q[2].empty, 'borrar: se van publicación, foto y comentarios', r);
  await ll(ana, 'bloquear', { uid: beto.uid, si: true }); r = await ll(ana, 'yo'); ok(r.bloqueados[beto.uid] === 'Beto', 'Ana bloquea a Beto', r); await ll(ana, 'bloquear', { uid: beto.uid, si: false }); r = await ll(ana, 'yo'); ok(!r.bloqueados[beto.uid], 'y lo desbloquea', r);
  await ll(dueno, 'bloquearCuenta', { uid: beto.uid, si: true }); r = await ll(beto, 'comentar', { id: p2.id, texto: 'Sigo aquí' }); ok(r.mal === 'bloqueada', 'una cuenta bloqueada no escribe', r); r = await ll(beto, 'votar', { id: p2.id, si: true }); ok(r.mal === 'bloqueada', 'ni vota', r);
  await ll(dueno, 'bloquearCuenta', { uid: beto.uid, si: false }); r = await ll(beto, 'votar', { id: p2.id, si: true }); ok(r.votos === 1, 'desbloqueada, vuelve a votar', r); r = await ll(dueno, 'bloquearCuenta', { uid: dueno.uid, si: true }); ok(!!r.mal, 'no te puedes bloquear a ti mismo', r);
  await ll(dueno, 'moderador', { uid: v[0].uid, si: true }); r = await ll(v[0], 'yo'); ok(r.mod && !r.dueno, 'puedes nombrar un moderador', r); r = await ll(v[0], 'moderador', { uid: v[1].uid, si: true }); ok(r.st === 'PERMISSION_DENIED', 'un moderador no nombra a otros', r);
  r = await ll(v[0], 'bloquearCuenta', { uid: dueno.uid, si: true }); ok(r.mal === 'no-dueno', 'un moderador no puede bloquear al dueño', r); await ll(dueno, 'moderador', { uid: v[0].uid, si: false });
  console.log('\n— Escribir directo en la base (trampa)'); for (const [p, c] of [['posts/trampa', ana], ['votos/x', ana], ['mods/' + ana.uid, ana], ['usuarios/' + ana.uid, ana], ['posts/' + p2.id, dueno]]) { const s = await escribir(p, c, { votos: { integerValue: '9999' } }); ok(s === 403, 'prohibido: ' + p.split('/')[0], s); }
  ok(await leer('usuarios/' + beto.uid, ana) === 403 && await leer('votos/' + p2.id + '_' + beto.uid, ana) === 403, 'nadie lee los datos ni los votos de otro');
  console.log('\n— Cuenta borrada'); await getAuth(app).deleteUser(beto.uid); await new Promise((f) => setTimeout(f, 6000)); ok((await db.collection('posts').doc(p2.id).get()).data().votos === 0 && !(await db.collection('usuarios').doc(beto.uid).get()).exists, 'al borrar la cuenta se va lo suyo');
  console.log('\n' + bien + ' bien, ' + mal + ' mal'); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
