/* Brother Kingdom · CABALLEROS EN EL SERVIDOR (v11.06, dueño: «que no se puedan trucar»)
 * Registro caballeros2/{uid}: SOLO lo escribe el servidor. El teléfono manda lo que tiene (caballeros, piezas, quién defiende) y el servidor
 * lo acepta solo si es posible: no deja duplicar piezas, cambiar su calidad o su juego, pasar de los niveles máximos, subir la forja de golpe,
 * inventar decenas de piezas o caballeros más fuertes de lo que permite el Salón. Lo raro queda apuntado en sospechas/ para el dueño.
 * El juez de batallas calcula los bonos del caballero con ESTE registro y con la misma cuenta del juego (calculo.js, generado del juego),
 * ya no con lo que dice el teléfono.
 */
'use strict';
const C = require('./calculo.js');

const COL = 'caballeros2';
const TIPOS = ['arma', 'casco', 'pechera', 'guantes', 'botas', 'amuleto'], RAREZAS = ['comun', 'raro', 'legendario', 'mitico'];
const NV_MAX = 255, PIEZA_NV_MAX = 20, SUBE_FORJA = 5, PIEZAS_MAX = 250, NUEVAS_DIA = 120, CABS_MAX = 40, SUBE_MULT = 1.15, HEROE_NV_MAX = 150;
const ROL_ESPERA = 11.5 * 3600000; /* v13.59: el papel (ataque/defensa) se cambia una vez cada 12 h en el teléfono; aquí 11,5 h de margen por la espera del envío */
const SYNC_MIN_MS = 15000, MARCHA_VUELTA = 30 * 60000, VIEJO = 3 * 86400000;
class Fallo extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
function no(msg) { throw new Fallo('failed-precondition', msg); }
function ent(v, mn, mx) { v = Math.floor(+v); if (!isFinite(v)) v = mn; return Math.max(mn, Math.min(mx, v)); }
function num(v, mn, mx) { v = +v; if (!isFinite(v)) v = mn; return Math.max(mn, Math.min(mx, v)); }
const ID_CAB = /^cb_[A-Za-z0-9_]{1,40}$/, ID_PIEZA = /^[A-Za-z0-9_-]{1,24}$/, ID_SET = /^[a-z0-9_]{1,20}$/;
function dia(ms) { return new Date(ms).toISOString().slice(0, 10); }

/* lo que manda el teléfono contra lo que ya tenía el servidor: se queda lo posible, lo imposible se recorta y se apunta */
function fusionar(prev, d, ahora) {
  const f = prev || { v: 1, k: {}, p: {}, h: {}, def: {}, marchas: {}, maxMult: 1, nuevas: { dia: '', n: 0 }, t: 0 }, avisos = [], primera = !prev;
  ['k', 'p', 'h', 'def', 'marchas'].forEach(function (x) { if (!f[x] || typeof f[x] !== 'object') f[x] = {}; });
  /* caballeros */
  const kNuevo = {}; let maxM = Math.max(1, +f.maxMult || 1);
  (Array.isArray(d.k) ? d.k : []).slice(0, CABS_MAX).forEach(function (c) {
    if (!c || !ID_CAB.test(String(c.id))) return; const id = String(c.id), viejo = f.k[id];
    const nv = ent(c.nv, 1, NV_MAX), est = ent(c.est, 0, C.crear({ caballeros: [], heroes: {}, eqItems: [] }).ESTELAR_MAX);
    let mult = num(c.mult, 1, 50);
    if (viejo) { if (Math.abs(mult - (+viejo.mult || 1)) > 1e-6) { avisos.push('fuerza de ' + id + ' cambiada'); mult = +viejo.mult || 1; } }
    else if (!primera && mult > maxM * SUBE_MULT + 0.002) { avisos.push('caballero nuevo ' + id + ' demasiado fuerte (×' + mult + ')'); mult = Math.round(maxM * SUBE_MULT * 1000) / 1000; }
    if (nv < NV_MAX && est > 0) avisos.push('nivel estelar sin nivel máximo en ' + id);
    let rol = c.rol === 'atk' || c.rol === 'def' ? c.rol : null, rolT = viejo ? +viejo.rolT || 0 : 0; /* v13.59: papel del caballero */
    if (viejo && (viejo.rol || null) !== rol) { if (rolT && ahora - rolT < ROL_ESPERA) { avisos.push('papel de ' + id + ' cambiado antes de 12 h'); rol = viejo.rol || null; } else rolT = ahora; }
    kNuevo[id] = { nv: nv, est: nv >= NV_MAX ? est : 0, mult: mult, nom: String(c.nom || '').slice(0, 40), rol: rol, rolT: rolT };
    if (mult > maxM) maxM = mult;
  });
  f.k = kNuevo; f.maxMult = maxM;
  /* piezas */
  const hoy = dia(ahora); if (!f.nuevas || f.nuevas.dia !== hoy) f.nuevas = { dia: hoy, n: 0 };
  const pNuevo = {}, puesto = {};
  (Array.isArray(d.p) ? d.p : []).slice(0, PIEZAS_MAX + 20).forEach(function (q) {
    if (!q || !ID_PIEZA.test(String(q.i)) || pNuevo[q.i]) return; const i = String(q.i), viejo = f.p[i];
    let t = TIPOS.indexOf(q.t) >= 0 ? q.t : null, r = RAREZAS.indexOf(q.r) >= 0 ? q.r : null, s = q.s && ID_SET.test(String(q.s)) ? String(q.s) : null, n = ent(q.n, 1, PIEZA_NV_MAX);
    if (!t || !r) return;
    if (viejo) {
      if (viejo.t !== t || viejo.r !== r || (viejo.s || null) !== s) { avisos.push('pieza ' + i + ' cambiada (tipo, calidad o juego)'); t = viejo.t; r = viejo.r; s = viejo.s || null; }
      if (n > viejo.n + SUBE_FORJA) { avisos.push('forja de ' + i + ' de ' + viejo.n + ' a ' + n); n = viejo.n + SUBE_FORJA; }
    } else if (!primera) {
      if (f.nuevas.n >= NUEVAS_DIA) { avisos.push('demasiadas piezas nuevas hoy'); return; }
      f.nuevas.n++; if (n > 1 + SUBE_FORJA) { avisos.push('pieza nueva ' + i + ' ya forjada a ' + n); n = 1 + SUBE_FORJA; }
    }
    if (Object.keys(pNuevo).length >= PIEZAS_MAX) return;
    let h = q.h && kNuevo[q.h] ? String(q.h) : null;
    if (h) { const k = h + ':' + t; if (puesto[k]) h = null; else puesto[k] = 1; } /* una pieza por hueco y caballero */
    pNuevo[i] = { t: t, r: r, n: n, s: s, h: h };
  });
  f.p = pNuevo;
  /* niveles de los héroes (cuentan en la defensa) */
  const hN = {}; Object.keys(d.h || {}).slice(0, 40).forEach(function (id) { if (/^[a-z0-9_]{2,20}$/.test(id)) hN[id] = ent(d.h[id], 1, HEROE_NV_MAX); }); f.h = hN;
  /* quién defiende la ciudad principal: héroe defensor, hasta 2 comandantes de defensa y el caballero Comandante */
  const df = d.def || {}; f.def = { hd: df.hd && hN[df.hd] ? String(df.hd) : null, hx: (Array.isArray(df.hx) ? df.hx : []).map(String).filter(function (x) { return hN[x] && x !== df.hd; }).slice(0, 2), cd: df.cd && kNuevo[df.cd] ? String(df.cd) : null };
  f.t = ahora;
  return { f: f, avisos: avisos };
}
function estadoDe(f) {
  const cabs = Object.keys(f.k || {}).map(function (id) { const k = f.k[id]; return { id: id, nivel: k.nv, estN: k.est, mult: k.mult, rol: k.rol || null }; });
  const heroes = {}; Object.keys(f.h || {}).forEach(function (id) { heroes[id] = { nivel: f.h[id] }; });
  const eq = Object.keys(f.p || {}).map(function (i) { const p = f.p[i]; return { i: i, t: p.t, r: p.r, n: p.n, s: p.s || undefined, h: p.h }; });
  return { caballeros: cabs, heroes: heroes, eqItems: eq };
}
function fueraEnMarcha(f, ahora) { const o = {}; Object.keys(f.marchas || {}).forEach(function (k) { const m = f.marchas[k]; if (m.vuelve > ahora) [m.l].concat(m.x || []).forEach(function (x) { if (x) o[x] = 1; }); }); return o; }
/* para DEFENDER: el caballero solo falta mientras va de camino. En cuanto pelea ya cuenta en casa, igual que sus tropas, los héroes estrategas y lo que
   enseña el teléfono. Antes faltaba 30 min fijos tras cada ataque (MARCHA_VUELTA) y la ciudad se quedaba sin su armadura. «peleo» lo pone el juez (por si la marcha se aceleró). */
function fueraAlDefender(f, ahora) { const o = {}; Object.keys(f.marchas || {}).forEach(function (k) { const m = f.marchas[k]; if (!m.peleo && m.llega > ahora) [m.l].concat(m.x || []).forEach(function (x) { if (x) o[x] = 1; }); }); return o; }
function r1(v) { return Math.round(v * 10) / 10; }
/* los bonos de una marcha: el líder entero, el 1.er comandante la mitad y el 2.º un cuarto (como js/juego.js) */
function bonosMarcha(K, l, x) {
  if (!l || !K.liderOk(l)) return null; const m = K.multiplicadoresHeroe(l);
  const o = { a: r1(m.atk), v: r1(m.vida), fa: r1(m.foeAtk), fv: r1(m.foeVida), c: Math.round(m.combate), as: Math.round(m.asedio || 0), mu: Math.round(m.muro || 0), he: Math.round(Math.min(0.6, m.heridos || 0) * 1000) / 1000 };
  (x || []).filter(function (q) { return q && q !== l && K.liderOk(q); }).slice(0, 2).forEach(function (q, i) { const mx = K.multiplicadoresHeroe(q), pe = i === 0 ? 0.5 : 0.25; o.a = r1(o.a + mx.atk * pe); o.v = r1(o.v + mx.vida * pe); o.fa = r1(o.fa + mx.foeAtk * pe); o.fv = r1(o.fv + mx.foeVida * pe); o.c = Math.max(o.c, Math.round(mx.combate)); });
  return o;
}
/* el máximo que podría llevar este jugador (sus 3 mejores caballeros): tope para teléfonos viejos que no avisan qué caballeros marchan */
function mejorPosible(K, f) {
  const ids = Object.keys(f.k || {}).sort(function (a, b) { return K.multiplicadoresHeroe(b).atk - K.multiplicadoresHeroe(a).atk; });
  return ids.length ? bonosMarcha(K, ids[0], ids.slice(1, 3)) : null;
}
function bonosDefensa(K, f, ahora) {
  const fuera = fueraAlDefender(f, ahora), d = f.def || {}, h = d.hd && !fuera[d.hd] ? d.hd : null, cd = d.cd && !fuera[d.cd] ? d.cd : null; if (!h && !cd) return null;
  const m = h ? K.sumarComandantes(K.multiplicadoresHeroe(h, 'def'), (d.hx || []).filter(function (x) { return !fuera[x]; }), 'def') : K.multiplicadoresHeroe(null, 'def');
  if (cd) { const mx = K.multiplicadoresHeroe(cd, 'def'); m.atk += mx.atk; m.vida += mx.vida; m.foeAtk += mx.foeAtk; m.foeVida += mx.foeVida; m.combate = Math.max(m.combate, mx.combate); m.set = Math.max(m.set || 0, mx.set || 0); }
  const kc = cd ? f.k[cd] : null; /* v14.68: en el informe sale el caballero Comandante, que es quien pone casi toda la fuerza */
  return { ...(kc && kc.nom ? { h: kc.nom.slice(0, 30) } : {}), n: ent(kc ? kc.nv + 2 * kc.est : (f.h || {})[h] || 1, 0, 100000), c: Math.round(m.combate), a: r1(m.atk), v: r1(m.vida), fa: r1(m.foeAtk), fv: r1(m.foeVida), s: m.set || 0 };
}

/* acciones del teléfono */
async function accion(db, uid, datos, ahora) {
  datos = datos || {}; const q = String(datos.accion || ''), ref = db.collection(COL).doc(uid);
  return db.runTransaction(async function (t) {
    const d0 = await t.get(ref), prev = d0.exists ? d0.data() : null;
    let ataque = null; const idA = String(datos.ataque || '');
    if ((q === 'marcha' || q === 'liberar') && /^[A-Za-z0-9_-]{6,40}$/.test(idA)) { const da = await t.get(db.collection('ataques').doc(idA)); ataque = da.exists ? da.data() : null; }
    if (q === 'sync') {
      if (prev && ahora - (+prev.t || 0) < SYNC_MIN_MS) return { ok: true, espera: true };
      const r = fusionar(prev ? JSON.parse(JSON.stringify(prev)) : null, datos, ahora);
      Object.keys(r.f.marchas).forEach(function (k) { if (!(r.f.marchas[k].vuelve > ahora - VIEJO)) delete r.f.marchas[k]; });
      t.set(ref, r.f);
      if (r.avisos.length) t.set(db.collection('sospechas').doc('cab_' + uid + '_' + ahora), { uid: uid, motivo: 'caballeros: ' + r.avisos.slice(0, 8).join(' · ').slice(0, 900), fecha: ahora });
      return { ok: true, avisos: r.avisos.length, cabs: Object.keys(r.f.k).length, piezas: Object.keys(r.f.p).length };
    }
    if (!prev) no('Tu Salón todavía no está registrado en el servidor.');
    const f = prev; if (!f.marchas) f.marchas = {};
    if (q === 'defensa') { /* v14.68: cambió quién defiende: se guarda al momento, sin esperar al envío del Salón entero. Solo vale con caballeros y héroes que el servidor ya conoce */
      const df = datos.def || {}, hN = f.h || {}, cd = df.cd ? String(df.cd) : null, hd = df.hd ? String(df.hd) : null;
      if ((cd && !(f.k || {})[cd]) || (hd && !hN[hd])) return { ok: true, falta: true };
      f.def = { hd: hd, hx: (Array.isArray(df.hx) ? df.hx : []).map(String).filter(function (x) { return hN[x] && x !== hd; }).slice(0, 2), cd: cd }; t.update(ref, { def: f.def }); return { ok: true };
    }
    if (q === 'marcha') {
      if (!ataque || ataque.atacante !== uid || ataque.resuelto || ataque.cancelado || !(+ataque.llega > ahora)) no('Esa marcha no es tuya o ya llegó.');
      if (f.marchas[idA]) return { ok: true };
      const fuera = fueraEnMarcha(f, ahora), l = String(datos.l || ''), x = (Array.isArray(datos.x) ? datos.x : []).map(String).filter(function (y, i, a) { return y && y !== l && a.indexOf(y) === i; }).slice(0, 2);
      [l].concat(x).forEach(function (y) { if (!f.k[y]) no('Ese caballero no está en tu Salón.'); if (fuera[y]) no('Ese caballero ya está en otra marcha.'); });
      f.marchas[idA] = { l: l, x: x, llega: +ataque.llega, vuelve: +ataque.llega + MARCHA_VUELTA }; t.set(ref, f); return { ok: true };
    }
    if (q === 'liberar') { if (ataque && ataque.atacante === uid && !ataque.cancelado && !ataque.resuelto) no('Esa marcha sigue en camino.'); delete f.marchas[idA]; t.set(ref, f); return { ok: true }; }
    throw new Fallo('invalid-argument', 'Acción desconocida.');
  });
}

/* ===== PARA EL JUEZ (combate/resolver.js), dentro de su transacción ===== */
/* v14.68: si la marcha llegó antes de que el teléfono avisara, los caballeros salen del propio ataque: tienen que ser suyos y no ir de camino en otra */
function delAtaque(f, a, ahora) {
  const q = a.marcha; if (!q || typeof q.l !== 'string' || !(f.k || {})[q.l]) return null;
  const fuera = fueraAlDefender(f, Math.min(+a.fecha || ahora, ahora)), x = (Array.isArray(q.x) ? q.x : []).map(String).filter(function (y, i, l) { return y && y !== q.l && l.indexOf(y) === i; }).slice(0, 2);
  if ([q.l].concat(x).some(function (y) { return !f.k[y] || fuera[y]; })) return null;
  return { l: q.l, x: x, llega: +a.llega, vuelve: +a.llega + MARCHA_VUELTA };
}
async function leerParaBatalla(t, db, a, ahora) {
  const [dA, dD, dc] = await Promise.all([t.get(db.collection(COL).doc(String(a.atacante))), t.get(db.collection(COL).doc(String(a.defensor))), t.get(db.collection('config').doc('heroes2'))]);
  const fA = dA.exists ? dA.data() : null, fD = dD.exists ? dD.data() : null, obligatorio = !!(dc.exists && dc.data().cabObligatorio);
  let mhA, fuenteA = 'telefono', hd, fuenteD = 'telefono';
  if (fA) { const K = C.crear(estadoDe(fA)), m = (fA.marchas || {})[a.id];
    if (m) { mhA = bonosMarcha(K, m.l, m.x); fuenteA = 'servidor'; }
    else if (delAtaque(fA, a, ahora)) { const q = delAtaque(fA, a, ahora); mhA = bonosMarcha(K, q.l, q.x); fuenteA = 'servidor'; fA.marchas = fA.marchas || {}; fA.marchas[a.id] = q; fA._nueva = a.id; }
    else if (a.mhA) { const tope = mejorPosible(K, fA) || { a: 0, v: 0, fa: 0, fv: 0, c: 0, as: 0, mu: 0, he: 0 }; mhA = {}; Object.keys(tope).forEach(function (k) { mhA[k] = Math.min(+a.mhA[k] || 0, tope[k]); }); fuenteA = 'tope-servidor'; }
    else { mhA = null; fuenteA = 'sin-caballero'; } }
  else if (obligatorio) { mhA = null; fuenteA = 'sin-registro'; }
  if (fD) { hd = bonosDefensa(C.crear(estadoDe(fD)), fD, ahora); fuenteD = 'servidor'; }
  else if (obligatorio) { hd = null; fuenteD = 'sin-registro'; }
  return { fA: fA, fD: fD, mhA: mhA, fuenteA: fuenteA, hd: hd, fuenteD: fuenteD };
}
/* v15.01 (dueño: «ver la armadura, los % y los héroes en el informe»): foto de lo que llevaba el caballero de cada bando EN ESTA batalla. Solo para enseñarla: no cambia ningún número.
   b = lo que aporta el caballero · eq = la parte que pone su armadura · p = sus piezas puestas · x = los que le acompañan */
function fotoInforme(cb, a, ahora) {
  function una(f, id, x, modo) {
    const k = id && f && (f.k || {})[id]; if (!k) return null; const e = estadoDe(f), m = C.crear(e).multiplicadoresHeroe(id, modo), sin = C.crear(Object.assign({}, e, { eqItems: [] })).multiplicadoresHeroe(id, modo);
    return { nom: String(k.nom || '').slice(0, 30), nv: ent(k.nv + 2 * k.est, 0, 100000), b: { a: r1(m.atk), v: r1(m.vida), fa: r1(m.foeAtk), fv: r1(m.foeVida) }, eq: { a: r1(m.atk - sin.atk), v: r1(m.vida - sin.vida) },
      p: Object.keys(f.p || {}).filter(function (i) { return f.p[i].h === id; }).slice(0, 6).map(function (i) { const p = f.p[i]; return { t: p.t, r: p.r, s: p.s || null, n: ent(p.n, 1, PIEZA_NV_MAX) }; }),
      x: (x || []).filter(function (y) { return f.k[y]; }).slice(0, 2).map(function (y) { return { nom: String(f.k[y].nom || '').slice(0, 30), nv: ent(f.k[y].nv + 2 * f.k[y].est, 0, 100000) }; }) };
  }
  if (!cb) return null; const m = cb.fA && (cb.fA.marchas || {})[a.id], cd = cb.fD && (cb.fD.def || {}).cd;
  return { A: m ? una(cb.fA, m.l, m.x) : null, D: cd && !fueraAlDefender(cb.fD, ahora)[cd] ? una(cb.fD, cd, [], 'def') : null };
}
/* después de la batalla: la marcha se queda apuntada hasta que vuelven (no pueden salir en otra), pero ya pueden defender */
function despuesDeBatalla(t, db, cb, a, ahora) { if (cb && cb.fA && cb.fA._nueva === a.id) { t.update(db.collection(COL).doc(String(a.atacante)), { ['marchas.' + a.id]: Object.assign({ peleo: ahora }, cb.fA.marchas[a.id]) }); return; } /* v14.68 */
  if (cb && cb.fA && (cb.fA.marchas || {})[a.id]) t.update(db.collection(COL).doc(String(a.atacante)), { ['marchas.' + a.id + '.peleo']: ahora }); }

module.exports = { accion: accion, leerParaBatalla: leerParaBatalla, despuesDeBatalla: despuesDeBatalla, fotoInforme: fotoInforme, fusionar: fusionar, estadoDe: estadoDe, bonosMarcha: bonosMarcha, bonosDefensa: bonosDefensa, Fallo: Fallo, COL: COL };
