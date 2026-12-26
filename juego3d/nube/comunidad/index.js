/* Brother Kingdom · PLAZA DEL REINO (comunidad)
 * Va aparte del juego: su propia base de datos («comunidad») y su propio paquete de funciones. No escribe nada en los reinos (solo lee nombre, nivel y alianza).
 * TODO lo que se escribe pasa por aquí; las reglas (firestore.comunidad.rules) solo dejan leer. Así los límites, el filtro y las revisiones no se pueden saltar.
 */
'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const v1 = require('firebase-functions/v1');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('crypto');
const Filtro = require('./filtro.js'), Foto = require('./foto.js'), APERTURA = require('./apertura.js');

const app = initializeApp();
const db = getFirestore(app, 'comunidad'), reino = getFirestore(app, 'reino-1');
const SECCIONES = ['ideas', 'fotos', 'alianzas', 'ayuda', 'eventos'], AVANCES = ['pendiente', 'camino', 'hecha'];
const MOTIVOS = ['insulto', 'spam', 'personal', 'trampa', 'sexual', 'otro'];
const HORA = 3600e3, LIMITE = { post: 5, com: 30, voto: 120, rep: 20 };
const REPORTES_REVISION = 3; /* con 3 personas distintas, se quita de la vista hasta que un moderador la mire */
const NUEVAS = 2;            /* las 2 primeras publicaciones de cada cuenta pasan por revisión */
/* huellas SHA-256 del correo de las cuentas del dueño (las mismas de firestore.rules y datos.js) */
const DUENOS = ['bc81ce5c754b6d193233a82763f34d3c63953a8f9f05d9060e46d2a9111790e2', 'fd78fd09b2cd76c82a80675a4c758b65306b2309aaff68e598a4e344e7024bad', '04ffb008e35525eb03d5dea75e79bb0d8217c5aab3a3a8953ed15953563508c4', 'fd78fd09b2cd76c82a80675a4c758b65306b2309aaff68e598a4e344e7024bad', 'bc81ce5c754b6d193233a82763f34d3c63953a8f9f05d9060e46d2a9111790e2'];

const no = (codigo, extra) => { throw new HttpsError('failed-precondition', codigo, extra || null); };
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const esDueno = (a) => !!(a.token.email && DUENOS.includes(sha(String(a.token.email).toLowerCase())));
const idOk = (x) => typeof x === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(x);
const post = (id) => { if (!idOk(id)) no('no-existe'); return db.collection('posts').doc(id); };
const blanco = (d) => (d.com ? post(d.id).collection('comentarios').doc(idOk(d.com) ? d.com : no('no-existe')) : post(d.id));
const claveCola = (id, com) => id + (com ? '__' + com : '');
const usuarioRef = (uid) => db.collection('usuarios').doc(uid);

async function esMod(a) { return esDueno(a) || (await db.collection('mods').doc(a.uid).get()).exists; }
/* el nombre sale del reino (nunca del correo, que puede ser el personal del jugador) */
async function perfil(a) {
  let x = {}; try { const d = await reino.collection('aldeas').doc(a.uid).get(); if (d.exists) x = d.data(); } catch (e) { console.warn('perfil', e.message); }
  const nombre = String(x.nombre || a.token.name || 'Jugador').replace(/[<>\u0000-\u001f]/g, '').slice(0, 30);
  const ali = x.alianza && typeof x.alianza === 'object' ? x.alianza.tag || x.alianza.nombre : x.alianza;
  return { nombre: nombre.includes('@') ? 'Jugador' : nombre, nivel: Number.isFinite(x.nivel) ? x.nivel : 0, alianza: String(ali || '').slice(0, 12) };
}
function texto(t, min, max, que) {
  const s = String(t || '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (s.length < min) no('corto', { que }); if (s.length > max) no('largo', { que, max }); return s;
}
/* dentro de una transacción: cuenta bloqueada, límite por hora y texto repetido */
function permiso(u, tipo, ahora, mod, huella) {
  if (u.bloqueada) no('bloqueada');
  const l = (u['h_' + tipo] || []).filter((t) => ahora - t < HORA);
  if (!mod && l.length >= LIMITE[tipo]) no('limite', { max: LIMITE[tipo], minutos: Math.max(1, Math.ceil((l[0] + HORA - ahora) / 60000)) });
  const c = { ['h_' + tipo]: l.concat(ahora) };
  if (huella) { const r = (u.repes || []).filter((x) => ahora - x.t < 24 * HORA); if (!mod && r.some((x) => x.h === huella)) no('repetido'); c.repes = r.concat({ h: huella, t: ahora }).slice(-20); }
  return c;
}
const huella = (t) => sha(Filtro.limpio(t).replace(/[^a-z0-9]+/g, '')).slice(0, 16);

const A = {};
A.yo = async (a) => {
  const [p, mod, u] = await Promise.all([perfil(a), esMod(a), usuarioRef(a.uid).get()]); const x = u.data() || {};
  return Object.assign(p, { uid: a.uid, mod, dueno: esDueno(a), bloqueada: !!x.bloqueada, bloqueados: x.bloqueados || {}, nueva: !mod && (x.aprobadas || 0) < NUEVAS });
};
A.publicar = async (a, d) => {
  const ahora = Date.now(), mod = await esMod(a), p = await perfil(a);
  if (!SECCIONES.includes(d.seccion)) no('seccion');
  const titulo = texto(d.titulo, 4, 80, 'titulo'), txt = texto(d.texto, 1, 2000, 'texto');
  if (!mod) { const m = Filtro.revisar(titulo) || Filtro.revisar(txt) || Filtro.revisar(titulo + ' ' + txt); if (m) no(m); }
  let foto = null; if (d.foto) { try { foto = Foto.revisarFoto(d.foto); } catch (e) { no(e.message === 'foto-grande' ? 'foto-grande' : 'foto-mala'); } }
  if (d.seccion === 'fotos' && !foto) no('falta-foto');
  const ref = db.collection('posts').doc(); let estado = 'visible';
  await db.runTransaction(async (t) => {
    const us = await t.get(usuarioRef(a.uid)), u = us.data() || {};
    const c = permiso(u, 'post', ahora, mod, huella(titulo + txt));
    estado = mod || (u.aprobadas || 0) >= NUEVAS ? 'visible' : 'revision';
    const doc = { uid: a.uid, nombre: p.nombre, nivel: p.nivel, alianza: p.alianza, seccion: d.seccion, titulo, texto: txt, foto: !!foto, fw: foto ? foto.w : 0, fh: foto ? foto.h : 0, creado: ahora, estado, votos: 0, ncom: 0, fijada: false, oficial: mod, revisada: mod, palabras: Filtro.palabras(titulo + ' ' + p.nombre + ' ' + p.alianza + ' ' + txt) };
    if (d.seccion === 'ideas') doc.avance = 'pendiente';
    t.set(ref, doc); t.set(usuarioRef(a.uid), Object.assign(c, { nombre: p.nombre }), { merge: true });
    if (foto) t.set(db.collection('fotos').doc(ref.id), { uid: a.uid, estado, datos: foto.datos });
    if (estado === 'revision') t.set(db.collection('cola').doc(ref.id), { post: ref.id, com: '', tipo: 'nueva', abierta: true, n: 0, motivos: [], uid: a.uid, nombre: p.nombre, titulo, texto: txt.slice(0, 400), foto: !!foto, creado: ahora });
  });
  return { id: ref.id, estado };
};
A.comentar = async (a, d) => {
  const ahora = Date.now(), mod = await esMod(a), p = await perfil(a), pr = post(d.id), txt = texto(d.texto, 1, 500, 'texto');
  if (!mod) { const m = Filtro.revisar(txt); if (m) no(m); }
  const ref = pr.collection('comentarios').doc(); let estado = 'visible';
  /* una cuenta sin nada aprobado y con menos de 3 días: el comentario también se revisa */
  let creada = 0; try { creada = Date.parse((await getAuth().getUser(a.uid)).metadata.creationTime) || 0; } catch (e) {}
  await db.runTransaction(async (t) => {
    const [us, ps] = await t.getAll(usuarioRef(a.uid), pr), u = us.data() || {};
    if (!ps.exists || ps.data().estado !== 'visible') no('no-existe');
    const c = permiso(u, 'com', ahora, mod, txt.length > 12 ? huella(txt) : '');
    estado = mod || (u.aprobadas || 0) > 0 || ahora - creada > 72 * HORA ? 'visible' : 'revision';
    t.set(ref, { uid: a.uid, nombre: p.nombre, nivel: p.nivel, alianza: p.alianza, texto: txt, creado: ahora, estado, oficial: mod, revisada: mod });
    t.set(usuarioRef(a.uid), Object.assign(c, { nombre: p.nombre }), { merge: true });
    if (estado === 'visible') t.update(pr, { ncom: FieldValue.increment(1) });
    else t.set(db.collection('cola').doc(claveCola(d.id, ref.id)), { post: d.id, com: ref.id, tipo: 'nueva', abierta: true, n: 0, motivos: [], uid: a.uid, nombre: p.nombre, titulo: '💬 ' + ps.data().titulo, texto: txt.slice(0, 400), foto: false, creado: ahora });
  });
  return { id: ref.id, estado };
};
A.votar = async (a, d) => {
  const ahora = Date.now(), pr = post(d.id), vr = db.collection('votos').doc(d.id + '_' + a.uid), si = !!d.si; let votos = 0;
  await db.runTransaction(async (t) => {
    const [us, ps, vs] = await t.getAll(usuarioRef(a.uid), pr, vr);
    if (!ps.exists || ps.data().estado !== 'visible') no('no-existe');
    if (ps.data().uid === a.uid) no('voto-propio');
    votos = ps.data().votos; if (vs.exists === si) return;
    t.set(usuarioRef(a.uid), permiso(us.data() || {}, 'voto', ahora, false), { merge: true });
    if (si) t.set(vr, { uid: a.uid, post: d.id, creado: ahora }); else t.delete(vr);
    votos += si ? 1 : -1; t.update(pr, { votos });
  });
  return { votos, si };
};
A.reportar = async (a, d) => {
  const ahora = Date.now(), ref = blanco(d), motivo = MOTIVOS.includes(d.motivo) ? d.motivo : no('motivo'), k = claveCola(d.id, d.com);
  const rr = db.collection('reportes').doc(k + '__' + a.uid), cr = db.collection('cola').doc(k), fr = db.collection('fotos').doc(d.id), pr = post(d.id);
  await db.runTransaction(async (t) => {
    const [us, bs, rs, cs, ps, fs] = await t.getAll(usuarioRef(a.uid), ref, rr, cr, pr, fr);
    if (!bs.exists || bs.data().estado !== 'visible') no('no-existe');
    if (bs.data().uid === a.uid) no('reporte-propio');
    if (rs.exists) no('ya-reportado');
    const b = bs.data(), q = cs.exists && cs.data().abierta ? cs.data() : { n: 0, motivos: [] }, n = q.n + 1;
    t.set(usuarioRef(a.uid), permiso(us.data() || {}, 'rep', ahora, false), { merge: true });
    t.set(rr, { uid: a.uid, post: d.id, com: d.com || '', motivo, creado: ahora });
    t.set(cr, { post: d.id, com: d.com || '', tipo: 'reporte', abierta: true, n, motivos: [...new Set(q.motivos.concat(motivo))], uid: b.uid, nombre: b.nombre, titulo: d.com ? '💬 ' + (ps.exists ? ps.data().titulo : '') : b.titulo, texto: b.texto.slice(0, 400), foto: !!b.foto, creado: q.creado || ahora });
    if (n >= REPORTES_REVISION && !b.revisada && !b.oficial) { t.update(ref, { estado: 'revision' }); if (d.com) t.update(pr, { ncom: FieldValue.increment(-1) }); else if (fs.exists) t.update(fr, { estado: 'revision' }); }
  });
  return { ok: true };
};
A.bloquear = async (a, d) => {
  if (!idOk(d.uid) || d.uid === a.uid) no('no-existe');
  const s = await usuarioRef(d.uid).get(), nombre = (s.data() || {}).nombre || 'Jugador', yo = usuarioRef(a.uid);
  await db.runTransaction(async (t) => { const b = Object.assign({}, ((await t.get(yo)).data() || {}).bloqueados); if (d.si) { if (Object.keys(b).length >= 200) no('limite'); b[d.uid] = nombre; } else delete b[d.uid]; t.set(yo, { bloqueados: b }, { mergeFields: ['bloqueados'] }); });
  return { ok: true };
};
async function quitarTodo(d) { /* borra de verdad: publicación, comentarios, foto, votos, reportes y avisos */
  const k = claveCola(d.id, d.com);
  if (d.com) {
    const r = blanco(d), s = await r.get(); if (!s.exists) return;
    await r.delete(); if (s.data().estado === 'visible') await post(d.id).update({ ncom: FieldValue.increment(-1) }).catch(() => {});
    await db.collection('cola').doc(k).delete();
    const rs = await db.collection('reportes').where('com', '==', d.com).get(); await Promise.all(rs.docs.map((x) => x.ref.delete())); return;
  }
  await db.recursiveDelete(post(d.id)); await db.collection('fotos').doc(d.id).delete();
  for (const c of ['votos', 'reportes', 'cola']) { const q = await db.collection(c).where('post', '==', d.id).get(); const w = db.bulkWriter(); q.docs.forEach((x) => w.delete(x.ref)); await w.close(); }
}
A.borrarMio = async (a, d) => { const s = await blanco(d).get(); if (!s.exists) no('no-existe'); if (s.data().uid !== a.uid) no('no-es-tuyo'); await quitarTodo(d); return { ok: true }; };

/* ---------- moderación ---------- */
const apuntar = (a, accion, d, extra) => db.collection('registro').add(Object.assign({ quien: a.uid, accion, post: d.id || '', com: d.com || '', uid: d.uid || '', cuando: Date.now() }, extra || {}));
async function ponerEstado(d, estado) {
  const ref = blanco(d), pr = post(d.id), fr = db.collection('fotos').doc(d.id); let autor = '';
  await db.runTransaction(async (t) => {
    const [bs, fs] = await t.getAll(ref, fr); if (!bs.exists) no('no-existe'); const b = bs.data(); autor = b.uid;
    t.update(ref, { estado, revisada: estado === 'visible' });
    if (d.com) { const dif = (estado === 'visible' ? 1 : 0) - (b.estado === 'visible' ? 1 : 0); if (dif) t.update(pr, { ncom: FieldValue.increment(dif) }); } else if (fs.exists) t.update(fr, { estado });
    if (estado === 'visible' && b.estado === 'revision' && !b.contada) { t.update(ref, { contada: true }); t.set(usuarioRef(autor), { aprobadas: FieldValue.increment(1) }, { merge: true }); }
    t.set(db.collection('cola').doc(claveCola(d.id, d.com)), { abierta: false }, { merge: true });
  });
}
const M = {
  aprobar: async (a, d) => { await ponerEstado(d, 'visible'); await apuntar(a, 'aprobar', d); return { ok: true }; },
  ocultar: async (a, d) => { await ponerEstado(d, 'oculta'); await apuntar(a, 'ocultar', d); return { ok: true }; },
  borrar: async (a, d) => { const s = await blanco(d).get(); if (!s.exists) no('no-existe'); const x = s.data(); await quitarTodo(d); await apuntar(a, 'borrar', d, { uid: x.uid, titulo: x.titulo || x.texto.slice(0, 80) }); return { ok: true }; },
  bloquearCuenta: async (a, d) => {
    if (!idOk(d.uid) || d.uid === a.uid) no('no-existe');
    const u = await getAuth().getUser(d.uid).catch(() => null);
    if (d.si && u && esDueno({ token: { email: u.email } })) no('no-dueno');
    await usuarioRef(d.uid).set({ bloqueada: !!d.si, bloqueadaEn: Date.now() }, { merge: true }); await apuntar(a, d.si ? 'bloquear-cuenta' : 'desbloquear-cuenta', d); return { ok: true };
  },
  fijar: async (a, d) => { await post(d.id).update({ fijada: !!d.si, fijadaEn: Date.now() }); await apuntar(a, d.si ? 'fijar' : 'soltar', d); return { ok: true }; },
  avance: async (a, d) => { if (!AVANCES.includes(d.avance)) no('no-existe'); const s = await post(d.id).get(); if (!s.exists || s.data().seccion !== 'ideas') no('no-existe'); await s.ref.update({ avance: d.avance }); await apuntar(a, 'avance-' + d.avance, d); return { ok: true }; },
  apertura: async (a) => { /* las 5 publicaciones de apertura (una sola vez cada una) */
    let n = 0; const ahora = Date.now();
    for (const [i, x] of APERTURA.entries()) {
      const r = post('apertura-' + x.id), s = await r.get(); if (s.exists) continue;
      const doc = { uid: a.uid, nombre: 'Equipo Brother Kingdom', nivel: 0, alianza: '', seccion: x.seccion, titulo: x.es[0], texto: x.es[1], en: { titulo: x.en[0], texto: x.en[1] }, foto: false, fw: 0, fh: 0, creado: ahora - i * 60000, estado: 'visible', votos: 0, ncom: 0, fijada: !!x.fijada, fijadaEn: ahora - i, oficial: true, revisada: true, palabras: Filtro.palabras(x.es.join(' ') + ' ' + x.en.join(' ')) };
      if (x.seccion === 'ideas') doc.avance = 'pendiente'; await r.set(doc); n++;
    }
    await apuntar(a, 'apertura', {}); return { n };
  }
};

exports.comunidadV1 = onCall({ region: 'us-central1', memory: '256MiB', maxInstances: 10 }, async (req) => {
  const a = req.auth, d = req.data || {};
  if (!a || (a.token.firebase && a.token.firebase.sign_in_provider === 'anonymous')) throw new HttpsError('unauthenticated', 'entrar');
  const ac = String(d.accion || '');
  try {
    if (Object.hasOwn(A, ac)) return await A[ac](a, d);
    if (Object.hasOwn(M, ac)) { if (!(await esMod(a))) throw new HttpsError('permission-denied', 'solo-moderador'); return await M[ac](a, d); }
    if (ac === 'moderador') { /* solo el dueño nombra moderadores */
      if (!esDueno(a)) throw new HttpsError('permission-denied', 'solo-dueno'); if (!idOk(d.uid)) no('no-existe');
      const r = db.collection('mods').doc(d.uid); if (d.si) await r.set({ desde: Date.now() }); else await r.delete(); await apuntar(a, d.si ? 'nombrar-moderador' : 'quitar-moderador', d); return { ok: true };
    }
  } catch (e) { if (e instanceof HttpsError) throw e; console.error('comunidad', ac, e); throw new HttpsError('internal', 'error'); }
  no('accion');
});

/* si un jugador borra su cuenta, se borra también todo lo suyo de la Plaza */
exports.comunidadCuentaBorrada = v1.region('us-central1').auth.user().onDelete(async (u) => {
  const ps = await db.collection('posts').where('uid', '==', u.uid).get(); for (const p of ps.docs) if (!p.data().oficial) await quitarTodo({ id: p.id });
  const cs = await db.collectionGroup('comentarios').where('uid', '==', u.uid).get(); for (const c of cs.docs) await quitarTodo({ id: c.ref.parent.parent.id, com: c.id });
  const vs = await db.collection('votos').where('uid', '==', u.uid).get();
  for (const v of vs.docs) { await v.ref.delete(); await post(v.data().post).update({ votos: FieldValue.increment(-1) }).catch(() => {}); }
  await usuarioRef(u.uid).delete(); await db.collection('mods').doc(u.uid).delete();
});
