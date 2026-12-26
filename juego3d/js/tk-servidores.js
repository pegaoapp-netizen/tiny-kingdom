/* Brother Kingdom · SERVIDORES (reinos) independientes (dic 2026)
 * Un solo código y las mismas cuentas; cada servidor guarda todo en su propia base de datos de Firestore:
 *   s0 = servidor privado de pruebas (la base de siempre), reino-1, reino-2… = servidores de jugadores.
 * Este archivo va justo después de firebase-firestore-compat.js y ANTES de cuentas.js:
 *   1) elige el servidor (lo guardado en este teléfono; si no hay, Reino 1 = Génesis);
 *      v14.27 (dueño): TODOS entran en Génesis, también el equipo. Al servidor de pruebas (s0) solo se llega tocando «Entrar» desde Génesis
 *      con una cuenta del equipo (dueño y socios). Ese permiso (bk_srv_permiso = uid) vale para esa cuenta en ese teléfono: al cerrar sesión
 *      o entrar con otra cuenta se pierde y se vuelve a Génesis.
 *   2) separa lo guardado en el teléfono por servidor (la partida de s0 nunca se mezcla con la de Reino 1);
 *   3) hace que firebase.firestore() devuelva la base del servidor elegido (sin tocar el resto del juego);
 *   4) añade «_srv» a cada llamada a las funciones del servidor (la nube comprueba que puedes estar ahí);
 *   5) al entrar con tu cuenta pregunta a la nube si este servidor te deja jugar (privado, cerrado, mantenimiento).
 * Para funciones nuevas a medio probar:  if (TK_SRV.activo('mi-funcion')) { … }  → se encienden por servidor desde el panel del dueño.
 */
(function () {
  'use strict';
  var CLAVE = 'bk_servidor', ID_OK = /^(s0|reino-[1-9][0-9]{0,2})$/;
  /* lo que es del teléfono y no de la partida: se comparte entre servidores */
  var GLOBALES = { tinykingdom_pref: 1, tinykingdom_dock: 1, tk_ayuda_cam: 1, tkc_ayuda: 1, tk_portada_n: 1, tinykingdom_novedades: 1, tk_dueno: 1, bk_servidor: 1, bk_srv_elegido: 1, bk_srv_permiso: 1, bk_srv_info: 1, bk_inv: 1, bk_aparato: 1, bk_idioma: 1, bk_usuario: 1, bk_ajustes: 1, bk_sesion: 1, tk_premium: 1 }; /* v14.20: el usuario, el sonido y la calidad son del teléfono, no de cada reino */
  var SP = window.Storage && Storage.prototype, ls = null;
  try { ls = window.localStorage; } catch (e) {}
  var gI = SP && SP.getItem, sI = SP && SP.setItem, rI = SP && SP.removeItem;
  function leer(k) { try { return ls ? gI.call(ls, k) : null; } catch (e) { return null; } }
  function escribir(k, v) { try { if (ls) sI.call(ls, k, v); } catch (e) {} }

  /* ?servidor=reino-1 en la dirección cambia de servidor (útil para el dueño) */
  try { var q = /[?&]servidor=([a-z0-9-]+)/.exec(location.search); if (q && ID_OK.test(q[1]) && q[1] !== 's0') { escribir(CLAVE, q[1]); escribir('bk_srv_elegido', '1'); } } catch (e) {}
  var srv = leer(CLAVE);
  var permiso = leer('bk_srv_permiso') || '';
  if (!ID_OK.test(srv || '') || (srv === 's0' && !permiso)) srv = 'reino-1';
  var info = null; try { info = JSON.parse(leer('bk_srv_info') || 'null'); } catch (e) {}
  if (!info || info.id !== srv) info = { id: srv, nombre: srv === 's0' ? 'Servidor de pruebas' : srv.replace('reino-', 'Reino '), estado: '', funciones: {}, eventos: {} };

  /* 2) lo guardado en el teléfono, por servidor. s0 usa las claves de siempre (así se conserva todo lo que ya había). */
  var pref = srv === 's0' ? '' : 'srv:' + srv + ':';
  if (pref && SP && ls) {
    try { var pv = leer(pref + 'tk_premium'); if (pv) { escribir('tk_premium', pv); rI.call(ls, pref + 'tk_premium'); } } catch (e) {} /* v14.20: la calidad que ya habías elegido en este reino */
    var k2 = function (st, k) { k = String(k); return st === ls && !GLOBALES[k] && k.indexOf('srv:') !== 0 ? pref + k : k; };
    SP.getItem = function (k) { return gI.call(this, k2(this, k)); };
    SP.setItem = function (k, v) { return sI.call(this, k2(this, k), v); };
    SP.removeItem = function (k) { return rI.call(this, k2(this, k)); };
  }

  /* 4) cada llamada a las funciones de la nube lleva el servidor */
  var fetchOrig = window.fetch;
  if (fetchOrig) window.fetch = function (u, o) {
    try {
      if (typeof u === 'string' && /\.cloudfunctions\.net\//.test(u) && o && typeof o.body === 'string') {
        var b = JSON.parse(o.body);
        if (b && b.data && typeof b.data === 'object' && !Array.isArray(b.data) && !b.data._srv) { b.data._srv = srv; o = Object.assign({}, o, { body: JSON.stringify(b) }); }
      }
    } catch (e) {}
    return fetchOrig.call(this, u, o);
  };

  /* 3) firebase.firestore() → la base del servidor elegido */
  function instalarFirestore() {
    if (!window.firebase || !firebase.firestore || firebase.firestore.__bk) return;
    var orig = firebase.firestore, inst = null;
    var f = function (app) {
      if (srv === 's0' || (app && firebase.apps.length && app !== firebase.app())) return orig.apply(this, arguments);
      if (!inst) {
        var a = firebase.app(), del = a._delegate || a;
        var fd = del.container.getProvider('firestore').getImmediate({ identifier: srv });
        var sinCopia = { enableIndexedDbPersistence: function () { return Promise.reject(new Error('sin copia local')); }, enableMultiTabIndexedDbPersistence: function () { return Promise.reject(new Error('sin copia local')); }, clearIndexedDbPersistence: function () { return Promise.resolve(); } };
        inst = new orig.Firestore(a, fd, sinCopia);
      }
      return inst;
    };
    for (var k in orig) if (Object.prototype.hasOwnProperty.call(orig, k)) f[k] = orig[k];
    f.__bk = srv; f.__orig = orig;
    firebase.firestore = f;
  }
  instalarFirestore();

  function L(a, b) { try { return (window.__juego && __juego.idioma && __juego.idioma() === 'en') ? b : a; } catch (e) {} try { var i = JSON.parse(leer('tinykingdom_pref') || '{}').idioma || leer('bk_idioma') || ((navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'es' : 'en'); return i === 'en' ? b : a; } catch (e) { return a; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* llamada a la función servidoresV2 */
  function llamar(datos) {
    if (!window.firebase || !firebase.apps || !firebase.apps.length) return Promise.reject(new Error('sin nube'));
    var u = firebase.auth().currentUser, proyecto = (firebase.app().options || {}).projectId;
    return (u ? u.getIdToken() : Promise.resolve('')).then(function (tok) {
      var h = { 'Content-Type': 'application/json' }; if (tok) h.Authorization = 'Bearer ' + tok;
      return fetchOrig.call(window, 'https://us-central1-' + proyecto + '.cloudfunctions.net/servidoresV2', { method: 'POST', headers: h, body: JSON.stringify({ data: datos }) });
    }).then(function (r) {
      if (r.status === 404) { var e = new Error(L('Los servidores aún no están publicados en la nube.', 'Servers are not published yet.')); e.noPublicada = true; throw e; }
      return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.result; });
    });
  }

  function cambiar(id) {
    if (!ID_OK.test(id)) return;
    if (id === 's0') { /* v14.27: solo el equipo, y con su cuenta abierta */
      var yo = null; try { yo = firebase.auth().currentUser; } catch (e) {}
      if (!yo || !esEquipo) return;
      escribir('bk_srv_permiso', yo.uid);
    } else soltarPermiso();
    escribir(CLAVE, id); escribir('bk_srv_elegido', '1');
    try { location.href = location.pathname + location.search.replace(/([?&])servidor=[a-z0-9-]+&?/, '$1').replace(/[?&]$/, '') + location.hash; } catch (e) { location.reload(); }
  }

  var esEquipo = false; /* lo dice la nube al entrar o al pedir la lista */
  function soltarPermiso() { try { rI.call(ls, 'bk_srv_permiso'); } catch (e) {} }
  /* v14.02 (dueño): un jugador siempre acaba en Génesis: si este teléfono apuntaba a otro sitio donde no puede estar, pasa solo al reino abierto. */
  function reinoAbierto(lista) {
    var l = (lista || []).filter(function (x) { return x.id !== 's0' && x.puedes && x.estado === 'abierto'; }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    return l[0] || null;
  }
  function pasarA(u, id) {
    var t0 = Date.now();
    (function listo() { /* recién creada la cuenta, su nombre tarda un instante en guardarse: se espera para no perderlo */
      if (!u.displayName && Date.now() - t0 < 3000) { setTimeout(listo, 150); return; }
      setTimeout(function () {
        escribir(CLAVE, id); soltarPermiso(); try { rI.call(ls, 'bk_srv_elegido'); } catch (e) {}
        try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])servidor=[a-z0-9-]+&?/, '$1').replace(/[?&]$/, '')); } catch (e) {}
        location.reload();
      }, 250);
    })();
  }

  var ESTADO = { abierto: ['🟢', 'Abierto', 'Open'], privado: ['🔒', 'Privado', 'Private'], preparando: ['⏳', 'Preparando', 'Getting ready'], cerrado: ['⛔', 'Cerrado', 'Closed'], mantenimiento: ['🛠️', 'Mantenimiento', 'Maintenance'] };
  function etiqueta(e) { var x = ESTADO[e] || ['•', e || '?', e || '?']; return x[0] + ' ' + L(x[1], x[2]); }

  function css() {
    if (document.getElementById('bks-css')) return;
    var s = document.createElement('style'); s.id = 'bks-css';
    s.textContent = '#bk-srv{position:fixed;inset:0;height:100%;height:100dvh;z-index:2147483100;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom))}' +
      '.bks-caja{width:100%;max-width:520px;max-height: calc(100vh - 28px); max-height: calc(100dvh - 28px);max-height:calc(100dvh - 28px - env(safe-area-inset-top) - env(safe-area-inset-bottom));display:flex;flex-direction:column;background:#fff7e0;color:#3a2410;border:3px solid #6b4a22;border-radius:14px;overflow:hidden;font-family:inherit}' +
      /* v11.76 (dueño: «no puedo salir, queda tapado el botón de cerrar»): en el iPhone la caja medía más que la pantalla visible y la ✕ de arriba quedaba fuera; ahora mide lo que se ve */ '.bks-cab{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#6b4a22;color:#ffe9b8;font-size:18px}.bks-cab button{background:none;border:0;color:#fff;font-size:22px;min-width:44px;min-height:44px}' +
      '.bks-cuerpo{overflow:auto;padding:10px 12px 14px;-webkit-overflow-scrolling:touch}.bks-cuerpo h3{margin:14px 0 6px;font-size:16px}.bks-cuerpo p{margin:6px 0}' +
      '.bks-tabs{display:flex;gap:6px;margin:2px 0 8px}.bks-tabs button{flex:1;min-height:42px;border-radius:10px;border:2px solid #6b4a22;background:#e9d6a8;color:#3a2410;font:inherit;font-weight:700}.bks-tabs button.on{background:#6b4a22;color:#ffe9b8}' +
      '.bks-t{display:flex;align-items:center;gap:10px;margin:8px 0;padding:8px;border-radius:12px;background:#fffaf0;border:2px solid #c9a86a}.bks-t.yo{border-color:#3f8a26;background:#eef8e6}' +
      '.bks-img{flex:0 0 92px;text-align:center}.bks-img img{width:92px;height:auto;display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.35))}.bks-img i{display:block;margin-top:2px;font-style:normal;font-size:11px;font-weight:700;color:#2c6619}' +
      '.bks-dat{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;font-size:13px;color:#6b4a22}.bks-dat b{font-size:16px;color:#3a2410}.bks-dat em{font-style:normal;font-weight:700}.bks-yo{color:#3a2410;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bks-dat details summary{cursor:pointer;color:#7a5a30;min-height:28px;line-height:28px}' +
      '.bks-ir{flex:0 0 auto;background:linear-gradient(#3d8fd6,#1f5f9e)!important;border-color:#164a7d!important;color:#fff!important;min-width:84px}.bks-cerr{flex:0 0 auto;font-size:12px;color:#7a5a30;text-align:center;max-width:84px}.bks-nota{font-size:12px;color:#7a5a30;margin-top:8px}.bks-vacio{text-align:center;padding:16px 0}' +
      '.bks-desc{white-space:pre-line;font-style:italic;margin:4px 0 3px;color:#3a2410;font-size:13px;line-height:1.35}.bks-s{display:flex;align-items:center;gap:8px;margin:7px 0;padding:10px;border-radius:12px;background:#fffaf0;border:2px solid #c9a86a}.bks-s.yo{border-color:#3f8a26;background:#eef8e6}.bks-s b{flex:1}.bks-s small{display:block;color:#7a5a30;font-weight:400}' +
      '.bks-b{min-height:44px;padding:0 14px;border-radius:10px;border:2px solid #6b4a22;background:#fff;color:#3a2410;font:inherit;font-weight:700}.bks-b.v{background:#3f8a26;border-color:#2c6619;color:#fff}.bks-b.r{background:#b3261e;border-color:#7d1a15;color:#fff}.bks-b:disabled{opacity:.45}' +
      '.bks-fila{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.bks-fila .bks-b{flex:1 1 auto}.bks-num{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}.bks-num div{background:#fffaf0;border:1px solid #c9a86a;border-radius:10px;padding:8px}.bks-num b{display:block;font-size:20px}' +
      '.bks-in{width:100%;box-sizing:border-box;min-height:44px;font:inherit;background:#fff!important;color:#3a2410!important;-webkit-text-fill-color:#3a2410;border:2px solid #6b4a22!important;border-radius:10px;padding:6px 10px;margin:4px 0}.bks-mal{color:#b3261e}.bks-chip{display:inline-flex;align-items:center;gap:4px;margin:3px;padding:6px 10px;border-radius:20px;background:#fff;border:1px solid #c9a86a}.bks-chip button{border:0;background:none;color:#b3261e;font-size:16px;min-width:30px;min-height:30px}' +
      '#bk-srv-login{display:flex;align-items:center;justify-content:center;gap:6px;margin:4px auto 8px;min-height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(255,233,184,.6);background:rgba(0,0,0,.35);color:#ffe9b8;font:inherit;font-size:14px}';
    document.head.appendChild(s);
  }
  function caja(titulo, bloquea) {
    css(); var d = document.getElementById('bk-srv'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'bk-srv';
    d.innerHTML = '<div class="bks-caja"><div class="bks-cab"><b>' + titulo + '</b>' + (bloquea ? '' : '<button data-x="1" aria-label="Cerrar">✕</button>') + '</div><div class="bks-cuerpo">⏳</div></div>';
    document.body.appendChild(d);
    if (!bloquea) d.addEventListener('click', function (ev) { if (ev.target === d || (ev.target.getAttribute && ev.target.getAttribute('data-x'))) d.remove(); });
    return d.querySelector('.bks-cuerpo');
  }

  /* ===== DOMINIO: tarjetas de servidores (castillo, nombre, tu señor allí, fecha, aforo y Entrar/Volver) ===== */
  var AFORO = { bajo: ['Bajo', 'Low', '#2f8a1f'], medio: ['Medio', 'Medium', '#b07a00'], alto: ['Alto', 'High', '#c0561a'], lleno: ['Lleno', 'Full', '#b3261e'] };
  function fecha(ms) { if (!ms) return ''; try { return new Date(ms).toLocaleDateString(L('es-ES', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function num(n) { try { return Number(n || 0).toLocaleString(); } catch (e) { return String(n || 0); } }
  function tarjeta(s) {
    var yo = s.id === srv, m = s.mio, af = AFORO[s.aforo];
    var img = m || yo ? 'mapa2d/castillo-yo.png' : 'mapa2d/castillo.png';
    var boton = yo ? '' : s.puedes ? '<button class="bks-b bks-ir" data-ir="' + esc(s.id) + '">' + (m ? L('Volver', 'Return') : L('Entrar', 'Enter')) + '</button>'
      : '<span class="bks-cerr">' + etiqueta(s.estado) + '</span>';
    return '<div class="bks-t' + (yo ? ' yo' : '') + '">' +
      '<div class="bks-img"><img src="' + img + '" alt="" loading="lazy">' + (yo ? '<i>' + L('Reino actual', 'Current realm') + '</i>' : '') + '</div>' +
      '<div class="bks-dat"><b>' + esc(s.nombre) + '</b>' +
        '<span class="bks-yo">' + (m ? '👑 ' + esc(m.nombre || L('Tu castillo', 'Your castle')) + (m.poder ? ' · ⚔️ ' + num(m.poder) : '') : (s.puedes ? L('Aún no tienes castillo aquí', 'No castle here yet') : '')) + '</span>' +
        (s.inicio ? '<span>' + L('Desde el ', 'Since ') + fecha(s.inicio) + '</span>' : '') +
        (af ? '<span>' + L('Aforo', 'Population') + ': <em style="color:' + af[2] + '">(' + L(af[0], af[1]) + ')</em></span>' : '') +
        (s.estado !== 'abierto' && s.puedes ? '<span>' + etiqueta(s.estado) + '</span>' : '') +
        (s.descripcion ? '<p class="bks-desc">' + esc(s.descripcion) + '</p>' : '') + /* la descripción siempre a la vista */
        (s.aviso ? '<span class="bks-mal">' + esc(s.aviso) + '</span>' : '') +
      '</div>' + boton + '</div>';
  }
  /* rellena un elemento con la lista de servidores en tarjetas (en «Info del jugador › Dominio» y en la ventana de servidores) */
  function dominio(el, extra, arriba) {
    if (!el) return; css();
    var tab = 'todos';
    el.innerHTML = '<p class="bks-cargando">⏳</p>';
    llamar({ accion: 'lista' }).then(function (r) {
      esEquipo = !!r.equipo;
      var l = (r.lista || []).filter(function (x) { return x.id !== 's0' || esEquipo; }); /* v14.27: el de pruebas solo lo ve el equipo */
      var pinta = function () {
        var mios = l.filter(function (x) { return x.mio || x.id === srv; }), ver = tab === 'mios' ? mios : l;
        el.innerHTML = (arriba || '') + '<div class="bks-tabs"><button data-tab="todos" class="' + (tab === 'todos' ? 'on' : '') + '">' + L('Todos', 'All') + ' (' + l.length + ')</button><button data-tab="mios" class="' + (tab === 'mios' ? 'on' : '') + '">' + L('Mis reinos', 'My realms') + ' (' + mios.length + ')</button></div>' +
          '<div class="bks-lista">' + (ver.length ? ver.map(tarjeta).join('') : '<p class="bks-vacio">' + (tab === 'mios' ? L('Aún no tienes castillo en ningún servidor.', 'You have no castle on any server yet.') : L('Aún no hay servidores abiertos. ¡Vuelve pronto!', 'No servers are open yet. Come back soon!')) + '</p>') + '</div>' +
          '<p class="bks-nota">' + L('Cada servidor es un mundo aparte: tropas, ciudades, alianzas y rankings no pasan de uno a otro. Tu cuenta sirve en todos.', 'Each server is a separate world: troops, cities, alliances and rankings do not move between them. Your account works in all of them.') + '</p>' + (extra || '');
      };
      pinta();
      el.onclick = function (ev) {
        var t = ev.target.closest('[data-tab]'), ir = ev.target.closest('[data-ir]'), sal = ev.target.closest('[data-salir]');
        if (t) { tab = t.getAttribute('data-tab'); pinta(); }
        if (ir && !ir.disabled) { var dest = l.filter(function (x) { return x.id === ir.getAttribute('data-ir'); })[0]; if (window.confirm(L('¿Ir a ', 'Go to ') + (dest ? dest.nombre : '') + '?')) cambiar(ir.getAttribute('data-ir')); }
        if (sal) { try { firebase.auth().signOut().then(function () { location.reload(); }); } catch (e) { location.reload(); } }
      };
    }, function (e) { el.innerHTML = '<p>⚠️ ' + esc(e.message) + '</p>'; });
  }

  /* ventana de servidores (desde la pantalla de entrar o Ajustes, o si este servidor no te deja entrar) */
  function elegir(bloquea, motivo) {
    var c = caja('🏰 ' + L('Dominio', 'Domain'), bloquea);
    var cab = motivo ? '<p class="bks-mal"><b>' + esc(motivo) + '</b></p>' : '';
    var sal = bloquea && window.firebase && firebase.auth && firebase.auth().currentUser ? '<div class="bks-fila"><button class="bks-b" data-salir="1">🚪 ' + L('Cerrar sesión', 'Sign out') + '</button></div>' : '';
    dominio(c, sal, cab);
  }

  /* 5) al entrar con la cuenta: ¿puedo jugar en este servidor? */
  var comprobado = null, yendo = false;
  function aGenesis(u) {
    if (yendo) return; yendo = true;
    try { caja('🏰 ' + L('Génesis', 'Genesis'), true).innerHTML = '<p class="bks-vacio">⏳ ' + L('Entrando en ', 'Entering ') + '<b>' + L('Génesis', 'Genesis') + '</b>…</p>'; } catch (e) {}
    pasarA(u || { displayName: '-' }, 'reino-1');
  }
  function comprobar(u) {
    /* v14.27: en el servidor de pruebas solo puede estar la cuenta del equipo que pasó aquí desde Génesis */
    if (srv === 's0' && (!u || u.uid !== permiso)) { esEquipo = false; aGenesis(u); return; }
    if (!u) { comprobado = null; esEquipo = false; return; }
    if (comprobado === u.uid) return; comprobado = u.uid;
    llamar({ accion: 'entrar', srv: srv }).then(function (r) {
      info = { id: srv, nombre: r.nombre, estado: r.estado, funciones: r.funciones || {}, eventos: r.eventos || {}, equipo: !!r.equipo };
      escribir('bk_srv_info', JSON.stringify(info));
      esEquipo = !!r.equipo;
      if (srv === 's0' && !r.equipo) { aGenesis(u); return; }
      if (!r.ok) {
        var ab = !r.equipo && (srv === 's0' || r.motivo === 'no-existe') ? reinoAbierto(r.lista) : null;
        if (ab) { caja('🏰 ' + esc(ab.nombre), true).innerHTML = '<p class="bks-vacio">⏳ ' + L('Entrando en ', 'Entering ') + '<b>' + esc(ab.nombre) + '</b>…</p>'; pasarA(u, ab.id); return; }
        var m = r.motivo === 'mantenimiento' ? L('🛠️ Este servidor está en mantenimiento. Vuelve en un rato.', '🛠️ This server is under maintenance. Come back soon.')
          : r.motivo === 'privado' ? L('🔒 Este servidor es privado.', '🔒 This server is private.')
          : r.motivo === 'preparando' ? L('⏳ ' + (r.nombre || 'Este servidor') + ' abrirá muy pronto.', '⏳ ' + (r.nombre || 'This server') + ' opens very soon.')
          : r.motivo === 'no-existe' ? L('Este servidor no existe.', 'This server does not exist.')
          : L('⛔ Este servidor está cerrado.', '⛔ This server is closed.');
        if (r.aviso) m += ' ' + r.aviso;
        elegir(true, m);
        return;
      }
      if (r.equipo && srv !== 's0' && r.estado !== 'abierto' && window.__juego) aviso(L('👑 Estás en ' + r.nombre + ' (' + etiqueta(r.estado) + '). Todo lo que hagas aquí se queda en este servidor.', '👑 You are on ' + r.nombre + ' (' + etiqueta(r.estado) + '). Everything you do here stays on this server.'));
    }, function (e) { if (!e.noPublicada) comprobado = null; });
  }
  function aviso(t) { try { css(); var a = document.createElement('div'); a.style.cssText = 'position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9400;max-width:92vw;padding:10px 14px;border-radius:12px;background:#3a2410;color:#ffe9b8;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.4)'; a.textContent = t; document.body.appendChild(a); setTimeout(function () { a.remove(); }, 7000); } catch (e) {} }

  /* engancha el aviso de sesión en cuanto cuentas.js haya iniciado Firebase */
  (function esperar(n) {
    if (window.firebase && firebase.apps && firebase.apps.length && firebase.auth) { try { firebase.auth().onAuthStateChanged(comprobar); } catch (e) {} return; }
    if (n < 400) setTimeout(function () { esperar(n + 1); }, 50);
  })(0);

  /* botón del servidor en la pantalla de entrar (sin tocar pantallaCuenta del juego) */
  var nombrePedido = false;
  function botonLogin() {
    var P = document.getElementById('pantalla'); if (!P || !P.classList.contains('bk-login')) return;
    if (document.getElementById('bk-srv-login')) return;
    var dest = document.getElementById('pantalla-botones'); if (!dest || !dest.parentNode) return;
    css(); var b = document.createElement('button'); b.type = 'button'; b.id = 'bk-srv-login';
    var rotulo = function () { b.innerHTML = '🌐 ' + L('Servidor', 'Server') + ': <b>' + esc(info.nombre) + '</b> ▸'; };
    rotulo();
    if (!nombrePedido) { /* v14.02: el nombre de verdad («S01 – GÉNESIS») también antes de tener cuenta, no «Reino 1» */
      nombrePedido = true;
      llamar({ accion: 'entrar', srv: srv }).then(function (r) {
        var yo = (r.lista || []).filter(function (x) { return x.id === srv; })[0], nom = (yo && yo.nombre) || (r.motivo !== 'no-existe' && r.nombre);
        if (nom) { info.nombre = nom; var bb = document.getElementById('bk-srv-login'); if (bb) { b = bb; rotulo(); } }
      }, function () { nombrePedido = false; });
    }
    b.addEventListener('click', function () { elegir(false); });
    dest.parentNode.insertBefore(b, dest);
  }
  try { new MutationObserver(botonLogin).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}

  /* ============ PANEL DEL DUEÑO: servidores ============ */
  function panel() {
    var c = caja('🌐 ' + L('Servidores (dueño)', 'Servers (owner)'));
    var sel = null;
    function cargar() {
      c.innerHTML = '⏳';
      llamar({ accion: 'ver' }).then(function (r) {
        var l = r.lista || [];
        if (!l.length) { c.innerHTML = '<p>' + L('Aún no hay servidores registrados. «Preparar» crea el Servidor de pruebas (s0, con todo lo actual) y Reino 1 (vacío y cerrado). No se borra ni se cambia ningún dato.', 'No servers yet. «Prepare» creates the test server (s0, with everything current) and Reino 1 (empty and closed). No data is deleted or changed.') + '</p><button class="bks-b v" data-preparar="1">🛠️ ' + L('Preparar', 'Prepare') + '</button>'; return; }
        if (!sel || !l.some(function (x) { return x.id === sel; })) sel = l[0].id;
        c.innerHTML = l.map(function (s) { return '<div class="bks-s' + (s.id === sel ? ' yo' : '') + '"><b>' + esc(s.nombre) + ' <small>' + esc(s.id) + ' · ' + etiqueta(s.estado) + (s.id === srv ? ' · ' + L('estás aquí', 'you are here') : '') + '</small></b><button class="bks-b" data-sel="' + esc(s.id) + '">' + L('Ver', 'View') + '</button></div>'; }).join('') +
          '<div class="bks-fila"><button class="bks-b v" data-crear="1">➕ ' + L('Crear servidor nuevo', 'Create new server') + '</button></div><div id="bks-det"></div>';
        detalle(l.filter(function (x) { return x.id === sel; })[0], l);
      }, function (e) { c.innerHTML = '<p>⚠️ ' + esc(e.message) + '</p>'; });
    }
    function detalle(s, l) {
      var d = c.querySelector('#bks-det'); if (!s || !d) return;
      var est = ['abierto', 'mantenimiento', 'cerrado', 'preparando', 'privado'].filter(function (e) { return !(s.id === 's0' && e === 'abierto'); });
      var fun = s.funciones || {}, evs = s.eventos || {};
      function inter(tipo, m) { var k = Object.keys(m); return (k.length ? k.map(function (x) { return '<span class="bks-chip">' + (m[x] ? '🟢' : '⚪') + ' ' + esc(x) + ' <button data-t="' + tipo + '" data-k="' + esc(x) + '" data-v="' + (m[x] ? '0' : '1') + '" title="on/off">⏻</button><button data-t="' + tipo + '" data-k="' + esc(x) + '" data-v="x" title="quitar">✕</button></span>'; }).join('') : '<small>' + L('Ninguno', 'None') + '</small>') +
        '<div class="bks-fila"><input class="bks-in" id="bks-n-' + tipo + '" placeholder="' + L('nombre (p. ej. ruleta, torneo-navidad)', 'name (e.g. wheel, xmas-tournament)') + '" style="flex:1 1 160px"><button class="bks-b" data-add="' + tipo + '">➕</button></div>'; }
      d.innerHTML = '<h3>' + esc(s.nombre) + ' · ' + etiqueta(s.estado) + '</h3>' +
        '<div class="bks-fila">' + est.map(function (e) { return '<button class="bks-b' + (s.estado === e ? ' v' : '') + '" data-estado="' + e + '">' + etiqueta(e) + '</button>'; }).join('') + '</div>' +
        '<input class="bks-in" id="bks-aviso" maxlength="300" placeholder="' + L('Mensaje para los jugadores (opcional)', 'Message for players (optional)') + '" value="' + esc(s.aviso || '') + '">' +
        '<h3>📊 ' + L('Jugadores y rendimiento', 'Players and performance') + '</h3><div id="bks-salud"><button class="bks-b" data-salud="1">🔄 ' + L('Consultar', 'Check') + '</button></div>' +
        '<h3>🔑 ' + L('Cuentas autorizadas', 'Authorized accounts') + '</h3><p><small>' + (s.id === 's0' ? L('Aquí solo entran el dueño y los socios del equipo.', 'Only the owner and team partners can enter here.') : L('Pueden jugar aunque el servidor esté cerrado. El dueño y el equipo entran siempre.', 'They can play even when closed. The owner and team can always enter.')) + '</small></p>' +
        ((s.autorizados || []).map(function (u, i) { return '<span class="bks-chip">' + esc((s.autorizadosNombres || [])[i] || u) + '<button data-quitar="' + esc(u) + '">✕</button></span>'; }).join('') || '<small>' + L('Ninguna', 'None') + '</small>') +
        (s.id === 's0' ? '' : '<div class="bks-fila"><input class="bks-in" id="bks-cuenta" placeholder="' + L('nombre de usuario de la cuenta', 'account username') + '" autocapitalize="none" style="flex:1 1 160px"><button class="bks-b v" data-autorizar="1">' + L('Autorizar', 'Authorize') + '</button></div>') +
        '<h3>🧪 ' + L('Funciones (actualizaciones)', 'Features (updates)') + '</h3><p><small>' + L('Las mejoras nuevas se encienden primero en el servidor de pruebas; cuando funcionan, se pasan aquí sin tocar el progreso de nadie.', 'New features are switched on first on the test server; when they work, they are passed here without touching anyone\'s progress.') + '</small></p>' + inter('funciones', fun) +
        (s.id !== 's0' ? '<div class="bks-fila"><button class="bks-b" data-copiar="1">⬇️ ' + L('Copiar funciones del servidor de pruebas', 'Copy features from the test server') + '</button></div>' : '') +
        '<h3>🎉 ' + L('Eventos', 'Events') + '</h3>' + inter('eventos', evs) +
        '<h3>✏️ ' + L('Nombre y descripción', 'Name and description') + '</h3><input class="bks-in" id="bks-nombre" maxlength="30" value="' + esc(s.nombre) + '"><textarea class="bks-in" id="bks-desc" maxlength="300" rows="3" placeholder="' + L('Descripción para los jugadores', 'Description for players') + '">' + esc(s.descripcion || '') + '</textarea><div class="bks-fila"><button class="bks-b" data-nombre="1">' + L('Guardar', 'Save') + '</button></div>' +
        (s.id !== srv ? '<div class="bks-fila"><button class="bks-b" data-ir="' + esc(s.id) + '">🚪 ' + L('Ir a este servidor', 'Go to this server') + '</button></div>' : '') +
        '<p id="bks-msg"></p><button class="bks-b" data-x="1" style="width:100%">✕ ' + L('Cerrar', 'Close') + '</button>';
    }
    function hacer(datos, ok) { var m = c.querySelector('#bks-msg'); if (m) m.textContent = '⏳'; return llamar(datos).then(function (r) { if (ok) ok(r); else cargar(); }, function (e) { var m2 = c.querySelector('#bks-msg') || c; m2.innerHTML = '<span class="bks-mal">⚠️ ' + esc(e.message) + '</span>'; }); }
    c.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t || t.disabled) return;
      var a = function (n) { return t.getAttribute(n); };
      if (a('data-preparar')) hacer({ accion: 'preparar' });
      else if (a('data-sel')) { sel = a('data-sel'); cargar(); }
      else if (a('data-crear')) { var n = window.prompt(L('Nombre del servidor nuevo (se crea cerrado y vacío):', 'New server name (created closed and empty):'), ''); if (n === null) return; c.innerHTML = '⏳ ' + L('Creando la base de datos… (puede tardar un minuto)', 'Creating the database… (may take a minute)'); hacer({ accion: 'crear', nombre: n }, function (r) { sel = r.id; cargar(); }); }
      else if (a('data-estado')) {
        var e = a('data-estado'), av = (c.querySelector('#bks-aviso') || {}).value || '';
        if (e === 'abierto' && !window.confirm(L('¿ABRIR este servidor al público? Cualquier jugador podrá entrar y empezar a jugar.', 'OPEN this server to the public? Any player will be able to join.'))) return;
        if (e !== 'abierto' && !window.confirm(L('¿Cambiar a «' + etiqueta(e) + '»? Los jugadores sin autorización no podrán entrar.', 'Switch to «' + etiqueta(e) + '»? Unauthorized players will not be able to enter.'))) return;
        hacer({ accion: 'estado', id: sel, estado: e, aviso: av, confirmo: e === 'abierto' });
      }
      else if (a('data-autorizar')) { var cu = ((c.querySelector('#bks-cuenta') || {}).value || '').trim(); if (cu) hacer({ accion: 'autorizar', id: sel, nombre: cu }); }
      else if (a('data-quitar')) { if (window.confirm(L('¿Quitar esta cuenta?', 'Remove this account?'))) hacer({ accion: 'quitar', id: sel, uid: a('data-quitar') }); }
      else if (a('data-t')) { var o = {}; o[a('data-k')] = a('data-v') === 'x' ? null : a('data-v') === '1'; hacer({ accion: a('data-t'), id: sel, cambios: o }); }
      else if (a('data-add')) { var tp = a('data-add'), k = ((c.querySelector('#bks-n-' + tp) || {}).value || '').trim().toLowerCase().replace(/\s+/g, '-'); if (!/^[a-z0-9_-]{1,30}$/.test(k)) return; var o2 = {}; o2[k] = false; hacer({ accion: tp, id: sel, cambios: o2 }); }
      else if (a('data-copiar')) { if (window.confirm(L('¿Copiar aquí los interruptores de funciones del servidor de pruebas?', 'Copy the feature switches from the test server here?'))) hacer({ accion: 'copiar-funciones', de: 's0', id: sel }); }
      else if (a('data-nombre')) hacer({ accion: 'nombre', id: sel, nombre: (c.querySelector('#bks-nombre') || {}).value || '', descripcion: (c.querySelector('#bks-desc') || {}).value || '' });
      else if (a('data-ir')) cambiar(a('data-ir'));
      else if (a('data-salud')) {
        var z = c.querySelector('#bks-salud'); z.innerHTML = '⏳';
        llamar({ accion: 'salud', id: sel }).then(function (r) {
          var s = r.salud || {}, j = s.juez || {}, nn = function (x) { return x == null ? '—' : Number(x).toLocaleString(); };
          z.innerHTML = '<div class="bks-num"><div>' + L('Jugadores', 'Players') + '<b>' + nn(s.jugadores) + '</b></div><div>' + L('Activos 24 h', 'Active 24h') + '<b>' + nn(s.activos24h) + '</b></div><div>' + L('Activos 1 h', 'Active 1h') + '<b>' + nn(s.activos1h) + '</b></div><div>' + L('Ataques pendientes', 'Pending attacks') + '<b>' + nn(s.ataquesPendientes) + '</b></div><div>' + L('Incidencias 24 h', 'Incidents 24h') + '<b>' + nn(s.incidencias24h) + '</b></div><div>' + L('Soporte 24 h', 'Support 24h') + '<b>' + nn(s.soporte24h) + '</b></div></div>' +
            '<p><small>⚖️ ' + L('Juez de batallas', 'Battle judge') + ': ' + (j.t ? new Date(j.t).toLocaleTimeString() + ' · ' + Math.round((j.ms || 0) / 100) / 10 + ' s · ' + (j.resueltos || 0) + ' ' + L('resueltas', 'resolved') : L('sin datos aún', 'no data yet')) + '</small></p>' +
            ((s.problemas || []).length ? (s.problemas || []).map(function (p) { return '<p class="bks-mal">⚠️ ' + esc(p) + '</p>'; }).join('') : '<p>✅ ' + L('Sin problemas detectados', 'No problems detected') + '</p>');
        }, function (e) { z.innerHTML = '<span class="bks-mal">⚠️ ' + esc(e.message) + '</span>'; });
      }
    });
    cargar();
  }

  /* v15.06 (dueño: «que ya se puedan ver en todos los servidores»): funciones ya lanzadas. Sin interruptor puesto están encendidas en todos;
     si en el panel se apaga una en un servidor, manda el panel. */
  var LANZADAS = { armeria: 1, cabCapas: 1, cabManiqui: 1, cabDibujo: 1, 'informe-armadura': 1, navidad2: 1, 'ayuda-alianza': 1, avisos: 1 /* v15.07 (dueño) */, 'mapa-zonas': 1 /* v15.21 (dueño: «súbelo en todos los servidores») */ };
  window.TK_SRV = {
    actual: function () { return srv; },
    nombre: function () { return info.nombre || srv; },
    info: function () { return info; },
    esPrivado: function () { return srv === 's0'; },
    /* ¿está encendida esta función en este servidor? En el servidor de pruebas, lo que no tenga interruptor está encendido. */
    activo: function (clave) { var f = (info && info.funciones) || {}; return clave in f ? !!f[clave] : srv === 's0' || LANZADAS[clave] === 1; },
    evento: function (clave) { var e = (info && info.eventos) || {}; return !!e[clave]; },
    elegir: function () { elegir(false); },
    dominio: dominio,
    cambiar: cambiar, panel: panel, llamar: llamar, _instalar: instalarFirestore
  };
})();
