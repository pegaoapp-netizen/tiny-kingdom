/* Tiny Kingdom · PAGOS (v7.92)
 * Un solo punto para cobrar en las 3 plataformas:
 *   - android → Google Play Billing  (RevenueCat: @revenuecat/purchases-capacitor)
 *   - ios     → App Store In-App Purchase (RevenueCat)
 *   - web     → Stripe Checkout (Payment Links), solo en el navegador
 * Apple y Google obligan a cobrar los bienes digitales dentro de la app con su propia pasarela:
 * por eso Stripe NUNCA se usa dentro de la app nativa.
 *
 * El juego llama a Pagos.comprarProducto('tk_gemas_300'). Nada se entrega en el teléfono:
 * la Cloud Function «verificarCompraNativa» (o el webhook de Stripe) comprueba el pago de verdad y
 * crea un documento en compras/{id}; el juego lo lee, lo entrega una sola vez y lo marca como cobrado.
 *
 * Mientras CONFIG.activo sea false no se cobra nada (la tienda muestra «todavía no»).
 */
(function () {
  var CONFIG = {
    activo: true,                  // v7.93: encendido. En la web sigue sin cobrar (no hay Stripe) y en la app solo cobra si trae el plugin de RevenueCat
    revenuecat: { ios: 'appl_AWLLzjPILKKgYoIXihhNYDkcAhN', android: 'goog_RUufRyoDvKHpvsKjhBpnjaNVqUN' },   // claves PÚBLICAS de RevenueCat (appl_… y goog_…)
    funcion: 'verificarCompraNativa',        // Cloud Function (callable) que valida el recibo
    region: 'us-central1',
    // web: un Payment Link de Stripe por producto (https://buy.stripe.com/…); el juego le añade ?client_reference_id=<uid>
    stripe: {},
    /* v11.96: Stripe en la web por la función pagoWebV2 (sin Payment Links). Se enciende sola cuando el dueño pone la clave en la nube. */
    funcionWeb: 'pagoWebV2', webListo: false
  };
  // mismos IDs en Google Play Console, App Store Connect, RevenueCat y Stripe
  var CATALOGO = {
    tk_gemas_100:        { usd: '4.99', gemas: 100 },   /* v9.47: precios y gemas nuevos del dueño */
    tk_gemas_300:        { usd: '9.99', gemas: 300 },
    tk_gemas_700:        { usd: '19.99', gemas: 700 },
    tk_gemas_2100:       { usd: '49.99', gemas: 2100 },
    tk_gemas_6300:       { usd: '69.99', gemas: 6300 },
    tk_gemas_12600:      { usd: '99.99', gemas: 12600 },
    tk_pack_constructor: { usd: '2.99',  gemas: 60,  objetos: { acel_1h: 3, madera_500k: 1, piedra_500k: 1 } },
    tk_pack_guerrero:    { usd: '9.99',  gemas: 300, objetos: { reclutas: 3, cofre_plata: 2, escudo_8h: 1 } },
    tk_pack_pirata:      { usd: '19.99', gemas: 700, objetos: { cofre_oro: 2, libro_gra: 2, acel_8h: 2, portal_elegir: 1 } }
  };
  function cap() { return window.Capacitor; }
  function detectarPlataformaPago() {
    var c = cap();
    if (c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()) {
      var p = typeof c.getPlatform === 'function' ? c.getPlatform() : '';
      return p === 'android' ? 'android' : p === 'ios' ? 'ios' : 'web';
    }
    return 'web';
  }
  function plugin() { var c = cap(); return c && c.Plugins && c.Plugins.Purchases; }
  var listo = null, idRC = null;
  // RevenueCat SIEMPRE con el uid de Firebase: el servidor busca la compra por ese id
  function uidActual() { var u = window.firebase && firebase.auth && firebase.auth().currentUser; return u ? u.uid : null; }
  function iniciar(uid) {
    var pl = detectarPlataformaPago();
    if (pl === 'web') return Promise.resolve(pl);
    var P = plugin(), clave = CONFIG.revenuecat[pl];
    uid = uid || uidActual();
    if (!P || !clave) return Promise.reject(new Error('Falta el plugin de RevenueCat o su clave (' + pl + ')'));
    if (!uid) return Promise.reject(new Error('Sin sesión'));
    if (!listo) { idRC = uid; listo = P.configure({ apiKey: clave, appUserID: uid }).then(function () { return pl; }); }
    else if (idRC !== uid) { var antes = listo; idRC = uid; listo = antes.then(function () { return P.logIn({ appUserID: uid }); }).then(function () { return pl; }); }
    return listo;
  }
  // compras cobradas por la tienda cuya verificación falló (sin red, etc.): se reintentan hasta entregarse
  var CLAVE_PEND = 'tk_pagos_pendientes';
  function leerPend() { try { return JSON.parse(localStorage.getItem(CLAVE_PEND) || '[]') || []; } catch (e) { return []; } }
  function guardarPend(l) { try { localStorage.setItem(CLAVE_PEND, JSON.stringify(l)); } catch (e) {} }
  var recuperado = false;
  function reintentar() {
    /* v12.05: una vez por sesión, el servidor busca en Stripe pagos de esta cuenta que no se entregaron */
    if (!recuperado && CONFIG.webListo && uidActual() && detectarPlataformaPago() === 'web') { recuperado = true;
      return llamarFuncion({ accion: 'recuperar' }, CONFIG.funcionWeb).then(function (r) { return (r && r.nuevas) || 0; }, function () { recuperado = false; return 0; })
        .then(function (n0) { return reintentar().then(function (n) { return n0 + n; }); }); }
    var l = leerPend(); if (!l.length || !uidActual()) return Promise.resolve(0);
    return l.reduce(function (pr, d) {
      if (d.web) { /* v11.96: pago de Stripe en la web: se pregunta si ya está pagado */
        if (Date.now() - (d.t || 0) > 3 * 86400000) { guardarPend(leerPend().filter(function (x) { return x.k !== d.k; })); return pr; }
        return pr.then(function (n) { return llamarFuncion({ accion: 'verificar', sid: d.sid }, CONFIG.funcionWeb).then(function (r) {
          if (r && (r.estado === 'pagado' || r.estado === 'caducado')) guardarPend(leerPend().filter(function (x) { return x.k !== d.k; }));
          return r && r.estado === 'pagado' ? n + 1 : n; }, function (e) { if (/no es de esta cuenta|no válida/i.test(String(e && e.message))) guardarPend(leerPend().filter(function (x) { return x.k !== d.k; })); return n; }); });
      }
      return pr.then(function (n) { return llamarFuncion(d).then(function () { guardarPend(leerPend().filter(function (x) { return x.k !== d.k; })); return n + 1; }, function () { return n; }); });
    }, Promise.resolve(0));
  }
  function activo() {
    if (!CONFIG.activo) return false;
    var pl = detectarPlataformaPago();
    return pl === 'web' ? (CONFIG.webListo || Object.keys(CONFIG.stripe).length > 0) : !!(plugin() && CONFIG.revenuecat[pl]);
  }
  // precio que se muestra: en la app, el de la tienda (en la moneda del jugador); en la web, el del catálogo
  function precios() {
    var pl = detectarPlataformaPago(), P = plugin();
    if (pl === 'web' || !P || !CONFIG.activo) return Promise.resolve({});
    return iniciar().then(function () { return P.getProducts({ productIdentifiers: Object.keys(CATALOGO), type: 'INAPP' }); })
      .then(function (r) { var o = {}; ((r && r.products) || []).forEach(function (x) { o[x.identifier] = x.priceString; }); return o; })
      .catch(function () { return {}; });
  }
  // devuelve una promesa: { ok: true, plataforma } cuando la tienda cobró (la entrega llega por compras/{id})
  function comprarProducto(id, uid) {
    var prod = CATALOGO[id]; if (!prod) return Promise.reject(new Error('Producto desconocido: ' + id));
    if (!CONFIG.activo) return Promise.reject(new Error('inactivo'));
    var pl = detectarPlataformaPago();
    if (pl === 'web' && CONFIG.webListo) {
      /* v11.96: el servidor crea la página de pago de Stripe (con su precio); se apunta ANTES de ir, para comprobarla al volver */
      return llamarFuncion({ accion: 'crear', producto: id, origen: location.origin }, CONFIG.funcionWeb).then(function (r) {
        if (!r || !r.url || !r.sid) throw new Error('Stripe no devolvió la página de pago');
        var l = leerPend(); l.push({ k: 'st:' + r.sid, web: 1, sid: r.sid, t: Date.now() }); guardarPend(l);
        location.href = r.url;
        return { ok: true, plataforma: pl, redirige: true };
      });
    }
    if (pl === 'web') {
      var url = CONFIG.stripe[id]; if (!url) return Promise.reject(new Error('Sin enlace de Stripe para ' + id));
      location.href = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'client_reference_id=' + encodeURIComponent(uid || '');
      return Promise.resolve({ ok: true, plataforma: pl, redirige: true });
    }
    var P = plugin();
    return iniciar(uid).then(function () { return P.getProducts({ productIdentifiers: [id], type: 'INAPP' }); })
      .then(function (r) { var sp = r && r.products && r.products[0]; if (!sp) throw new Error('La tienda no tiene ' + id); return P.purchaseStoreProduct({ product: sp }); })
      .then(function (res) {
        var tx = (res && res.transaction) || {};
        // el servidor valida con RevenueCat y crea compras/{id}; el teléfono no entrega nada por su cuenta
        var datos = { producto: id, plataforma: pl, transaccion: tx.transactionIdentifier || tx.transactionId || '' };
        datos.k = id + ':' + (datos.transaccion || Date.now());
        var l = leerPend(); l.push(datos); guardarPend(l);   // se guarda ANTES de verificar: nunca se pierde una compra cobrada
        return llamarFuncion(datos).then(function () { guardarPend(leerPend().filter(function (x) { return x.k !== datos.k; })); return { ok: true, plataforma: pl }; },
          function () { return { ok: true, plataforma: pl, pendiente: true }; });
      });
  }
  // llamada a una Cloud Function «callable» sin el SDK de Functions (protocolo HTTPS: { data } + token del jugador)
  function llamarFuncion(datos, nombreF) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sin sesión'));
    var proyecto = (window.FIREBASE_CONFIG && FIREBASE_CONFIG.projectId) || (firebase.app().options || {}).projectId;
    return u.getIdToken().then(function (tok) {
      return fetch('https://' + CONFIG.region + '-' + proyecto + '.cloudfunctions.net/' + (nombreF || CONFIG.funcion), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: datos }) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.result; }); });
  }
  /* v11.96: en la web, ¿ya está Stripe? (la función dice si el dueño puso la clave). Al volver de pagar (?pago=ok&sid=…) se apunta esa sesión y se limpia la dirección. */
  function revisarWeb() {
    if (detectarPlataformaPago() !== 'web') return;
    try { var q = /[?&]sid=(cs[_](?:live|test)_[A-Za-z0-9]+)/.exec(location.search); if (q) { var l = leerPend(); if (!l.some(function (x) { return x.sid === q[1]; })) { l.push({ k: 'st:' + q[1], web: 1, sid: q[1], t: Date.now() }); guardarPend(l); } }
      if (/[?&]pago=/.test(location.search) && history.replaceState) { window.__tkPagoVuelta = /[?&]pago=ok/.test(location.search) ? 'ok' : 'cancelado'; history.replaceState(null, '', location.pathname); } } catch (e) {}
    var proyecto = (window.FIREBASE_CONFIG && FIREBASE_CONFIG.projectId) || (window.firebase && firebase.apps && firebase.apps.length ? (firebase.app().options || {}).projectId : '');
    if (!proyecto) { setTimeout(revisarWeb, 3000); return; }
    fetch('https://' + CONFIG.region + '-' + proyecto + '.cloudfunctions.net/' + CONFIG.funcionWeb, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { accion: 'estado' } }) })
      .then(function (r) { return r.json(); }).then(function (j) { CONFIG.webListo = !!(j && j.result && j.result.listo); CONFIG.webPrueba = !!(j && j.result && j.result.prueba); }).catch(function () {});
  }
  setTimeout(revisarWeb, 1500);
  window.Pagos = { CONFIG: CONFIG, CATALOGO: CATALOGO, detectarPlataformaPago: detectarPlataformaPago, activo: activo, iniciar: iniciar, precios: precios, comprarProducto: comprarProducto, reintentar: reintentar };
})();
