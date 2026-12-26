/* Tiny Kingdom · Cloud Functions de pagos (v7.93)
 * - verificarCompraNativa (callable): el teléfono avisa de una compra de Google Play / App Store.
 *   Se pregunta a RevenueCat (con la clave SECRETA, que solo vive aquí) si esa transacción existe y es de ese jugador.
 * - webhookStripe (HTTP): Stripe avisa de un pago de la web (checkout.session.completed), con firma verificada.
 * En los dos casos se crea compras/{transacción} (una sola vez: el id es la transacción, así no se cobra doble).
 * El juego lee sus compras pendientes, entrega gemas y objetos y marca «cobrada».
 *
 * Secretos (se configuran una vez, nunca en el código):
 *   firebase functions:secrets:set REVENUECAT_SECRET      (clave secreta sk_… de RevenueCat)
 *   firebase functions:secrets:set STRIPE_SECRET          (sk_live_… de Stripe)
 *   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET  (whsec_… del webhook)
 */
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
admin.initializeApp();

const Guardian = require('./seguridad/guardian.js');
const Invitar = require('./seguridad/invitar.js'); /* v14.15 */
const Ayuda = require('./social/ayuda.js'), Medidas = require('./social/medidas.js'), Avisos = require('./social/avisos.js'); /* v14.95 */
/* servidores independientes (dic 2026): cada llamada trae «_srv» y se usa la base de datos de ese servidor (servidores/servidores.js) */
const Servidores = require('./servidores/servidores.js');
async function dbPara(req) {
  try { return (await Servidores.resolver(req, Date.now())).db; }
  catch (e) { if (e instanceof Servidores.Fallo) throw new HttpsError(e.codigo, e.message); throw e; }
}
const REVENUECAT_SECRET = defineSecret('REVENUECAT_SECRET');
const STRIPE_SECRET = defineSecret('STRIPE_SECRET');
const STRIPE_WEBHOOK_SECRET = defineSecret('STRIPE_WEBHOOK_SECRET');

// el mismo catálogo que js/sistemas/pagos.js (lo que se entrega lo decide el servidor, nunca el teléfono)
const CATALOGO = {
  /* v9.47: precios y gemas nuevos del dueño (el número del id = gemas) */ tk_gemas_100: { gemas: 100 }, tk_gemas_300: { gemas: 300 }, tk_gemas_700: { gemas: 700 }, tk_gemas_2100: { gemas: 2100 }, tk_gemas_6300: { gemas: 6300 }, tk_gemas_12600: { gemas: 12600 },
  tk_pack_constructor: { gemas: 60, objetos: { acel_1h: 3, madera_500k: 1, piedra_500k: 1 } },
  tk_pack_guerrero: { gemas: 300, objetos: { reclutas: 3, cofre_plata: 2, escudo_8h: 1 } },
  tk_pack_pirata: { gemas: 700, objetos: { cofre_oro: 2, libro_gra: 2, acel_8h: 2, portal_elegir: 1 } }
};

async function crearCompra(id, datos, db) {
  const ref = db.collection('compras').doc(id);
  return db.runTransaction(async (t) => {
    const ya = await t.get(ref);
    if (ya.exists) return false; // ya se registró: no se entrega dos veces
    await Guardian.acreditar(t, db, datos.uid, { gemas: datos.gemas, obj: datos.objetos || {} }, 'compra ' + id, Date.now()); /* mejora-seguridad: el libro de gemas del servidor sabe que entraron */
    t.set(ref, Object.assign({ cobrada: false, fecha: Date.now() }, datos));
    return true;
  });
}

exports.verificarCompraNativa = onCall({ secrets: [REVENUECAT_SECRET], region: 'us-central1' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const uid = req.auth.uid, { producto, plataforma, transaccion } = req.data || {};
  const prod = CATALOGO[producto];
  if (!prod) throw new HttpsError('invalid-argument', 'Producto desconocido');
  const db = await dbPara(req); /* las gemas llegan al servidor donde se compró */
  // RevenueCat: compras sin suscripción del jugador (appUserID = uid de Firebase)
  const r = await fetch('https://api.revenuecat.com/v1/subscribers/' + encodeURIComponent(uid), { headers: { Authorization: 'Bearer ' + REVENUECAT_SECRET.value() } });
  if (!r.ok) throw new HttpsError('unavailable', 'RevenueCat no respondió');
  const j = await r.json();
  const lista = ((j.subscriber && j.subscriber.non_subscriptions) || {})[producto] || [];
  const tx = lista.find((x) => !transaccion || x.store_transaction_id === transaccion || x.id === transaccion) || null;
  if (!tx) throw new HttpsError('not-found', 'La tienda no confirma esa compra');
  const nueva = await crearCompra('rc_' + (tx.store_transaction_id || tx.id), { uid, producto, plataforma: plataforma || tx.store || '', gemas: prod.gemas, objetos: prod.objetos || {} }, db);
  return { ok: true, nueva };
});

exports.webhookStripe = onRequest({ secrets: [STRIPE_SECRET, STRIPE_WEBHOOK_SECRET], region: 'us-central1' }, async (req, res) => {
  const stripe = require('stripe')(STRIPE_SECRET.value());
  let ev;
  try { ev = stripe.webhooks.constructEvent(req.rawBody, req.headers['stripe-signature'], STRIPE_WEBHOOK_SECRET.value()); }
  catch (e) { res.status(400).send('firma no válida'); return; }
  if (ev.type === 'checkout.session.completed') {
    const s = ev.data.object, uid = s.client_reference_id;
    // el producto sale del Payment Link: en Stripe pon en su metadata  producto = tk_gemas_300 (etc.)
    const producto = (s.metadata && s.metadata.producto) || '';
    const prod = CATALOGO[producto];
    const srv = (s.metadata && s.metadata.srv) || 's0'; /* servidores: la web no vende (solo Google Play y Apple); si algún día vende, el Payment Link lleva metadata srv */
    if (uid && prod && s.payment_status === 'paid' && Servidores.ID_OK.test(srv)) await crearCompra('st_' + s.id, { uid, producto, plataforma: 'web', gemas: prod.gemas, objetos: prod.objetos || {} }, Servidores.dbDe(srv));
  }
  res.json({ recibido: true });
});


/* ===== v11.96 (dueño: «poner Stripe para cobrar en la página web, ya que todavía no sacamos las apps»): PAGO WEB CON STRIPE =====
 * pagoWebV2 (callable), solo en el navegador (en las apps cobran Apple y Google):
 *   accion «estado»    → { listo } si ya está puesta la clave de Stripe (si no, la tienda sigue diciendo «todavía no»).
 *   accion «crear»     → crea una sesión de Stripe Checkout con el PRECIO DEL SERVIDOR (el teléfono no lo decide), el ID del jugador
 *                        y su servidor; devuelve la dirección de la página de pago de Stripe.
 *   accion «verificar» → al volver de Stripe (o al abrir el juego otra vez) pregunta a Stripe si esa sesión está PAGADA y es de ESTE jugador;
 *                        si sí, crea compras/st_<sesión> una sola vez (la misma que usaría el webhook: nunca se entrega dos veces).
 * Clave: secreto STRIPE_SECRET (una «clave restringida» rk_live_… con permiso de escritura en Checkout Sessions). Nunca va en el código. */
const PRECIO_USD = { tk_gemas_100: 499, tk_gemas_300: 999, tk_gemas_700: 1999, tk_gemas_2100: 4999, tk_gemas_6300: 6999, tk_gemas_12600: 9999, tk_pack_constructor: 299, tk_pack_guerrero: 999, tk_pack_pirata: 1999 }; /* centavos, igual que js/sistemas/pagos.js */
const NOMBRE_WEB = { tk_gemas_100: '100 gemas', tk_gemas_300: '300 gemas', tk_gemas_700: '700 gemas', tk_gemas_2100: '2.100 gemas', tk_gemas_6300: '6.300 gemas', tk_gemas_12600: '12.600 gemas', tk_pack_constructor: 'Pack Constructor', tk_pack_guerrero: 'Pack Guerrero', tk_pack_pirata: 'Pack Pirata' };
const ORIGENES = ['https://brotherkingdom.com', 'https://www.brotherkingdom.com', 'https://tinykingdom-pegao.web.app', 'https://tinykingdom-pegao.firebaseapp.com'];
function claveStripe() { const k = String(STRIPE_SECRET.value() || '').trim(); return /^(sk|rk)_(live|test)_/.test(k) ? k : ''; }
async function stripeApi(metodo, ruta, campos) {
  const r = await fetch('https://api.stripe.com/v1/' + ruta, { method: metodo, headers: Object.assign({ Authorization: 'Bearer ' + claveStripe() }, campos ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), body: campos ? new URLSearchParams(campos).toString() : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error('Stripe ' + ruta + ' ' + r.status + ': ' + JSON.stringify(j.error || j).slice(0, 300)); throw new HttpsError('unavailable', 'Stripe no respondió'); }
  return j;
}
exports.pagoWebV2 = onCall({ secrets: [STRIPE_SECRET], region: 'us-central1' }, async (req) => {
  const d = req.data || {}, accion = String(d.accion || '');
  if (accion === 'estado') return { listo: !!claveStripe(), prueba: /_test_/.test(claveStripe()) };
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  if (!claveStripe()) throw new HttpsError('failed-precondition', 'Stripe todavía no está configurado');
  const uid = req.auth.uid;
  if (accion === 'crear') {
    const producto = String(d.producto || ''), prod = CATALOGO[producto], cent = PRECIO_USD[producto];
    if (!prod || !cent) throw new HttpsError('invalid-argument', 'Producto desconocido');
    const srv = (await Servidores.resolver(req, Date.now())).id; /* las gemas van al servidor donde está jugando */
    const origen = ORIGENES.indexOf(String(d.origen || '')) >= 0 ? String(d.origen) : ORIGENES[0];
    const s = await stripeApi('POST', 'checkout/sessions', {
      mode: 'payment', client_reference_id: uid,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cent),
      'line_items[0][price_data][product_data][name]': 'Brother Kingdom · ' + (NOMBRE_WEB[producto] || producto),
      'line_items[0][price_data][product_data][tax_code]': 'txcd_10201003', /* v11.96: Stripe (Managed Payments) exige el código de impuestos: videojuego en línea, sin suscripción, derechos limitados */
      'metadata[producto]': producto, 'metadata[srv]': srv, 'metadata[uid]': uid,
      'payment_intent_data[metadata][producto]': producto, 'payment_intent_data[metadata][uid]': uid,
      success_url: origen + '/?jugar=1&pago=ok&sid={CHECKOUT_SESSION_ID}', cancel_url: origen + '/?jugar=1&pago=cancelado' /* v12.06: volver directo al juego, no a la página web */
    });
    return { url: s.url, sid: s.id };
  }
  if (accion === 'recuperar') {
    /* v12.05 (dueño: «me cobraron los $5,65 y no me dieron las 100 gemas»): el servidor busca en Stripe los pagos de esta cuenta
       de los últimos 7 días y entrega los que falten (mismo id que verificar: nunca dos veces). No depende de que el teléfono
       haya guardado el aviso al volver de pagar (Safari puede cerrar la página justo ahí). */
    const desde = Math.floor(Date.now() / 1000) - 7 * 86400;
    const l = await stripeApi('GET', 'checkout/sessions?limit=100&created[gte]=' + desde);
    let n = 0;
    const todas = (l && l.data) || [];
    console.log('Stripe recuperar', uid.slice(0, 8), 'sesiones', todas.length, JSON.stringify(todas.slice(0, 8).map((x) => [String(x.id).slice(0, 14), String(x.client_reference_id || '').slice(0, 8), x.payment_status, x.metadata && x.metadata.producto, x.metadata && x.metadata.srv, x.amount_subtotal, x.amount_total, x.status])));
    for (const s of todas) {
      if (s.client_reference_id !== uid || s.payment_status !== 'paid') continue;
      const producto = (s.metadata && s.metadata.producto) || '', prod = CATALOGO[producto], srv = (s.metadata && s.metadata.srv) || 's0';
      if (!prod || !Servidores.ID_OK.test(srv)) continue;
      if (PRECIO_USD[producto] && (s.amount_subtotal || s.amount_total) < PRECIO_USD[producto]) continue;
      if (await crearCompra('st_' + s.id, { uid, producto, plataforma: 'web', gemas: prod.gemas, objetos: prod.objetos || {} }, Servidores.dbDe(srv))) { n++; console.log('Stripe recuperado', s.id.slice(0, 16), producto, srv); }
    }
    return { nuevas: n };
  }
  if (accion === 'verificar') {
    const sid = String(d.sid || ''); if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(sid)) throw new HttpsError('invalid-argument', 'Sesión no válida');
    const s = await stripeApi('GET', 'checkout/sessions/' + encodeURIComponent(sid));
    if (s.client_reference_id !== uid) throw new HttpsError('permission-denied', 'Ese pago no es de esta cuenta');
    if (s.status === 'expired') return { estado: 'caducado' };
    if (s.payment_status !== 'paid') return { estado: 'sin-pagar' };
    const producto = (s.metadata && s.metadata.producto) || '', prod = CATALOGO[producto], srv = (s.metadata && s.metadata.srv) || 's0';
    if (!prod || !Servidores.ID_OK.test(srv)) throw new HttpsError('invalid-argument', 'Producto desconocido');
    if (PRECIO_USD[producto] && (s.amount_subtotal || s.amount_total) < PRECIO_USD[producto]) throw new HttpsError('failed-precondition', 'El importe no cuadra');
    console.log('Stripe verificar', s.id.slice(0, 16), s.status, s.payment_status, producto, srv);
    const nueva = await crearCompra('st_' + s.id, { uid, producto, plataforma: 'web', gemas: prod.gemas, objetos: prod.objetos || {} }, Servidores.dbDe(srv));
    return { estado: 'pagado', nueva };
  }
  throw new HttpsError('invalid-argument', 'Acción desconocida');
});

/* ===== v10.25 (combate, fase 1): EL SERVIDOR ES EL JUEZ DE LAS BATALLAS =====
 * resolverAtaque (callable): el atacante o el defensor avisan «ya llegó»; el servidor lo resuelve una sola vez.
 * resolverAtaquesPendientes (cada minuto): resuelve los ataques que llegaron y nadie avisó (los dos con el juego cerrado).
 * Las reglas de la nube ya no dejan que un teléfono escriba el resultado. */
const { onSchedule } = require('firebase-functions/v2/scheduler');
const Juez = require('./combate/resolver.js');

exports.resolverAtaque = onCall({ region: 'us-central1' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const id = String((req.data || {}).id || '');
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) throw new HttpsError('invalid-argument', 'Ataque no válido');
  const r = await Juez.resolverEnTransaccion(await dbPara(req), id, Date.now(), req.auth.uid);
  if (r.estado === 'no-existe') throw new HttpsError('not-found', 'Ese ataque no existe');
  if (r.estado === 'no-es-tuyo') throw new HttpsError('permission-denied', 'Ese ataque no es tuyo');
  return { estado: r.estado, llega: r.llega || null };
});

exports.resolverAtaquesPendientes = onSchedule({ schedule: 'every 1 minutes', region: 'us-central1', timeoutSeconds: 300 }, async () => {
  /* rama combate-v2: en orden de llegada, por ciudad y en paralelo (ver Juez.resolverPendientes). Necesita el índice de firestore.indexes.json. */
  /* servidores: una pasada por cada servidor, en paralelo y sin que el fallo de uno pare a los demás */
  const lista = await Servidores.todos(Date.now());
  await Promise.all(lista.map(async function (s) {
    const t0 = Date.now();
    try {
      const r = await Juez.resolverPendientes(s.db, Date.now(), { log: function (id, e) { console.error('[' + s.id + '] No se pudo resolver', id, e && e.message); } });
      if (r.leidos) console.log('[' + s.id + '] ataques resueltos', JSON.stringify(r));
      await Servidores.anotarJuez(s.id, r, Date.now() - t0, Date.now());
    } catch (e) { console.error('[' + s.id + '] juez', e && e.message); await Servidores.anotarJuez(s.id, { fallos: -1 }, Date.now() - t0, Date.now()); }
  }));
});

/* v10.40: Soporte y traductor con IA desde el servidor (ia.js) */
exports.soporteIA = require('./ia').soporteIA;
exports.vigilanciaIA = require('./ia').vigilanciaIA; /* v11.90: resumen de trampas con IA cada hora */
exports.ideasChatIA = require('./ia').ideasChatIA; /* v13.70: ideas del chat Global con IA cada 6 horas */

/* heroes-v2 (rama mejora-heroes-v2): HÉROES ESTRATEGAS. Una sola función con «accion»: estado, marchar, liberar, defender, gobernar,
 * explorar, cobrar, confirmar, formacion y dueno. La ficha heroes2/{uid} solo la escribe el servidor (ver heroes/servidor.js).
 * Mientras config/heroes2.activo sea false, solo la usan el dueño y los socios (probadores); los demás reciben { apagado: true }. */
const Heroes2 = require('./heroes/servidor.js');
exports.heroesV2 = onCall({ region: 'us-central1' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const db = await dbPara(req);
  try { return await Heroes2.accion(db, req.auth.uid, (req.auth.token || {}).email || '', req.data || {}, Date.now()); }
  catch (e) { if (e instanceof Heroes2.Fallo) throw new HttpsError(e.codigo, e.message); console.error('heroesV2', e); throw new HttpsError('internal', 'No se pudo hacer: inténtalo otra vez.'); }
});

/* v11.06: CABALLEROS EN EL SERVIDOR (caballeros/servidor.js). «sync»: el teléfono manda su Salón y el servidor guarda solo lo posible.
 * «marcha» / «liberar»: qué caballeros van en cada marcha (el juez calcula sus bonos con el registro, no con lo que diga el teléfono). */
const Caballeros2 = require('./caballeros/servidor.js');
exports.caballerosV2 = onCall({ region: 'us-central1' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const db = await dbPara(req);
  try { return await Caballeros2.accion(db, req.auth.uid, req.data || {}, Date.now()); }
  catch (e) { if (e instanceof Caballeros2.Fallo) throw new HttpsError(e.codigo, e.message); console.error('caballerosV2', e); throw new HttpsError('internal', 'No se pudo hacer: inténtalo otra vez.'); }
});

/* mejora-seguridad: GUARDIÁN DE LA PARTIDA (seguridad/guardian.js). El teléfono guarda su partida a través de aquí:
 * hora del servidor, gemas con libro de cuentas, sin marcas de dueño trucadas, sin peticiones repetidas, e incidencias para el dueño.
 * App Check se comprueba si viene (no se exige todavía: los jugadores sin él no se quedan fuera; se cuenta en el libro). */
exports.guardarPartida = onCall({ region: 'us-central1', memory: '256MiB', concurrency: 80 }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const d = req.data || {}, correo = (req.auth.token || {}).email || '';
  const db = await dbPara(req);
  try {
    if (d.accion === 'dueno') return await Guardian.dueno(db, correo, d, Date.now());
    if (d.accion === 'enviar') return await Guardian.enviar(db, req.auth.uid, correo, d, Date.now()); /* fase 2: envíos entre aliados */
    if (d.accion === 'puntos') return await Guardian.puntos(db, req.auth.uid, correo, d, Date.now()); /* fase 4: torneos y temporadas */
    if (d.accion === 'puesto') return await Guardian.puesto(db, req.auth.uid, correo, d, Date.now()); /* fase 5: premios de torneos */
    if (d.accion === 'regalo') return await Guardian.regalo(db, req.auth.uid, d, Date.now());
    if (d.accion === 'compensacion') return await Guardian.compensacion(db, req.auth.uid, d, Date.now());
    if (d.accion === 'invitar') return await Invitar.accion(db, req.auth.uid, correo, d, Date.now()); /* v14.15: premios por invitar amigos */
    if (d.accion === 'ayuda') return await Ayuda.accion(db, req.auth.uid, correo, d, Date.now()); /* v14.95: ayuda de alianza en obras */
    if (d.accion === 'medir') return await Medidas.accion(db, req.auth.uid, correo, d, Date.now()); /* v14.95: panel del dueño «Jugadores y fallos» */
    if (d.accion === 'aviso') return await Avisos.accion(db, req.auth.uid, d, Date.now(), function (m) { return admin.messaging().send(m); }); /* v14.95: «te atacan» al teléfono */
    if (d.accion === 'donar') return await Guardian.donar(db, req.auth.uid, correo, d, Date.now()); /* fase 4: donaciones a la alianza */
    return await Guardian.guardar(db, req.auth.uid, correo, d, Date.now(), { sinAppCheck: !req.app });
  } catch (e) { if (e instanceof Guardian.Fallo) throw new HttpsError(e.codigo, e.message); console.error('guardarPartida', e); throw new HttpsError('internal', 'No se pudo guardar: inténtalo otra vez.'); }
});
/* los regalos y compensaciones del dueño se acreditan en guardarPartida (accion «regalo» / «compensacion»), sin disparadores de Firestore */

/* SERVIDORES (dic 2026, publicado en v11.72): lista de servidores, entrar, y el panel del dueño (crear, abrir/cerrar, mantenimiento, autorizar, interruptores, salud) */
exports.servidoresV2 = onCall({ region: 'us-central1', timeoutSeconds: 300 }, async (req) => {
  const uid = req.auth ? req.auth.uid : '', correo = req.auth ? ((req.auth.token || {}).email || '') : '';
  try { return await Servidores.accion(uid, correo, req.data || {}, Date.now()); }
  catch (e) { if (e instanceof Servidores.Fallo) throw new HttpsError(e.codigo, e.message); console.error('servidoresV2', e); throw new HttpsError('internal', 'No se pudo hacer: inténtalo otra vez.'); }
});

/* BORRADO COMPLETO (dic 2026): si una cuenta desaparece, se borra lo suyo en todos los servidores (seguridad/borrar.js). La Plaza tiene el suyo aparte. */
const Borrar = require('./seguridad/borrar.js');
exports.cuentaBorrada = require('firebase-functions/v1').runWith({ timeoutSeconds: 540, memory: '512MB', failurePolicy: true }).region('us-central1').auth.user().onDelete(async (u) => {
  const ahora = Date.now(); await Borrar.borrarEnTodos(await Servidores.todos(ahora), u.uid, ahora);
});
/* v15.20: las copias de seguridad enteras se borran solas a los 25 días (seguridad/copias.js) */
exports.limpiarCopias = onSchedule({ schedule: 'every 24 hours', region: 'us-central1', timeoutSeconds: 300 }, async () => {
  const C = require('./seguridad/copias.js'), r = await C.borrarCopiasViejas(admin.firestore(), Date.now());
  console.log('Copias: ' + r.borradas + ' borradas, ' + r.quedan + ' recientes'); if (r.sinFecha) console.error('Copias sin fecha: ' + r.sinFecha + ' (mirarlas a mano)');
  for (const b of ['tiny-kingdom-pegao.firebasestorage.app', 'tiny-kingdom-pegao.appspot.com']) console.log(b + ': ' + await C.borrarArchivosViejos(admin.storage().bucket(b), Date.now()) + ' archivos borrados');
});
