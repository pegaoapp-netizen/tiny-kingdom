// v9.71: TRADUCTOR DEL CHAT (botón «Traducir» en cada mensaje de otro jugador).
// Traduce en el propio teléfono, gratis y sin servidores:
//  - App Android/iPhone: ML Kit de Google (plugin @capacitor-mlkit/translation) si está instalado en la app.
//  - Web: el traductor que trae Chrome (Translator API) si el navegador lo tiene.
// Si no hay ninguno, el botón no sale. No toca juego.js: mira la lista del chat y añade el botón.
(function () {
  'use strict';
  var IDIOMAS = ['es', 'en', 'pt', 'fr', 'it', 'de'];
  var telefono = String((navigator.languages && navigator.languages[0]) || navigator.language || 'es').slice(0, 2).toLowerCase();
  var destino, TXT;
  /* v15.20 (dueño: «no traduce de español a inglés»): se traduce al idioma del JUEGO (Ajustes › Idioma), no al del teléfono.
     Portugués, francés e italiano no están en el juego: quien tiene el teléfono en uno de ellos sigue leyendo en el suyo. */
  function ponerIdioma() {
    var juego = String(document.documentElement.lang || 'es').slice(0, 2).toLowerCase(), ES = juego === 'es';
    destino = ['pt', 'fr', 'it'].indexOf(telefono) >= 0 ? telefono : IDIOMAS.indexOf(juego) >= 0 ? juego : 'en';
    TXT = { traducir: ES ? 'Traducir' : 'Translate', original: ES ? 'Ver original' : 'Show original', traduciendo: ES ? 'Traduciendo…' : 'Translating…', bajando: ES ? 'Bajando idioma (solo la 1.ª vez)…' : 'Downloading language (first time only)…', error: ES ? 'No se pudo traducir' : 'Could not translate', igual: ES ? 'Ya está en tu idioma' : 'Already in your language' };
  }
  ponerIdioma();

  // ---- Motores ----
  function pluginMLKit() {
    var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    if (C.isPluginAvailable && !C.isPluginAvailable('Translation')) return null;
    return (C.Plugins && C.Plugins.Translation) || (C.registerPlugin ? C.registerPlugin('Translation') : null);
  }
  var bajados = {};
  var motorNativo = {
    traducir: function (texto, de, a, aviso) {
      var p = pluginMLKit();
      var bajar = function (l) { if (bajados[l]) return Promise.resolve(); aviso(TXT.bajando); return Promise.resolve(p.downloadModel({ language: l })).then(function () { bajados[l] = 1; }); };
      return bajar(de).then(function () { return bajar(a); }).then(function () { aviso(TXT.traduciendo); return p.translate({ text: texto, sourceLanguage: de, targetLanguage: a }); }).then(function (r) { return r && r.text; });
    }
  };
  var traductoresWeb = {};
  var motorWeb = {
    traducir: function (texto, de, a, aviso) {
      var k = de + '>' + a;
      if (!traductoresWeb[k]) traductoresWeb[k] = window.Translator.availability({ sourceLanguage: de, targetLanguage: a }).then(function (d) {
        if (d === 'unavailable') throw new Error('no');
        if (d !== 'available') aviso(TXT.bajando);
        return window.Translator.create({ sourceLanguage: de, targetLanguage: a });
      });
      return traductoresWeb[k].then(function (t) { aviso(TXT.traduciendo); return t.translate(texto); }, function (e) { delete traductoresWeb[k]; throw e; });
    }
  };
  /* v15.20: sin IA. Si el teléfono no trae traductor propio, el botón no sale. */
  function motor() { if (pluginMLKit()) return motorNativo; if (window.Translator && window.Translator.create) return motorWeb; return null; }

  // ---- En qué idioma está el mensaje (palabras muy comunes de cada idioma) ----
  var COMUNES = {
    es: 'el la los las de que y en un una es por para con no se lo mi tu yo como pero hola si muy esta estoy eres tengo hay donde quien gracias bien ya vamos ataque alianza buenos buenas dias dia noches tardes necesito necesitas tropas ayuda ayudame atacar atacando reino castillo rey nivel cuando porque ahora hoy mañana todos todo nada algo alguien quiero quieres puedo puedes hacer hago voy va vas son ser soy somos fue más mas mucho poco nuevo mejor mal oro comida madera piedra hierro gemas unirse unete hermano amigo amigos jugar juego favor claro vale perdon tambien solo sin sobre entre desde hasta este ese eso esto al del le les nos su sus he ha han estan tal',
    en: 'the a an and is are you i to of in it for on with this that my your me we have do not what how hello hi thanks yes no can will be just help attack good morning night evening need needs troops now today tomorrow all everyone someone something nothing want can\'t don\'t i\'m it\'s go going come get got new best more much many level castle kingdom king gold food wood stone iron gems join friend friends brother play playing game please sorry was were they he she his her their our us who why when where which be been has had did does than then there here out up down if or so but by at from about',
    pt: 'o a os as de que e em um uma é não para com se eu você meu minha muito obrigado oi olá tem está vamos isso aqui mas como ajuda',
    fr: 'le la les de des et est un une je tu il nous vous pas que qui pour avec sur mon ton bonjour salut merci oui non très bien',
    it: 'il lo la gli le di che e è un una io tu non per con mi ti sono ciao grazie si molto bene come anche questo',
    de: 'der die das und ist ich du nicht ein eine zu mit auf für es wir ihr hallo danke ja nein gut wie was sehr auch'
  };
  var SETS = {}; Object.keys(COMUNES).forEach(function (l) { SETS[l] = Object.create(null); COMUNES[l].split(' ').forEach(function (w) { SETS[l][w] = 1; }); });
  function sinTilde(w) { return w.normalize('NFD').replace(/[\u0300-\u0302\u0308]/g, ''); }
  /* devuelve { l: idioma, seguro: si hubo pistas }. Sin pistas se supone el otro idioma principal del juego y, si al traducir sale igual, se avisa */
  function idiomaDe(texto) {
    var t = String(texto).toLowerCase().replace(/’/g, "'").replace(/([a-záéíóúñ])\1{2,}/g, '$1'), pal = t.match(/[a-záéíóúàèìòùâêôãõçñüöäß']+/g) || [];
    if (pal.length < 2 && !(pal[0] && pal[0].length > 3)) return null;
    var pts = {}; IDIOMAS.forEach(function (l) { pts[l] = 0; });
    pal.forEach(function (w) {
      IDIOMAS.forEach(function (l) { if (SETS[l][w] === 1 || (l === 'es' && SETS.es[sinTilde(w)] === 1)) pts[l]++; });
      if (/(ción|ciones|iendo|amos|emos)$/.test(w)) pts.es += 0.6; if (w.length > 4 && /(ing|ght|tion)$/.test(w)) pts.en += 0.6;
    });
    if (/[ñ¿¡]/.test(t)) pts.es += 2; if (/[ãõç]/.test(t)) pts.pt += 2; if (/[ß]|[äöü]/.test(t)) pts.de += 2;
    var mejor = null, max = 0; IDIOMAS.forEach(function (l) { if (pts[l] > max || (pts[l] === max && max && l === destino)) { max = pts[l]; mejor = l; } });
    return mejor ? { l: mejor, seguro: true } : { l: destino === 'es' ? 'en' : 'es', seguro: false };
  }

  // ---- Traducciones guardadas en el teléfono (no se gasta dos veces) ----
  var CLAVE = 'tk_traducciones', guardadas = {};
  try { guardadas = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) {}
  function guardar(k, v) { guardadas[k] = v; var ks = Object.keys(guardadas); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (x) { delete guardadas[x]; }); try { localStorage.setItem(CLAVE, JSON.stringify(guardadas)); } catch (e) {} }
  var mostrando = {}; // mensajes que el jugador tiene traducidos ahora mismo

  // ---- Botón en cada mensaje ----
  function preparar(lista) {
    var M = motor(); if (!M) return;
    lista.querySelectorAll('.chat-m:not(.mio)').forEach(function (m) {
      if (m.querySelector('.tr-b')) return;
      var t = m.querySelector('.chat-t'), q = m.querySelector('.chat-quien'); if (!t || !q) return;
      var id = q.getAttribute('data-id') || '', original = t.textContent, pista = idiomaDe(original), de = pista && pista.l;
      if (!de || de === destino) return;
      var a = destino, k = id + '|' + a, b = document.createElement('button');
      b.className = 'tr-b'; b.type = 'button'; b.textContent = '🌐 ' + TXT.traducir;
      function ver(trad) { t.textContent = trad; t.classList.add('tr-hecho'); b.textContent = TXT.original; mostrando[k] = 1; }
      function quitar() { t.textContent = original; t.classList.remove('tr-hecho'); b.textContent = '🌐 ' + TXT.traducir; delete mostrando[k]; }
      function igual(r) { return !pista.seguro && String(r).trim().toLowerCase() === original.trim().toLowerCase(); }
      b.__quitar = quitar;
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (mostrando[k]) { quitar(); return; }
        if (guardadas[k] && !igual(guardadas[k])) { ver(guardadas[k]); return; }
        b.disabled = true; b.textContent = TXT.traduciendo;
        M.traducir(original.replace(/([a-záéíóúñ])\1{2,}/gi, '$1') /* «Holaaa» → «Hola» */, de, a, function (s) { b.textContent = s; }).then(function (r) {
          b.disabled = false; if (!r) throw new Error('vacio'); if (igual(r)) { b.textContent = TXT.igual; setTimeout(function () { b.remove(); }, 2500); return; } guardar(k, r); ver(r);
        }).catch(function () { b.disabled = false; b.textContent = '⚠️ ' + TXT.error; setTimeout(function () { if (!mostrando[k]) b.textContent = '🌐 ' + TXT.traducir; }, 2500); });
      });
      m.appendChild(b);
      if (mostrando[k] && guardadas[k]) ver(guardadas[k]); // el chat se repinta al llegar mensajes: se queda traducido
    });
  }

  // El chat se vuelve a dibujar cada vez que llega un mensaje: miramos su lista
  var listaVista = null, obsLista = null, pendiente = false;
  function revisar() {
    pendiente = false;
    var l = document.getElementById('chat-lista'); if (!l) return;
    if (l !== listaVista) { listaVista = l; if (obsLista) obsLista.disconnect(); obsLista = new MutationObserver(function () { preparar(l); }); obsLista.observe(l, { childList: true }); }
    preparar(l);
  }
  function arrancar() {
    var st = document.createElement('style');
    st.textContent = '.tr-b{display:inline-block;margin-top:3px;padding:2px 8px;border:0;border-radius:10px;background:rgba(58,36,20,.12);color:#5a3a1c;font-size:11px;font-weight:600;cursor:pointer}.tr-b:disabled{opacity:.7}.chat-t.tr-hecho{font-style:italic}';
    document.head.appendChild(st);
    new MutationObserver(function () { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } }).observe(document.body, { childList: true, subtree: true });
    /* al cambiar el idioma del juego, los botones se hacen de nuevo para el idioma nuevo */
    new MutationObserver(function () { var antes = destino; ponerIdioma(); if (antes === destino) return; document.querySelectorAll('#chat-lista .tr-b').forEach(function (b) { b.__quitar(); b.remove(); }); revisar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    revisar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
