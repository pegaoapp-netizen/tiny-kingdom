/* Brother Kingdom · MEDIDAS PARA EL DUEÑO (dic 2026): cuántos entran, cuántos vuelven, dónde dejan el tutorial y qué errores salen en los teléfonos.
 *   medidas/d_{día}      { act, nuevos, d1, d3, d7, fin, salto, tut: { paso: cuántos están parados ahí } }   (d1/d3/d7 = de los NUEVOS de ese día)
 *   medidas/d_{día}_{t}  lo mismo, repartido en TROZOS según la cuenta (v15.21): con 1000 jugadores entrando a la vez, todos escribían en el mismo
 *                        documento y Google rechazaba parte. El panel suma los trozos y el documento de antes.
 *   medidas/u_{uid}      { n: día en que empezó ('' = cuenta de antes), u: último día, v: { 1, 3, 7 }, p: paso del tutorial }
 *   medidas/e_{día}_{h}  { err: día, msg, n, ver, ap, t }   error agrupado: sin nombre, sin cuenta y sin partida
 * Colección cerrada en las reglas. El dueño y los socios no cuentan (salvo sus errores). Los días van con la hora del servidor (UTC). */
'use strict';
const crypto = require('crypto'), G = require('../seguridad/guardian.js');
const DIA = 86400000, VER_DIAS = 14, MAX_ERR = 5, TROZOS = 25;
function dia(ms) { return new Date(ms).toISOString().slice(0, 10); }
function ref(db, id) { return db.collection('medidas').doc(id); }
async function creadaDe(uid) { return Date.parse((await require('firebase-admin').auth().getUser(uid)).metadata.creationTime) || 0; }
const mas = function (o, k, n) { o[k] = (o[k] || 0) + n; }; /* un trozo puede quedar en negativo (el paso se contó en el documento de antes): se corrige al sumar */
function trozo(uid) { return parseInt(crypto.createHash('sha1').update(String(uid)).digest('hex').slice(0, 6), 16) % TROZOS; } /* siempre el mismo para cada cuenta */
function sumarTrozos(l) { const o = {}; l.forEach(function (d) { if (!d.exists) return; const x = d.data(); Object.keys(x).forEach(function (k) { if (typeof x[k] === 'number') mas(o, k, x[k]); }); Object.keys(x.tut || {}).forEach(function (k) { o.tut = o.tut || {}; mas(o.tut, k, x.tut[k]); }); });
  Object.keys(o).forEach(function (k) { if (k !== 'tut') o[k] = Math.max(0, o[k]); }); Object.keys(o.tut || {}).forEach(function (k) { o.tut[k] = Math.max(0, o.tut[k]); }); return o; }
async function delDia(db, x) { const ids = ['d_' + x]; for (let i = 0; i < TROZOS; i++) ids.push('d_' + x + '_' + i); return sumarTrozos(await Promise.all(ids.map(function (id) { return ref(db, id).get(); }))); }

async function entrar(db, uid, correo, datos, ahora, creada) {
  if (G.libre(await G.leerAjustes(db, ahora), uid, correo)) return { ok: true, equipo: true };
  const hoy = dia(ahora), paso = /^[a-z0-9]{1,16}$/.test(String(datos.paso || '')) ? String(datos.paso) : '';
  let nace = 0; const antes = await ref(db, 'u_' + uid).get(); if (!antes.exists) { try { nace = await creada(uid); } catch (e) { nace = 0; } }
  return db.runTransaction(async function (t) {
    const dU = await t.get(ref(db, 'u_' + uid)), U = dU.exists ? dU.data() : { n: ahora - nace < 2 * DIA ? hoy : '', u: '', v: {}, p: '' }, primera = !dU.exists;
    const tr = '_' + trozo(uid), dias = [hoy]; if (U.n && U.n !== hoy) dias.push(U.n);
    const D = {}, ds = await Promise.all(dias.map(function (x) { return t.get(ref(db, 'd_' + x + tr)); })); dias.forEach(function (x, i) { D[x] = ds[i].exists ? ds[i].data() : {}; });
    let cambia = false;
    if (U.u !== hoy) { mas(D[hoy], 'act', 1); U.u = hoy; cambia = true; }
    if (primera && U.n) { mas(D[hoy], 'nuevos', 1); cambia = true; }
    if (U.n) { const C = D[U.n], pasados = Math.round((Date.parse(hoy) - Date.parse(U.n)) / DIA); U.v = U.v || {};
      [1, 3, 7].forEach(function (x) { if (pasados === x && !U.v[x]) { U.v[x] = 1; mas(C, 'd' + x, 1); cambia = true; } });
      if (paso && paso !== U.p && U.p !== 'fin' && U.p !== 'salto') { C.tut = C.tut || {}; if (U.p) mas(C.tut, U.p, -1); mas(C.tut, paso, 1); U.p = paso; cambia = true; } }
    if (cambia) { t.set(ref(db, 'u_' + uid), U); dias.forEach(function (x) { D[x].dia = x; t.set(ref(db, 'd_' + x + tr), D[x]); }); }
    return { ok: true };
  });
}
/* quita del mensaje lo que pudiera ser de una persona: correos, direcciones, textos entre comillas y números largos */
function sinDatos(m) { return String(m || '').replace(/<[^>]*>/g, '').replace(/\S+@\S+/g, '(correo)').replace(/https?:\/\/\S+/g, '(dirección)').replace(/[A-Za-z0-9_-]{24,}/g, '(id)').replace(/\d{5,}/g, '#').slice(0, 200).trim(); }
async function errores(db, datos, ahora) {
  const l = (Array.isArray(datos.lista) ? datos.lista : []).slice(0, MAX_ERR).map(sinDatos).filter(Boolean), hoy = dia(ahora);
  const ver = String(datos.ver || '').replace(/[^0-9.]/g, '').slice(0, 10), ap = ['iphone', 'android', 'ordenador'].indexOf(datos.ap) >= 0 ? datos.ap : '';
  for (const m of l) { const r = ref(db, 'e_' + hoy + '_' + crypto.createHash('sha1').update(m).digest('hex').slice(0, 16));
    await db.runTransaction(async function (t) { const d = await t.get(r), x = d.exists ? d.data() : { err: hoy, msg: m, n: 0, ap: {} }; x.n++; x.ver = ver; x.t = ahora; x.ap = x.ap || {}; if (ap) mas(x.ap, ap, 1); t.set(r, x); }); }
  return { ok: true, n: l.length };
}
async function ver(db, correo, ahora) {
  if (!G.esDueno(correo)) throw new G.Fallo('permission-denied', 'Solo el dueño.');
  const ids = []; for (let i = 0; i < VER_DIAS; i++) ids.push(dia(ahora - i * DIA));
  const ds = await Promise.all(ids.map(function (x) { return delDia(db, x); }));
  const q = await db.collection('medidas').where('err', '>=', dia(ahora - 6 * DIA)).limit(400).get(), por = {};
  q.docs.forEach(function (d) { const x = d.data(), y = por[x.msg] = por[x.msg] || { msg: x.msg, n: 0, ap: {}, ver: '', t: 0 }; y.n += x.n || 0; Object.keys(x.ap || {}).forEach(function (a) { mas(y.ap, a, x.ap[a]); }); if ((x.t || 0) > y.t) { y.t = x.t; y.ver = x.ver; } });
  return { ok: true, hoy: ids[0], dias: ids.map(function (x, i) { return Object.assign({ dia: x }, ds[i]); }), errores: Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 30) };
}
async function accion(db, uid, correo, datos, ahora, creada) {
  const q = String(datos.que || '');
  if (q === 'entrar') return entrar(db, uid, correo, datos, ahora, creada || creadaDe);
  if (q === 'errores') return errores(db, datos, ahora);
  if (q === 'ver') return ver(db, correo, ahora);
  throw new G.Fallo('invalid-argument', 'Acción desconocida.');
}
module.exports = { accion: accion, _delDia: delDia, _sinDatos: sinDatos };
