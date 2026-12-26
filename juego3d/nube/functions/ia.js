/* v15.20 (dueño: «mantén 13+, apaga Gemini»): GEMINI ESTÁ APAGADO. Sus normas no dejan usarlo en apps donde pueda entrar gente menor de 18 años.
 * Aquí ya no hay ninguna llamada a una IA ni se carga ninguna clave. Las guías viejas están en el historial de GitHub, por si se elige otra IA que permita 13+.
 * Sigue funcionando lo que no es IA: mirar las compras cuando alguien escribe a Soporte y la lista de trampas del Vigía.
 * Las apps viejas siguen llamando a esta función: reciben un texto fijo, así no intentan Gemini por su cuenta desde el teléfono. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');

const REVENUECAT_SECRET = defineSecret('REVENUECAT_SECRET'); /* v11.90: para mirar si la tienda cobró una compra que no se entregó */
const { onSchedule } = require('firebase-functions/v2/scheduler');
const Servidores = require('./servidores/servidores.js');
const TOPE = { soporte: 40 }; /* veces al día que se miran las compras de un jugador */
async function gastar(uid, modo) {
  const dia = new Date().toISOString().slice(0, 10), ref = admin.firestore().collection('iaUso').doc(uid);
  return admin.firestore().runTransaction(async (t) => {
    const d = (await t.get(ref)).data() || {}, n = d.dia === dia ? (+d[modo] || 0) : 0;
    if (n >= TOPE[modo]) return false;
    t.set(ref, Object.assign(d.dia === dia ? d : {}, { dia: dia, [modo]: n + 1 }));
    return true;
  });
}

/* v11.90 (dueño: «arregla lo que puedas de la IA»): COMPRAS EN SOPORTE. Si el mensaje habla de una compra o un pago,
 * el servidor mira las compras de ESE jugador (por su ID, nunca por el nombre): las que ya se entregaron en el juego
 * y, en la app, las que la tienda (RevenueCat) cobró. Si la tienda cobró algo que el juego no entregó, el equipo lo ve en el mensaje.
 * Nunca entrega nada solo: el equipo compensa. */
const RE_COMPRA = /compr|pag[oóué]|cobr|gema|pack|paquete|dinero|tarjeta|purchas|paid|pay|bought|money|refund|reembols/i;
function fechaCorta(ms) { try { return new Date(ms).toLocaleString('es-ES', { timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
async function revisarCompras(req, uid) {
  let db; try { db = (await Servidores.resolver(req, Date.now())).db; } catch (e) { db = admin.firestore(); }
  const q = await db.collection('compras').where('uid', '==', uid).limit(40).get();
  const juego = q.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  const ids = new Set(juego.map((c) => c.id));
  let tienda = null, faltan = [];
  try {
    const k = String(REVENUECAT_SECRET.value() || '').trim();
    if (k) {
      const r = await fetch('https://api.revenuecat.com/v1/subscribers/' + encodeURIComponent(uid), { headers: { Authorization: 'Bearer ' + k } });
      if (r.ok) {
        const j = await r.json(), ns = (j.subscriber && j.subscriber.non_subscriptions) || {}; tienda = 0;
        Object.keys(ns).forEach((prod) => (ns[prod] || []).forEach((tx) => { if (tx.is_sandbox) return; tienda++;
          const id = 'rc_' + (tx.store_transaction_id || tx.id); if (!ids.has(id)) faltan.push({ prod: prod, fecha: Date.parse(tx.purchase_date) || 0, store: tx.store || '' }); }));
      }
    }
  } catch (e) { console.error('RevenueCat soporte', e && e.message); }
  const partes = [];
  if (faltan.length) partes.push('⚠️ LA TIENDA COBRÓ Y NO SE ENTREGÓ: ' + faltan.slice(0, 5).map((f) => f.prod + ' (' + fechaCorta(f.fecha) + (f.store ? ', ' + f.store : '') + ')').join(' · '));
  partes.push(juego.length ? 'Compras entregadas en el juego: ' + juego.slice(0, 4).map((c) => c.producto + ' ' + (c.gemas || 0) + '💎 ' + fechaCorta(c.fecha) + (c.cobrada ? ' ✓cobrada' : ' ⏳sin cobrar')).join(' · ') + (juego.length > 4 ? ' (+' + (juego.length - 4) + ')' : '')
    : 'El juego no tiene ninguna compra entregada de este jugador.');
  if (tienda === 0 && !juego.length) partes.push('La tienda tampoco tiene compras suyas (si pagó en la web, pedirle el recibo).');
  return { nota: ('🧾 ' + partes.join(' | ')).slice(0, 400), faltan: faltan.length };
}

/* texto fijo de Soporte (no es una IA) */
const RECIBIDO = { es: '¡Gracias por escribir! Tu mensaje ya le llegó al equipo de Brother Kingdom. La respuesta sale aquí mismo y te llega al Correo.',
  en: 'Thanks for writing! Your message reached the Brother Kingdom team. The answer shows up here and in your Mail.' };
const enIngles = (t) => /\b(the|my|i|is|not|how|can|you|and|what|hello|help|please|bought|paid)\b/i.test(t) && !/[ñ¿¡áéíóú]|\b(que|el|la|mi|no me|como|hola|compr[eé]|pagu[eé])\b/i.test(t);
exports.soporteIA = onCall({ secrets: [REVENUECAT_SECRET], region: 'us-central1', timeoutSeconds: 30 }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Necesitas una cuenta');
  const d = req.data || {}, texto = String(d.texto || '');
  if (d.modo === 'chat') return { publicado: false, motivo: 'apagado' }; /* Sabio del Reino: descansa */
  if (d.modo === 'traducir') return { texto: ('⚠️ ' + texto.slice(0, 500)), apagado: true }; /* solo apps viejas: el mismo texto, sin traducir */
  let compras = null;
  if (RE_COMPRA.test(texto + ' ' + String(d.tipo || '')) && await gastar(req.auth.uid, 'soporte')) { try { compras = await revisarCompras(req, req.auth.uid); } catch (e) { console.error('compras soporte', e && e.message); } }
  return { respuesta: enIngles(texto) ? RECIBIDO.en : RECIBIDO.es, automatica: true, necesitaPremio: !!(compras && compras.faltan), motivoPremio: compras ? compras.nota : '', compras: compras ? compras.nota : '' };
});

/* v11.90 (dueño: «la IA controla si se acuestan con 1 millón de tropas y amanecen con 20 millones»): VIGÍA CON IA.
 * El Guardián de la partida apunta lo imposible en «incidencias» (con cuentas fijas, no con IA). Cada hora, en cada servidor,
 * esta función junta las incidencias nuevas por jugador (por su ID) y hace la lista para el equipo (v15.20: con cuentas, sin IA). Lo guarda en «vigilancia» (solo lo leen el dueño y el equipo de soporte).
 * Nunca castiga a nadie.
 * Se publica con el workflow publicar-firebase.yml (paso de funciones). */
exports.vigilanciaIA = onSchedule({ schedule: 'every 60 minutes', region: 'us-central1', timeoutSeconds: 120 }, async () => {
  const lista = await Servidores.todos(Date.now());
  for (const sv of lista) {
    try {
      const db = sv.db, ahora = Date.now(), refE = db.collection('vigilancia').doc('_estado');
      const ult = (((await refE.get()).data()) || {}).ult || (ahora - 24 * 3600000);
      const q = await db.collection('incidencias').orderBy('t', 'desc').limit(150).get();
      const nuevas = q.docs.map((d) => d.data()).filter((x) => (x.t || 0) > ult);
      await refE.set({ ult: ahora });
      if (!nuevas.length) continue;
      const por = {};
      nuevas.forEach((x) => { const u = String(x.uid || '?'), p = por[u] || (por[u] = { uid: u, nombre: x.nombre || '?', n: 0, graves: 0, tipos: {}, det: [] });
        p.n++; if (x.grave) p.graves++; p.tipos[x.tipo || '?'] = (p.tipos[x.tipo || '?'] || 0) + 1; if (p.det.length < 4) p.det.push(String(x.det || '').slice(0, 200)); });
      const jug = Object.values(por).sort((a, b) => (b.graves - a.graves) || (b.n - a.n)).slice(0, 15);
      const sosp = jug.map((p) => ({ uid: p.uid, nombre: p.nombre, nivel: p.graves ? 'alto' : p.n >= 3 ? 'medio' : 'bajo', motivo: Object.keys(p.tipos).map((k) => k + ' ×' + p.tipos[k]).join(', ') + (p.det[0] ? ' — ' + p.det[0] : '') }));
      const resumen = jug.length + ' jugador(es) con subidas raras en la última hora. Revisa la lista.';
      await db.collection('vigilancia').doc(String(ahora)).set({ fecha: ahora, resumen: resumen, sospechosos: sosp.slice(0, 15), n: nuevas.length, graves: jug.reduce((a, p) => a + p.graves, 0) });
      console.log('[' + sv.id + '] vigía: ' + nuevas.length + ' incidencias, ' + jug.length + ' jugadores');
    } catch (e) { console.error('[' + sv.id + '] vigía', e && e.message); }
  }
});

/* v13.70: IDEAS DEL CHAT (leía el chat Global con una IA cada 6 horas). */
/* v15.20: APAGADA. La función sigue publicada para que la que hay en la nube deje de leer el chat; no lee ni guarda nada. */
exports.ideasChatIA = onSchedule({ schedule: 'every 24 hours', region: 'us-central1', timeoutSeconds: 30 }, async () => { console.log('Ideas del chat: apagada (sin IA)'); });
