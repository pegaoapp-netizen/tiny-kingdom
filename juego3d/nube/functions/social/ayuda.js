/* Brother Kingdom · AYUDA DE ALIANZA EN OBRAS E INVESTIGACIONES (dic 2026)
 * Pides ayuda para una obra o investigación en marcha; cada compañero te quita un poco de tiempo (una vez cada uno).
 *   ayudas/{TAG}: { p: { id: { u, n, c (villa), k (clave de la obra), tipo, nv, seg (por ayuda), max, t, q: [uid que ayudaron] } } }
 * La colección está cerrada en las reglas: solo la toca el servidor. El servidor decide cuánto vale cada ayuda (tablas.json), comprueba que
 * la obra existe en su libro (seguridad/{uid}.ob) y da ese tiempo por bueno en el libro, para que el guardián no lo tome por trampa.
 * El teléfono solo aplica la diferencia entre lo que dice el servidor y lo que ya aplicó. No da gemas ni recursos. */
'use strict';
const G = require('../seguridad/guardian.js'), T = require('../seguridad/tablas.json');
const DIA = 86400000, MAX_AYUDAS = 10, MIN_SEG = 60, MAX_SEG = 900, MAX_MIAS = 6, MAX_LISTA = 200, MAX_DE_GOLPE = 20, MAX_VILLA = 9;
function no(c, m) { throw new G.Fallo(c, m); }
function limpio(n) { return String(n || '').replace(/[<>&"]/g, '').slice(0, 30); }
function base(k, tipo, nv) {
  if (k.indexOf('i:') === 0) return +T.inv.tiempo[nv] || 0;
  const d = k === 'cas' ? T.cas : k === 'mur' ? T.mur : T.ed[tipo]; return d ? +d.tiempo[nv - 1] || 0 : 0;
}
/* 1 % del tiempo de la obra, entre 1 y 15 minutos */
function segundos(k, tipo, nv) { return Math.round(Math.max(MIN_SEG, Math.min(MAX_SEG, base(k, tipo, nv) * 0.01))); }
function vivos(d, ahora) { const p = (d && d.p) || {}, o = {}; Object.keys(p).forEach(function (id) { if (ahora - p[id].t < DIA) o[id] = p[id]; }); return o; }
async function tagDe(t, db, uid) {
  const d = await t.get(db.collection('aldeas').doc(uid)); const a = d.exists ? d.data() : null;
  if (!a || typeof a.alianza !== 'string' || !/^[A-Z0-9]{2,4}$/.test(a.alianza)) return null;
  return { tag: a.alianza, nombre: limpio(a.nombre) };
}
/* lo que ve cada jugador: sus peticiones con lo ya ganado, y las de otros a las que todavía puede ayudar */
function vista(p, uid) {
  const mias = [], otras = [];
  Object.keys(p).forEach(function (id) { const x = p[id], q = x.q || [];
    if (x.u === uid) mias.push({ id: id, c: x.c, k: x.k, nv: x.nv, t: x.t, seg: x.seg, n: q.length, max: x.max });
    else if (q.indexOf(uid) < 0 && q.length < x.max) otras.push({ id: id, n: x.n, k: x.k, tipo: x.tipo, nv: x.nv, seg: x.seg, hay: q.length, max: x.max, t: x.t }); });
  otras.sort(function (a, b) { return a.t - b.t; });
  return { ok: true, mias: mias, otras: otras };
}
async function accion(db, uid, correo, datos, ahora) {
  const que = String(datos.que || 'ver'), A = await G.leerAjustes(db, ahora);
  return db.runTransaction(async function (t) {
    const yo = await tagDe(t, db, uid); if (!yo) return { ok: false, codigo: 'sin-alianza', mias: [], otras: [] };
    const ref = db.collection('ayudas').doc(yo.tag), d = await t.get(ref), p = vivos(d.exists ? d.data() : null, ahora);
    if (que === 'ver') return vista(p, uid);

    if (que === 'pedir') {
      const c = Math.floor(+datos.c), k = String(datos.k || ''), nv = Math.floor(+datos.nv), tipo = String(datos.tipo || '');
      if (!(c >= 0 && c <= MAX_VILLA) || !(nv >= 1 && nv <= 100) || !/^(cas|mur|s\d{1,2}|i:[a-z0-9_]{1,30})$/.test(k) || !/^[a-z0-9_]{1,30}$/.test(tipo)) no('invalid-argument', 'Obra no válida.');
      if (!(base(k, tipo, nv) > 0)) no('invalid-argument', 'Esa obra no existe.');
      const id = uid + '~' + c + '~' + k.replace(':', '-') + '~' + nv;
      if (p[id]) return Object.assign(vista(p, uid), { repetida: true });
      if (Object.keys(p).filter(function (x) { return p[x].u === uid; }).length >= MAX_MIAS) return Object.assign(vista(p, uid), { ok: false, codigo: 'muchas' });
      if (Object.keys(p).length >= MAX_LISTA) return Object.assign(vista(p, uid), { ok: false, codigo: 'lleno' });
      if (!G.libre(A, uid, correo)) { /* la obra tiene que estar en el libro del servidor */
        const dL = await t.get(db.collection('seguridad').doc(uid)), ob = ((dL.exists && dL.data().ob) || {})[String(c)] || {}, x = ob[k];
        if (!x || !x.o || x.o.nivel !== nv || (k[0] === 's' && x.tipo !== tipo)) return Object.assign(vista(p, uid), { ok: false, codigo: 'aun-no' });
      }
      p[id] = { u: uid, n: yo.nombre, c: c, k: k, tipo: tipo, nv: nv, seg: segundos(k, tipo, nv), max: MAX_AYUDAS, t: ahora, q: [] };
      t.set(ref, { p: p, t: ahora }); return vista(p, uid);
    }
    if (que === 'quitar') { /* la obra ya terminó o se canceló */
      const id = String(datos.id || ''); if (p[id] && p[id].u === uid) { delete p[id]; t.set(ref, { p: p, t: ahora }); } return vista(p, uid);
    }
    if (que === 'ayudar') {
      const uno = String(datos.id || ''), ids = vista(p, uid).otras.map(function (x) { return x.id; }).filter(function (id) { return !uno || id === uno; }).slice(0, MAX_DE_GOLPE);
      if (!ids.length) return Object.assign(vista(p, uid), { hechas: 0 });
      const gana = {}; ids.forEach(function (id) { const x = p[id], g = gana[x.u] = gana[x.u] || { o: 0, i: 0 }; if (x.k.indexOf('i:') === 0) g.i += x.seg; else g.o += x.seg; });
      const us = Object.keys(gana), libros = await Promise.all(us.map(function (u) { return t.get(db.collection('seguridad').doc(u)); })); /* todas las lecturas antes de escribir */
      ids.forEach(function (id) { p[id].q = (p[id].q || []).concat(uid); });
      us.forEach(function (u, i) { if (!libros[i].exists) return; const L = libros[i].data(); /* ×obrasVel / ×invVel: el libro cuenta el avance con los bonos de velocidad */
        t.update(db.collection('seguridad').doc(u), { bkObra: (+L.bkObra || 0) + gana[u].o * A.obrasVel, bkInv: (+L.bkInv || 0) + gana[u].i * A.invVel }); });
      t.set(ref, { p: p, t: ahora }); return Object.assign(vista(p, uid), { hechas: ids.length });
    }
    no('invalid-argument', 'Acción desconocida.');
  });
}
module.exports = { accion: accion, segundos: segundos, MAX_AYUDAS: MAX_AYUDAS };
