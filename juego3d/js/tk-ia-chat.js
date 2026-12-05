/* Brother Kingdom · Sabio del Reino en el chat Global (v12.19)
 * Dueño: «ponle otro nombre para que no lo llamen IA» → se llama con «@Sabio» (también vale «@IA»).
 * Dueño: «que la IA responda en el chat global cuando alguien pregunta cómo construir algo».
 * Si un jugador escribe «@IA pregunta» en Global, su mensaje sale normal y además este archivo manda la pregunta
 * al servidor (función soporteIA, modo «chat») con lo que le falta para cada obra, sacado de las MISMAS reglas del juego
 * (faltaObra). El servidor contesta con Gemini gratis y publica la respuesta en Global como «🧙 Sabio del Reino».
 * Nunca da premios. Tope: 25 preguntas por jugador al día y 1 cada 10 s (lo controla el servidor).
 */
(function () {
  'use strict';
  var NOMBRES = { granja: 'Granja', aserradero: 'Aserradero', mina: 'Mina', cantera: 'Cantera', cabana: 'Cabaña', cuartel: 'Cuartel', establo: 'Establo',
    galeria: 'Galería de tiro', torre: 'Torre', enfermeria: 'Enfermería', academia: 'Academia', herreria: 'Herrería', almacen: 'Almacén', mercado: 'Mercado',
    vigia: 'Puesto de vigía', embajada: 'Embajada', relevo: 'Punto de reunión', salon: 'Salón de Caballeros', fortaleza: 'Fortaleza de Héroes' };
  var TIPOS = Object.keys(NOMBRES);
  var RE_IA = /^@(sabio|ia)(?=$|[\s,.:!?¿])/i;

  function esPregunta(texto) { return RE_IA.test(String(texto || '').trim()); }
  /* v12.23 (dueño: «hablé una sola vez con el Sabio y ya no me respondió»): CONVERSACIÓN. Después de preguntarle al Sabio,
     durante 3 minutos tus mensajes en Global que sean preguntas (llevan «?» o empiezan con cómo, qué, dónde…) también le llegan,
     sin tener que escribir otra vez «@Sabio». Él recuerda lo último que hablaron contigo. */
  var conv = { hasta: 0, hist: [] };
  var RE_DUDA = /\?|^\s*¿|^\s*(c[oó]mo|qu[eé]|d[oó]nde|cu[aá]ndo|cu[aá]l|cu[aá]nto|por\s*qu[eé]|para\s*qu[eé]|se\s+puede|puedo|hay|how|what|where|when|why|which|can\s+i|is\s+there)(?=$|[\s,.!?])/i;
  function sigueConversacion(texto) { texto = String(texto || '').trim(); return Date.now() < conv.hasta && texto.charAt(0) !== '@' && RE_DUDA.test(texto); }
  function quiereSabio(texto) { return esPregunta(texto) || sigueConversacion(texto); }

  /* lo que le falta a ESTE jugador para cada obra (texto corto que lee la IA) */
  function estadoJugador() {
    var J = window.__juego, X = window.__tkExtras;
    if (!J || !J.estado || !J.faltaObraP) return '';
    var e = J.estado() || {}, slots = (X && X.ciudad && X.ciudad.slots) || [], niveles = {}, lin = [];
    slots.forEach(function (s) {
      if (s && s.edificio) niveles[s.edificio.tipo] = Math.max(niveles[s.edificio.tipo] || 0, s.edificio.nivel || 0);
      else if (s && s.obra) niveles[s.obra.tipo] = Math.max(niveles[s.obra.tipo] || 0, (s.obra.nivel || 1) - 1);
    });
    function falta(q, n) { try { return J.faltaObraP(q, n) || 'listo (solo faltan recursos si no alcanzan)'; } catch (x) { return '?'; } }
    var c = e.castillo || 1, mu = e.muralla || 0;
    lin.push('Castillo Nv ' + c + ' → Nv ' + (c + 1) + ': ' + falta('castillo', c + 1));
    lin.push('Muralla Nv ' + mu + ' → Nv ' + (mu + 1) + ': ' + falta('muralla', mu + 1));
    TIPOS.forEach(function (t) {
      var n = niveles[t] || 0;
      var nom = NOMBRES[t]; try { if (J.nombreP) nom = J.nombreP(t) || nom; } catch (x) {}
      lin.push(nom + (n ? ' Nv ' + n + ' → Nv ' + (n + 1) : ' (no construido) → construir') + ': ' + falta(t, n + 1));
    });
    return lin.join('\n').slice(0, 1800);
  }

  function llamar(datos) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sin sesión'));
    var proyecto = (firebase.app().options || {}).projectId;
    return u.getIdToken().then(function (tok) {
      return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/soporteIA', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: datos }) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.result; }); });
  }

  function aviso(es, en) { var X = window.__tkExtras; if (X && X.consejo) X.consejo(X.L ? X.L(es, en) : es); }

  /* lo llama juego.js después de publicar el mensaje «@IA …» en Global */
  function preguntar(texto, jugador) {
    if (!quiereSabio(texto)) return;
    if (String(texto).replace(RE_IA, '').replace(/[\s,.:!?¿]/g, '').length < 3) { aviso('🧙 Escribe tu pregunta después de @Sabio. Ej.: «@Sabio cómo construyo la Academia»', '🧙 Write your question after @Sabio. E.g. «@Sabio how do I build the Academy»'); return; }
    aviso('🧙 El Sabio del Reino está pensando…', '🧙 The Kingdom Sage is thinking…');
    var preg = String(texto).replace(RE_IA, '').replace(/^[\s,.:]+/, '').slice(0, 200);
    llamar({ modo: 'chat', texto: String(texto).slice(0, 200), jugador: String(jugador || '').slice(0, 30), estado: estadoJugador(), historial: conv.hist.slice(-4) }).then(function (d) {
      if (d && d.publicado) { conv.hist.push({ d: 'j', t: preg }, { d: 'ia', t: String(d.respuesta || '').slice(0, 300) }); conv.hist = conv.hist.slice(-4); conv.hasta = Date.now() + 3 * 60000; aviso('🧙 Puedes seguir preguntándole al Sabio en Global durante 3 minutos sin escribir @Sabio.', '🧙 You can keep asking the Sage in Global for 3 minutes without typing @Sabio.'); return; }
      var m = d && d.motivo;
      if (m === 'tope') aviso('🧙 Ya hiciste tus 25 preguntas al Sabio hoy. Mañana puedes preguntar más, o escribe en 🛟 Soporte.', '🧙 You used your 25 questions for today. Ask again tomorrow, or write to 🛟 Support.');
      else if (m === 'rapido') aviso('🧙 Espera unos segundos antes de otra pregunta.', '🧙 Wait a few seconds before asking again.');
      else aviso('🧙 El Sabio descansa por hoy. Escribe en 🛟 Soporte.', '🧙 The Sage is resting for today. Write to 🛟 Support.');
    }).catch(function (e) {
      console.warn('Sabio del Reino:', e && e.message);
      aviso('🧙 El Sabio no pudo contestar ahora. Prueba en un rato o escribe en 🛟 Soporte.', '🧙 The Sage could not answer now. Try later or write to 🛟 Support.');
    });
  }

  window.TKIAChat = { esPregunta: quiereSabio, esLlamada: esPregunta, sigueConversacion: sigueConversacion, preguntar: preguntar, estadoJugador: estadoJugador, UID: 'ia-reino' };
})();
