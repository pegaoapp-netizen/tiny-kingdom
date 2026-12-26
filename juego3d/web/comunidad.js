/* Brother Kingdom · PLAZA DEL REINO (página brotherkingdom.com/comunidad)
 * Es una página aparte: el juego NO la carga. Leer no necesita cuenta. Para escribir usa la sesión del juego (mismo sitio, misma cuenta: no se vuelve a entrar).
 * Se lee directo de la base «comunidad» (sus reglas solo enseñan lo aprobado); todo lo que se escribe pasa por la función comunidadV1.
 * Pruebas en la computadora: comunidad.html?emulador (simulador de Firebase).
 */
(function () {
  'use strict';
  var CFG = {"apiKey":"AIzaSyDcsJEfuN-lZkQwRBPZjS-x_aonIXaQKRA","authDomain":"tiny-kingdom-pegao.firebaseapp.com","projectId":"tiny-kingdom-pegao","appId":"1:242555268635:web:55b7089dd37219e94652be"} /* la misma configuración pública de js/datos.js */;
  var EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emulador/.test(location.search);
  var PRO = CFG.projectId, BASE = (EMU ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com') + '/v1/projects/' + PRO + '/databases/comunidad/documents';
  var FN = EMU ? 'http://127.0.0.1:5001/' + PRO + '/us-central1/comunidadV1' : 'https://us-central1-' + PRO + '.cloudfunctions.net/comunidadV1';
  var $ = function (i) { return document.getElementById(i); }, L = function (es, en) { return BKSitio.idioma() === 'en' ? en : es; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SEC = [['todo', '🏰', 'Todo', 'All'], ['ideas', '💡', 'Ideas', 'Ideas'], ['fotos', '📸', 'Fotos de mi reino', 'My kingdom photos'], ['alianzas', '🤝', 'Alianzas', 'Alliances'], ['ayuda', '🛟', 'Ayuda', 'Help'], ['eventos', '🏆', 'Eventos', 'Events']];
  var AV = { pendiente: ['🟡', 'Pendiente', 'Pending'], camino: ['🔵', 'En camino', 'On the way'], hecha: ['🟢', 'Hecha', 'Done'] };
  var MOT = [['insulto', 'Insultos o acoso', 'Insults or harassment'], ['personal', 'Datos personales', 'Personal information'], ['trampa', 'Trampas o estafa', 'Cheating or scam'], ['sexual', 'Contenido para adultos', 'Adult content'], ['spam', 'Publicidad o repetido', 'Ads or repeated'], ['otro', 'Otra cosa', 'Something else']];
  var PAG = 10, V = { sec: 'todo', orden: 'creado', q: '', lista: [], fijas: [], fin: false, carga: false, n: 0 }, usuario = null, yo = null, sesion = 'mirando', votos = {}, fotos = {}, abierto = null, dlg = $('pz-d'), avisoEl = $('pz-aviso');

  /* ---------- leer ---------- */
  function val(v) { var k = Object.keys(v)[0], x = v[k]; return k === 'integerValue' ? +x : k === 'mapValue' ? campos(x.fields || {}) : k === 'arrayValue' ? (x.values || []).map(val) : k === 'nullValue' ? null : x; }
  function campos(f) { var o = {}; for (var k in f) o[k] = val(f[k]); return o; }
  function doc(d) { var o = campos(d.fields || {}); o.id = d.name.split('/').pop(); return o; }
  function token() { return usuario ? usuario.getIdToken().catch(function () { return ''; }) : Promise.resolve(''); }
  function red(u, o) { return token().then(function (t) { o = o || {}; o.headers = Object.assign({ 'content-type': 'application/json' }, t ? { authorization: 'Bearer ' + t } : {}); return fetch(u, o); }); }
  function consulta(col, filtros, orden, desc, lim, desde, padre) {
    var q = { from: [{ collectionId: col }], where: { compositeFilter: { op: 'AND', filters: filtros.map(function (f) { return { fieldFilter: { field: { fieldPath: f[0] }, op: f[1], value: typeof f[2] === 'boolean' ? { booleanValue: f[2] } : { stringValue: f[2] } } }; }) } }, limit: lim };
    if (orden) q.orderBy = [{ field: { fieldPath: orden }, direction: desc ? 'DESCENDING' : 'ASCENDING' }]; if (desde) q.offset = desde;
    return red(BASE + (padre || '') + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) }).then(function (r) { if (!r.ok) throw new Error('leer ' + r.status); return r.json(); }).then(function (a) { return a.filter(function (x) { return x.document; }).map(function (x) { return doc(x.document); }); });
  }
  function uno(p) { return red(BASE + '/' + p).then(function (r) { if (!r.ok) throw new Error('leer ' + r.status); return r.json(); }).then(doc); }
  function limpio(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /* ---------- escribir (siempre por la función) ---------- */
  var ERR = {
    groseria: ['Hay una palabra que no se permite en la Plaza. Cámbiala y prueba otra vez.', 'There is a word that is not allowed here. Change it and try again.'], enlace: ['No se pueden poner enlaces a otras páginas.', 'Links to other sites are not allowed.'],
    personal: ['Quita el teléfono o el correo: aquí no se ponen datos personales.', 'Remove the phone number or email: no personal information here.'], spam: ['Parece un mensaje repetido o en mayúsculas. Escríbelo con normalidad.', 'It looks repeated or all in capitals. Please write it normally.'],
    repetido: ['Eso ya lo publicaste hoy.', 'You already posted that today.'], 'foto-mala': ['Esa foto no se pudo leer. Prueba con otra.', 'That photo could not be read. Try another one.'], 'foto-grande': ['La foto pesa demasiado. Prueba con otra.', 'The photo is too big. Try another one.'], 'falta-foto': ['En «Fotos de mi reino» hace falta una foto.', 'A photo is needed in “My kingdom photos”.'],
    bloqueada: ['Tu cuenta no puede escribir en la Plaza. Si crees que es un error, escribe a Soporte desde el juego. Tu reino sigue igual.', 'Your account cannot write here. If you think this is a mistake, contact Support in the game. Your kingdom is not affected.'], 'voto-propio': ['No puedes votar lo tuyo.', 'You can’t vote for your own post.'], 'reporte-propio': ['Esto es tuyo: puedes borrarlo.', 'This is yours: you can delete it.'],
    'ya-reportado': ['Ya lo reportaste. Gracias, lo estamos mirando.', 'You already reported it. Thanks, we are checking.'], 'no-existe': ['Esa publicación ya no está.', 'That post is no longer there.'], corto: ['Falta escribir algo más: el título necesita 4 letras y el texto no puede ir vacío.', 'Write a bit more: the title needs 4 letters and the text can’t be empty.'], largo: ['El texto es demasiado largo.', 'The text is too long.'], 'no-dueno': ['No se puede bloquear una cuenta del dueño.', 'An owner account can’t be blocked.'], entrar: ['Entra con tu cuenta del juego para hacer eso.', 'Sign in with your game account to do that.']
  };
  function llamar(accion, d) {
    return red(FN, { method: 'POST', body: JSON.stringify({ data: Object.assign({ accion: accion }, d) }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.error) return r.result; var m = r.error.message, x = r.error.details || {}, e = ERR[m];
      throw new Error(m === 'limite' && x.minutos ? L('Vas muy rápido. Podrás seguir en ' + x.minutos + ' min.', 'You are going too fast. Try again in ' + x.minutos + ' min.') : e ? L(e[0], e[1]) : L('No se pudo hacer. Prueba otra vez en un momento.', 'It didn’t work. Try again in a moment.'));
    }, function () { throw new Error(L('No hay conexión. Lo que escribiste sigue aquí: prueba otra vez.', 'No connection. What you wrote is still here: try again.')); });
  }
  var ta; function aviso(t) { var a = avisoEl; a.textContent = t; a.classList.add('ver'); (dlg.open ? dlg : document.body).appendChild(a); clearTimeout(ta); ta = setTimeout(function () { a.classList.remove('ver'); }, 4500); }
  function hacer(accion, d, bien) { return llamar(accion, d).then(function (r) { if (bien) aviso(bien); return r; }, function (e) { aviso(e.message); throw e; }); }

  /* ---------- pintar ---------- */
  function hace(t) { var m = Math.max(0, Date.now() - t) / 60000; return m < 1 ? L('ahora', 'now') : m < 60 ? L('hace ' + Math.floor(m) + ' min', Math.floor(m) + ' min ago') : m < 1440 ? L('hace ' + Math.floor(m / 60) + ' h', Math.floor(m / 60) + ' h ago') : m < 43200 ? L('hace ' + Math.floor(m / 1440) + ' d', Math.floor(m / 1440) + ' d ago') : new Date(t).toLocaleDateString(L('es', 'en')); }
  function txt(p) { return p.en && BKSitio.idioma() === 'en' ? p.en : p; }
  function quien(p) { return '<div class="pz-q"><b>' + esc(p.nombre) + '</b>' + (p.oficial ? '<span class="pz-e of">👑 ' + L('Equipo', 'Team') + '</span>' : (p.nivel ? '<span>' + L('Nv ', 'Lv ') + p.nivel + '</span>' : '') + (p.alianza ? '<span>[' + esc(p.alianza) + ']</span>' : '')) + '<span>' + hace(p.creado) + '</span></div>'; }
  function tarjeta(p, entera) {
    var t = txt(p), s = SEC.filter(function (x) { return x[0] === p.seccion; })[0], av = p.avance && AV[p.avance], idea = p.seccion === 'ideas', v = votos[p.id];
    return '<article class="pz-c' + (p.fijada ? ' fija' : '') + (p.estado !== 'visible' ? ' rev' : '') + '" data-id="' + p.id + '">' + quien(p) +
      '<div class="pz-q" style="margin-top:7px">' + (p.fijada ? '<span class="pz-e of">📌 ' + L('Fijada', 'Pinned') + '</span>' : '') + (s ? '<span class="pz-e">' + s[1] + ' ' + L(s[2], s[3]) + '</span>' : '') + (av ? '<span class="pz-e ' + p.avance + '">' + av[0] + ' ' + L(av[1], av[2]) + '</span>' : '') +
      (p.estado === 'revision' ? '<span class="pz-e revision">⏳ ' + L('En revisión', 'In review') + '</span>' : p.estado === 'oculta' ? '<span class="pz-e oculta">🙈 ' + L('Oculta', 'Hidden') + '</span>' : '') + '</div>' +
      '<h2>' + (entera ? esc(t.titulo) : '<button data-a="abrir">' + esc(t.titulo) + '</button>') + '</h2><p class="pz-t' + (entera ? '' : ' corto') + '">' + esc(t.texto) + '</p>' +
      (p.foto ? '<img class="pz-foto" data-foto="' + p.id + '" width="' + p.fw + '" height="' + p.fh + '" alt="' + esc(L('Foto: ', 'Photo: ') + t.titulo) + '" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="' + (entera ? '' : ' data-a="abrir"') + '>' : '') +
      '<div class="pz-a"><button class="pz-b' + (v ? ' on' : '') + '" data-a="voto" aria-pressed="' + !!v + '">' + (idea ? (v ? '✅ ' + L('Votada', 'Voted') : '👍 ' + L('Votar', 'Vote')) : (v ? '❤️ ' : '🤍 ') + L('Me gusta', 'Like')) + ' · ' + p.votos + '</button>' +
      (entera ? '' : '<button class="pz-b" data-a="abrir" aria-label="' + L('Comentarios: ', 'Comments: ') + p.ncom + '">💬 ' + p.ncom + '</button>') + '<button class="pz-b der" data-a="mas" aria-label="' + L('Más opciones', 'More options') + '">⋯</button></div>' +
      (yo && yo.mod ? herramientas(p) : '') + '</article>';
  }
  function herramientas(p) {
    return '<div class="pz-mod">' + (p.seccion === 'ideas' ? Object.keys(AV).map(function (k) { return '<button class="pz-b' + (p.avance === k ? ' on' : '') + '" data-a="avance" data-v="' + k + '">' + AV[k][0] + ' ' + L(AV[k][1], AV[k][2]) + '</button>'; }).join('') : '') +
      '<button class="pz-b" data-a="fijar">📌 ' + (p.fijada ? L('Soltar', 'Unpin') : L('Fijar', 'Pin')) + '</button>' + (p.estado === 'visible' ? '<button class="pz-b" data-a="ocultar">🙈 ' + L('Ocultar', 'Hide') + '</button>' : '<button class="pz-b oro" data-a="aprobar">✅ ' + L('Aprobar', 'Approve') + '</button>') + '<button class="pz-b rojo" data-a="borrar">🗑️ ' + L('Borrar', 'Delete') + '</button></div>';
  }
  var ver = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { ver.unobserve(e.target); ponerFoto(e.target); } }); }, { rootMargin: '300px' }) : null;
  function ponerFoto(i) { var id = i.dataset.foto; (fotos[id] || (fotos[id] = uno('fotos/' + id).then(function (f) { return 'data:image/jpeg;base64,' + f.datos; }))).then(function (u) { i.src = u; }, function () { delete fotos[id]; }); }
  function mirarFotos(c) { c.querySelectorAll('img[data-foto]').forEach(function (i) { if (ver && !dlg.contains(i)) ver.observe(i); else ponerFoto(i); }); }
  function tapado(p) { return yo && yo.bloqueados && yo.bloqueados[p.uid] && !p.oficial; }
  function pintarFijos() {
    $('pz-secs').innerHTML = SEC.concat(yo ? [['mias', '🙋', 'Lo mío', 'Mine']] : [], yo && yo.mod ? [['mod', '🛡️', 'Moderación', 'Moderation']] : []).map(function (s) { return '<button class="pz-s' + (V.sec === s[0] ? ' on' : '') + '" data-s="' + s[0] + '">' + s[1] + ' ' + L(s[2], s[3]) + (s[0] === 'mod' && V.n ? '<i>' + V.n + '</i>' : '') + '</button>'; }).join('');
    $('pz-orden').innerHTML = [['creado', 'Recientes', 'Recent'], ['votos', 'Más votadas', 'Top voted']].map(function (o) { return '<button data-o="' + o[0] + '" class="' + (V.orden === o[0] ? 'on' : '') + '">' + L(o[1], o[2]) + '</button>'; }).join('');
    $('pz-buscar').placeholder = L('Buscar en la Plaza…', 'Search the Square…'); $('pz-buscar').setAttribute('aria-label', L('Buscar', 'Search')); $('pz-nueva').textContent = '✏️ ' + L('Publicar', 'Post');
    $('pz-yo').innerHTML = yo ? L('Estás como ', 'Signed in as ') + '<b>' + esc(yo.nombre) + '</b>' : sesion === 'mirando' ? '' : L('Estás de visita: puedes leer.', 'You are visiting: you can read.');
    $('pz-reglas').innerHTML = '<summary>📜 ' + L('Reglas de la Plaza', 'Square rules') + '</summary><ul>' + [['Respeta a los demás: nada de insultos, amenazas ni acoso.', 'Respect others: no insults, threats or harassment.'], ['No pongas datos personales, ni tuyos ni de otros: teléfono, dirección, correo, contraseña o fotos de personas.', 'No personal information, yours or anyone else’s: phone, address, email, password or photos of people.'], ['Nada de trampas, venta de cuentas ni programas para hacer trampas.', 'No cheating, account selling or cheat programs.'], ['Sin publicidad ni enlaces a otras páginas.', 'No ads or links to other sites.'], ['Sube solo fotos de tu reino que puedas compartir.', 'Only upload photos of your kingdom that you may share.'], ['Las 2 primeras publicaciones de cada cuenta se revisan antes de salir. Hay un límite de 5 publicaciones por hora.', 'Each account’s first 2 posts are reviewed first. There is a limit of 5 posts per hour.'], ['Si ves algo malo, toca ⋯ y Reportar. Quien rompa las reglas puede perder el permiso para escribir aquí.', 'If you see something wrong, tap ⋯ and Report. Anyone who breaks the rules can lose the right to write here.']].map(function (r) { return '<li>' + L(r[0], r[1]) + '</li>'; }).join('') + '</ul>';
  }
  function pintarLista() {
    if (V.sec === 'mod') return; var f = V.fijas.filter(function (p) { return !tapado(p); }), ids = f.map(function (p) { return p.id; }), r = V.lista.filter(function (p) { return ids.indexOf(p.id) < 0 && !tapado(p); });
    $('pz-lista').innerHTML = f.concat(r).map(function (p) { return tarjeta(p); }).join('') + (V.error ? '<p class="pz-nada">' + L('No se pudo cargar la Plaza.', 'The Square could not load.') + '<br><br><button class="pz-b" data-a="otra">' + L('Probar otra vez', 'Try again') + '</button></p>' : V.carga ? '<p class="pz-nada">' + L('Cargando…', 'Loading…') + '</p>' : !V.fin ? '<button class="pz-b pz-mas" data-a="siguiente">' + L('Ver más', 'Show more') + '</button>' : !f.length && !r.length ? '<p class="pz-nada">' + (V.q ? L('No hay nada con «' + esc(V.q) + '».', 'Nothing found for “' + esc(V.q) + '”.') : L('Todavía no hay nada aquí. ¡Sé el primero!', 'Nothing here yet. Be the first!')) + '</p>' : '');
    mirarFotos($('pz-lista'));
  }
  var turno = 0;
  function cargar(nueva) {
    pintarFijos(); if (V.sec === 'mod') return cargarMod(); var t = nueva ? ++turno : turno;
    if (nueva) { V.lista = []; V.fijas = []; V.fin = false; V.leidas = 0; } V.carga = true; V.error = false; pintarLista();
    var pal = limpio(V.q).split(/[^a-z0-9]+/).filter(function (p) { return p.length > 2; }).sort(function (a, b) { return b.length - a.length; }), mias = V.sec === 'mias';
    var fil = mias ? [['uid', 'EQUAL', yo.uid]] : [['estado', 'EQUAL', 'visible']]; if (V.sec !== 'todo' && !mias) fil.push(['seccion', 'EQUAL', V.sec]); if (pal[0] && !mias) fil.push(['palabras', 'ARRAY_CONTAINS', pal[0].slice(0, 8)]);
    var pf = nueva && !V.q && !mias ? consulta('posts', [['estado', 'EQUAL', 'visible'], ['fijada', 'EQUAL', true]], 'fijadaEn', true, 12) : Promise.resolve(null);
    return Promise.all([consulta('posts', fil, mias ? 'creado' : V.orden, true, PAG, V.leidas), pf]).then(function (r) {
      if (t !== turno) return; V.leidas += r[0].length; V.fin = r[0].length < PAG; V.carga = false;
      if (r[1]) V.fijas = r[1].filter(function (p) { return V.sec === 'todo' || p.seccion === V.sec; });
      V.lista = V.lista.concat(r[0].filter(function (p) { var h = limpio(p.titulo + ' ' + p.texto + ' ' + p.nombre + ' ' + (p.en ? p.en.titulo + p.en.texto : '')); return pal.every(function (x) { return h.indexOf(x) >= 0 || (p.alianza && limpio(p.alianza).indexOf(x) >= 0); }); })); pintarLista();
    }).catch(function (e) { if (t !== turno) return; console.warn(e); V.carga = false; V.error = true; pintarLista(); });
  }

  /* ---------- ventanas ---------- */
  function ventana(tit, html, chico) { dlg.className = chico ? 'chico' : ''; dlg.innerHTML = '<div class="pz-dc"><b>' + tit + '</b><button class="pz-x" data-a="cerrar" aria-label="' + L('Cerrar', 'Close') + '">✕</button></div><div class="pz-dd">' + html + '</div>'; if (!dlg.open) dlg.showModal(); dlg.appendChild(avisoEl); /* el aviso no se pierde al redibujar */ dlg.scrollTop = 0; }
  function cerrar() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () { document.body.appendChild(avisoEl); abierto = null; if (/^#p\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); });
  function pedirCuenta() {
    if (usuario) return false; if (sesion === 'mirando') { aviso(L('Un momento, buscando tu cuenta…', 'One moment, finding your account…')); return true; }
    ventana(L('Entra con tu cuenta', 'Use your account'), '<p>' + L('Para publicar, comentar o votar se usa <b>tu misma cuenta de Brother Kingdom</b>. No hay que crear otra.', 'To post, comment or vote you use <b>your same Brother Kingdom account</b>. There is no other account to create.') + '</p><p>' + L('Entra o crea tu cuenta en el juego y vuelve a la Plaza: te reconocerá sola.', 'Sign in or create your account in the game and come back: the Square will recognize you.') + '</p><a class="pz-juego jugar" href="/?jugar=1">⚔️ ' + L('Ir al juego', 'Go to the game') + '</a>', true); return true;
  }
  function buscar(id) { if (abierto && abierto.p.id === id) return abierto.p; return V.fijas.concat(V.lista, V.cola || []).filter(function (p) { return p.id === id; })[0]; }
  function cambiar(id, c) { V.fijas.concat(V.lista, abierto ? [abierto.p] : []).forEach(function (p) { if (p.id === id) Object.assign(p, c); }); }
  function repintar() { if (V.sec !== 'mod') pintarLista(); if (abierto) pintarPost(); }
  function quitar(id) { var f = function (p) { return p.id !== id; }; V.lista = V.lista.filter(f); V.fijas = V.fijas.filter(f); if (abierto && abierto.p.id === id) cerrar(); if (V.sec === 'mod') cargarMod(); else pintarLista(); }

  function abrir(id) {
    var p = buscar(id); history.replaceState(null, '', '#p/' + id);
    (p && p.texto && p.votos !== undefined ? Promise.resolve(p) : uno('posts/' + id)).then(function (p) { abierto = { p: p, com: null, txt: '' }; pintarPost(); leerCom(); }).catch(function () { aviso(L(ERR['no-existe'][0], ERR['no-existe'][1])); history.replaceState(null, '', location.pathname + location.search); });
  }
  function leerCom() {
    var a = abierto, id = a.p.id, pa = '/posts/' + id, fs = [consulta('comentarios', [['estado', 'EQUAL', 'visible']], 'creado', false, 200, 0, pa)]; if (a.p.estado !== 'visible' && !(yo && yo.mod)) fs = [Promise.resolve([])];
    if (yo) fs.push(consulta('comentarios', [['uid', 'EQUAL', yo.uid]], '', false, 100, 0, pa)); if (yo && yo.mod) fs.push(consulta('comentarios', [['estado', 'EQUAL', 'revision']], 'creado', false, 100, 0, pa), consulta('comentarios', [['estado', 'EQUAL', 'oculta']], 'creado', false, 100, 0, pa));
    Promise.all(fs).then(function (r) { if (abierto !== a) return; var m = {}; [].concat.apply([], r).forEach(function (c) { m[c.id] = c; }); a.com = Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { return x.creado - y.creado; }); pintarPost(); }).catch(function (e) { console.warn(e); if (abierto === a) { a.com = []; pintarPost(); aviso(L('No se pudieron leer los comentarios.', 'Comments could not load.')); } });
  }
  function pintarPost() {
    var a = abierto, sc = dlg.open ? dlg.scrollTop : 0, ta = $('pz-ct'); if (ta) a.txt = ta.value;
    ventana(L('Publicación', 'Post'), tarjeta(a.p, true) + '<h3>💬 ' + L('Comentarios', 'Comments') + '</h3>' + (a.com ? a.com.filter(function (c) { return !tapado(c); }).map(function (c) {
      return '<div class="pz-com" data-com="' + c.id + '">' + quien(c) + (c.estado !== 'visible' ? '<span class="pz-e revision">' + (c.estado === 'oculta' ? '🙈 ' + L('Oculto', 'Hidden') : '⏳ ' + L('En revisión', 'In review')) + '</span>' : '') + '<p class="pz-t">' + esc(c.texto) + '</p><div class="pz-a">' + (yo && c.uid === yo.uid ? '<button class="pz-b" data-a="miborrar">🗑️ ' + L('Borrar', 'Delete') + '</button>' : '<button class="pz-b" data-a="reportar">🚩 ' + L('Reportar', 'Report') + '</button>' + (c.oficial ? '' : '<button class="pz-b" data-a="bloquear">🚫 ' + L('Bloquear', 'Block') + '</button>')) +
        (yo && yo.mod ? (c.estado === 'visible' ? '<button class="pz-b" data-a="ocultar">🙈 ' + L('Ocultar', 'Hide') + '</button>' : '<button class="pz-b" data-a="aprobar">✅ ' + L('Aprobar', 'Approve') + '</button>') + '<button class="pz-b" data-a="borrar">🗑️ ' + L('Borrar (moderador)', 'Delete (mod)') + '</button>' : '') + '</div></div>'; }).join('') || '<p class="pz-nada">' + L('Sin comentarios todavía.', 'No comments yet.') + '</p>' : '<p class="pz-nada">' + L('Cargando…', 'Loading…') + '</p>') +
      '<form class="pz-f" id="pz-cf"><label><span>' + L('Tu comentario', 'Your comment') + '</span><textarea id="pz-ct" maxlength="500" style="min-height:76px"></textarea></label><button class="pz-b oro">' + L('Comentar', 'Comment') + '</button></form>');
    $('pz-ct').value = a.txt; dlg.scrollTop = sc; mirarFotos(dlg);
    $('pz-cf').onsubmit = function (ev) {
      ev.preventDefault(); if (pedirCuenta()) return; var b = ev.target.querySelector('button'), t = $('pz-ct').value; b.disabled = true;
      hacer('comentar', { id: a.p.id, texto: t }).then(function (r) { a.txt = ''; $('pz-ct').value = ''; if (r.estado === 'visible') cambiar(a.p.id, { ncom: a.p.ncom + 1 }); aviso(r.estado === 'visible' ? L('Comentario publicado.', 'Comment posted.') : L('Enviado. Un moderador lo mira antes de que salga.', 'Sent. A moderator will check it first.')); leerCom(); if (V.sec !== 'mod') pintarLista(); }, function () { b.disabled = false; });
    };
  }
  /* foto: se achica en el teléfono hasta 1280 px y 280 KB; al volver a dibujarla se pierde la ubicación (y el servidor lo repite) */
  function achicar(f) {
    return new Promise(function (ok, no) {
      var i = new Image(), u = URL.createObjectURL(f); i.onerror = function () { URL.revokeObjectURL(u); no(new Error(L(ERR['foto-mala'][0], ERR['foto-mala'][1]))); };
      i.onload = function () {
        var lado = 1280, c = document.createElement('canvas'), k, d, q; URL.revokeObjectURL(u);
        for (; lado >= 480; lado -= 200) { k = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)); c.width = Math.max(40, Math.round(i.naturalWidth * k)); c.height = Math.max(40, Math.round(i.naturalHeight * k)); var x = c.getContext('2d'); x.fillStyle = '#1a0f07'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); for (q = 0.82; q >= 0.5; q -= 0.1) { d = c.toDataURL('image/jpeg', q); if (d.length < 280 * 1024 * 4 / 3) return ok(d); } }
        no(new Error(L(ERR['foto-grande'][0], ERR['foto-grande'][1])));
      }; i.src = u;
    });
  }
  function nueva() {
    if (pedirCuenta()) return; var foto = '', s0 = SEC.some(function (s) { return s[0] === V.sec && s[0] !== 'todo'; }) ? V.sec : 'ideas';
    ventana(L('Nueva publicación', 'New post'), (yo && yo.nueva ? '<p class="pz-nota">⏳ ' + L('Tus 2 primeras publicaciones las mira un moderador antes de salir.', 'Your first 2 posts are checked by a moderator first.') + '</p>' : '') + '<form class="pz-f" id="pz-nf"><label><span>' + L('Sección', 'Section') + '</span><select id="pz-ns">' + SEC.slice(1).map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === s0 ? ' selected' : '') + '>' + s[1] + ' ' + L(s[2], s[3]) + '</option>'; }).join('') + '</select></label><label><span>' + L('Título', 'Title') + '</span><input id="pz-nt" maxlength="80" autocomplete="off"></label><label><span>' + L('Texto', 'Text') + '</span><textarea id="pz-nx" maxlength="2000"></textarea></label><label><span>' + L('Foto', 'Photo') + ' <small>' + L('(opcional; se quita la ubicación)', '(optional; location is removed)') + '</small></span><input id="pz-nf1" type="file" accept="image/*"></label><img id="pz-np" class="pz-foto" hidden alt="' + L('Tu foto', 'Your photo') + '"><p class="pz-err" id="pz-ne" role="alert"></p><div class="fila"><button class="pz-b oro">' + L('Publicar', 'Post') + '</button><button class="pz-b" type="button" data-a="cerrar">' + L('Cancelar', 'Cancel') + '</button></div></form>');
    $('pz-nf1').onchange = function () { var f = this.files[0]; foto = ''; $('pz-np').hidden = true; $('pz-ne').textContent = ''; if (f) achicar(f).then(function (d) { foto = d; $('pz-np').src = d; $('pz-np').hidden = false; }, function (e) { $('pz-ne').textContent = e.message; }); };
    $('pz-nf').onsubmit = function (ev) {
      ev.preventDefault(); var b = ev.target.querySelector('.oro'); b.disabled = true; b.textContent = L('Publicando…', 'Posting…'); $('pz-ne').textContent = '';
      llamar('publicar', { seccion: $('pz-ns').value, titulo: $('pz-nt').value, texto: $('pz-nx').value, foto: foto ? foto.split(',')[1] : '' }).then(function (r) { var s = $('pz-ns').value; cerrar(); V.sec = r.estado === 'visible' ? s : 'mias'; V.orden = 'creado'; V.q = $('pz-buscar').value = ''; aviso(r.estado === 'visible' ? L('¡Publicado!', 'Posted!') : L('Enviada. Un moderador la mira antes de que salga. La tienes en «Lo mío».', 'Sent. A moderator will check it first. It is under “Mine”.')); cargar(true); }, function (e) { b.disabled = false; b.textContent = L('Publicar', 'Post'); $('pz-ne').textContent = e.message; });
    };
  }
  function opciones(p) {
    var mia = yo && p.uid === yo.uid; ventana(esc(txt(p).titulo), '<div class="pz-op" data-id="' + p.id + '">' + (mia ? '<button class="pz-b rojo" data-a="miborrar">🗑️ ' + L('Borrar mi publicación', 'Delete my post') + '</button>' : '<button class="pz-b" data-a="reportar">🚩 ' + L('Reportar', 'Report') + '</button>' + (p.oficial ? '' : '<button class="pz-b" data-a="bloquear">🚫 ' + L('Bloquear a ', 'Block ') + esc(p.nombre) + '</button>' + (yo && yo.mod ? '<button class="pz-b rojo" data-a="cuenta">⛔ ' + L('Bloquear su cuenta en la Plaza', 'Ban this account from the Square') + '</button>' : ''))) + '</div>', true);
  }
  function preguntar(tit, t, si, fn) { ventana(tit, '<p>' + t + '</p><div class="pz-a"><button class="pz-b rojo" id="pz-si">' + si + '</button><button class="pz-b" data-a="cerrar">' + L('Cancelar', 'Cancel') + '</button></div>', true); $('pz-si').onclick = function () { this.disabled = true; fn().then(null, function () { cerrar(); }); }; }
  function reportar(id, com) {
    if (pedirCuenta()) return; ventana('🚩 ' + L('¿Qué pasa con esto?', 'What is wrong with this?'), '<div class="pz-op">' + MOT.map(function (m) { return '<button class="pz-b" data-m="' + m[0] + '">' + L(m[1], m[2]) + '</button>'; }).join('') + '</div>', true);
    dlg.querySelector('.pz-op').onclick = function (ev) { var m = ev.target.dataset.m; if (!m) return; hacer('reportar', { id: id, com: com || '', motivo: m }, L('Gracias. Un moderador lo va a mirar.', 'Thanks. A moderator will check it.')).then(cerrar, cerrar); };
  }
  /* ---------- panel de moderación ---------- */
  function cargarMod() {
    var c = $('pz-lista'); if (!V.cola) c.innerHTML = '<p class="pz-nada">' + L('Cargando…', 'Loading…') + '</p>';
    return Promise.all([consulta('cola', [['abierta', 'EQUAL', true]], 'creado', true, 60), consulta('usuarios', [['bloqueada', 'EQUAL', true]], '', false, 60)]).then(function (r) {
      V.cola = r[0]; V.n = r[0].length; pintarFijos(); if (V.sec !== 'mod') return;
      c.innerHTML = (r[0].length ? r[0].map(function (q) {
        return '<article class="pz-c" data-id="' + q.post + '"' + (q.com ? ' data-com="' + q.com + '"' : '') + ' data-uid="' + q.uid + '"><div class="pz-q"><span class="pz-e revision">' + (q.tipo === 'reporte' ? '🚩 ' + L('Reportada', 'Reported') + ' · ' + q.n : '⏳ ' + L('Por aprobar', 'To approve')) + '</span>' + q.motivos.map(function (m) { var x = MOT.filter(function (y) { return y[0] === m; })[0]; return '<span class="pz-e">' + (x ? L(x[1], x[2]) : esc(m)) + '</span>'; }).join('') + '<b>' + esc(q.nombre) + '</b><span>' + hace(q.creado) + '</span></div><h2>' + esc(q.titulo) + '</h2><p class="pz-t">' + esc(q.texto) + '</p>' + (q.foto ? '<img class="pz-foto" data-foto="' + q.post + '" alt="' + L('Foto por revisar', 'Photo to review') + '" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">' : '') +
          '<div class="pz-mod"><button class="pz-b oro" data-a="aprobar">✅ ' + (q.tipo === 'reporte' ? L('Está bien', 'It’s fine') : L('Aprobar', 'Approve')) + '</button><button class="pz-b" data-a="ocultar">🙈 ' + L('Ocultar', 'Hide') + '</button><button class="pz-b rojo" data-a="borrar">🗑️ ' + L('Borrar', 'Delete') + '</button><button class="pz-b rojo" data-a="cuenta">⛔ ' + L('Bloquear cuenta', 'Ban account') + '</button><button class="pz-b" data-a="abrir">👁️ ' + L('Ver', 'View') + '</button></div></article>'; }).join('') : '<p class="pz-nada">✅ ' + L('Nada pendiente.', 'Nothing pending.') + '</p>') +
        '<h3>⛔ ' + L('Cuentas bloqueadas', 'Banned accounts') + '</h3>' + (r[1].length ? r[1].map(function (u) { return '<div class="pz-com" data-uid="' + u.id + '"><b>' + esc(u.nombre || 'Jugador') + '</b> <button class="pz-b" data-a="perdonar">' + L('Desbloquear', 'Unban') + '</button></div>'; }).join('') : '<p>' + L('Ninguna.', 'None.') + '</p>') + '<p class="pz-a"><button class="pz-b" data-a="apertura">📌 ' + L('Poner las 5 publicaciones de apertura', 'Add the 5 opening posts') + '</button></p>'; mirarFotos(c);
    }).catch(function (e) { console.warn(e); if (V.sec === 'mod') c.innerHTML = '<p class="pz-nada">' + L('No se pudo abrir la moderación.', 'Moderation could not load.') + '</p>'; });
  }

  /* ---------- toques ---------- */
  function toque(ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a, caja = b.closest('[data-id]'), cc = b.closest('[data-com]'), com = cc ? cc.dataset.com : '', id = caja ? caja.dataset.id : abierto ? abierto.p.id : '', p = id && buscar(id), d = { id: id, com: com };
    var c = com && abierto && abierto.com ? abierto.com.filter(function (x) { return x.id === com; })[0] : null, uid = (b.closest('[data-uid]') || { dataset: {} }).dataset.uid || (c || p || {}).uid, nom = (c || p || {}).nombre || '', mod = V.sec === 'mod' && !abierto;
    function hecho() { if (com && abierto) leerCom(); if (V.sec === 'mod') cargarMod(); }
    if (a === 'cerrar') cerrar(); else if (a === 'abrir') abrir(id); else if (a === 'otra') cargar(true); else if (a === 'siguiente') cargar(false); else if (a === 'mas') opciones(p); else if (a === 'reportar') reportar(id, com);
    else if (a === 'voto') { if (pedirCuenta()) return; var si = !votos[id]; b.disabled = true; hacer('votar', { id: id, si: si }).then(function (r) { if (si) votos[id] = 1; else delete votos[id]; cambiar(id, { votos: r.votos }); repintar(); }, function () { b.disabled = false; }); }
    else if (a === 'bloquear') { if (pedirCuenta()) return; preguntar('🚫 ' + L('Bloquear a ', 'Block ') + esc(nom), L('Dejarás de ver lo que publique. No se entera. Lo puedes deshacer en «Lo mío».', 'You will stop seeing their posts. They won’t know. You can undo it under “Mine”.'), L('Bloquear', 'Block'), function () { return hacer('bloquear', { uid: uid, si: true }, L('Ya no verás lo que publique.', 'You won’t see their posts anymore.')).then(function () { yo.bloqueados[uid] = nom; cerrar(); pintarLista(); }); }); }
    else if (a === 'soltar') hacer('bloquear', { uid: uid, si: false }, L('Desbloqueado.', 'Unblocked.')).then(function () { delete yo.bloqueados[uid]; bloqueados(); });
    else if (a === 'miborrar') preguntar('🗑️ ' + L('¿Borrarlo?', 'Delete it?'), L('Se borra para siempre.', 'It is deleted forever.'), L('Borrar', 'Delete'), function () { return hacer('borrarMio', d, L('Borrado.', 'Deleted.')).then(function () { if (com) { cerrar(); abrirDeNuevo(id); } else quitar(id); }); });
    else if (a === 'borrar') preguntar('🗑️ ' + L('Borrar como moderador', 'Delete as moderator'), L('Se borra para siempre, con su foto y sus comentarios. Si solo quieres quitarlo de la vista, usa «Ocultar».', 'It is deleted forever, with its photo and comments. To just remove it from view, use “Hide”.'), L('Borrar para siempre', 'Delete forever'), function () { return hacer('borrar', d, L('Borrado para siempre.', 'Deleted forever.')).then(function () { cerrar(); if (com) { if (V.sec === 'mod') cargarMod(); else abrirDeNuevo(id); } else quitar(id); }); });
    else if (a === 'aprobar' || a === 'ocultar') { b.disabled = true; hacer(a, d, a === 'aprobar' ? L('Aprobada: ya la ven todos.', 'Approved: everyone can see it.') : L('Oculta: solo la ven su autor y los moderadores.', 'Hidden: only its author and moderators see it.')).then(function () { if (!com) { cambiar(id, { estado: a === 'aprobar' ? 'visible' : 'oculta' }); repintar(); } hecho(); }, function () { b.disabled = false; }); }
    else if (a === 'fijar') hacer('fijar', { id: id, si: !p.fijada }, p.fijada ? L('Ya no está fijada.', 'Unpinned.') : L('Fijada arriba.', 'Pinned on top.')).then(function () { cambiar(id, { fijada: !p.fijada }); if (abierto) pintarPost(); cargar(true); });
    else if (a === 'avance') hacer('avance', { id: id, avance: b.dataset.v }, L('Marcada: ', 'Marked: ') + L(AV[b.dataset.v][1], AV[b.dataset.v][2])).then(function () { cambiar(id, { avance: b.dataset.v }); repintar(); });
    else if (a === 'cuenta') preguntar('⛔ ' + L('Bloquear la cuenta', 'Ban this account'), L('No podrá publicar, comentar ni votar en la Plaza. <b>Su reino en el juego no se toca.</b> Lo puedes deshacer en Moderación.', 'They won’t be able to post, comment or vote here. <b>Their kingdom in the game is not affected.</b> You can undo it in Moderation.'), L('Bloquear cuenta', 'Ban account'), function () { return hacer('bloquearCuenta', { uid: uid, si: true }, L('Cuenta bloqueada en la Plaza.', 'Account banned from the Square.')).then(function () { cerrar(); if (V.sec === 'mod') cargarMod(); }); });
    else if (a === 'perdonar') hacer('bloquearCuenta', { uid: uid, si: false }, L('Cuenta desbloqueada.', 'Account unbanned.')).then(cargarMod);
    else if (a === 'apertura') { b.disabled = true; hacer('apertura', {}).then(function (r) { aviso(r.n ? L('Puestas: ' + r.n, 'Added: ' + r.n) : L('Ya estaban puestas.', 'They were already there.')); b.disabled = false; }, function () { b.disabled = false; }); }
  }
  function abrirDeNuevo(id) { cargar(true).then(function () { abrir(id); }); }
  function bloqueados() { var k = Object.keys((yo && yo.bloqueados) || {}); if (V.sec !== 'mias' || !k.length) return pintarLista(); pintarLista(); $('pz-lista').insertAdjacentHTML('beforeend', '<h3>🚫 ' + L('Jugadores que bloqueaste', 'Players you blocked') + '</h3>' + k.map(function (u) { return '<div class="pz-com" data-uid="' + esc(u) + '"><b>' + esc(yo.bloqueados[u]) + '</b> <button class="pz-b" data-a="soltar">' + L('Desbloquear', 'Unblock') + '</button></div>'; }).join('')); }
  $('pz-lista').addEventListener('click', toque); dlg.addEventListener('click', toque); $('pz-nueva').onclick = nueva;
  $('pz-secs').onclick = function (ev) { var b = ev.target.closest('[data-s]'); if (!b) return; V.sec = b.dataset.s; if (V.sec === 'mias') V.q = $('pz-buscar').value = ''; Promise.resolve(cargar(true)).then(function () { if (V.sec === 'mias') bloqueados(); }); b = $('pz-secs').querySelector('.on'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' }); };
  $('pz-orden').onclick = function (ev) { var o = ev.target.dataset.o; if (o) { V.orden = o; if (V.sec === 'mod' || V.sec === 'mias') V.sec = 'todo'; cargar(true); } };
  var tb; $('pz-buscar').oninput = function () { var x = this; clearTimeout(tb); tb = setTimeout(function () { V.q = x.value.trim(); if (V.sec === 'mod' || V.sec === 'mias') V.sec = 'todo'; cargar(true); }, 400); };
  document.addEventListener('bk-idioma', function () { pintarFijos(); if (V.sec === 'mod') cargarMod(); else pintarLista(); if (abierto) pintarPost(); });

  /* ---------- arranque: primero se lee, después se busca tu cuenta ---------- */
  cargar(true); var enl = /^#p\/([\w-]+)$/.exec(location.hash); if (enl) abrir(enl[1]);
  function guion(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  guion('/js/firebase-app-compat.js?v=1514').then(function () { return guion('/js/firebase-auth-compat.js?v=1514'); }).then(function () {
    firebase.initializeApp(CFG); var au = firebase.auth(); if (EMU) au.useEmulator('http://127.0.0.1:9099');
    au.onAuthStateChanged(function (u) {
      usuario = u; yo = null; votos = {}; if (!u) { sesion = 'visita'; pintarFijos(); if (V.sec === 'mod' || V.sec === 'mias') { V.sec = 'todo'; cargar(true); } return; }
      Promise.all([llamar('yo'), consulta('votos', [['uid', 'EQUAL', u.uid]], '', false, 1000)]).then(function (r) { yo = r[0]; sesion = 'dentro'; r[1].forEach(function (v) { votos[v.post] = 1; }); pintarFijos(); repintar(); if (abierto) leerCom(); if (yo.mod) cargarMod(); }).catch(function (e) { console.warn(e); sesion = 'visita'; pintarFijos(); aviso(L('No se pudo comprobar tu cuenta. Recarga la página.', 'Your account could not be checked. Reload the page.')); });
    });
  }).catch(function (e) { console.warn(e); sesion = 'visita'; pintarFijos(); });
})();
