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
    try { const r = await S.accion('dueno', 'maikelr@jugador.tinykingdom.app', o, Date.now());
      const s = r.servidor || {}; console.log('✅ ' + o.accion + ' ' + (o.id || '') + ' ' + (o.nombre || '') + ' → ' + (r.nuevos ? 'nuevos: ' + r.nuevos.join(', ') + ' · ajustes copiados: ' + (r.ajustesCopiados || []).join(', ') : '') + (s.autorizadosNombres ? 'autorizados: ' + s.autorizadosNombres.join(', ') : ''));
    } catch (e) { console.log('❌ ' + o.accion + ' ' + (o.nombre || '') + ' → ' + e.message); }
    S.limpiarCache();
  }
  const v = await S.accion('dueno', 'maikelr@jugador.tinykingdom.app', { accion: 'ver' }, Date.now());
  v.lista.forEach(function (s) { console.log('· ' + s.id + ' «' + s.nombre + '» ' + s.estado + ' · autorizados: ' + (s.autorizadosNombres || []).join(', ')); });
  console.log('Socios del equipo (entran siempre): ' + v.socios);
})().catch(function (e) { console.error(e); process.exit(1); });
