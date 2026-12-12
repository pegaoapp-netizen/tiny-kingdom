/* Brother Kingdom · INVITAR AMIGOS (v14.15, dueño: «prepáralo»)
 * Cada jugador tiene un código (enlace brotherkingdom.com/?inv=CODIGO). Cuando un amigo NUEVO entra con él y sube su castillo, los dos
 * reciben premio por el Correo. Nunca gemas. Todo lo decide el servidor: el teléfono solo pide.
 *   invitaciones/{uid}      ficha de cada jugador: { cod, aps, lista: [{u, n, t, c, h}], pag, de, deNom, t, h }
 *   invitaciones/c_{COD}    de quién es el código        invitaciones/a_{huella}   aparato que ya usó una invitación
 * La colección está cerrada en las reglas (solo la toca el servidor). Los premios son compensaciones/{inv…} con id fijo: no se dan dos veces.
 * Contra trampas: cuenta recién creada y más nueva que la de quien invita, un aparato = una invitación, el mismo aparato no se invita a sí mismo,
 * el castillo sale del libro del servidor (seguridad/{uid}.ob) y hay que esperar 2 días desde que se usó el código.
 */
'use strict';
const crypto = require('crypto');
const G = require('./guardian.js');
const HORA = 3600000, DIA = 24 * HORA;
const CUENTA_NUEVA = 3 * DIA, ESPERA = 2 * DIA, MAX_AMIGOS = 20, MAX_LISTA = 60, VENCE = 60 * DIA, CADA = 20000;
const METAS = [
  { nv: 6, yo: { oro_500k: 2, comida_500k: 2, madera_500k: 2, piedra_500k: 2, acel_1h: 5, frag_reliquia: 50 },
    amigo: { oro_500k: 1, comida_500k: 1, madera_500k: 1, piedra_500k: 1, acel_1h: 3 } },
  { nv: 10, yo: { cofre_oro: 3, acel_8h: 3, frag_reliquia: 150 }, amigo: { cofre_oro: 2, acel_8h: 2, frag_reliquia: 50 } }
];
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; /* sin 0 O 1 I L */
function no(c, m) { throw new G.Fallo(c, m); }
function sha(t) { return crypto.createHash('sha256').update(String(t)).digest(); }
function codigo(uid, n) { const h = sha('bk-inv:' + uid + ':' + n); let s = ''; for (let i = 0; i < 7; i++) s += LETRAS[h[i] % LETRAS.length]; return s; }
function huella(a) { a = String(a || ''); return /^[a-z0-9]{12,40}$/.test(a) ? sha('bk-ap:' + a).toString('hex').slice(0, 24) : ''; }
function limpio(n) { return String(n || '').replace(/[<>&"]/g, '').slice(0, 30); }
async function creadaDe(uid) { return Date.parse((await require('firebase-admin').auth().getUser(uid)).metadata.creationTime) || 0; }
async function nombreDe(db, uid) { try { const d = await db.collection('aldeas').doc(uid).get(); return d.exists ? limpio(d.data().nombre) : ''; } catch (e) { return ''; } }
function castillo(L) { const o = (L && L.ob) || {}; return (o['0'] && o['0'].cas && +o['0'].cas.n) || 1; } /* la villa principal */
function ref(db, id) { return db.collection('invitaciones').doc(id); }

/* la ficha y el código de un jugador (se crean la primera vez) */
async function ficha(db, uid, ap, ahora) {
  for (let i = 0; i < 6; i++) {
    const cod = codigo(uid, i);
    const r = await db.runTransaction(async function (t) {
      const [dF, dC] = await Promise.all([t.get(ref(db, uid)), t.get(ref(db, 'c_' + cod))]);
      const F = dF.exists ? dF.data() : {}; F.lista = F.lista || []; F.aps = F.aps || [];
      const apNuevo = ap && F.aps.indexOf(ap) < 0; if (apNuevo) F.aps = F.aps.concat(ap).slice(-6);
      if (F.cod) { if (apNuevo) t.set(ref(db, uid), F); return F; }
      if (dC.exists && dC.data().uid !== uid) return null; /* ese código ya es de otro: se prueba el siguiente */
      F.cod = cod; F.creado = ahora; t.set(ref(db, 'c_' + cod), { uid: uid, t: ahora }); t.set(ref(db, uid), F); return F;
    });
    if (r) return r;
  }
  no('internal', 'No se pudo crear tu código: inténtalo otra vez.');
}

/* el amigo nuevo dice quién lo invitó */
async function usar(db, uid, correo, datos, ahora, creada) {
  const cod = String(datos.cod || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), ap = huella(datos.ap);
  if (!/^[A-Z0-9]{7}$/.test(cod)) no('invalid-argument', 'Ese código no es válido.');
  if (!ap) no('invalid-argument', 'No se pudo leer este aparato.');
  const dC = await ref(db, 'c_' + cod).get(); if (!dC.exists) return { ok: false, codigo: 'no-existe' };
  const de = dC.data().uid; if (de === uid) return { ok: false, codigo: 'tuyo' };
  const A = await G.leerAjustes(db, ahora); if (G.libre(A, uid, correo)) return { ok: false, codigo: 'equipo' };
  const miFecha = await creada(uid); let suFecha = 0; try { suFecha = await creada(de); } catch (e) { return { ok: false, codigo: 'no-existe' }; } /* quien invitó borró su cuenta */
  if (!miFecha || ahora - miFecha > CUENTA_NUEVA || miFecha <= suFecha) return { ok: false, codigo: 'no-nueva' };
  const deNom = await nombreDe(db, de), miNom = await nombreDe(db, uid);
  return db.runTransaction(async function (t) {
    const [dY, dH, dA] = await Promise.all([t.get(ref(db, uid)), t.get(ref(db, de)), t.get(ref(db, 'a_' + ap))]);
    const Y = dY.exists ? dY.data() : {}, H = dH.exists ? dH.data() : {};
    if (Y.de) return Y.de === de ? { ok: true, repetida: true, deNom: Y.deNom || '' } : { ok: false, codigo: 'ya-tienes' };
    if ((H.aps || []).indexOf(ap) >= 0 || dA.exists) return { ok: false, codigo: 'aparato' };
    H.lista = H.lista || []; if (H.lista.length >= MAX_LISTA) return { ok: false, codigo: 'lleno' };
    Y.de = de; Y.deNom = deNom; Y.t = ahora; Y.h = {}; Y.aps = (Y.aps || []).concat(ap).slice(-6); Y.lista = Y.lista || [];
    H.lista.push({ u: uid, n: miNom, t: ahora, c: 1, h: [] });
    t.set(ref(db, uid), Y); t.set(ref(db, de), H); t.set(ref(db, 'a_' + ap), { uid: uid, t: ahora });
    return { ok: true, deNom: deNom };
  });
}

function carta(para, paraNombre, obj, es, en, ahora) {
  return { para: para, paraNombre: paraNombre || '', deNombre: 'Brother Kingdom', titulo: es[0], texto: es[1], tituloEn: en[0], textoEn: en[1], premio: { objetos: obj }, fecha: ahora, vence: ahora + VENCE, inv: 1 };
}
/* mira el castillo del amigo y da lo que toque (a los dos) */
async function revisar(db, uid, ahora) {
  const nom = await nombreDe(db, uid);
  return db.runTransaction(async function (t) {
    const dY = await t.get(ref(db, uid)); const Y = dY.exists ? dY.data() : {}; if (!Y.de) return 0;
    const [dH, dL, dP] = await Promise.all([t.get(ref(db, Y.de)), t.get(db.collection('seguridad').doc(uid)), t.get(db.collection('jugadores').doc(Y.de))]);
    const H = dH.exists ? dH.data() : null, c = castillo(dL.exists ? dL.data() : null), listo = ahora - Y.t >= ESPERA; let dados = 0;
    const x = H && (H.lista || []).filter(function (z) { return z.u === uid; })[0], n = nom || (x && x.n) || 'Tu amigo', vive = !!(x && dP.exists);
    let cambia = false; if (x && (x.c !== c || (nom && x.n !== nom))) { x.c = c; if (nom) x.n = nom; cambia = true; }
    Y.h = Y.h || {};
    if (listo) METAS.forEach(function (m) {
      if (c < m.nv || Y.h[m.nv]) return; Y.h[m.nv] = ahora; dados++; cambia = true;
      t.set(db.collection('compensaciones').doc('inv' + m.nv + 'a_' + uid), carta(uid, n, m.amigo, ['Premio por llegar al castillo ' + m.nv, 'Entraste por la invitación de ' + (Y.deNom || 'un amigo') + ' y ya tienes el castillo en el nivel ' + m.nv + '. ¡Este premio es para ti!'],
        ['Prize for reaching castle ' + m.nv, 'You joined through an invitation from ' + (Y.deNom || 'a friend') + ' and your castle reached level ' + m.nv + '. This prize is for you!'], ahora));
      if (!vive) return; x.h = (x.h || []).concat(m.nv);
      const cobrados = H.pag = H.pag || []; if (cobrados.indexOf(uid) < 0) { if (cobrados.length >= MAX_AMIGOS) return; cobrados.push(uid); }
      t.set(db.collection('compensaciones').doc('inv' + m.nv + 'y_' + uid), carta(Y.de, Y.deNom, m.yo, ['Premio por invitar a ' + n, n + ' llegó al castillo ' + m.nv + '. ¡Gracias por traer gente al reino!'],
        ['Prize for inviting ' + n, n + ' reached castle ' + m.nv + '. Thanks for bringing people to the realm!'], ahora));
    });
    if (cambia) { t.set(ref(db, uid), Y); if (x) t.set(ref(db, Y.de), H); }
    return dados;
  });
}

/* lo que enseña la ventana: mi código, mis amigos y quién me invitó */
async function estado(db, uid, correo, datos, ahora, creada) {
  let F = await ficha(db, uid, huella(datos.ap), ahora), dados = 0;
  const pend = (F.lista || []).filter(function (x) { return (x.h || []).length < METAS.length; }).slice(-30);
  if (!F.tRev || ahora - F.tRev > CADA) {
    if (pend.length || F.de) { await ref(db, uid).update({ tRev: ahora });
      if (F.de) dados += await revisar(db, uid, ahora).catch(function (e) { console.error('invitar', e && e.message); return 0; });
      for (const x of pend) await revisar(db, x.u, ahora).catch(function (e) { console.error('invitar', e && e.message); });
      F = (await ref(db, uid).get()).data(); }
  }
  let nueva = false; if (!F.de) { try { nueva = ahora - await creada(uid) <= CUENTA_NUEVA; } catch (e) { nueva = false; } }
  return { ok: true, cod: F.cod, metas: METAS, max: MAX_AMIGOS, cobrados: (F.pag || []).length, espera: ESPERA, nueva: nueva, dados: dados, ahora: ahora,
    lista: (F.lista || []).slice(-MAX_LISTA).reverse().map(function (x) { return { n: x.n || '', t: x.t, c: x.c || 1, h: x.h || [] }; }),
    de: F.de ? { n: F.deNom || '', t: F.t, h: Object.keys(F.h || {}).map(Number) } : null };
}
async function accion(db, uid, correo, datos, ahora, creada) {
  creada = creada || creadaDe;
  return String(datos.que || 'estado') === 'usar' ? usar(db, uid, correo, datos, ahora, creada) : estado(db, uid, correo, datos, ahora, creada);
}
module.exports = { accion: accion, METAS: METAS, MAX_AMIGOS: MAX_AMIGOS, codigo: codigo };
