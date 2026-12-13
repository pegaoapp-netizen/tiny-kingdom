/* Brother Kingdom · ALIANZA DE BIENVENIDA (v14.22)
 * Idea del dueño: «Alianza desde el primer minuto: invitación automática al crear la cuenta y un saludo de una persona real. Tú, Félix o Cris pueden saludar a cada nuevo».
 * 1) El dueño elige la alianza en el menú ▲ › Bienvenida. Va en config/bienvenida = { lanzados: [TAG], fecha }: se usa el campo «lanzados» porque las reglas
 *    de la nube ya dejan al dueño (y solo a él) escribir esa forma en config, así no hay que cambiarlas. Lista vacía = apagado.
 * 2) Al jugador nuevo (con cuenta, sin alianza, castillo 5 o menos) le sale UNA vez la invitación. Entra con un toque y recibe su regalo (sin gemas).
 *    Si dice «Ahora no», la tarjeta sigue arriba en la ventana de Alianza y el regalo le espera.
 * 3) Al entrar se avisa en el chat de la alianza y, por mensaje privado, a la cuenta del dueño y a sus socios (config/socios): les sale un cartel con «Saludar».
 *    El saludo lo escribe una persona; el juego no contesta por ellos.
 * estado.bienv = { tag: alianza que se le ofreció, reg: cuándo cobró el regalo, av: 1 = equipo avisado, v: veces que le salió, no: 1 = ya contestó }
 */
(function () {
  'use strict';
  var REGALO = { oro: 300000, comida: 300000, madera: 300000, piedra: 300000, objs: { acel_1h: 3, acel_15m: 3 } }, TOPE = 5, MARCA = '👋';
  var conf = null, pidiendo = false, al = null, nMiembros = 0, intentos = 0, avisando = false, tarde = 0;
  function B() { return window.__tkBienv; }
  function L(a, b) { return B().L(a, b); }
  function esc(t) { return B().esc(String(t == null ? '' : t)); }
  function doc(id) { return firebase.firestore().collection('config').doc(id); }
  function leer() { return doc('bienvenida').get().then(function (d) { var l = d.exists ? d.data().lanzados : null, t = Array.isArray(l) && l[0] ? String(l[0]) : ''; conf = { tag: /^[A-Z0-9]{2,4}$/.test(t) ? t : '' }; return conf; }); }
  /* pantalla libre: nada abierto, ninguna ventana grande encima (premios del mes, historia…) y así desde hace un momento, para no salir a la vez que otra */
  var libreDesde = 0;
  function libre() { var ok = B().tranquilo() && !document.getElementById('tk-bienv') && !(window.TkTutorial && TkTutorial._tapa && TkTutorial._tapa()); if (!ok) { libreDesde = 0; return false; } if (!libreDesde) libreDesde = Date.now(); return Date.now() - libreDesde >= 1200; }
  function nuevo() { var e = B().estado(); return !e.alianza && !e.alUnion && B().castillo() <= TOPE && !B().equipo() && !(e.bienv && e.bienv.reg); }
  function puesto() { return B().estado().bienv || null; }

  function css() { if (document.getElementById('tk-bienv-css')) return; var s = document.createElement('style'); s.id = 'tk-bienv-css';
    s.textContent = '#tk-bienv{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,8,20,.72)}' +
      '#tk-bienv .bv-c{width:min(380px,100%);max-height:90vh;overflow:auto;box-sizing:border-box;padding:20px 18px 16px;border-radius:18px;border:2px solid #e0b44c;background:linear-gradient(#fff6df,#f3dfb4);color:#3a2410;text-align:center;font:500 16px/1.4 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)}' +
      '#tk-bienv h3{margin:0 0 6px;font-size:22px;color:#5a1a20!important}#tk-bienv p{margin:0 0 12px;color:#3a2410!important}#tk-bienv .bv-al{margin:0 0 12px;padding:10px;border-radius:12px;background:#5a1a20;color:#fff!important}#tk-bienv .bv-al b{display:block;font-size:19px;color:#ffe08a!important}#tk-bienv .bv-al small{font-size:14px;color:#fff!important}' +
      '#tk-bienv .bv-t{font-weight:700;margin-bottom:6px}#tk-bienv .bv-p{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px}#tk-bienv .bv-p span{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:10px;background:#fffaf0;border:1px solid #c9a46a;font-size:14px;color:#3a2410!important}#tk-bienv .bv-p img,#tk-bienv .bv-p svg{width:22px;height:22px}' +
      '#tk-bienv button{display:block;width:100%;border-radius:14px;font:700 18px system-ui,sans-serif;cursor:pointer}#tk-bienv .bv-si{padding:15px;border:0;background:linear-gradient(#5fc95a,#2f8f2c);color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.5)}#tk-bienv .bv-si[disabled]{opacity:.6}#tk-bienv .bv-no{margin-top:8px;padding:11px;border:0;background:none;color:#6b4423!important;font-size:16px}#tk-bienv .bv-nota{margin:10px 0 0;font-size:13px;color:#6b4423!important}' +
      '#tk-saludo{position:fixed;left:10px;right:10px;top:calc(104px + env(safe-area-inset-top,0px));z-index:70;margin:auto;max-width:420px;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:#1f4a12;border:1.5px solid #8fd66a;color:#fff;font:600 15px/1.3 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.5)}#tk-saludo span{flex:1;min-width:0;overflow-wrap:anywhere}#tk-saludo button{flex:none;min-height:40px;border:0;border-radius:10px;padding:8px 12px;font:700 15px system-ui,sans-serif;cursor:pointer}#tk-saludo .sl-si{background:#ffd75e;color:#3a2410}#tk-saludo .sl-x{background:none;color:#fff;padding:8px}';
    document.head.appendChild(s); }
  function premios() { return B().items(REGALO).map(function (i) { return '<span>' + i.ico + ' <b>' + B().num(i.n) + '</b> ' + esc(i.nom) + '</span>'; }).join(''); }

  /* ---------- el jugador nuevo ---------- */
  function ofrecer() {
    css(); var p, e = B().estado(), d = document.createElement('div'); d.id = 'tk-bienv'; p = e.bienv = e.bienv || {}; p.tag = al.tag; p.v = (p.v || 0) + 1; B().guardar();
    d.innerHTML = '<div class="bv-c" role="dialog" aria-modal="true"><h3>🤝 ' + L('¡No juegues solo!', 'Don’t play alone!') + '</h3><p>' + L('Esta alianza recibe a los nuevos: te ayudan a crecer y contestan tus preguntas.', 'This alliance welcomes new players: they help you grow and answer your questions.') + '</p>' +
      '<div class="bv-al"><b>[' + esc(al.tag) + '] ' + esc(al.nombre) + '</b><small>👑 ' + esc(al.liderNombre) + (nMiembros ? ' · 👥 ' + nMiembros : '') + '</small></div>' +
      '<div class="bv-t">🎁 ' + L('Tu regalo al unirte', 'Your gift for joining') + '</div><div class="bv-p">' + premios() + '</div>' +
      '<button type="button" class="bv-si">' + (al.cerrada ? L('Pedir entrar', 'Ask to join') : L('Unirme y recibir mi regalo', 'Join and get my gift')) + '</button><button type="button" class="bv-no">' + L('Ahora no', 'Not now') + '</button>' +
      '<p class="bv-nota">' + L('Al entrar avisamos a la alianza y al equipo del juego para que te saluden.', 'When you join we let the alliance and the game team know, so they can greet you.') + '</p></div>';
    document.body.appendChild(d); B().sonar('listo');
    d.querySelector('.bv-no').addEventListener('click', function () { B().sonar('click'); p.no = 1; B().guardar(); d.remove(); B().consejo(L('🤝 Cuando quieras, tu regalo te espera en Alianza.', '🤝 Whenever you want, your gift is waiting in Alliance.')); });
    d.querySelector('.bv-si').addEventListener('click', function () { var b = this; B().unirse(al.tag, b, function () { p.no = 1; B().guardar(); d.remove(); seguro(); }); });
  }
  function cobrar(p) {
    p.reg = Date.now(); B().darPremio(REGALO); B().guardar();
    B().recompensas('🤝 ' + L('¡Bienvenido a la alianza!', 'Welcome to the alliance!'), REGALO);
  }
  /* avisar: el chat de la alianza y un mensaje privado a cada uno del equipo. Va a su nombre porque la nube solo le deja escribir como él */
  function avisar(p) {
    if (avisando || intentos >= 4) return; avisando = true; intentos++; var yo = Cuentas.usuario().uid, n = String(Cuentas.nombrePublico() || '?').slice(0, 30), f = Date.now();
    var txt = MARCA + ' ' + L('¡Hola! Soy nuevo: acabo de entrar a la alianza', 'Hi! I’m new: I just joined the alliance') + ' [' + p.tag + '].';
    doc('socios').get().then(function (d) {
      var x = d.exists ? d.data() : {}, a = (Array.isArray(x.duenos) ? x.duenos : []).concat(Array.isArray(x.uids) ? x.uids : []).map(String).filter(function (u, i, l) { return u && u !== yo && l.indexOf(u) === i; }).slice(0, 8), db = firebase.firestore();
      return Promise.all(a.map(function (u) { return db.collection('privados').doc(u).collection('conv').doc(yo).set({ nombre: n, texto: txt, fecha: f, nuevo: true })
        .then(function () { return Cuentas.enviarChat(Cuentas.canalPrivado(u), { uid: yo, nombre: n, texto: txt, fecha: Date.now() }).catch(function () {}); }); }));
    }).then(function () { p.av = 1; B().guardar(); return Cuentas.enviarChat('al_' + p.tag, { uid: yo, nombre: n, texto: txt, fecha: Date.now() }).catch(function () {}); })
      .catch(function () {}).then(function () { avisando = false; });
  }

  /* ---------- el equipo: cartel «Entró Juan · Saludar» ---------- */
  var VISTO = 'tk_saludos';
  function vistos() { try { return JSON.parse(localStorage.getItem(VISTO)) || {}; } catch (e) { return {}; } }
  function marcar(l) { var v = vistos(), k; l.forEach(function (c) { v[c.uid] = c.fecha; }); k = Object.keys(v).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 60); var o = {}; k.forEach(function (u) { o[u] = v[u]; }); try { localStorage.setItem(VISTO, JSON.stringify(o)); } catch (e) {} }
  function cartel() {
    var v = vistos(), l = B().privados().filter(function (c) { return c && c.uid && c.nuevo && String(c.texto || '').indexOf(MARCA) === 0 && !v[c.uid] && Date.now() - (+c.fecha || 0) < 7 * 86400000; }), d = document.getElementById('tk-saludo');
    if (!l.length) { if (d) d.remove(); return; }
    var c = l[0], firma = c.uid + '|' + l.length; if (d && d.getAttribute('data-f') === firma) return; if (d) d.remove();
    css(); d = document.createElement('div'); d.id = 'tk-saludo'; d.setAttribute('data-f', firma);
    d.innerHTML = '<span>👋 ' + L('Entró ', 'New player: ') + esc(c.nombre) + (l.length > 1 ? L(' y ' + (l.length - 1) + ' más', ' and ' + (l.length - 1) + ' more') : '') + '</span><button type="button" class="sl-si">' + L('Saludar', 'Say hi') + '</button><button type="button" class="sl-x" aria-label="' + L('Cerrar', 'Close') + '">✕</button>';
    d.querySelector('.sl-si').addEventListener('click', function () { B().sonar('click'); marcar([c]); d.remove(); B().privado(c.uid, c.nombre); });
    d.querySelector('.sl-x').addEventListener('click', function () { B().sonar('click'); marcar(l); d.remove(); });
    document.body.appendChild(d);
  }

  function mirar() {
    var b = B(); if (!b || !b.listo()) return;
    if (b.equipo()) { var sl = document.getElementById('tk-saludo'); if (libre()) cartel(); else if (sl && !b.tranquilo()) sl.remove(); /* nunca tapa una ventana; vuelve a salir al cerrarla */ return; }
    var e = b.estado(), p = puesto();
    if (p && p.reg && p.av) return;
    if (p && e.alianza && e.alianza === p.tag) { if (!p.reg) { if (libre()) { cobrar(p); tarde = Date.now() + 4000; } } else if (Date.now() > tarde) { tarde = Date.now() + 15000; avisar(p); } return; } /* unos segundos para que la nube sepa que ya es de la alianza */
    if (!nuevo()) return;
    if (!conf) { if (!pidiendo) { pidiendo = true; leer().then(function (c) { return c.tag ? Promise.all([Cuentas.alianza(c.tag), Cuentas.miembros(c.tag).catch(function () { return []; })]) : null; }).then(function (r) { if (r && r[0] && !((r[0].expulsados || {})[Cuentas.usuario().uid])) { al = r[0]; al.tag = al.tag || conf.tag; nMiembros = r[1].length; } }).catch(function () { conf = null; setTimeout(function () { pidiendo = false; }, 60000); }); } return; }
    if (!al) return;
    if (p) { if (p.tag !== al.tag) { p.tag = al.tag; b.guardar(); } if (p.no || (p.v || 0) >= 2) return; } /* ya contestó (o cerró el juego dos veces sin contestar): la tarjeta sigue en Alianza */
    var t = e.tutorial; if (!e.regaloBienvenidaReclamado || !t || !(t.fin || t.paso === 'hola')) return; /* después del cofre, y nunca a mitad del tutorial */
    if (!b.enMundo() && libre()) ofrecer();
  }
  function seguro() { try { mirar(); } catch (e) { console.warn('bienvenida', e); } }
  setInterval(seguro, 700);

  /* ---------- el dueño elige la alianza ---------- */
  function panelDueno() {
    if (!B().dueno()) return; B().abrirPanel('🤝 ' + L('Bienvenida', 'Welcome'), '<p class="nota">' + L('Cargando…', 'Loading…') + '</p>');
    leer().then(function (c) { return c.tag ? Cuentas.alianza(c.tag) : null; }).then(pintar).catch(function () { B().pintar('<p class="nota aviso-rojo">' + L('No se pudo leer la nube. Cierra y vuelve a abrir.', 'Could not read the cloud. Close and open again.') + '</p>'); });
  }
  function pintar(a) {
    var mia = B().estado().alianza || '', soc = B().socios();
    B().pintar('<div class="carta"><h3>' + (a ? '✅ [' + esc(a.tag || conf.tag) + '] ' + esc(a.nombre) : '⚪ ' + L('Apagada', 'Off')) + '</h3><p>' + L('A cada jugador nuevo le sale la invitación a esta alianza, con un regalo. Cuando entra, te avisamos a ti y a tus socios para que lo saluden.', 'Every new player gets an invitation to this alliance, with a gift. When they join, you and your partners are notified so you can greet them.') + '</p>' +
      (a && a.cerrada ? '<p class="nota aviso-rojo">🔒 ' + L('Esta alianza está «solo con permiso»: el nuevo tendrá que esperar. Ponla en «libre» en Alianza.', 'This alliance is «approval only»: new players will have to wait. Set it to «open» in Alliance.') + '</p>' : '') +
      '<p class="nota">👥 ' + L('Se avisa a: ', 'Notified: ') + esc([L('tú', 'you')].concat(soc).join(', ')) + '</p></div>' +
      '<div class="carta" style="margin-top:10px">' + (mia ? '<button class="comprar naranja" id="bv-mia">' + L('Usar mi alianza', 'Use my alliance') + ' [' + esc(mia) + ']</button>' : '') +
      '<p class="nota" style="margin-top:10px">' + L('O escribe la etiqueta de otra:', 'Or type another tag:') + '</p><input class="campo" id="bv-tag" maxlength="4" autocapitalize="characters" style="text-transform:uppercase" placeholder="' + L('Etiqueta (2 a 4 letras)', 'Tag (2 to 4 letters)') + '"><button class="comprar" id="bv-otra" style="margin-top:8px">' + L('Usar esta', 'Use this one') + '</button>' +
      '<p class="nota aviso-rojo" id="bv-err"></p>' + (a || (conf && conf.tag) ? '<button class="comprar rojo" id="bv-off">' + L('Apagar la bienvenida', 'Turn off') + '</button>' : '') + '</div>');
    function $(i) { return document.getElementById(i); }
    function poner(t) {
      var er = $('bv-err'); t = String(t || '').trim().toUpperCase(); er.textContent = '';
      if (t && !/^[A-Z0-9]{2,4}$/.test(t)) { er.textContent = L('La etiqueta lleva de 2 a 4 letras o números.', 'The tag has 2 to 4 letters or numbers.'); return; }
      (t ? Cuentas.alianza(t) : Promise.resolve(null)).then(function (x) { if (t && !x) { er.textContent = L('No existe ninguna alianza con esa etiqueta.', 'No alliance has that tag.'); B().sonar('error'); return; }
        return doc('bienvenida').set({ lanzados: t ? [t] : [], fecha: Date.now() }).then(function () { conf = { tag: t }; B().sonar('listo'); B().consejo(t ? '🤝 ' + L('Listo: los nuevos serán invitados a ', 'Done: new players will be invited to ') + '[' + t + ']' : L('Bienvenida apagada.', 'Welcome turned off.')); pintar(x); }); })
        .catch(function () { if ($('bv-err')) $('bv-err').textContent = L('No se pudo guardar. Inténtalo otra vez.', 'Could not save. Try again.'); B().sonar('error'); });
    }
    if ($('bv-mia')) $('bv-mia').addEventListener('click', function () { poner(mia); });
    $('bv-otra').addEventListener('click', function () { var t = $('bv-tag').value.trim(); if (t) poner(t); else $('bv-tag').focus(); });
    if ($('bv-off')) $('bv-off').addEventListener('click', function () { poner(''); });
  }
  window.TkBienvenida = {
    panelDueno: panelDueno,
    /* tarjeta de arriba en la ventana de Alianza (quien no tiene alianza) */
    carta: function () { try { if (!al || !nuevo()) return ''; return '<div class="carta" style="margin-bottom:10px"><h3>🤝 ' + L('Alianza para nuevos', 'Alliance for new players') + '</h3><p><b>[' + esc(al.tag) + '] ' + esc(al.nombre) + '</b> · 👑 ' + esc(al.liderNombre) + '</p><p>🎁 ' + B().items(REGALO).map(function (i) { return i.ico + ' ' + B().num(i.n); }).join(' · ') + '</p><button class="comprar naranja" data-accion="al-unirse" data-tag="' + esc(al.tag) + '">' + (al.cerrada ? L('Pedir entrar', 'Ask to join') : L('Unirme y recibir mi regalo', 'Join and get my gift')) + '</button></div>'; } catch (e) { return ''; } }
  };
})();
