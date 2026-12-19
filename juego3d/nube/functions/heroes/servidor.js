/* Brother Kingdom · HÉROES v2 EN EL SERVIDOR (rama mejora-heroes-v2, dic 2026)
 * La ficha heroes2/{uid} SOLO la escribe el servidor (las reglas de la nube no dejan a ningún teléfono escribirla: cae en el «resto denegado»).
 * Guarda: nivel y experiencia de cada héroe, en qué está ocupado (marcha, expedición, recuperación), quién defiende y gobierna cada ciudad,
 * las marchas con héroes, las expediciones, los premios por entregar, el historial y las formaciones guardadas.
 * Todo se hace en transacciones: un héroe no puede estar en dos sitios, un premio se cobra una sola vez y un cliente trucado no cambia nada.
 *
 * Premios: el servidor los decide y los deja en «pend». El teléfono los aplica a la partida, guarda su id en estado.h2Hechos y después
 * llama a «confirmar». Si se cierra el juego en medio, el premio no se pierde (sigue en pend) ni se da dos veces (su id ya está en h2Hechos).
 */
'use strict';
const D = require('./datos.js');

const COL = 'heroes2';
const CORREOS_DUENO = ['maikelr@jugador.tinykingdom.app', 'maikelramirez55@jugador.tinykingdom.app'];
/* v11.07: el dueño también se reconoce por la huella (sha256) de su correo, igual que en firestore.rules (esDueno) y en el juego (HUELLAS_DUENO) */
const HUELLAS_DUENO = ['04ffb008e35525eb03d5dea75e79bb0d8217c5aab3a3a8953ed15953563508c4', 'fd78fd09b2cd76c82a80675a4c758b65306b2309aaff68e598a4e344e7024bad', 'bc81ce5c754b6d193233a82763f34d3c63953a8f9f05d9060e46d2a9111790e2'];
const crypto = require('crypto');
function huella(correo) { return crypto.createHash('sha256').update(String(correo || '').toLowerCase()).digest('hex'); }
const SYNC_MS = 10 * 60000, HIST = 20, MAX_FORM = 5, MARCHA_EXTRA = 30 * 60000, VIEJO = 3 * 86400000;

class Fallo extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
function no(msg) { throw new Fallo('failed-precondition', msg); }
function ids(l, max) { if (!Array.isArray(l)) return []; const o = []; l.slice(0, 10).forEach(function (x) { x = String(x || ''); if (/^[a-z0-9_]{2,20}$/.test(x) && o.indexOf(x) < 0) o.push(x); }); return o.slice(0, max); }
function villaDe(v) { v = Math.floor(+v || 0); return String(Math.max(0, Math.min(4, v))); }
function nuevaFicha(ahora) { return { v: 1, creado: ahora, t: ahora, sync: 0, h: {}, oc: {}, ciu: {}, def: {}, gob: {}, marchas: {}, exps: {}, pend: {}, hist: [], form: {} }; }
/* v11.04 (dueño): LOS 3 HÉROES DE LA CIUDAD. ciu[villa] = hasta 3 héroes asignados a la Fortaleza de esa ciudad.
   De ahí salen solos los puestos: los de economía gobiernan y los demás defienden (def y gob se recalculan siempre). */
function ciudadDe(f, id) { let en = null; Object.keys(f.ciu || {}).forEach(function (v) { if ((f.ciu[v] || []).indexOf(id) >= 0) en = v; }); return en; }
function puestos(f) { f.def = {}; f.gob = {}; Object.keys(f.ciu || {}).forEach(function (v) { const l = (f.ciu[v] || []).filter(function (x) { return f.h[x] && D.H[x]; }); if (!l.length) { delete f.ciu[v]; return; } f.ciu[v] = l;
  const d = l.filter(function (x) { return D.H[x].esp !== 'economia'; }), g = l.filter(function (x) { return D.H[x].esp === 'economia'; }); if (d.length) f.def[v] = d; if (g.length) f.gob[v] = g; }); }
/* las fichas de antes (defensa y gobierno por separado) pasan a los 3 héroes de la ciudad, sin perder a nadie que quepa */
function migrarCiudad(f, A) { if (f.ciu && Object.keys(f.ciu).length) return; f.ciu = {}; const vistos = {};
  ['def', 'gob'].forEach(function (c) { Object.keys(f[c] || {}).forEach(function (v) { (f[c][v] || []).forEach(function (x) { if (vistos[x]) return; const l = f.ciu[v] || (f.ciu[v] = []); if (l.length < A.maxCiudad) { l.push(x); vistos[x] = 1; } }); }); }); }
function hist(f, ahora, tipo, txt) { f.hist = (f.hist || []).concat([{ t: ahora, tipo: tipo, txt: String(txt).slice(0, 140) }]).slice(-HIST); }

/* ¿está fuera de casa? (marcha o expedición en curso). Los que se recuperan están en casa: defienden y gobiernan. */
function fuera(f, id, ahora) { const o = f.oc && f.oc[id]; return !!(o && o.hasta > ahora && (o.q === 'marcha' || o.q === 'exp')); }
function ocupado(f, id, ahora) { const o = f.oc && f.oc[id]; return !!(o && o.hasta > ahora); }
function estadoDe(f, id, ahora) {
  const o = f.oc && f.oc[id];
  if (o && o.hasta > ahora) { if (o.q === 'exp') return 'explorando'; if (o.q === 'rec') return 'recuperandose'; if (o.q === 'marcha') { const m = (f.marchas || {})[o.ref]; return m && m.llega > ahora ? 'marchando' : 'combatiendo'; } }
  if (Object.keys(f.def || {}).some(function (v) { return (f.def[v] || []).indexOf(id) >= 0; })) return 'defendiendo';
  if (Object.keys(f.gob || {}).some(function (v) { return (f.gob[v] || []).indexOf(id) >= 0; })) return 'gobernando';
  return 'disponible';
}
function limpiar(f, ahora) {
  Object.keys(f.oc || {}).forEach(function (k) { if (!(f.oc[k].hasta > ahora)) delete f.oc[k]; });
  Object.keys(f.oc || {}).forEach(function (k) { if (f.oc[k].q === 'rec' && f.oc[k].hasta > ahora + 15 * 60000) f.oc[k].hasta = ahora + 15 * 60000; }); /* v11.44: ningún descanso pasa de 15 min (también los que ya estaban puestos) */
  Object.keys(f.marchas || {}).forEach(function (k) { if (!(f.marchas[k].llega > ahora - VIEJO)) delete f.marchas[k]; });
}
function lista(f, l) { return l.filter(function (id) { return f.h[id]; }).map(function (id) { return { id: id, nv: D.nivelOk(f.h[id].nv) }; }); }

/* config/heroes2: { activo, ajustes, exped (lista de expediciones lanzadas) } · config/heroes: { lanzados } · config/socios: { uids, duenos } */
async function leerConfig(t, db) {
  const [c2, ch, cs] = await Promise.all([t.get(db.collection('config').doc('heroes2')), t.get(db.collection('config').doc('heroes')), t.get(db.collection('config').doc('socios'))]);
  const x2 = c2.exists ? c2.data() : {}, xh = ch.exists ? ch.data() : {}, xs = cs.exists ? cs.data() : {};
  return { activo: !!x2.activo, cabObligatorio: !!x2.cabObligatorio, A: D.aj(x2.ajustes), exped: Array.isArray(x2.exped) && x2.exped.length ? x2.exped.map(String) : Object.keys(D.EXPED).slice(0, 2),
    lanzados: Array.isArray(xh.lanzados) ? xh.lanzados.map(String) : [], probadores: [].concat(xs.uids || [], xs.duenos || []).map(String), duenos: (xs.duenos || []).map(String) };
}
function esDueno(cfg, uid, correo) { const c = String(correo || '').toLowerCase(); return CORREOS_DUENO.indexOf(c) >= 0 || (!!c && HUELLAS_DUENO.indexOf(huella(c)) >= 0) || cfg.duenos.indexOf(uid) >= 0; }
function puedeUsar(cfg, uid, correo) { return cfg.activo || esDueno(cfg, uid, correo) || cfg.probadores.indexOf(uid) >= 0; }
function lanzado(cfg, id, dueno) { return !!D.H[id] && (dueno || cfg.lanzados.indexOf(id) >= 0); }

/* Los héroes que tiene el jugador salen de su partida (reclutados con gemas o ganados).
   v14.66 (socio: «los tiene a 40 y ahí salen a 27»): el nivel de las marchas sigue al del juego (antes se copiaba UNA vez al 60 %).
   Control: nunca más de lo que permiten las estrellas y guías de ese héroe, nunca más de nivelMax (60), y cada subida queda en el historial.
   Nunca baja: lo ganado en batallas y expediciones se conserva. */
const GUIAS = [80, 100, 125, 150]; for (let g = 175; g <= 500; g += 25) GUIAS.push(g); /* igual que TOPES_GUIA en js/juego.js */
function nivelJuego(h, A) {
  if (!h || typeof h !== 'object') return 0; const n = Math.floor(+h.nivel || 0), est = Math.max(1, Math.min(5, Math.floor(+h.estrellas || 1))), g = Math.max(0, Math.min(GUIAS.length, Math.floor(+h.guias || 0)));
  if (!(n >= 1)) return 0; return D.nivelOk(Math.min(n, est >= 5 && g > 0 ? GUIAS[g - 1] : est * 10), A);
}
function sincronizar(f, partidaTxt, cfg, dueno, ahora, pro) {
  let e = null; try { e = JSON.parse(String(partidaTxt || '')); } catch (x) { e = null; }
  const suyos = e && e.heroes && typeof e.heroes === 'object' ? e.heroes : {};
  /* v11.01: nivel de la Fortaleza de Héroes (el edificio), el más alto de todas sus villas */
  let nf = 0; const mira = function (l) { (Array.isArray(l) ? l : []).forEach(function (x) { if (x && x.tipo === 'fortaleza') nf = Math.max(nf, Math.min(30, Math.floor(+x.nivel || 0))); }); };
  if (e) { mira(e.edificios); ((e.villas || {}).lista || []).forEach(function (v) { if (v && v.datos) mira(v.datos.edificios); }); } f.nfort = nf;
  Object.keys(D.H).forEach(function (id) {
    const tiene = !!suyos[id] || dueno;
    if (tiene && !f.h[id] && lanzado(cfg, id, dueno || pro)) { const nv0 = suyos[id] ? Math.max(nivelJuego(suyos[id], cfg.A), D.nivelOk(Math.ceil((+suyos[id].nivel || 1) * 0.6), cfg.A)) : 1; f.h[id] = { nv: nv0, exp: 0, desde: ahora }; hist(f, ahora, 'nuevo', id); }
    else if (suyos[id] && f.h[id]) { const nj = nivelJuego(suyos[id], cfg.A), antes = +f.h[id].nv || 1; if (nj > antes) { f.h[id].nv = nj; if (nj >= cfg.A.nivelMax) f.h[id].exp = 0; hist(f, ahora, 'nivel', id + ' ' + antes + ' → ' + nj); }
      /* v14.67 (dueño): «Bajar nivel de héroe» del panel del equipo. La partida trae «bajado» (la hora de la bajada): una vez por bajada, el nivel de aquí
         queda como el del juego si era más alto. Solo baja; un jugador que lo marque a mano solo se baja a sí mismo. */
      const bj = Math.floor(+suyos[id].bajado || 0); if (bj > (+f.h[id].baj || 0) && bj <= ahora + 3600000) { f.h[id].baj = bj; if (nj >= 1 && nj < (+f.h[id].nv || 1)) { hist(f, ahora, 'bajada', id + ' ' + f.h[id].nv + ' → ' + nj); f.h[id].nv = nj; f.h[id].exp = 0; } } }
  });
  f.sync = ahora;
}

function maxExp(f, A) { const n = +f.nfort || 0; return A.maxExpediciones + (n >= 5 ? 1 : 0) + (n >= 10 ? 1 : 0); }
function vista(f, cfg, uid, dueno, ahora, pro) {
  const A = cfg.A;
  const heroes = Object.keys(f.h).filter(function (id) { return D.H[id]; }).map(function (id) { const x = f.h[id], o = (f.oc || {})[id];
    return { id: id, nv: x.nv, exp: x.exp, sig: x.nv >= A.nivelMax ? 0 : D.expNivel(x.nv), estado: estadoDe(f, id, ahora), hasta: o && o.hasta > ahora ? o.hasta : 0, poder: D.poderHeroe(id, x.nv, A), lanzado: lanzado(cfg, id, dueno || pro), ciudad: ciudadDe(f, id), probador: !!pro && !dueno }; });
  const exps = Object.keys(f.exps || {}).map(function (k) { const x = f.exps[k]; return { id: k, c: x.c, h: x.h, ini: x.ini, fin: x.fin }; }).sort(function (a, b) { return a.fin - b.fin; });
  return { v: 1, ahora: ahora, activo: cfg.activo, cabObligatorio: dueno ? cfg.cabObligatorio : undefined, dueno: dueno, ajustes: A, nfort: +f.nfort || 0, maxExp: maxExp(f, A), ciu: f.ciu || {}, exped: cfg.exped, heroes: heroes, def: f.def || {}, gob: f.gob || {}, exps: exps, pend: f.pend || {}, hist: f.hist || [], form: f.form || {},
    marchas: Object.keys(f.marchas || {}).filter(function (k) { return f.marchas[k].llega > ahora - 3600000; }).map(function (k) { return { id: k, h: f.marchas[k].h, llega: f.marchas[k].llega }; }) };
}

/* Una acción del jugador. Devuelve la vista nueva. «correo» viene del token (no lo elige el teléfono). */
async function accion(db, uid, correo, datos, ahora) {
  datos = datos || {}; const q = String(datos.accion || 'estado');
  const ref = db.collection(COL).doc(uid);
  return db.runTransaction(async function (t) {
    const cfg = await leerConfig(t, db), dueno = esDueno(cfg, uid, correo), pro = dueno || cfg.probadores.indexOf(uid) >= 0; /* v11.09: los socios (probadores) usan todos los héroes que TIENEN, lanzados o no */
    if (!puedeUsar(cfg, uid, correo)) return { v: 1, apagado: true };
    const d = await t.get(ref); const f = d.exists ? d.data() : nuevaFicha(ahora); ['h', 'oc', 'def', 'gob', 'marchas', 'exps', 'pend', 'form'].forEach(function (k) { if (!f[k] || typeof f[k] !== 'object') f[k] = {}; });
    let ataque = null;
    if ((q === 'marchar' || q === 'liberar') && /^[A-Za-z0-9_-]{6,40}$/.test(String(datos.ataque || ''))) { const da = await t.get(db.collection('ataques').doc(String(datos.ataque))); ataque = da.exists ? da.data() : null; }
    if (q === 'estado' || q === 'marchar' || !f.sync || ahora - f.sync > SYNC_MS) { const dj = await t.get(db.collection('jugadores').doc(uid)); sincronizar(f, dj.exists ? dj.data().partida : '', cfg, dueno, ahora, pro); }
    limpiar(f, ahora); const A = cfg.A; if (!f.ciu || typeof f.ciu !== 'object') f.ciu = {}; migrarCiudad(f, A); puestos(f); f.pr = dueno || cfg.probadores.indexOf(uid) >= 0; /* probador: el juez le aplica los héroes aunque el sistema esté apagado para los demás */
    if (q === 'estado') { /* solo lee y sincroniza */ }
    else if (q === 'marchar') {
      const id = String(datos.ataque || ''), vM = villaDe(datos.villa), hs = ids(datos.heroes, A.maxAtaque).filter(function (x) { return f.h[x] && lanzado(cfg, x, pro); });
      hs.forEach(function (x) { if ((f.ciu[vM] || []).indexOf(x) < 0) no('Solo marchan los 3 héroes de la Fortaleza de esta ciudad.'); });
      if (!ataque || ataque.atacante !== uid) no('Esa marcha no es tuya.');
      if (ataque.resuelto || ataque.cancelado || !(+ataque.llega > ahora)) no('Esa marcha ya llegó o se canceló.');
      if (f.marchas[id]) no('Esa marcha ya lleva héroes.');
      if (!hs.length) no('Elige al menos un héroe.');
      hs.forEach(function (x) { if (ocupado(f, x, ahora)) no(D.H[x] ? 'Ese héroe está ocupado.' : 'Héroe no válido.'); });
      f.marchas[id] = { h: hs, llega: +ataque.llega, t: ahora };
      hs.forEach(function (x) { f.oc[x] = { q: 'marcha', ref: id, hasta: +ataque.llega + MARCHA_EXTRA }; });
      hist(f, ahora, 'marcha', hs.join(',') + ' → ' + String(ataque.defensorNombre || '').slice(0, 30));
    }
    else if (q === 'liberar') { /* la marcha se canceló (o no existe): los héroes vuelven */
      const id = String(datos.ataque || ''); if (ataque && !ataque.cancelado && ataque.atacante === uid && !ataque.resuelto) no('Esa marcha sigue en camino.');
      Object.keys(f.oc).forEach(function (x) { if (f.oc[x].q === 'marcha' && f.oc[x].ref === id) delete f.oc[x]; }); delete f.marchas[id];
    }
    else if (q === 'asignar') { /* v11.04: los 3 héroes de la Fortaleza de una ciudad */
      const v = villaDe(datos.villa), hs = ids(datos.heroes, A.maxCiudad).filter(function (x) { return f.h[x] && lanzado(cfg, x, pro); }), antes = (f.ciu[v] || []).slice();
      hs.forEach(function (x) { const en = ciudadDe(f, x); if (en !== null && en !== v) no('Ese héroe ya está en la Fortaleza de otra ciudad: retíralo allí primero.'); });
      antes.concat(hs).forEach(function (x) { const sale = antes.indexOf(x) >= 0 && hs.indexOf(x) < 0, entra = antes.indexOf(x) < 0 && hs.indexOf(x) >= 0; if ((sale || entra) && fuera(f, x, ahora)) no('Ese héroe está fuera (marcha o expedición): espera a que vuelva.'); });
      if (hs.length) f.ciu[v] = hs; else delete f.ciu[v]; puestos(f);
    }
    else if (q === 'defender' || q === 'gobernar') { if (true) no('Ahora los héroes se asignan a la Fortaleza de la ciudad (3 por ciudad).'); /* v11.04: lo de antes queda solo para fichas viejas */
      const v = villaDe(datos.villa), campo = q === 'defender' ? 'def' : 'gob', max = q === 'defender' ? A.maxDefensa : A.maxGobierno;
      const hs = ids(datos.heroes, max).filter(function (x) { return f.h[x] && lanzado(cfg, x, pro); });
      if (q === 'gobernar') hs.forEach(function (x) { if (D.H[x].esp !== 'economia') no('Solo los héroes de economía gobiernan una ciudad.'); });
      hs.forEach(function (x) {
        ['def', 'gob'].forEach(function (c) { Object.keys(f[c]).forEach(function (w) { if ((c !== campo || w !== v) && (f[c][w] || []).indexOf(x) >= 0) no('Ese héroe ya tiene otro puesto en una ciudad: quítalo primero.'); }); }); });
      if (hs.length) f[campo][v] = hs; else delete f[campo][v];
    }
    else if (q === 'explorar') {
      const c = String(datos.cual || ''), e = D.EXPED[c], hs = ids(datos.heroes, e ? e.max : 0).filter(function (x) { return f.h[x] && lanzado(cfg, x, pro); });
      if (!e || cfg.exped.indexOf(c) < 0) no('Esa expedición no está disponible.');
      if (Object.keys(f.exps).length >= maxExp(f, A)) no('Ya tienes el máximo de expediciones en curso.');
      if (!hs.length) no('Elige al menos un héroe.');
      hs.forEach(function (x) { if (!ciudadDe(f, x)) no('Primero asigna ese héroe a la Fortaleza de una ciudad.'); if (ocupado(f, x, ahora)) no('Ese héroe está ocupado.'); if (f.h[x].nv < e.nvMin) no('Nivel mínimo ' + e.nvMin + ' para esta expedición.'); });
      const l = lista(f, hs), id = 'x' + ahora.toString(36) + Math.floor(Math.random() * 1e6).toString(36), fin = ahora + D.minutosExp(c, l, A) * 60000;
      f.exps[id] = { c: c, h: hs, nv: l.map(function (x) { return x.nv; }), ini: ahora, fin: fin };
      hs.forEach(function (x) { f.oc[x] = { q: 'exp', ref: id, hasta: fin }; });
      hist(f, ahora, 'exp', c + ' · ' + hs.join(','));
    }
    else if (q === 'cobrar') {
      const id = String(datos.id || ''), x = f.exps[id];
      if (!x) no('Esa expedición ya se cobró.');
      if (x.fin > ahora) no('La expedición todavía no ha vuelto.');
      const l = x.h.map(function (h, i) { return { id: h, nv: (x.nv || [])[i] || 1 }; }), p = D.premioExp(x.c, l, id, A);
      const subio = []; Object.keys(p.exp).forEach(function (h) { if (f.h[h] && D.darExp(f.h[h], p.exp[h], A)) subio.push(h); });
      f.pend[id] = { tipo: 'exp', c: x.c, rec: p.rec, obj: p.obj, pieza: p.pieza, exp: p.exp, subio: subio, t: ahora };
      delete f.exps[id]; x.h.forEach(function (h) { if (f.oc[h] && f.oc[h].ref === id) delete f.oc[h]; });
      hist(f, ahora, 'premio', x.c);
    }
    else if (q === 'acelerar') { /* v11.30 (dueño, como el vídeo): quitar tiempo al descanso de un héroe con relojes o gemas (el teléfono ya los gastó) */
      const id = String(datos.heroe || ''), o = f.oc[id];
      if (!f.h[id] || !D.H[id]) no('Héroe no válido.');
      if (!o || o.q !== 'rec' || !(o.hasta > ahora)) no('Ese héroe ya no está descansando.');
      /* mejora-seguridad fase 2: el servidor COBRA el reloj o las gemas en el libro de confianza y decide cuánto tiempo quita */
      const SEG = require('../seguridad/guardian.js'), refS = db.collection('seguridad').doc(uid), dS = await t.get(refS), aplica = (await SEG.leerAjustes(db, ahora)).modo === 'aplicar';
      const LS = Object.assign(SEG.libroNuevo(), dS.exists ? dS.data() : {}), pago = datos.pago || {}, k = String(pago.obj || ''), falta = Math.ceil((o.hasta - ahora) / 1000);
      let seg = 0, ok = true, que = '';
      if (k && SEG.ACEL[k] && pago.gemas) { seg = SEG.ACEL[k][0]; que = k + ' comprado'; ok = pro || SEG.gastar(LS, 'gemas', '', SEG.ACEL[k][1]); }
      else if (k && SEG.ACEL[k]) { seg = SEG.ACEL[k][0]; que = k; ok = pro || (SEG.tieneLibro2(LS) && SEG.gastar(LS, 'mo', k, 1)); }
      else if (pago.gemas) { seg = falta + 5; que = 'gemas'; ok = pro || SEG.gastar(LS, 'gemas', '', Math.max(1, Math.ceil(falta / 3600 * SEG.GEMAS_HORA))); }
      else if (aplica && !pro) no('Falta con qué pagar.');
      else seg = Math.max(1, Math.min(86400, Math.floor(+datos.seg || 0))); /* teléfono viejo (sin «pago»), solo mientras el guardián observa */
      if (!ok && aplica) no('No tienes con qué pagar ese acelerador.'); /* bloqueado: no se toca nada */
      if (!ok) SEG.incidencia(t, db, LS, uid, '', ahora, 'acelerar', 'Aceleró un héroe sin pagar (' + que + ')', true);
      if (dS.exists) t.set(refS, LS);
      o.hasta -= seg * 1000; if (o.hasta <= ahora + 1000) delete f.oc[id];
      hist(f, ahora, 'acel', id + ' · −' + Math.round(seg / 60) + ' min');
    }
    else if (q === 'confirmar') { (Array.isArray(datos.ids) ? datos.ids : []).slice(0, 20).map(String).filter(function (s) { return /^[A-Za-z0-9_-]{2,40}$/.test(s); }).forEach(function (k) { delete f.pend[k]; }); }
    else if (q === 'formacion') {
      const nom = String(datos.nombre || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ \-]/g, '').trim().slice(0, 20);
      if (!nom) no('Ponle un nombre a la formación.');
      if (datos.borrar) delete f.form[nom];
      else { if (!f.form[nom] && Object.keys(f.form).length >= MAX_FORM) no('Como mucho ' + MAX_FORM + ' formaciones.');
        const fo = String(datos.form || 'equilibrada'); f.form[nom] = { h: ids(datos.heroes, A.maxAtaque).filter(function (x) { return f.h[x]; }), form: ['equilibrada', 'cuna', 'escudos', 'hostigamiento', 'asedio'].indexOf(fo) >= 0 ? fo : 'equilibrada', tropas: tropasLimpias(datos.tropas), t: ahora }; }
    }
    else if (q === 'dueno') {
      if (!dueno) throw new Fallo('permission-denied', 'Solo el dueño.');
      const c2 = {}; if (typeof datos.activo === 'boolean') c2.activo = datos.activo;
      if (typeof datos.cabObligatorio === 'boolean') c2.cabObligatorio = datos.cabObligatorio; /* v11.07: sin registro de caballeros, sin bonos de caballero */
      if (datos.ajustes && typeof datos.ajustes === 'object') c2.ajustes = D.aj(datos.ajustes);
      if (Array.isArray(datos.exped)) c2.exped = datos.exped.map(String).filter(function (k) { return D.EXPED[k]; });
      c2.fecha = ahora; t.set(db.collection('config').doc('heroes2'), c2, { merge: true });
      if ('activo' in c2) cfg.activo = c2.activo; if ('cabObligatorio' in c2) cfg.cabObligatorio = c2.cabObligatorio; if (c2.exped) cfg.exped = c2.exped; if (c2.ajustes) cfg.A = c2.ajustes;
    }
    else throw new Fallo('invalid-argument', 'Acción desconocida.');
    puestos(f); f.t = ahora; t.set(ref, f);
    return vista(f, cfg, uid, dueno, ahora, pro);
  });
}
function tropasLimpias(t) { const o = {}; Object.keys(t || {}).slice(0, 30).forEach(function (k) { const n = Math.floor(+t[k]); if (/^[a-z_]{2,24}$/.test(k) && n > 0 && n < 1e12) o[k] = n; }); return o; }

/* ===== PARA EL JUEZ DE LAS BATALLAS (combate/resolver.js) =====
   Lee, DENTRO de su transacción, las fichas de los dos jugadores y devuelve los grupos de héroes de cada lado (o null). */
async function leerParaBatalla(t, db, a, ahora) {
  const cfg = await leerConfig(t, db);
  const rA = db.collection(COL).doc(String(a.atacante)), rD = db.collection(COL).doc(String(a.defensor));
  const [dA, dD] = await Promise.all([t.get(rA), t.get(rD)]);
  const usa = function (uid, f) { return cfg.activo || cfg.probadores.indexOf(String(uid)) >= 0 || !!(f && f.pr); };
  const fA = dA.exists ? dA.data() : null, fD = dD.exists ? dD.data() : null;
  let gA = null, gD = null, hA = [], hD = [];
  /* v14.68: si la marcha llegó antes de que el teléfono avisara (acelerada: 5 s), los héroes salen del propio ataque, con las mismas condiciones que «marchar» */
  if (fA && usa(a.atacante, fA) && a.marcha && !((fA.marchas || {})[a.id])) { const sale = Math.min(+a.fecha || ahora, ahora), v = villaDe(a.marcha.v), pro = cfg.probadores.indexOf(String(a.atacante)) >= 0 || !!fA.pr;
    const hs = ids(a.marcha.h, cfg.A.maxAtaque).filter(function (x) { return fA.h && fA.h[x] && lanzado(cfg, x, pro) && ((fA.ciu || {})[v] || []).indexOf(x) >= 0 && !ocupado(fA, x, sale); });
    if (hs.length) { if (!fA.marchas) fA.marchas = {}; if (!fA.oc) fA.oc = {}; fA.marchas[a.id] = { h: hs, llega: +a.llega, t: sale }; hist(fA, ahora, 'marcha', hs.join(',') + ' → ' + String(a.defensorNombre || '').slice(0, 30)); } }
  if (fA && usa(a.atacante, fA) && fA.marchas && fA.marchas[a.id]) { hA = fA.marchas[a.id].h.filter(function (x) { return fA.h && fA.h[x]; }); if (hA.length) gA = D.bonosGrupo(lista(fA, hA), 'A', cfg.A); }
  if (fD && usa(a.defensor, fD)) { hD = ((fD.def || {})['0'] || []).filter(function (x) { return fD.h && fD.h[x] && !fuera(fD, x, ahora); }); if (hD.length) gD = D.bonosGrupo(lista(fD, hD), 'D', cfg.A); }
  return { cfg: cfg, rA: rA, rD: rD, fA: fA, fD: fD, gA: gA, gD: gD, hA: hA, hD: hD };
}
/* después de la batalla: experiencia para los que pelearon, recuperación del atacante y la marcha se borra. Devuelve lo que ganó cada uno. */
function despuesDeBatalla(t, h2, a, res, ahora, valorDe) {
  const A = h2.cfg.A, out = { A: {}, D: {} }, gano = !!res.gano;
  const vencidoPorA = valorDe(res.perdD || {}), vencidoPorD = valorDe(res.perdA || {});
  if (h2.fA && h2.fA.marchas && h2.fA.marchas[a.id]) {
    const f = h2.fA, rec = (gano ? A.recGana : A.recPierde) * 60000;
    h2.hA.forEach(function (x) { const g = D.expBatalla(vencidoPorA, gano, A); out.A[x] = { exp: g, sube: D.darExp(f.h[x], g, A) }; f.oc[x] = { q: 'rec', ref: a.id, hasta: ahora + rec }; });
    (f.marchas[a.id].h || []).forEach(function (x) { if (f.oc[x] && f.oc[x].q === 'marcha' && f.oc[x].ref === a.id) f.oc[x] = { q: 'rec', ref: a.id, hasta: ahora + rec }; });
    delete f.marchas[a.id]; hist(f, ahora, 'batalla', (gano ? 'victoria' : res.resultado || 'derrota') + ' · ' + String(a.defensorNombre || '').slice(0, 30)); f.t = ahora; t.set(h2.rA, f);
  }
  if (h2.fD && h2.hD.length) {
    const f = h2.fD;
    h2.hD.forEach(function (x) { const g = D.expBatalla(vencidoPorD, !gano, A); out.D[x] = { exp: g, sube: D.darExp(f.h[x], g, A) }; });
    hist(f, ahora, 'defensa', (gano ? 'derrota' : 'defendida') + ' · ' + String(a.atacanteNombre || '').slice(0, 30)); f.t = ahora; t.set(h2.rD, f);
  }
  return out;
}
function informe(h2, exp) {
  function lado(g, hs) { return g ? { heroes: g.det.map(function (d) { return { id: d.id, nv: d.nv, esp: d.esp, peso: d.peso, aporta: d.aporta, hab: d.hab }; }), sin: g.sin, cls: g.cls, muro: g.muro, topado: g.topado } : (hs.length ? { heroes: [], cls: null } : null); }
  return { v: 1, A: lado(h2.gA, h2.hA), D: lado(h2.gD, h2.hD), exp: exp || null };
}

module.exports = { accion: accion, leerParaBatalla: leerParaBatalla, despuesDeBatalla: despuesDeBatalla, informe: informe, estadoDe: estadoDe, Fallo: Fallo, COL: COL, _sincronizar: sincronizar };
