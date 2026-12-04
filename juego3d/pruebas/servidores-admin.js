/* Brother Kingdom · órdenes del panel de servidores desde GitHub Actions (cuando el dueño lo pide en el chat).
 * Lee pruebas/servidores-orden.json: [{ "accion": "preparar" }, { "accion": "autorizar", "id": "s0", "nombre": "CentinelaReal" }, …]
 * y las hace con la misma función que el panel del dueño (servidores/servidores.js), como el dueño. */
'use strict';
const path = require('path'), fs = require('fs');
const FN = path.join(__dirname, '..', 'nube', 'functions');
const admin = require(require.resolve('firebase-admin', { paths: [FN] }));
admin.initializeApp();
const S = require(path.join(FN, 'servidores', 'servidores.js'));
(async function () {
  const ordenes = JSON.parse(fs.readFileSync(path.join(__dirname, 'servidores-orden.json'), 'utf8'));
  for (const o of ordenes) {
    if (o.buscar) { /* busca la cuenta por parte de su nombre (nombre visible o usuario) y la autoriza por su uid */
      const r = await admin.auth().listUsers(1000), f = String(o.buscar).toLowerCase();
      const hall = r.users.filter(function (u) { return (u.displayName || '').toLowerCase().indexOf(f) >= 0 || (u.email || '').split('@')[0].toLowerCase().indexOf(f) >= 0; });
      console.log('Cuentas que contienen «' + o.buscar + '»: ' + hall.length + (hall.length ? ' → ' + hall.map(function (u) { return (u.displayName || '(sin nombre)') + ' [usuario: ' + (u.email || '').split('@')[0] + ']'; }).join(', ') : ''));
      if (hall.length !== 1) continue;
      o.uid = hall[0].uid; o.nombre = hall[0].displayName || (hall[0].email || '').split('@')[0];
    }
    try { const r = await S.accion('dueno', 'maikelr@jugador.tinykingdom.app', o, Date.now());
      const s = r.servidor || {}; if (s.descripcion) console.log('   nombre: ' + s.nombre + ' · descripción: ' + s.descripcion.replace(/\n/g, ' ⏎ ')); console.log('✅ ' + o.accion + ' ' + (o.id || '') + ' ' + (o.nombre || '') + ' → ' + (r.nuevos ? 'nuevos: ' + r.nuevos.join(', ') + ' · ajustes copiados: ' + (r.ajustesCopiados || []).join(', ') : '') + (s.autorizadosNombres ? 'autorizados: ' + s.autorizadosNombres.join(', ') : ''));
    } catch (e) { console.log('❌ ' + o.accion + ' ' + (o.nombre || '') + ' → ' + e.message); }
    S.limpiarCache();
  }
  const v = await S.accion('dueno', 'maikelr@jugador.tinykingdom.app', { accion: 'ver' }, Date.now());
  v.lista.forEach(function (s) { console.log('· ' + s.id + ' «' + s.nombre + '» ' + s.estado + ' · autorizados: ' + (s.autorizadosNombres || []).join(', ')); });
  console.log('Socios del equipo (entran siempre): ' + v.socios);
})().catch(function (e) { console.error(e); process.exit(1); });
