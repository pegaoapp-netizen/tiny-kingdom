/* Brother Kingdom · BORRADO COMPLETO DE UNA CUENTA (dic 2026, dueño)
 * Cuando una cuenta desaparece (el jugador toca «Borrar mi cuenta», o el dueño la borra en la consola), se borra lo suyo en TODOS los servidores.
 * Lo llama exports.cuentaBorrada (index.js), que se dispara solo: vale también para las apps ya instaladas. La Plaza tiene su propio borrado.
 *
 *   Se borra:    partida, copia, reino del mapa, ficha de seguridad, héroes, caballeros, chat, privados, soporte, avisos, torneos, peticiones…
 *   Sin nombre:  lo que también es de otros (informes de guerra, envíos, premios por invitar, resúmenes del equipo).
 *   Se guarda:   compras/{…} (pagos y devoluciones) e invitaciones/a_{huella} sin cuenta (para que un teléfono no cobre dos veces).
 *   Los demás no pierden nada: las marchas sin resolver se cancelan, sus refuerzos vuelven y la alianza pasa a otro miembro.
 * Se puede repetir sin daño: si algo falla, la nube lo vuelve a intentar. */
'use strict';
const SIN_NOMBRE = 'Cuenta borrada', PAG = 300;
const RANGO = { vice: 3, mariscal: 2, oficial: 1 };
const POR_UID = ['aldeas', 'jugadores', 'respaldos', 'seguridad', 'defensas', 'formaciones', 'liquidacion', 'heroes2', 'caballeros2', 'iaUso', 'vigilancia'];
const POR_CAMPO = [['nombres', 'uid'], ['sitios', 'uid'], ['casillas', 'dueno'], ['soporte', 'de'], ['reportes', 'de'], ['reportes', 'contra'], ['regalos', 'para'],
  ['compensaciones', 'para'], ['retiros', 'para'], ['incidencias', 'uid'], ['sospechas', 'uid'], ['envios', 'para'], ['refuerzos', 'de']];

/* junta escrituras y las manda de 400 en 400 */
function escritor(db) {
  let b = db.batch(), n = 0, total = 0;
  async function va() { if (n >= 400) await fin(); }
  async function fin() { if (n) { await b.commit(); b = db.batch(); n = 0; } return total; }
  return { borrar: async function (r) { b.delete(r); n++; total++; await va(); }, cambiar: async function (r, x) { b.update(r, x); n++; total++; await va(); }, fin: fin };
}
/* recorre una colección entera por páginas */
async function recorrer(db, col, fn) {
  let ult = null;
  for (;;) {
    let q = db.collection(col).orderBy('__name__').limit(PAG); if (ult) q = q.startAfter(ult);
    const r = await q.get(); for (const d of r.docs) await fn(d);
    if (r.size < PAG) return; ult = r.docs[r.docs.length - 1];
  }
}
/* quita sus nombres de un texto (solo la palabra entera) */
function limpiador(nombres) {
  const l = Array.from(nombres).filter(function (n) { return n.length >= 2; }).sort(function (a, b) { return b.length - a.length; }).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
  const re = l.length ? new RegExp('(?<![\\p{L}\\p{N}_])(?:' + l.join('|') + ')(?![\\p{L}\\p{N}_])', 'gu') : null;
  return function (t) { return re && typeof t === 'string' ? t.replace(re, SIN_NOMBRE) : t; };
}

/* la alianza: fuera de rangos y listas; si era el Canciller, pasa al de más rango (y si empatan, más poder); si no queda nadie, se borra */
async function salirDeAlianza(db, ref, uid) {
  await db.runTransaction(async function (t) {
    const d = await t.get(ref); if (!d.exists) return; const a = d.data(), x = {};
    ['rangos', 'solicitudes', 'aceptados', 'expulsados'].forEach(function (k) { if (a[k] && uid in a[k]) { const m = Object.assign({}, a[k]); delete m[uid]; x[k] = m; } });
    if (Array.isArray(a.muro) && a.muro.some(function (p) { return p && p.u === uid; })) x.muro = a.muro.filter(function (p) { return !p || p.u !== uid; });
    if (a.lider === uid) {
      const rg = x.rangos || a.rangos || {}, q = await t.get(db.collection('aldeas').where('alianza', '==', ref.id));
      const m = q.docs.filter(function (z) { return z.id !== uid; }).map(function (z) { const v = z.data(); return { u: z.id, n: String(v.nombre || 'Jugador').slice(0, 30), r: RANGO[rg[z.id]] || 0, p: +v.poder || 0 }; })
        .sort(function (p, s) { return s.r - p.r || s.p - p.p; })[0];
      if (!m) { t.delete(ref); return; }
      const nr = Object.assign({}, rg); delete nr[m.u]; x.rangos = nr; x.lider = m.u; x.liderNombre = m.n;
    }
    if (Object.keys(x).length) t.update(ref, x);
  });
}

/* todo lo de un jugador en un servidor. Devuelve cuántos documentos se tocaron. */
async function borrarEnServidor(db, uid, ahora) {
  uid = String(uid || ''); if (!/^[A-Za-z0-9_-]{4,128}$/.test(uid)) throw new Error('cuenta no válida');
  const w = escritor(db), col = function (c) { return db.collection(c); }, donde = async function (c, k) { return (await col(c).where(k, '==', uid).get()).docs; };

  /* cómo se llamaba (para quitarlo de lo que es de otros). Los nombres se borran al final: si algo falla, el siguiente intento aún los sabe */
  const nombres = new Set(), suNombre = await donde('nombres', 'uid'), aldea = await col('aldeas').doc(uid).get();
  suNombre.forEach(function (d) { nombres.add(String(d.data().nombre || '')); }); if (aldea.exists) nombres.add(String(aldea.data().nombre || ''));
  nombres.delete(''); const limpiar = limpiador(nombres);

  /* 1) guerra: las marchas sin resolver se cancelan (las tropas de los demás vuelven) y su nombre sale de los informes */
  for (const lado of ['atacante', 'defensor']) for (const d of await donde('ataques', lado)) {
    await db.runTransaction(async function (t) {
      const v = await t.get(d.ref); if (!v.exists) return; const a = v.data(), x = {}; x[lado + 'Nombre'] = SIN_NOMBRE;
      if (!a.resuelto) Object.assign(x, { cancelado: true, resuelto: true, gano: false, bajas: 0, defensa: 0, botin: { oro: 0, comida: 0, madera: 0, piedra: 0 }, motivoCancel: 'cuenta', resueltoEn: ahora });
      t.update(d.ref, x);
    });
    await w.borrar(col('avisosTel').doc('a_' + d.id));
  }
  for (const d of await donde('refuerzos', 'para')) await w.cambiar(d.ref, { devuelto: true, paraNombre: SIN_NOMBRE });
  for (const d of await donde('envios', 'de')) await w.cambiar(d.ref, { deNombre: SIN_NOMBRE });

  /* 2) alianzas, ayudas y peticiones */
  const al = []; await recorrer(db, 'alianzas', function (d) { al.push(d.ref); }); for (const r of al) await salirDeAlianza(db, r, uid);
  const ay = []; await recorrer(db, 'ayudas', function (d) { ay.push(d.ref); });
  for (const r of ay) await db.runTransaction(async function (t) {
    const d = await t.get(r), p = (d.exists && d.data().p) || {}, n = {}; let cambia = false;
    Object.keys(p).forEach(function (id) { if (p[id].u === uid) { cambia = true; return; } n[id] = p[id]; if ((p[id].q || []).indexOf(uid) >= 0) { cambia = true; n[id] = Object.assign({}, p[id], { q: p[id].q.map(function (u) { return u === uid ? 'borrada' : u; }) }); } });
    if (cambia) t.update(r, { p: n });
  });
  for (const s of ['', '_t', '_r']) await w.borrar(col('pedidos').doc(uid + s));
  const cortos = new Set(Array.from(nombres).map(function (n) { return n.slice(0, 20); }));
  if (cortos.size) await recorrer(db, 'pedidos', async function (d) {
    const l = d.data().donantes; if (!Array.isArray(l) || d.id.indexOf(uid) === 0) return;
    const n = l.map(function (s) { const q = String(s).split('|'); return cortos.has(q[0]) ? [SIN_NOMBRE].concat(q.slice(1)).join('|') : s; });
    if (n.some(function (s, i) { return s !== l[i]; })) await w.cambiar(d.ref, { donantes: n });
  });

  /* 3) chat: sus mensajes en todos los canales, lo que le contestó el Sabio y la lista de conversaciones privadas */
  const otros = new Set();
  for (const c of await col('canales').listDocuments()) {
    if (c.id.indexOf('pv_') === 0) { const q = c.id.split('_'); if (q[1] !== uid && q[2] !== uid) continue; otros.add(q[1] === uid ? q[2] : q[1]); }
    for (const d of (await c.collection('mensajes').where('uid', '==', uid).get()).docs) await w.borrar(d.ref);
    if (c.id === 'global') for (const d of (await c.collection('mensajes').where('para', '==', uid).get()).docs) await w.borrar(d.ref);
  }
  for (const c of await col('privados').doc(uid).collection('conv').listDocuments()) { otros.add(c.id); await w.borrar(c); }
  otros.forEach(function (o) { if (!o) otros.delete(o); }); for (const o of otros) await w.borrar(col('privados').doc(o).collection('conv').doc(uid));

  /* 4) torneos y temporadas */
  for (const c of ['torneos', 'temporadas']) for (const s of await col(c).listDocuments()) await w.borrar(s.collection('puntos').doc(uid));

  /* 5) invitaciones: su ficha y su código; en la de sus amigos queda sin nombre. La huella del teléfono sigue, sin cuenta */
  const I = col('invitaciones'), mia = await I.doc(uid).get(), F = mia.exists ? mia.data() : {};
  if (F.de && F.de !== uid) await db.runTransaction(async function (t) { const d = await t.get(I.doc(F.de)); if (d.exists && Array.isArray(d.data().lista)) t.update(d.ref, { lista: d.data().lista.map(function (x) { return x.u === uid ? Object.assign({}, x, { n: SIN_NOMBRE }) : x; }) }); });
  for (const d of await donde('invitaciones', 'de')) await w.cambiar(d.ref, { deNom: SIN_NOMBRE });
  for (const d of await donde('invitaciones', 'uid')) { if (d.id.indexOf('a_') === 0) await w.cambiar(d.ref, { uid: 'borrada' }); else await w.borrar(d.ref); }
  await w.borrar(I.doc(uid));
  for (const nv of [6, 10]) { const d = await col('compensaciones').doc('inv' + nv + 'y_' + uid).get(); if (d.exists) { const c = d.data(), x = {}; ['titulo', 'texto', 'tituloEn', 'textoEn'].forEach(function (k) { if (c[k]) x[k] = limpiar(c[k]); }); if (Object.keys(x).length) await w.cambiar(d.ref, x); } }

  /* 6) resúmenes del equipo (trampas e ideas del chat): se quedan, sin él */
  await recorrer(db, 'vigilancia', async function (d) { const v = d.data(), x = {}; if (Array.isArray(v.sospechosos) && v.sospechosos.some(function (s) { return s && s.uid === uid; })) x.sospechosos = v.sospechosos.filter(function (s) { return !s || s.uid !== uid; });
    if (typeof v.resumen === 'string') { const r = limpiar(v.resumen).split(uid).join('(borrada)'); if (r !== v.resumen) x.resumen = r; } if (d.id !== uid && Object.keys(x).length) await w.cambiar(d.ref, x); });
  if (nombres.size) await recorrer(db, 'ideasChat', async function (d) { const v = d.data(); if (!Array.isArray(v.puntos)) return;
    const p = v.puntos.map(function (y) { return Object.assign({}, y, { titulo: limpiar(y.titulo || ''), detalle: limpiar(y.detalle || ''), quien: (y.quien || []).filter(function (n) { return !nombres.has(n); }) }); }), r = limpiar(v.resumen || '');
    if (JSON.stringify(p) !== JSON.stringify(v.puntos) || r !== (v.resumen || '')) await w.cambiar(d.ref, { puntos: p, resumen: r }); });

  /* 7) lo que es solo suyo */
  for (const c of POR_CAMPO) if (c[0] !== 'nombres') for (const d of await donde(c[0], c[1])) await w.borrar(d.ref);
  await w.borrar(col('avisosTel').doc(uid)); await w.borrar(col('avisosTel').doc('r_' + uid)); await w.borrar(col('medidas').doc('u_' + uid));
  await w.fin(); /* los nombres y el reino, los últimos */
  for (const c of POR_UID) await w.borrar(col(c).doc(uid));
  for (const d of suNombre) await w.borrar(d.ref);
  return w.fin();
}

/* en todos los servidores: si uno falla se sigue con los demás, y al final se avisa para que la nube lo repita */
async function borrarEnTodos(servidores, uid, ahora) {
  const mal = [];
  for (const s of servidores) {
    try { const n = await borrarEnServidor(s.db, uid, ahora); console.log('[' + s.id + '] cuenta borrada: ' + n + ' documentos'); }
    catch (e) { mal.push(s.id); console.error('[' + s.id + '] borrar cuenta', e && e.message); }
  }
  if (mal.length) throw new Error('Borrado sin terminar en: ' + mal.join(', '));
}
module.exports = { borrarEnServidor: borrarEnServidor, borrarEnTodos: borrarEnTodos, SIN_NOMBRE: SIN_NOMBRE };
