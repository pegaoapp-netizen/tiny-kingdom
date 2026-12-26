// Brother Kingdom · v15.21: MAPA POR ZONAS (js/tk-mapa-zonas.js) con 1000 jugadores en una nube de mentira. Uso: node juego3d/pruebas/mapa-zonas-pruebas.js
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert'), lee = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
let sem = 11; const az = () => (sem = sem * 16807 % 2147483647) / 2147483647, n = (a, b) => a + Math.floor(az() * (b - a));
let mal = 0; async function prueba(t, f) { try { const r = await f(); console.log('✓ ' + t + (r ? ' · ' + r : '')); } catch (e) { mal++; console.log('✗ ' + t + ' → ' + (e && e.stack || e)); } }
function mundo(op) { op = op || {};
  const D = { aldeas: {}, casillas: {} }, st = { lect: 0, pet: 0 }, ID = { id: 1 }, T = Date.now();
  for (let i = 0; i < 1000; i++) D.aldeas['u' + i] = { nombre: 'J' + i, nivel: 5, x: n(270, 530), y: n(270, 530), mapa: 800, alianza: 'A' + i % 9, actualizado: T - 1000, poder: i };
  for (let i = 0; i < 3000; i++) D.casillas['m800_' + n(270, 530) + '_' + n(270, 530)] = { dueno: 'u' + i % 1000, alianza: 'A' + i % 9, mapa: 800 };
  function q(col, fs, lim) { return { where: (f, o, v) => { assert.ok(o !== 'in' || (v.length > 0 && v.length <= 30), 'Firestore: «in» admite 30'); return q(col, fs.concat([[f, o, v]]), lim); }, limit: k => q(col, fs, k),
    get: async () => { st.pet++; if (op.falla) throw Object.assign(new Error('red'), { code: 'unavailable' }); if (op.sinIndice && fs.some(f => f[1] === 'in') && fs.some(f => f[0] === 'y')) throw Object.assign(new Error('indice'), { code: 'failed-precondition' });
      let l = Object.keys(D[col]).filter(id => fs.every(([f, o, v]) => { const x = f === ID ? id : D[col][id][f]; return o === '==' ? x === v : o === 'in' ? v.includes(x) : o === '>=' ? x >= v : o === '<=' ? x <= v : x < v; })); if (lim) l = l.slice(0, lim); st.lect += Math.max(1, l.length);
      return { docs: l.map(id => ({ id, data: () => JSON.parse(JSON.stringify(D[col][id])) })) }; } }; }
  let aldeas = [], extra = {}, terrenos = {}, pinta = 0; const reloj = { mas: 0 }; class F extends Date { static now() { return Date.now() + reloj.mas; } }
  const firestore = () => ({ collection: c => q(c, []) }); firestore.FieldPath = { documentId: () => ID };
  const ctx = { console, Promise, Math, Object, Array, String, Number, Error, JSON, isFinite, Date: F, firebase: { firestore }, Cuentas: { usuario: () => ({ uid: 'u0' }), aldeas: async () => [] }, TK_SRV: { activo: () => !op.apagado },
    __tkMapaZ: { enMundo: () => true, aldeas: () => aldeas, extra: () => extra, terrenos: () => terrenos, fresca: (a, b) => Object.assign(a, b), pintar: () => { pinta++; } } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(lee('tk-mapa800.js') + lee('tk-mapa-zonas.js'), ctx);
  return { Z: ctx.TkZonas, D, st, reloj, aldeas: () => aldeas, terrenos: () => terrenos, pinta: () => pinta, ctx,
    faltan(x, y) { const v = new Set(aldeas.map(a => a.uid)); return Object.keys(D.aldeas).filter(u => { const a = D.aldeas[u]; return u !== 'u0' && Math.abs(a.x - x) <= 20 && Math.abs(a.y - y) <= 20 && !v.has(u); }).length; },
    faltanT(x, y) { return Object.keys(D.casillas).filter(k => { const p = k.split('_'); return Math.abs(p[1] - x) <= 20 && Math.abs(p[2] - y) <= 20 && !terrenos[p[1] + '_' + p[2]]; }).length; } }; }
(async () => {
  await prueba('se ven TODOS los reinos y terrenos de alrededor, en 40 sitios del mapa', async () => { const m = mundo(); let max = 0; for (let i = 0; i < 40; i++) { const x = n(255, 545), y = n(255, 545), a = m.st.lect; await m.Z.cargar(x, y); max = Math.max(max, m.st.lect - a); assert.strictEqual(m.faltan(x, y), 0); assert.strictEqual(m.faltanT(x, y), 0); } return 'como mucho ' + max + ' lecturas por sitio nuevo'; });
  await prueba('abrir el mapa gasta mucho menos y volver a abrirlo no gasta nada', async () => { const m = mundo(); await m.Z.cargar(400, 400); const a = m.st.lect, p = m.pinta(); assert.ok(a < 900, a); await m.Z.cargar(400, 400); assert.strictEqual(m.st.lect, a); assert.strictEqual(m.pinta(), p, 'sin cambios no se repinta'); return a + ' lecturas (antes hasta 1.800)'; });
  await prueba('sin el índice nuevo todavía: igual de completo', async () => { const m = mundo({ sinIndice: true }); await m.Z.cargar(400, 400); assert.strictEqual(m.faltan(400, 400), 0); });
  await prueba('quien se muda o borra su cuenta desaparece del sitio viejo; quien llega, sale', async () => { const m = mundo(); m.D.aldeas.u1 = Object.assign(m.D.aldeas.u1, { x: 400, y: 400 }); m.D.aldeas.u2 = Object.assign(m.D.aldeas.u2, { x: 401, y: 400 }); await m.Z.cargar(400, 400); assert.ok(m.aldeas().some(a => a.uid === 'u1')); m.D.aldeas.u1.x = 700; delete m.D.aldeas.u2; m.D.aldeas.nuevo = { nombre: 'N', x: 402, y: 402, mapa: 800, actualizado: 1 }; m.reloj.mas = 200000; await m.Z.cargar(400, 400);
    const v = m.aldeas().map(a => a.uid); assert.ok(!v.includes('u1') && !v.includes('u2') && v.includes('nuevo')); });
  await prueba('bordes del mapa (columnas 0 a 120) y reinos y terrenos guardados con el mapa viejo', async () => { const m = mundo(); [[3, 5], [12, 7], [99, 4], [100, 4], [112, 9], [799, 799]].forEach(p => { m.D.casillas['m800_' + p[0] + '_' + p[1]] = { dueno: 'x', mapa: 800 }; });
    for (const p of [[0, 0], [100, 10], [115, 0], [799, 799]]) { await m.Z.cargar(p[0], p[1]); assert.strictEqual(m.faltanT(p[0], p[1]), 0, p.join()); }
    m.D.aldeas.v = { nombre: 'V', x: 150, y: 150, mapa: 300, actualizado: 1 }; const m2 = mundo(); m2.D.aldeas.v = m.D.aldeas.v; m2.D.casillas['151_150'] = { dueno: 'v', mapa: 300 }; await m2.Z.cargar(400, 400); const v = m2.aldeas().find(a => a.uid === 'v'); assert.ok(v && v.x === 400 && v.y === 400); assert.ok(m2.terrenos()['401_400']); });
  await prueba('mis terrenos y los de mi alianza, completos', async () => { const m = mundo(), ks = Object.keys(m.D.casillas).slice(0, 45); assert.strictEqual((await m.Z.porIds(ks.map(k => k.slice(5)))).length, 45); assert.strictEqual((await m.Z.deAlianza('A3')).length, Object.keys(m.D.casillas).filter(k => m.D.casillas[k].alianza === 'A3').length); });
  await prueba('sin internet no se borra nada y al volver se carga', async () => { const op = {}, m = mundo(op); await m.Z.cargar(400, 400); const a = m.aldeas().length; op.falla = true; m.reloj.mas = 200000; await assert.rejects(m.Z.cargar(400, 400)); assert.strictEqual(m.aldeas().length, a); op.falla = false; await m.Z.cargar(300, 300); assert.strictEqual(m.faltan(300, 300), 0); });
  await prueba('interruptor apagado: no hace nada (mapa de antes)', async () => { const m = mundo({ apagado: true }); await m.Z.cargar(400, 400); assert.strictEqual(m.st.pet, 0); });
  console.log(mal ? '✗ ' + mal + ' fallo(s)' : '✓ todo bien'); process.exit(mal ? 1 : 0);
})();
