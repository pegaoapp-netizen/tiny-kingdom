/* Brother Kingdom · FORTALEZA DE HÉROES v2 (rama mejora-heroes-v2, dic 2026)
 * El teléfono solo ENSEÑA y PIDE: todo lo que cuenta (niveles, experiencia, ocupados, defensa, gobierno, expediciones, premios,
 * formaciones) lo decide la función heroesV2 del servidor (nube/functions/heroes/servidor.js) y lo guarda en heroes2/{uid}.
 * Los bonos se calculan con js/tk-heroes-datos.js, el mismo archivo que usa el servidor (lo que ves es lo que se aplica).
 * Los héroes NO llevan armaduras: eso es de los caballeros (Salón de Caballeros).
 */
(function () {
  'use strict';
  var D = window.TkH2D, V = null, apagado = false, pidiendo = null, pestana = 'ciudad', ver3D = false, fichaId = null, selExp = { c: null, h: [] }, hueco = 0, ultimo = 0, aplicando = false;
  function B() { return window.__tkH2; }
  function L(a, b) { return B() ? B().L(a, b) : a; }
  function esc(t) { return B() ? B().esc(String(t == null ? '' : t)) : String(t); }
  /* v11.42: el descanso se cuenta con el reloj del teléfono que nunca se para (TkHora.original) + la diferencia con el servidor.
     Antes se usaba Date, que desde la v11.31 ya es la hora del servidor: la diferencia se sumaba dos veces y, en el iPhone,
     ese Date se queda parado mientras el juego está en segundo plano, así que los héroes no se despertaban al volver. */
  function RELOJ() { return (window.TkHora && TkHora.original) || Date; }
  function ahora() { return RELOJ().now() + (V ? V.dif || 0 : 0); }
  var NOM_ESTADO = { disponible: ['Disponible', 'Available', 'ok'], defendiendo: ['Defendiendo', 'Defending', 'def'], gobernando: ['Gobernando', 'Governing', 'gob'], marchando: ['Marchando', 'Marching', 'fuera'],
    combatiendo: ['Combatiendo', 'Fighting', 'fuera'], explorando: ['Explorando', 'Exploring', 'fuera'], recuperandose: ['💤 Descansando', '💤 Resting', 'rec'] };
  var NOM_CLASE = { inf: ['Infantería', 'Infantry', '🗡️'], cab: ['Caballería', 'Cavalry', '🐎'], dist: ['Tiradores', 'Ranged', '🏹'], asedio: ['Asedio', 'Siege', '🪨'] };
  var NOM_ECO = { cosecha: ['Comida', 'Food', '🌾'], lenadores: ['Madera', 'Wood', '🪵'], canteros: ['Piedra', 'Stone', '🪨'], impuestos: ['Impuestos', 'Taxes', '🪙'], obras: ['Obras más rápidas', 'Faster works', '🔨'] };

  /* ---------- servidor ---------- */
  function llamar(accion, datos) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser; if (!u) return Promise.reject(new Error(L('Sin sesión', 'Not signed in')));
    var proyecto = (firebase.app().options || {}).projectId, cuerpo = Object.assign({ accion: accion }, datos || {}), t0 = RELOJ().now();
    return u.getIdToken().then(function (tok) { return fetch('https://us-central1-' + proyecto + '.cloudfunctions.net/heroesV2', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: cuerpo }) }); })
      .then(function (r) { if (r.status === 404) { apagado = true; throw new Error(L('La Fortaleza nueva aún no está publicada.', 'The new Fortress is not published yet.')); }
        return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.result; }); })
      .then(function (v) { if (v && v.apagado) { apagado = true; V = null; return v; } apagado = false; v.dif = v.ahora ? v.ahora - Math.round((t0 + RELOJ().now()) / 2) : 0; V = v; ultimo = Date.now(); cacheEco = null; aplicarPendientes(); if (B() && B().abierto()) pintar(); return v; });
  }
  function cargar() { if (pidiendo) return pidiendo; pidiendo = llamar('estado').then(function (v) { pidiendo = null; return v; }, function (e) { pidiendo = null; throw e; }); return pidiendo; }
  function hacer(accion, datos, ok) {
    return llamar(accion, datos).then(function (v) { if (ok && B()) { B().consejo(ok); B().sonar('magia'); } return v; }, function (e) { if (B()) { B().consejo('⚠️ ' + e.message); B().sonar('error'); } throw e; });
  }
  /* cada 3 s mira si ya puede pedir la ficha; después la refresca cada 2 min (y al abrir la Fortaleza) */
  setInterval(function () { var b = B(); if (!b || !b.listo() || apagado && Date.now() - ultimo < 600000) return; if (!V && !pidiendo && Date.now() - ultimo > 15000) { ultimo = Date.now(); cargar().catch(function () {}); }
    else if (V && Date.now() - ultimo > 120000) cargar().catch(function () {});
    else if (V) avisarNivel(b); }, 3000);
  /* v14.66: si un héroe sube en el juego, se guarda la partida y se avisa al servidor enseguida (espera a que termines de subirlo: 3 s sin cambios).
     Cada nivel se avisa una sola vez; si el servidor no lo acepta, no se insiste. */
  var nivAntes = '', nivAvisado = '';
  function avisarNivel(b) {
    var max = (V.ajustes && V.ajustes.nivelMax) || 60, l = (V.heroes || []).filter(function (h) { return Math.min(max, b.nivelJuego(h.id)) > h.nv; }).map(function (h) { return h.id + b.nivelJuego(h.id); }).join(',');
    if (!l || l === nivAvisado) { nivAntes = l; return; } if (l !== nivAntes) { nivAntes = l; return; }
    nivAvisado = l; b.guardarNube().then(function (ok) { if (ok) return cargar(); nivAvisado = ''; }).catch(function () { nivAvisado = ''; });
  }

  /* ---------- premios: se aplican UNA vez (id en estado.h2Hechos) y se confirman cuando la partida ya está guardada en la nube ---------- */
  function aplicarPendientes() {
    var b = B(); if (!V || !V.pend || aplicando || !b || !b.listo()) return; var ids = Object.keys(V.pend); if (!ids.length) return;
    var hechos = b.hechos(), items = [], nuevos = 0;
    ids.forEach(function (id) { if (hechos.indexOf(id) >= 0) return; var p = V.pend[id] || {}; nuevos++;
      Object.keys(p.rec || {}).forEach(function (r) { var n = Math.max(0, Math.floor(+p.rec[r] || 0)); if (n) { b.recurso(r, n); items.push({ ico: b.icoRec(r), n: n, nom: b.nomRec(r) }); } });
      Object.keys(p.obj || {}).forEach(function (k) { var n = Math.max(0, Math.floor(+p.obj[k] || 0)); if (n && b.objeto(k, n)) items.push({ ico: b.icoObj(k), n: n, nom: b.nomObj(k) }); });
      if (p.pieza && p.pieza.t) { b.pieza(p.pieza.t, p.pieza.r || 'comun'); items.push({ ico: '🛡️', n: 1, nom: b.nomPieza(p.pieza.t) + ' · ' + L('para tus caballeros', 'for your knights') }); }
      Object.keys(p.exp || {}).forEach(function (h) { items.push({ ico: '⭐', n: p.exp[h], nom: L('EXP de ', 'EXP for ') + b.nombre(h) + ((p.subio || []).indexOf(h) >= 0 ? ' ⬆️' : '') }); });
      hechos.push(id); });
    if (hechos.length > 100) hechos.splice(0, hechos.length - 100);
    aplicando = true;
    var fin = function () { aplicando = false; };
    (nuevos ? b.guardarNube() : Promise.resolve(true)).then(function (ok) { if (!ok) { fin(); return; } /* sin guardar en la nube no se confirma: se repite luego sin dar doble (ya está en h2Hechos) */
      return llamar('confirmar', { ids: ids.filter(function (i) { return hechos.indexOf(i) >= 0; }) }).then(fin, fin); }, fin);
    if (nuevos) { b.hud(); b.recompensas('🧭 ' + L('Vuelve la expedición', 'Expedition returns'), items); }
    var suben = []; ids.forEach(function (id) { ((V.pend[id] || {}).subio || []).forEach(function (h) { if (suben.indexOf(h) < 0) suben.push(h); }); }); if (nuevos && suben.length) setTimeout(function () { celebrar(suben); }, 600);
  }

  /* v11.05 (fase 7): efecto al subir de nivel: el retrato con un halo dorado y el nivel nuevo */
  function celebrar(l) { var b = B(); if (!b || !l.length) return; estilos(); var d = document.createElement('div'); d.className = 'h2-sube';
    d.innerHTML = l.slice(0, 3).map(function (id) { var h = heroe(id); return '<div class="h2-sube-h"><span class="h2-sube-foto">' + b.foto(id) + '</span><b>' + esc(b.nombre(id)) + '</b><i>⬆️ ' + L('Nivel ', 'Level ') + (h ? h.nv : '') + '</i></div>'; }).join('');
    document.body.appendChild(d); b.sonar('cuerno'); d.addEventListener('click', function () { d.remove(); }); setTimeout(function () { if (d.parentNode) d.remove(); }, 2800); }
  /* ---------- lo que necesita el resto del juego ---------- */
  function heroe(id) { if (!V) return null; for (var i = 0; i < V.heroes.length; i++) if (V.heroes[i].id === id) return V.heroes[i]; return null; }
  function estadoReal(h) { if (!h) return 'disponible'; if (h.hasta && h.hasta <= ahora() && ['marchando', 'combatiendo', 'explorando', 'recuperandose'].indexOf(h.estado) >= 0) return h.estado === 'recuperandose' && h.ciudad != null ? (D.H[h.id] && D.H[h.id].esp === 'economia' ? 'gobernando' : 'defendiendo') : 'disponible'; return h.estado; } /* v11.42: el que despierta en su ciudad vuelve a defenderla (o gobernarla), como hace el servidor */
  /* v11.30 (dueño, como el vídeo): ACELERAR EL DESCANSO. El teléfono gasta el reloj o las gemas, el servidor quita el tiempo; si dice que no, se devuelve lo gastado */
  function faltaSeg(id) { var h = heroe(id); return h && estadoReal(h) === 'recuperandose' ? Math.max(0, (h.hasta - ahora()) / 1000) : 0; }
  function acelerarDescanso(id, seg, devolver, pago) {
    var h = heroe(id); if (!h || !faltaSeg(id)) { if (devolver) devolver(); return; }
    h.hasta -= seg * 1000; if (h.hasta <= ahora() + 1000) { h.hasta = 0; h.estado = h.ciudad != null ? (D.H[id] && D.H[id].esp === 'economia' ? 'gobernando' : 'defendiendo') : 'disponible'; }
    if (B() && B().abierto()) pintar();
    llamar('acelerar', { heroe: id, seg: Math.round(seg), pago: pago || null }).catch(function (e) { if (devolver) devolver(); if (B()) { B().consejo('⚠️ ' + e.message + ' · ' + L('Te devolvimos lo gastado.', 'What you spent was refunded.')); B().sonar('error'); } cargar().catch(function () {}); });
  }
  function botonAcel(h) { return estadoReal(h) === 'recuperandose' && h.hasta > ahora() ? '<button class="comprar mini verde h2-acel" data-h2acel="' + h.id + '">⏩ ' + L('Acelerar', 'Speed up') + '</button>' : ''; }
  function estaFuera(h) { var e = estadoReal(h); return e === 'marchando' || e === 'combatiendo' || e === 'explorando'; }
  function vuelve(h) { var b = B(); return b && b.fueraMarcha ? b.fueraMarcha(h.id) : 0; } /* v14.58: hora en que llega a casa; 0 = está en la ciudad */
  function libreParaSalir(h) { var e = estadoReal(h); return h.lanzado && !vuelve(h) && (e === 'disponible' || e === 'defendiendo' || e === 'gobernando'); }
  function fuera(f) { if (!V) return f; V.heroes.forEach(function (h) { if (estaFuera(h)) f[h.id] = 1; }); return f; }
  var cacheEco = null;
  function bonoEco(id) {
    if (!V || !D || !NOM_ECO[id] || !B()) return 0; var v = String(B().villa() || 0);
    if (!cacheEco || cacheEco.v !== v || Date.now() - cacheEco.t > 30000) { var l = ((V.gob || {})[v] || []).map(heroe).filter(function (h) { return h && !estaFuera(h); }).map(function (h) { return { id: h.id, nv: h.nv }; });
      cacheEco = { v: v, t: Date.now(), g: D.bonosGrupo(l, 'E', V.ajustes) }; }
    return ((cacheEco.g.eco || {})[id] || 0) / 100;
  }

  /* ---------- piezas de interfaz ---------- */
  function espDe(id) { return D.ESPEC[(D.H[id] || {}).esp] || { ico: '❔', es: '?', en: '?' }; }
  function pct(v) { v = Math.round(v * 10) / 10; return (v > 0 ? '+' : '') + v + ' %'; }
  function lineasBonos(g, modo) {
    var out = []; if (!g) return out;
    if (modo === 'E') { Object.keys(g.eco || {}).forEach(function (k) { if (g.eco[k]) out.push(NOM_ECO[k][2] + ' ' + L(NOM_ECO[k][0], NOM_ECO[k][1]) + ' <b>' + pct(g.eco[k]) + '</b>'); }); return out; }
    if (modo === 'X') { if (g.exp.premio) out.push('🎁 ' + L('Premios', 'Rewards') + ' <b>' + pct(g.exp.premio) + '</b>'); if (g.exp.tiempo) out.push('⏱️ ' + L('Tiempo', 'Time') + ' <b>' + pct(-g.exp.tiempo) + '</b>'); return out; }
    D.CLASES.slice().sort(function (p, q) { var a = g.cls[p] || {}, b = g.cls[q] || {}; return ((b.atk || 0) + (b.vida || 0)) - ((a.atk || 0) + (a.vida || 0)); }).forEach(function (c) { var x = g.cls[c]; if (!x || (!x.atk && !x.vida)) return; var n = NOM_CLASE[c]; /* v11.04: primero lo que más suma */
      out.push(n[2] + ' ' + L(n[0], n[1]) + (x.atk ? ' · ⚔️ <b class="' + (x.atk < 0 ? 'h2-neg' : '') + '">' + pct(x.atk) + '</b>' : '') + (x.vida ? ' · ❤️ <b class="' + (x.vida < 0 ? 'h2-neg' : '') + '">' + pct(x.vida) + '</b>' : '')); });
    if (g.muro) out.push('🧱 ' + L('Ignora muralla', 'Ignores wall') + ' <b>' + g.muro + ' %</b>');
    (g.sin || []).forEach(function (s) { var x = D.SINERGIAS.filter(function (q) { return q.id === s; })[0]; if (x) out.push('🔗 ' + L('Sinergia', 'Synergy') + ': <b>' + L(x.es, x.en) + '</b>'); });
    if (g.topado) out.push('⚖️ ' + L('Tope alcanzado: los héroes no suman más', 'Cap reached: heroes add no more'));
    return out;
  }
  function pill(h) { var e = estadoReal(h), n = NOM_ESTADO[e] || NOM_ESTADO.disponible, t = h.hasta && h.hasta > ahora() && e !== 'defendiendo' && e !== 'gobernando' && e !== 'disponible' ? ' <i data-h2fin="' + h.hasta + '"></i>' : '';
    return '<span class="h2-pill h2-' + n[2] + '">' + L(n[0], n[1]) + t + '</span>'; }
  function barra(h) { var w = h.sig ? Math.min(100, Math.round(h.exp / h.sig * 100)) : 100; return '<div class="h2-barra"><i style="width:' + w + '%"></i><span>' + (h.sig ? B().num(h.exp) + ' / ' + B().num(h.sig) : L('Nivel máximo', 'Max level')) + '</span></div>'; }
  function chip(h, on, accion, extra) { var hh = D.H[h.id] || {}; return '<button class="h2-chip ' + (hh.rz || '') + (on ? ' on' : '') + '" data-' + accion + '="' + h.id + '"' + (extra || '') + '><span class="h2-mini">' + B().foto(h.id) + '</span><b>' + esc(B().nombre(h.id)) + '</b><small>' + espDe(h.id).ico + ' ' + L('Nv ', 'Lv ') + h.nv + '</small></button>'; }
  function nomClave(k) { var c = k.split('.'), q = c[1];
    if (c[0] === 'muro') return '🧱 ' + L('muralla ignorada', 'wall ignored'); if (c[0] === 'eco') return NOM_ECO[q] ? NOM_ECO[q][2] + ' ' + L(NOM_ECO[q][0], NOM_ECO[q][1]) : q;
    if (c[0] === 'exp') return q === 'premio' ? '🎁 ' + L('premios', 'rewards') : '⏱️ ' + L('menos tiempo', 'less time');
    var cl = c[0] === 'todo' ? ['🌐', L('todo el ejército', 'whole army')] : NOM_CLASE[c[0]] ? [NOM_CLASE[c[0]][2], L(NOM_CLASE[c[0]][0], NOM_CLASE[c[0]][1])] : ['', c[0]];
    return cl[0] + ' ' + cl[1] + ' ' + (q === 'atk' ? '⚔️' : '❤️'); }
  function lista(ids) { return (ids || []).map(heroe).filter(Boolean).map(function (h) { return { id: h.id, nv: h.nv }; }); }

  /* ---------- FORTALEZA ---------- */
  function tabs() {
    var t = [['ciudad', '🏰 ' + L('En la ciudad', 'In the city')], ['heroes', '🦸 ' + L('Todos', 'All')], ['exp', '🧭 ' + L('Expediciones', 'Expeditions')], ['form', '📜 ' + L('Formaciones', 'Formations')], ['hist', '🕮 ' + L('Historial', 'Log')]];
    if (V && V.dueno) t.push(['dueno', '👑 ' + L('Dueño', 'Owner')]);
    return '<div class="subtabs h2-tabs">' + t.map(function (x) { return '<button data-h2tab="' + x[0] + '" class="' + (pestana === x[0] || (pestana === 'ficha' && x[0] === 'heroes') || (pestana === 'elegir' && x[0] === 'ciudad') ? 'activo' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function htmlHeroes() {
    var FZ = {}, RZ = { comun: 0, raro: 1, legendario: 2, mitico: 3 }; (window.HEROES || []).forEach(function (x) { FZ[x.id] = ((RZ[x.rareza] != null ? RZ[x.rareza] : 4) * 1e7) + (x.vida || 0) * (x.dano || 0); });
    var l = V.heroes.slice().sort(function (a, b) { return (FZ[a.id] || 0) - (FZ[b.id] || 0) || a.poder - b.poder; }); /* v13.96 (dueño): del más flojo al más fuerte, como en la lista de Héroes */
    if (!l.length) return '<p class="nota">' + L('Todavía no tienes héroes. Recluta uno en la pestaña Héroes.', 'No heroes yet. Recruit one in the Heroes tab.') + '</p>';
    return '<p class="nota">📖 ' + L('Los héroes dirigen tus ejércitos, defienden tus ciudades, exploran y gobiernan. Suben con batallas y expediciones (no llevan armaduras: eso es de los caballeros).', 'Heroes lead armies, defend cities, explore and govern. They level up with battles and expeditions (no armor: that is for knights).') + '</p>' +
      '<div class="h2-grid">' + l.map(function (h) { var hh = D.H[h.id], es = espDe(h.id);
        return '<button class="h2-card ' + hh.rz + '" data-h2ver="' + h.id + '"><span class="h2-foto">' + B().foto(h.id) + '<i class="h2-nv">' + h.nv + '</i></span><b class="h2-nom">' + esc(B().nombre(h.id)) + '</b>' +
          '<span class="h2-esp">' + es.ico + ' ' + L(es.es, es.en) + '</span><span class="h2-poder">💪 ' + B().num(h.poder) + '</span>' + barra(h) + pill(h) + (h.lanzado ? '' : '<small class="h2-neg">' + L('No lanzado', 'Not released') + '</small>') + '</button>'; }).join('') + '</div>';
  }
  function htmlFicha(id) {
    var h = heroe(id), hh = D.H[id]; if (!h || !hh) { pestana = 'heroes'; return htmlHeroes(); }
    var es = espDe(id), hb = B().hab(hh.hab), A = V.ajustes, gA = D.bonosGrupo([{ id: id, nv: h.nv }], 'A', A), gD = D.bonosGrupo([{ id: id, nv: h.nv }], 'D', A), gE = D.bonosGrupo([{ id: id, nv: h.nv }], 'E', A), gX = D.bonosGrupo([{ id: id, nv: h.nv }], 'X', A);
    var prox = D.proxPasiva(id, h.nv), sigNv = h.nv < A.nivelMax ? D.bonosGrupo([{ id: id, nv: h.nv + 1 }], 'A', A) : null;
    function bloque(tit, g, modo) { var l = lineasBonos(g, modo); return l.length ? '<div class="h2-bloque"><h4>' + tit + '</h4>' + l.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div>' : ''; }
    var sin = D.SINERGIAS.filter(function (s) { return s.esp.indexOf(hh.esp) >= 0; });
    return '<button class="volver-mini" data-h2tab="heroes">‹ ' + L('Héroes', 'Heroes') + '</button>' +
      '<div class="h2-ficha ' + hh.rz + '">' + (ver3D ? '<div class="h2-ficha-foto h2-3d" id="h2-visor"><small>' + L('Arrastra para girar', 'Drag to rotate') + '</small></div>' : '<div class="h2-ficha-foto">' + B().foto(id) + '</div>') + '<div class="h2-ficha-dat"><h3>' + esc(B().nombre(id)) + '</h3>' +
      '<p class="h2-esp">' + es.ico + ' ' + L(es.es, es.en) + ' · ' + L({ comun: 'Común', raro: 'Raro', legendario: 'Legendario', mitico: 'Mítico' }[hh.rz], { comun: 'Common', raro: 'Rare', legendario: 'Legendary', mitico: 'Mythic' }[hh.rz]) + '</p>' +
      '<p>' + L('Nivel ', 'Level ') + '<b>' + h.nv + '</b> / ' + A.nivelMax + ' · 💪 <b>' + B().num(h.poder) + '</b></p>' + barra(h) + pill(h) + botonAcel(h) +
      '<button class="comprar mini azul" data-h2-3d="' + id + '">' + (ver3D ? '🖼️ ' + L('Ver retrato', 'View portrait') : '🧍 ' + L('Ver en 3D', 'View in 3D')) + '</button></div></div>' +
      '<p class="nota">' + L(es.des_es, es.des_en) + '</p>' +
      bloque('⚔️ ' + L('Al atacar', 'When attacking'), gA, 'C') + bloque('🛡️ ' + L('Al defender', 'When defending'), gD, 'C') + bloque('💰 ' + L('Gobernando una ciudad', 'Governing a city'), gE, 'E') + bloque('🧭 ' + L('En expediciones', 'On expeditions'), gX, 'X') +
      (sigNv ? '<p class="nota">⬆️ ' + L('Al subir al nivel ', 'At level ') + (h.nv + 1) + ': ' + (lineasBonos(sigNv, 'C')[0] || '') + '</p>' : '') +
      '<div class="h2-bloque"><h4>✨ ' + L('Habilidad activa', 'Active skill') + '</h4>' + (hb ? '<p>' + hb.ico + ' <b>' + hb.nom + '</b> · ' + hb.des + '</p><p class="nota">' + L('La usa en la batalla (hasta 3 héroes por lado, cada uno en una ronda distinta).', 'Used in battle (up to 3 heroes per side, each on a different round).') + '</p>' : '') + '</div>' +
      '<div class="h2-bloque"><h4>📘 ' + L('Pasivas', 'Passives') + '</h4>' + hh.pas.map(function (p) { var on = h.nv >= p[0]; return '<p class="' + (on ? '' : 'h2-off') + '">' + (on ? '✅' : '🔒 ' + L('Nv ', 'Lv ') + p[0]) + ' <b>' + L(p[1], p[2]) + '</b> · ' + Object.keys(p[3]).map(function (k) { return nomClave(k) + ' ' + pct(p[3][k]); }).join(', ') + '</p>'; }).join('') +
      (prox ? '<p class="nota">🔓 ' + L('Próxima: ', 'Next: ') + '<b>' + L(prox[1], prox[2]) + '</b> ' + L('en el nivel ', 'at level ') + prox[0] + '</p>' : '') + '</div>' +
      (sin.length ? '<div class="h2-bloque"><h4>🔗 ' + L('Sinergias', 'Synergies') + '</h4>' + sin.map(function (s) { var otra = s.esp[0] === hh.esp ? s.esp[1] : s.esp[0], e2 = D.ESPEC[otra]; return '<p><b>' + L(s.es, s.en) + '</b> · ' + L('con un héroe de ', 'with a hero of ') + e2.ico + ' ' + L(e2.es, e2.en) + '</p>'; }).join('') + '</div>' : '');
  }
  function htmlExp() {
    var A = V.ajustes, enCurso = V.exps || [], libres = V.heroes.filter(function (h) { return h.ciudad != null && libreParaSalir(h); }), maxE = V.maxExp || A.maxExpediciones;
    var h = '<p class="nota">🧭 ' + L('Manda héroes de expedición: vuelven con experiencia, recursos, materiales y piezas de armadura para tus caballeros. El premio lo decide el servidor.', 'Send heroes on expeditions: they return with experience, resources, materials and armor pieces for your knights. The server decides the reward.') + ' · ' + L('En curso: ', 'Ongoing: ') + '<b>' + enCurso.length + ' / ' + maxE + '</b>' + (V.nfort ? ' · 🏯 ' + L('Fortaleza nv ', 'Fortress lv ') + V.nfort : ' · 🏯 ' + L('Construye la Fortaleza de Héroes: en los niveles 5 y 10 da 1 expedición más.', 'Build the Heroes Fortress: levels 5 and 10 give 1 more expedition.')) + '</p>';
    h += enCurso.map(function (x) { var e = D.EXPED[x.c] || {}, listo = x.fin <= ahora(); return '<div class="h2-exp en-curso"><div><b>' + esc(L(e.es, e.en)) + '</b><small>' + x.h.map(function (k) { return esc(B().nombre(k)); }).join(', ') + '</small></div>' +
      (listo ? '<button class="comprar mini dorado" data-h2cobrar="' + x.id + '">🎁 ' + L('Cobrar', 'Collect') + '</button>' : '<span class="h2-reloj">⏳ <i data-h2fin="' + x.fin + '"></i></span>') + '</div>'; }).join('');
    h += (V.exped || []).map(function (c) { var e = D.EXPED[c]; if (!e) return ''; var abierta = selExp.c === c, puede = libres.filter(function (x) { return x.nv >= e.nvMin; });
      var elegidos = abierta ? selExp.h.filter(function (k) { return puede.some(function (x) { return x.id === k; }); }) : [], min = D.minutosExp(c, lista(elegidos), A);
      return '<div class="h2-exp' + (abierta ? ' abierta' : '') + '"><button class="h2-exp-cab" data-h2exp="' + c + '"><b>' + esc(L(e.es, e.en)) + '</b><span>' + '★★★★'.slice(0, e.dif) + '☆☆☆☆'.slice(0, 4 - e.dif) + '</span><small>⏱️ ' + B().tiempo((elegidos.length ? min : e.min) * 60) + ' · ' + L('Nv mín. ', 'Min lv ') + e.nvMin + ' · ' + L('hasta ', 'up to ') + e.max + ' ' + L('héroes', 'heroes') + '</small></button>' +
        (abierta ? '<p class="nota">🎁 ' + L('Puede traer: ', 'May bring: ') + '⭐ EXP · 🪙🌾🪵🪨 · ' + e.obj.map(function (o) { return B().icoObj(o[0]) + ' ' + esc(B().nomObj(o[0])); }).join(' · ') + ' · 🛡️ ' + L('pieza para caballeros', 'knight piece') + ' (' + Math.round(e.pieza[0] * 100) + ' %)</p>' +
          (puede.length ? '<div class="h2-chips">' + puede.map(function (x) { return chip(x, elegidos.indexOf(x.id) >= 0, 'h2exph'); }).join('') + '</div>' : '<p class="nota h2-neg">' + L('No tienes héroes libres con el nivel mínimo en la Fortaleza de tus ciudades.', 'No free heroes with the minimum level in your city Fortresses.') + '</p>') +
          (function () { var lx = elegidos.length ? lineasBonos(D.bonosGrupo(lista(elegidos), 'X', A), 'X') : []; return lx.length ? '<div class="h2-prev">' + lx.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' : ''; })() +
          '<button class="comprar naranja" data-h2enviar="' + c + '"' + (elegidos.length && enCurso.length < maxE ? '' : ' disabled') + '>🧭 ' + L('Enviar expedición', 'Send expedition') + '</button>' : '') + '</div>'; }).join('');
    return h;
  }
  /* v11.04 (dueño, como el vídeo de referencia): LA FORTALEZA DE LA CIUDAD con sus 3 héroes, bien a la vista */
  function deCiudad() { return ((V.ciu || {})[String(B().villa() || 0)] || []).slice(); }
  function htmlCiudad() {
    var A = V.ajustes, v = String(B().villa() || 0), mios = deCiudad(), huecos = [];
    for (var k = 0; k < A.maxCiudad; k++) huecos.push(mios[k] || null);
    var act = mios.map(heroe).filter(function (h) { return h && !estaFuera(h); }), gD = D.bonosGrupo(lista(act.filter(function (h) { return D.H[h.id].esp !== 'economia'; }).map(function (h) { return h.id; })), 'D', A), gE = D.bonosGrupo(lista(act.filter(function (h) { return D.H[h.id].esp === 'economia'; }).map(function (h) { return h.id; })), 'E', A);
    return '<div class="h2-fo-cab">📖 <span>' + L('Asigna 3 héroes a la Fortaleza de ', 'Assign 3 heroes to the Fortress of ') + '<b>' + esc(B().nombreVilla(+v)) + '</b>. ' + L('Solo ellos defienden esta ciudad, la gobiernan (los de economía), marchan desde aquí y van de expedición.', 'Only they defend this city, govern it (economy ones), march from here and go on expeditions.') + '</span></div>' +
      '<div class="h2-huecos">' + huecos.map(function (id, k) {
        if (!id) return '<div class="h2-hueco vacio"><button class="h2-hueco-mas" data-h2hueco="' + k + '">＋</button><small>' + L('Toca para asignar un héroe', 'Tap to assign a hero') + '</small><button class="comprar mini azul" data-h2hueco="' + k + '">' + L('Asignar', 'Assign') + '</button></div>';
        var h = heroe(id) || { id: id, nv: 1, poder: 0 }, hh = D.H[id], es = espDe(id), eco = hh.esp === 'economia', g = D.bonosGrupo([{ id: id, nv: h.nv }], eco ? 'E' : 'D', A), lb = lineasBonos(g, eco ? 'E' : 'C').slice(0, 2);
        return '<div class="h2-hueco ' + hh.rz + '"><button class="h2-hueco-foto" data-h2ver="' + id + '">' + B().foto(id) + '<i class="h2-nv">' + h.nv + '</i></button><b class="h2-nom">' + esc(B().nombre(id)) + '</b><small class="h2-esp">' + es.ico + ' ' + L(es.es, es.en) + ' · 💪 ' + B().num(h.poder) + '</small>' +
          pill(h) + '<small class="h2-papel">' + (eco ? '💰 ' + L('Gobierna', 'Governs') : '🛡️ ' + L('Defiende', 'Defends')) + '</small>' + lb.map(function (x) { return '<small class="h2-hb">' + x + '</small>'; }).join('') +
          botonAcel(h) + '<button class="comprar mini naranja" data-h2retirar="' + id + '"' + (estaFuera(h) ? ' disabled' : '') + '>' + L('Retirar', 'Remove') + '</button></div>'; }).join('') + '</div>' +
      '<h4 class="h2-sub">🛡️ ' + L('Defensa de la ciudad', 'City defense') + '</h4><div class="h2-prev">' + (lineasBonos(gD, 'C').map(function (x) { return '<span>' + x + '</span>'; }).join('') || '<span>' + L('Sin héroes defendiendo ahora.', 'No heroes defending now.') + '</span>') + '</div>' +
      (Object.keys(gE.eco).length ? '<h4 class="h2-sub">💰 ' + L('Gobierno', 'Government') + '</h4><div class="h2-prev">' + lineasBonos(gE, 'E').map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' : '') +
      (v !== '0' ? '<p class="nota">' + L('Hoy los ataques llegan a tu ciudad principal: la defensa de esta ciudad contará cuando pueda ser atacada.', 'Attacks currently reach your main city: this city\'s defense counts once it can be attacked.') + '</p>' : '') +
      '<p class="nota">' + L('Un héroe que sale de marcha o de expedición deja de defender mientras está fuera, y no se puede retirar hasta que vuelva.', 'A hero away on a march or expedition stops defending while away, and cannot be removed until back.') + '</p>';
  }
  /* «Héroes disponibles»: para elegir el héroe de un hueco */
  function htmlElegir() {
    var mios = deCiudad(), l = V.heroes.filter(function (h) { return h.lanzado && mios.indexOf(h.id) < 0; }).sort(function (a, b) { return (a.ciudad != null) - (b.ciudad != null) || b.poder - a.poder; });
    return '<button class="volver-mini" data-h2tab="ciudad">‹ ' + L('Fortaleza', 'Fortress') + '</button><h4 class="h2-sub">🦸 ' + L('Héroes disponibles', 'Available heroes') + '</h4>' +
      (l.length ? '<div class="h2-tarjetas">' + l.map(function (h) { var hh = D.H[h.id], es = espDe(h.id), otra = h.ciudad != null, hb = B().hab(hh.hab), lb = lineasBonos(D.bonosGrupo([{ id: h.id, nv: h.nv }], hh.esp === 'economia' ? 'E' : 'D', V.ajustes), hh.esp === 'economia' ? 'E' : 'C').slice(0, 2);
        return '<div class="h2-tm ' + hh.rz + (otra ? ' ocupado' : '') + '"><span class="h2-tm-foto">' + B().foto(h.id) + '<i>' + L('Nv ', 'Lv ') + h.nv + '</i></span><div class="h2-tm-dat"><b>' + esc(B().nombre(h.id)) + '</b><small>' + es.ico + ' ' + L(es.es, es.en) + ' · 💪 ' + B().num(h.poder) + '</small>' +
          lb.map(function (x) { return '<small class="h2-tm-b">' + x + '</small>'; }).join('') + (hb ? '<small>' + hb.ico + ' ' + hb.nom + '</small>' : '') + (otra ? '<small class="h2-neg">🏰 ' + L('En la Fortaleza de ', 'In the Fortress of ') + esc(B().nombreVilla(+h.ciudad)) + '</small>' : '') + '</div>' +
          (otra ? '' : '<button class="comprar mini azul" data-h2asignar="' + h.id + '">' + L('Asignar', 'Assign') + '</button>') + '</div>'; }).join('') + '</div>' : '<p class="nota">' + L('No tienes más héroes. Recluta en Héroes › Invocar.', 'No more heroes. Recruit in Heroes › Summon.') + '</p>');
  }
  function htmlForm() {
    var ks = Object.keys(V.form || {});
    return '<p class="nota">📜 ' + L('Guarda formaciones desde la ventana de Marcha (botón «Guardar héroes»). Aquí las ves y las borras.', 'Save formations from the March window («Save heroes» button). View and delete them here.') + '</p>' +
      (ks.length ? ks.map(function (k) { var f = V.form[k]; return '<div class="h2-exp"><div><b>' + esc(k) + '</b><small>' + (f.h || []).map(function (x) { return esc(B().nombre(x)); }).join(', ') + ' · ' + esc(f.form) + '</small></div><button class="comprar mini rojo" data-h2borrarform="' + esc(k) + '">🗑️</button></div>'; }).join('') : '<p class="nota">' + L('Todavía no tienes formaciones.', 'No formations yet.') + '</p>');
  }
  function htmlHist() {
    var ico = { nuevo: '🆕', marcha: '🏇', exp: '🧭', premio: '🎁', batalla: '⚔️', defensa: '🛡️', acel: '⏩' };
    return (V.hist || []).slice().reverse().map(function (x) { return '<p class="h2-hist">' + (ico[x.tipo] || '•') + ' <small>' + new Date(x.t).toLocaleString() + '</small> ' + esc(x.txt.replace(/\b(\w+)\b/g, function (m) { return D.H[m] ? B().nombre(m) : D.EXPED[m] ? L(D.EXPED[m].es, D.EXPED[m].en) : m; })) + '</p>'; }).join('') || '<p class="nota">' + L('Sin movimientos todavía.', 'Nothing yet.') + '</p>';
  }
  function htmlDueno() {
    var A = V.ajustes, campos = [['tope', '% máx. por clase'], ['topeEco', '% máx. economía'], ['recGana', 'Recuperación si gana (min)'], ['recPierde', 'Recuperación si pierde (min)'], ['maxExpediciones', 'Expediciones a la vez'], ['nivelMax', 'Nivel máximo']];
    return '<p class="nota">👑 ' + L('Encendida para todos: ', 'On for everyone: ') + '<b>' + (V.activo ? '✅' : '❌ ' + L('(solo dueño y socios)', '(owner and partners only)')) + '</b></p>' +
      '<button class="comprar ' + (V.activo ? 'rojo' : 'verde') + '" data-h2activar="' + (V.activo ? 0 : 1) + '">' + (V.activo ? L('Apagar para los jugadores', 'Turn off for players') : L('Encender para todos', 'Turn on for everyone')) + '</button>' +
      '<h4 class="h2-sub">🛡️ ' + L('Seguridad de los caballeros', 'Knight security') + '</h4><p class="nota">' + (V.cabObligatorio ? '🔒 ' + L('Obligatorio: quien no tenga su Salón registrado en el servidor pelea sin bonos de caballero.', 'Required: anyone without their Hall registered on the server fights without knight bonuses.') : '🔓 ' + L('Abierto: quien use la app vieja (sin registro) sigue peleando con sus bonos, recortados por el servidor. Enciéndelo cuando todos tengan la versión nueva.', 'Open: anyone on the old app (no registry) still fights with their bonuses, capped by the server. Turn it on when everyone has the new version.')) + '</p>' +
      '<button class="comprar ' + (V.cabObligatorio ? 'verde' : 'rojo') + '" data-h2cabob="' + (V.cabObligatorio ? 0 : 1) + '">' + (V.cabObligatorio ? L('Volver a dejarlo abierto', 'Set back to open') : L('Obligar el registro de caballeros', 'Require knight registry')) + '</button>' +
      '<h4 class="h2-sub">🧭 ' + L('Expediciones lanzadas', 'Released expeditions') + '</h4>' + Object.keys(D.EXPED).map(function (c) { return '<label class="h2-chk"><input type="checkbox" data-h2lz="' + c + '"' + ((V.exped || []).indexOf(c) >= 0 ? ' checked' : '') + '> ' + esc(L(D.EXPED[c].es, D.EXPED[c].en)) + '</label>'; }).join('') +
      '<h4 class="h2-sub">⚖️ ' + L('Equilibrio', 'Balance') + '</h4>' + campos.map(function (c) { return '<label class="h2-num">' + c[1] + ' <input type="number" min="1" max="999" data-h2aj="' + c[0] + '" value="' + A[c[0]] + '"></label>'; }).join('') +
      '<button class="comprar azul" data-h2guardardueno="1">💾 ' + L('Guardar', 'Save') + '</button><p class="nota">' + L('Los héroes que salen los decides en «Héroes y armaduras lanzados», como siempre.', 'Released heroes are chosen in «Released heroes and armor», as always.') + '</p>';
  }
  function pintar() {
    var b = B(); if (!b || !V) return;
    var cuerpo = pestana === 'elegir' ? htmlElegir() : pestana === 'ficha' ? htmlFicha(fichaId) : pestana === 'exp' ? htmlExp() : pestana === 'ciudad' ? htmlCiudad() : pestana === 'form' ? htmlForm() : pestana === 'hist' ? htmlHist() : pestana === 'dueno' && V.dueno ? htmlDueno() : htmlHeroes();
    var sc = document.querySelector('#panel-cuerpo'), y = sc && b.abierto() ? sc.scrollTop : 0;
    b.abrir(L('Fortaleza de héroes', 'Heroes Fortress'), b.tabs() + tabs() + '<div class="h2" id="h2-raiz">' + cuerpo + '</div><p class="nota h2-pie"><button class="enlace" data-h2vieja="1">' + L('Fortaleza clásica', 'Classic fortress') + '</button></p>');
    sc = document.querySelector('#panel-cuerpo'); if (sc) sc.scrollTop = y; relojes();
    if (pestana === 'ficha' && ver3D && b.visor3D) { try { b.visor3D(document.getElementById('h2-visor'), fichaId); } catch (e) {} }
  }
  function abrir(tab) { if (tab && /^(heroes|exp|ciudad|form|hist)$/.test(tab)) pestana = tab; else if (!tab && (pestana === 'ficha' || pestana === 'elegir')) pestana = 'ciudad'; estilos(); if (!V) { B().abrir(L('Fortaleza de héroes', 'Heroes Fortress'), '<p class="nota">⏳ ' + L('Cargando…', 'Loading…') + '</p>'); cargar().then(pintar, function (e) { B().consejo('⚠️ ' + e.message); B().fortalezaVieja(); }); return; } pintar(); if (Date.now() - ultimo > 20000) cargar().catch(function () {}); }
  function toggle(l, id, max) { var i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else if (l.length < max) l.push(id); else { B().consejo(L('Como mucho ', 'At most ') + max); B().sonar('error'); } }
  document.addEventListener('click', function (ev) {
    var b = B(); if (!b || !b.abierto() || !V) return; var t = ev.target.closest && ev.target.closest('[data-h2tab],[data-h2ver],[data-h2-3d],[data-h2exp],[data-h2exph],[data-h2enviar],[data-h2cobrar],[data-h2hueco],[data-h2asignar],[data-h2retirar],[data-h2borrarform],[data-h2activar],[data-h2cabob],[data-h2guardardueno],[data-h2vieja],[data-h2acel]'); if (!t) return;
    var d = t.dataset; b.sonar('click');
    if (d.h2acel) { if (b.acelerar) b.acelerar(d.h2acel); return; } /* v11.30 */
    if (d.h2tab) { pestana = d.h2tab; pintar(); }
    else if (d.h2ver) { pestana = 'ficha'; fichaId = d.h2ver; ver3D = false; pintar(); }
    else if (d['h2-3d']) { ver3D = !ver3D; pintar(); } /* v11.05: el héroe en 3D dentro de su ficha */
    else if (d.h2vieja) b.fortalezaVieja();
    else if (d.h2exp) { selExp = selExp.c === d.h2exp ? { c: null, h: [] } : { c: d.h2exp, h: [] }; pintar(); }
    else if (d.h2exph) { toggle(selExp.h, d.h2exph, (D.EXPED[selExp.c] || {}).max || 1); pintar(); }
    else if (d.h2enviar) { t.disabled = true; hacer('explorar', { cual: d.h2enviar, heroes: selExp.h }, '🧭 ' + L('¡Expedición en marcha!', 'Expedition sent!')).then(function () { selExp = { c: null, h: [] }; pintar(); }, function () { t.disabled = false; }); }
    else if (d.h2cobrar) { t.disabled = true; hacer('cobrar', { id: d.h2cobrar }).catch(function () { t.disabled = false; }); }
    else if (d.h2hueco != null) { hueco = +d.h2hueco || 0; pestana = 'elegir'; pintar(); }
    else if (d.h2asignar) { t.disabled = true; var l = deCiudad(); if (l.length >= V.ajustes.maxCiudad) l[Math.min(hueco, l.length - 1)] = d.h2asignar; else l.splice(Math.min(hueco, l.length), 0, d.h2asignar);
      hacer('asignar', { villa: +(B().villa() || 0), heroes: l }, '🏯 ' + L('Héroe asignado a la Fortaleza', 'Hero assigned to the Fortress')).then(function () { pestana = 'ciudad'; pintar(); }, function () { t.disabled = false; }); }
    else if (d.h2retirar) { t.disabled = true; hacer('asignar', { villa: +(B().villa() || 0), heroes: deCiudad().filter(function (x) { return x !== d.h2retirar; }) }, L('Héroe retirado', 'Hero removed')).catch(function () { t.disabled = false; }); }
    else if (d.h2borrarform) hacer('formacion', { nombre: d.h2borrarform, borrar: true }, '🗑️');
    else if (d.h2activar) hacer('dueno', { activo: d.h2activar === '1' }, '👑 ' + L('Guardado', 'Saved'));
    else if (d.h2cabob) { if (d.h2cabob === '1' && window.confirm && !window.confirm(L('Quien todavía use la app vieja peleará sin bonos de caballero. ¿Obligar el registro?', 'Players still on the old app will fight without knight bonuses. Require the registry?'))) return; hacer('dueno', { cabObligatorio: d.h2cabob === '1' }, '🛡️ ' + L('Guardado', 'Saved')); } /* v11.07 */
    else if (d.h2guardardueno) { var aj = {}, ex = []; document.querySelectorAll('[data-h2aj]').forEach(function (i) { var n = Math.floor(+i.value); if (n > 0) aj[i.dataset.h2aj] = n; }); document.querySelectorAll('[data-h2lz]').forEach(function (i) { if (i.checked) ex.push(i.dataset.h2lz); });
      hacer('dueno', { ajustes: Object.assign({}, V.ajustes, aj), exped: ex }, '👑 ' + L('Guardado', 'Saved')); }
  });
  function relojes() { document.querySelectorAll('[data-h2fin]').forEach(function (e) { var s = Math.max(0, Math.round((+e.dataset.h2fin - ahora()) / 1000)); e.textContent = s > 0 ? B().tiempo(s) : '✓'; }); }
  var vencido = 0; setInterval(function () { var b = B(); if (!b || !b.abierto() || !V) return; relojes(); var n = (V.exps || []).filter(function (x) { return x.fin <= ahora(); }).length + V.heroes.filter(function (h) { return h.hasta && h.hasta <= ahora(); }).length; if (n !== vencido) { if (n > vencido) cargar().catch(function () {}); vencido = n; pintar(); } }, 1000); /* v11.42: cuando un héroe despierta se pregunta al servidor su estado de verdad */

  /* ---------- MARCHA: elegir héroes, ver sus bonos, usar y guardar formaciones ---------- */
  function validos(sel) { if (!V) return []; var c = deCiudad(); return (sel.h2 || []).filter(function (k) { var h = heroe(k); return h && c.indexOf(k) >= 0 && libreParaSalir(h) && k !== sel.heroeH; }).slice(0, V.ajustes.maxAtaque); }
  function htmlMarcha(sel) {
    estilos(); if (!V) return ''; sel.h2 = validos(sel);
    var libres = V.heroes.filter(function (h) { return h.lanzado && D.H[h.id].esp !== 'economia'; }).sort(function (a, b) { return b.poder - a.poder; }), g = D.bonosGrupo(lista(sel.h2), 'A', V.ajustes), fs = Object.keys(V.form || {});
    return '<div class="mc-sec"><b>🎖️ ' + L('Héroes estrategas', 'Strategist heroes') + ' · ' + sel.h2.length + ' / ' + V.ajustes.maxAtaque + '</b></div>' +
      (fs.length ? '<div class="h2-forms">' + fs.map(function (k) { return '<button class="comprar mini azul" data-mc="h2form" data-id="' + esc(k) + '">📜 ' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="h2-chips">' + libres.map(function (h) { var ok = libreParaSalir(h) && h.id !== sel.heroeH, on = sel.h2.indexOf(h.id) >= 0;
        return '<button class="h2-chip ' + D.H[h.id].rz + (on ? ' on' : '') + (ok ? '' : ' ocupado') + '" data-mc="h2" data-id="' + h.id + '"' + (ok ? '' : ' disabled') + '><span class="h2-mini">' + B().foto(h.id) + '</span><b>' + esc(B().nombre(h.id)) + '</b><small>' + (ok ? espDe(h.id).ico + ' ' + L('Nv ', 'Lv ') + h.nv : L(NOM_ESTADO[estadoReal(h)][0], NOM_ESTADO[estadoReal(h)][1])) + '</small></button>'; }).join('') + '</div>' +
      (sel.h2.length ? '<div class="h2-prev">' + lineasBonos(g, 'C').map(function (x) { return '<span>' + x + '</span>'; }).join('') + (g.habs.length ? '<span>✨ ' + g.habs.map(function (k) { var hb = B().hab(k); return hb ? hb.ico + ' ' + hb.nom : k; }).join(' · ') + '</span>' : '') + '</div>' +
        '<button class="comprar mini" data-mc="h2form" data-id="__nueva">💾 ' + L('Guardar héroes', 'Save heroes') + '</button>' : '<p class="nota">' + L('Opcional: hasta 3 héroes dan bonos por tipo de tropa y su habilidad. El servidor los aparta para esta marcha.', 'Optional: up to 3 heroes give bonuses per troop type and their skill. The server reserves them for this march.') + '</p>');
  }
  /* v11.02 (dueño, como el vídeo de referencia): tarjetas grandes de héroe en «Escoger tropas», con Unirse / Abandonar */
  function htmlTarjetas(sel) {
    estilos(); if (!V) return ''; sel.h2 = validos(sel);
    /* v14.56 (socio: «no puedo añadir los 3 héroes»): salen también los héroes sin ciudad si queda hueco en la Fortaleza; al pulsar Unirse se asignan solos */
    var c = deCiudad(), cabe = c.length < V.ajustes.maxCiudad, l = V.heroes.filter(function (h) { return h.lanzado && (c.indexOf(h.id) >= 0 || cabe && h.ciudad == null) && D.H[h.id].esp !== 'economia'; }).sort(function (a, b) { var x = libreParaSalir(a) && a.id !== sel.heroeH, y = libreParaSalir(b) && b.id !== sel.heroeH; return (y - x) || b.poder - a.poder; }), fs = Object.keys(V.form || {});
    if (!l.length) return '<div class="mc-sec"><b>🎖️ ' + L('Héroes', 'Heroes') + '</b></div><p class="nota">🏯 ' + sinHeroes(c) + '</p>';
    return '<div class="mc-sec"><b>🎖️ ' + L('Héroes', 'Heroes') + ' · ' + sel.h2.length + ' / ' + V.ajustes.maxAtaque + '</b></div>' +
      (fs.length ? '<div class="h2-forms">' + fs.map(function (k) { return '<button class="comprar mini azul" data-mc="h2form" data-id="' + esc(k) + '">📜 ' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="h2-tarjetas">' + l.map(function (h) { var hh = D.H[h.id], es = espDe(h.id), ok = libreParaSalir(h), esc2 = h.id === sel.heroeH, on = sel.h2.indexOf(h.id) >= 0, hb = B().hab(hh.hab), g = D.bonosGrupo([{ id: h.id, nv: h.nv }], 'A', V.ajustes), lb = lineasBonos(g, 'C').slice(0, 2), pas = D.pasivasDe(h.id, h.nv);
        return '<div class="h2-tm ' + hh.rz + (on ? ' on' : '') + (ok || on ? '' : ' ocupado') + '"><span class="h2-tm-foto">' + B().foto(h.id) + '<i>' + L('Nv ', 'Lv ') + h.nv + '</i></span>' +
          '<div class="h2-tm-dat"><b>' + esc(B().nombre(h.id)) + '</b><small>' + es.ico + ' ' + L(es.es, es.en) + ' · 💪 ' + B().num(h.poder) + '</small>' +
          lb.map(function (x) { return '<small class="h2-tm-b">' + x + '</small>'; }).join('') +
          (hb ? '<small>' + hb.ico + ' ' + hb.nom + (pas.length ? ' · 📘 ' + pas.map(function (p) { return L(p[1], p[2]); }).join(', ') : '') + '</small>' : '') + (function () { var e = B().escuadron ? B().escuadron(h.id) : null; return e ? '<small>⚔️ ' + L('Lleva ', 'Brings ') + '<b>' + B().num(e.n) + ' ' + esc(e.nom) + '</b> (T' + e.tier + ')</small>' : ''; })() /* v14.61 */ + (esc2 ? '<small class="h2-neg">🦸 ' + L('Ahora va con su escuadrón: si se une aquí, deja el escuadrón.', 'Now with their squad: joining here leaves the squad.') + '</small>' : '') + '</div>' +
          (ok || on ? '<button class="comprar mini ' + (on ? 'naranja' : 'azul') + '" data-mc="h2" data-id="' + h.id + '">' + (on ? L('Abandonar', 'Leave') : L('Unirse', 'Join')) + '</button>' : '<span class="h2-tm-est">' + (vuelve(h) > ahora() ? '<span class="h2-pill h2-fuera">🏇 ' + L('Regresando ', 'Returning ') + B().tiempo((vuelve(h) - ahora()) / 1000) + '</span>' : pill(h)) + (estadoReal(h) === 'recuperandose' && h.hasta > ahora() ? '<button class="comprar mini verde h2-desp" data-mc="h2acel" data-id="' + h.id + '">⏩ ' + L('Despertar', 'Wake up') + '</button>' : '') + '</span>') + '</div>'; }).join('') + '</div>' +
      htmlBonos(sel) + (sel.h2.length ? '<button class="comprar mini" data-mc="h2form" data-id="__nueva">💾 ' + L('Guardar héroes', 'Save heroes') + '</button>' : '');
  }
  function htmlBonos(sel) { if (!V) return ''; var l = validos(sel); if (!l.length) return ''; var g = D.bonosGrupo(lista(l), 'A', V.ajustes);
    return '<div class="h2-prev">' + lineasBonos(g, 'C').map(function (x) { return '<span>' + x + '</span>'; }).join('') + (g.habs.length ? '<span>✨ ' + g.habs.map(function (k) { var hb = B().hab(k); return hb ? hb.ico + ' ' + hb.nom : k; }).join(' · ') + '</span>' : '') + (function () { var e = B().escuadrones ? B().escuadrones(l) : []; return e.length ? '<span>⚔️ ' + L('Tropas de tus héroes: ', 'Your heroes\' troops: ') + e.map(function (x) { return '<b>+' + B().num(x.n) + '</b> ' + esc(x.nom); }).join(' · ') + '</span>' : ''; })() /* v14.61 */ + '</div>'; }
  /* por qué no sale ningún héroe para la marcha */
  function sinHeroes(c) {
    if (c.length) return L('Los héroes de esta Fortaleza son de economía y no marchan. Cámbialos en la Fortaleza de Héroes.', 'This Fortress only has economy heroes, who do not march. Change them in the Heroes Fortress.');
    if (V.heroes.some(function (h) { return h.lanzado && h.ciudad != null && D.H[h.id].esp !== 'economia'; })) return L('Tus héroes están en la Fortaleza de otra ciudad. Retíralos allí para usarlos aquí.', 'Your heroes are in another city\'s Fortress. Remove them there to use them here.');
    if (Object.keys(D.H).some(function (k) { return B().tiene(k); })) return L('Los héroes que tienes todavía no pueden marchar en este servidor.', 'The heroes you have cannot march on this server yet.');
    return L('Todavía no tienes héroes. Recluta en Héroes › Invocar.', 'You have no heroes yet. Recruit in Heroes › Summon.');
  }
  /* v14.56: Unirse. Si el héroe no está en la Fortaleza de esta ciudad, primero lo asigna el servidor (de uno en uno, aunque se toquen seguidos) y luego entra en la marcha */
  var colaUnir = Promise.resolve();
  function alternar(sel, id, luego) {
    if (!V) return; var max = V.ajustes.maxAtaque; sel.h2 = validos(sel);
    if (sel.h2.indexOf(id) < 0 && sel.h2.length < max && sel.heroeH === id) { sel.heroeH = null; B().consejo('🎖️ ' + L('Deja su escuadrón para ir con los 3 héroes.', 'Leaves the squad to go with the 3 heroes.')); }
    if (deCiudad().indexOf(id) >= 0) { toggle(sel.h2, id, max); return; }
    var villa = String(B().villa() || 0);
    colaUnir = colaUnir.then(function () {
      if (!V || String(B().villa() || 0) !== villa) return; var l = deCiudad();
      return (l.indexOf(id) >= 0 ? Promise.resolve() : hacer('asignar', { villa: +villa, heroes: l.concat([id]) }, '🏯 ' + B().nombre(id) + L(' ya está en la Fortaleza y va en la marcha', ' is now in the Fortress and joins the march')))
        .then(function () { sel.h2 = validos(sel); if (sel.h2.indexOf(id) < 0) toggle(sel.h2, id, max); });
    }).catch(function () {}).then(function () { if (luego) luego(); });
  }
  function usarFormacion(sel, nom) {
    if (nom === '__nueva') { var n = (window.prompt && window.prompt(L('Nombre de la formación', 'Formation name'), L('Formación ', 'Formation ') + (Object.keys(V.form || {}).length + 1))) || ''; if (!n.trim()) return;
      hacer('formacion', { nombre: n.trim(), heroes: validos(sel), form: (window.__tkFormSel || 'equilibrada'), tropas: sel.tropas || {} }, '💾 ' + L('Formación guardada', 'Formation saved')); return; }
    var f = (V.form || {})[nom]; if (!f) return; sel.h2 = (f.h || []).slice(); sel.h2 = validos(sel);
    if ((f.h || []).length > sel.h2.length) B().consejo(L('Algún héroe de la formación está ocupado.', 'A hero of the formation is busy.'));
  }
  function alMarchar(id, l) {
    if (!l || !l.length) return;
    hacer('marchar', { ataque: id, heroes: l, villa: +(B().villa() || 0) }, '🎖️ ' + L('Tus héroes dirigen la marcha', 'Your heroes lead the march'))
      .catch(function () { if (B()) B().consejo('⚠️ ' + L('La marcha sigue, pero sin héroes estrategas.', 'The march goes on, but without strategist heroes.')); });
  }
  function alCancelar(id) { if (!V) return; var lleva = (V.marchas || []).some(function (m) { return m.id === id; }); if (lleva) llamar('liberar', { ataque: id }).catch(function () {}); }

  /* ---------- INFORME DE BATALLA: héroes de cada lado, lo que aportó cada uno (lo aplicó el motor) y la experiencia ---------- */
  function htmlInforme(o) {
    var x = o && o.heroes2; if (!x || !D) return ''; estilos();
    function lado(s, tit, exp) { if (!s) return '<div class="h2-inf-lado"><h5>' + tit + '</h5><p class="nota">' + L('Sin héroes', 'No heroes') + '</p></div>';
      return '<div class="h2-inf-lado"><h5>' + tit + '</h5>' + (s.heroes || []).map(function (h) { var e = (exp || {})[h.id], ap = h.aporta || {}, l = Object.keys(ap).filter(function (k) { return ap[k]; }).map(function (k) { return nomClave(k) + ' ' + pct(ap[k]); });
        return '<div class="h2-inf-h"><span class="h2-mini">' + (window.__tkH2 ? B().foto(h.id) : '') + '</span><div><b>' + esc(window.__tkH2 ? B().nombre(h.id) : h.id) + '</b> <small>' + espDe(h.id).ico + ' ' + L('Nv ', 'Lv ') + h.nv + (h.peso < 1 ? ' · ×' + h.peso : '') + '</small><small>' + l.join(' · ') + '</small>' +
          (e ? '<small>⭐ +' + e.exp + ' EXP' + (e.sube ? ' · ⬆️ +' + e.sube + ' ' + L('nivel', 'level') : '') + '</small>' : '') + '</div></div>'; }).join('') +
        (s.cls ? '<div class="h2-prev">' + lineasBonos({ cls: s.cls, muro: s.muro, sin: s.sin, topado: s.topado }, 'C').map(function (q) { return '<span>' + q + '</span>'; }).join('') + '</div>' : '') + '</div>'; }
    return '<h4 class="ib-tit">🎖️ ' + L('Héroes estrategas', 'Strategist heroes') + '</h4><div class="h2-inf">' + lado(x.A, L('Atacante', 'Attacker'), x.exp && x.exp.A) + lado(x.D, L('Defensor', 'Defender'), x.exp && x.exp.D) + '</div>' +
      '<p class="nota">' + L('Estos bonos los aplicó el motor de combate del servidor a cada tipo de tropa (con tope del ', 'These bonuses were applied by the server combat engine to each troop type (capped at ') + ((V && V.ajustes.tope) || D.AJUSTES.tope) + ' %).</p>';
  }

  /* ---------- estilos (aparte, para no tocar los del juego) ---------- */
  function estilos() {
    if (document.getElementById('h2-css')) return; var s = document.createElement('style'); s.id = 'h2-css';
    s.textContent = '.h2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;margin:8px 0}' +
      '.h2-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 8px 10px;border-radius:12px;border:2px solid #6b4a22;background:linear-gradient(180deg,#3a2614,#1d130a);color:#f3e6c8;font:inherit;text-align:center;box-shadow:inset 0 1px 0 rgba(255,220,150,.25),0 3px 8px rgba(0,0,0,.45)}' +
      '.h2-card.raro,.h2-chip.raro,.h2-ficha.raro{border-color:#4f8ad8}.h2-card.legendario,.h2-chip.legendario,.h2-ficha.legendario{border-color:#d8a23a}.h2-card.mitico,.h2-chip.mitico,.h2-ficha.mitico{border-color:#d0463a;box-shadow:0 0 12px rgba(220,70,50,.45),inset 0 1px 0 rgba(255,220,150,.25)}' +
      '.h2-foto{position:relative;width:100%;aspect-ratio:3/4;border-radius:8px;overflow:hidden;background:#120c06;display:block}.h2-foto img,.h2-mini img,.h2-ficha-foto img{width:100%;height:100%;object-fit:cover;display:block}' +
      '.h2-nv{position:absolute;left:6px;top:6px;min-width:26px;padding:2px 6px;border-radius:14px;background:radial-gradient(#f6d27a,#a87420);color:#2a1606;font:700 14px/1.2 inherit;font-style:normal;box-shadow:0 1px 3px #000}' +
      '.h2-nom{font-size:15px;color:#ffe9b8}.h2-esp{font-size:12.5px;color:#e8cf9a}.h2-poder{font-size:13px}.h2-neg{color:#ff8a7a!important}.h2-off{opacity:.55}' +
      '.h2-barra{position:relative;width:100%;height:17px;border-radius:8px;text-align:center;background:#120c06;border:1px solid #6b4a22;overflow:hidden}.h2-barra i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#3d8f3a,#8fd35a)}.h2-barra span{position:relative;display:block;font-size:11px;line-height:15px;color:#fff;text-shadow:0 1px 1px #000}' +
      '.h2-acel{margin:4px 0;min-height:36px;width:100%;box-shadow:0 0 10px rgba(110,210,80,.45)}.h2-pill{display:inline-block;padding:3px 9px;border-radius:12px;font-size:12px;font-weight:700}.h2-pill i{font-style:normal;margin-left:4px}.h2-ok{background:#2f6b2c;color:#e4ffd8}.h2-def{background:#2c4f7a;color:#dbeaff}.h2-gob{background:#7a5a1c;color:#ffeec4}.h2-fuera{background:#7a2c22;color:#ffe0d8}.h2-rec{background:#5a3a7a;color:#efe0ff}' +
      '.h2-ficha{display:flex;gap:12px;padding:10px;border:2px solid #6b4a22;border-radius:12px;background:linear-gradient(180deg,#3a2614,#1d130a);margin:8px 0}.h2-ficha-foto{width:42%;max-width:190px;aspect-ratio:3/4;border-radius:10px;overflow:hidden;flex:none}.h2-ficha-dat{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}.h2-ficha-dat h3{margin:0;color:#ffe9b8;font-size:19px}.h2-ficha-dat p{margin:0}' +
      '.h2-bloque{margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(20,12,6,.55);border:1px solid #5a3c1c}.h2-bloque h4{margin:0 0 4px;color:#f3d48a;font-size:15px}.h2-bloque p{margin:3px 0;font-size:13.5px;line-height:1.35}' +
      '.h2-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.h2-chip{display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 10px 4px 4px;border-radius:24px;border:2px solid #6b4a22;background:#24170b;color:#f3e6c8;font:inherit;text-align:left}.h2-chip b{font-size:13px;display:block}.h2-chip small{font-size:11.5px;color:#e8cf9a;display:block}.h2-chip.on{background:linear-gradient(180deg,#5a7a2a,#2f4a14);box-shadow:0 0 0 2px #b8e07a}.h2-chip.ocupado{opacity:.5}' +
      '.h2-mini{width:36px;height:36px;border-radius:50%;overflow:hidden;flex:none;display:inline-block;background:#120c06}.h2-prev{display:flex;flex-direction:column;gap:3px;margin:6px 0;padding:8px 10px;border-radius:10px;background:rgba(30,60,20,.35);border:1px solid #3d6a2a;font-size:13px}' +
      '.h2-exp{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:8px 0;padding:8px 10px;border-radius:10px;border:1px solid #6b4a22;background:rgba(36,23,11,.85)}.h2-exp>div{display:flex;flex-direction:column}.h2-exp small{color:#e8cf9a;font-size:12px}.h2-exp.en-curso{border-color:#3d6a2a}.h2-exp>.h2-chips,.h2-exp>.h2-prev,.h2-exp>p,.h2-exp>.comprar{width:100%}' +
      '.h2-exp-cab{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;color:#f3e6c8;font:inherit;text-align:left;padding:2px}.h2-exp-cab span{color:#f6c64a;letter-spacing:1px}.h2-reloj{font-weight:700;color:#ffe9b8}' +
      '.h2-sub{margin:12px 0 4px;color:#f3d48a}.h2-tabs button{min-height:40px}.h2-forms{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.h2-hist{margin:4px 0;font-size:13px}.h2-hist small{color:#b8a27a}.h2-chk,.h2-num{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:14px}.h2-num input{width:80px}' +
      '.mc2-sec{display:flex;align-items:center;justify-content:space-between;margin:10px 0 4px;padding:6px 8px;border-top:1px solid rgba(214,178,108,.35)}.mc2-sec b{color:#f3d48a;font-size:15px}.mc2-sec .comprar{min-width:96px;min-height:40px}' +
      '.mc2-res{display:flex;flex-direction:column;gap:6px;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.22)}.mc2-hs,.mc2-tr{display:flex;flex-wrap:wrap;gap:8px}.mc2-h,.mc2-t{display:flex;flex-direction:column;align-items:center;width:64px;text-align:center}.mc2-h small,.mc2-t small{font-size:10.5px;line-height:1.15;color:#e8cf9a}.mc2-t b{font-size:12px;color:#fff}.mc2-h.esc .mc-foto{box-shadow:0 0 0 2px #d8a23a}.mc2-vacio{text-align:center;padding:14px 0}' +
      '#marcha .mc-heroe.opcion{position:relative;padding-left:34px}#marcha .mc-heroe.opcion::before{content:"";position:absolute;left:10px;top:50%;width:16px;height:16px;margin-top:-8px;border-radius:50%;border:2px solid #d6b26c;background:#1d130a}#marcha .mc-heroe.opcion.activo::before{background:radial-gradient(#ffe08a 45%,#1d130a 50%)}' +
      '.h2-fo-cab{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:10px;background:linear-gradient(180deg,#e9d6a8,#cdb27a);color:#3a2410;font-size:13px;line-height:1.35;margin:6px 0}.h2-fo-cab b{color:#5a2a0a}' +
      '.h2-huecos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.h2-hueco{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 6px 8px;border-radius:12px;border:2px solid #8a5a2a;background:linear-gradient(180deg,#5a2e16,#2a150a);box-shadow:inset 0 0 18px rgba(0,0,0,.6);text-align:center;min-height:250px}' +
      '.h2-hueco.raro{border-color:#4f8ad8}.h2-hueco.legendario{border-color:#d8a23a}.h2-hueco.mitico{border-color:#d0463a;box-shadow:0 0 12px rgba(220,70,50,.45),inset 0 0 18px rgba(0,0,0,.6)}' +
      '.h2-hueco-foto{position:relative;width:100%;aspect-ratio:3/4;border-radius:8px;overflow:hidden;background:#120c06;border:0;padding:0}.h2-hueco-foto img{width:100%;height:100%;object-fit:cover;display:block}.h2-hueco .h2-nom{font-size:13.5px}.h2-hueco small{font-size:11px;line-height:1.25;color:#e8cf9a}.h2-hueco .h2-pill{font-size:10.5px;padding:2px 7px}.h2-papel{font-weight:700;color:#ffe9b8!important}.h2-hueco .comprar{width:100%;min-height:38px;margin-top:auto}' +
      '.h2-hueco.vacio{justify-content:center;background:repeating-linear-gradient(90deg,#4a2412 0 18px,#3e1e0e 18px 36px)}.h2-hueco-mas{width:72px;height:72px;border-radius:14px;border:3px solid #b8864a;background:radial-gradient(#6a3a1c,#3a1c0c);color:#f3d48a;font-size:44px;line-height:60px;box-shadow:inset 0 0 10px #000}.h2-hueco.vacio small{color:#d8b88a;padding:0 4px}' +
      '.h2-ficha-foto.h2-3d{position:relative;background:radial-gradient(ellipse at 50% 35%,#4a3220,#1a110a 75%)}.h2-ficha-foto.h2-3d canvas{width:100%!important;height:100%!important;display:block}.h2-ficha-foto.h2-3d small{position:absolute;left:0;right:0;bottom:4px;text-align:center;font-size:10.5px;color:#e8cf9a;z-index:1;pointer-events:none}' +
      '.h2-sube{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;gap:14px;background:rgba(10,6,2,.55);animation:h2f .3s ease-out}.h2-sube-h{display:flex;flex-direction:column;align-items:center;gap:6px;animation:h2s .7s cubic-bezier(.2,1.6,.4,1)}' +
      '.h2-sube-foto{width:110px;height:140px;border-radius:12px;overflow:hidden;border:3px solid #f6d27a;box-shadow:0 0 0 4px rgba(246,210,122,.35),0 0 40px 12px rgba(255,200,80,.65);animation:h2g 1.4s ease-in-out infinite alternate}.h2-sube-foto img{width:100%;height:100%;object-fit:cover}.h2-sube-h b{color:#ffe9b8;font-size:17px;text-shadow:0 2px 4px #000}.h2-sube-h i{font-style:normal;font-weight:800;color:#8fe06a;font-size:18px;text-shadow:0 2px 4px #000}' +
      '@keyframes h2f{from{opacity:0}to{opacity:1}}@keyframes h2s{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}@keyframes h2g{from{box-shadow:0 0 0 4px rgba(246,210,122,.35),0 0 24px 6px rgba(255,200,80,.45)}to{box-shadow:0 0 0 6px rgba(246,210,122,.55),0 0 48px 16px rgba(255,210,90,.8)}}' +
      '.h2-tarjetas{display:flex;flex-direction:column;gap:8px;margin:6px 0}.h2-tm{display:flex;align-items:center;gap:10px;padding:8px;border-radius:12px;border:2px solid #6b4a22;background:linear-gradient(180deg,#3a2614,#1d130a)}.h2-tm.raro{border-color:#4f8ad8}.h2-tm.legendario{border-color:#d8a23a}.h2-tm.mitico{border-color:#d0463a}.h2-tm.on{box-shadow:0 0 0 2px #b8e07a;background:linear-gradient(180deg,#3f5a22,#1f2e10)}.h2-tm.ocupado{opacity:.6}' +
      '.h2-tm-foto{position:relative;flex:none;width:72px;height:72px;border-radius:10px;overflow:hidden;background:#120c06;border:1px solid #6b4a22}.h2-tm-foto img{width:100%;height:100%;object-fit:cover}.h2-tm-foto i{position:absolute;left:0;right:0;bottom:0;font-style:normal;font-size:11px;text-align:center;background:rgba(0,0,0,.65);color:#ffe9b8}' +
      '.h2-tm-dat{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.h2-tm-dat b{color:#ffe9b8;font-size:15px}.h2-tm-dat small{font-size:12px;color:#e8cf9a;line-height:1.3}.h2-tm .comprar{flex:none;min-width:92px;min-height:42px}.h2-tm-est{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:5px}.h2-tm-est .h2-desp{min-height:34px;white-space:nowrap}' +
      '.h2-inf{display:grid;grid-template-columns:1fr 1fr;gap:8px}.h2-inf-lado h5{margin:2px 0 6px;color:#f3d48a}.h2-inf-h{display:flex;gap:6px;margin:4px 0}.h2-inf-h small{display:block;font-size:11.5px;color:#e8cf9a}@media(max-width:420px){.h2-inf{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }

  try { estilos(); } catch (e) {} /* v11.02: los estilos de la marcha nueva se ponen al cargar */
  window.TkHeroes2 = { falta: faltaSeg, acelerar: acelerarDescanso, disponible: function () { return !!V && !apagado && !!window.TkH2D; }, abrir: abrir, cargar: cargar, htmlMarcha: htmlMarcha, htmlTarjetas: htmlTarjetas, htmlBonos: htmlBonos, alternar: alternar, usarFormacion: usarFormacion, validos: validos,
    alMarchar: alMarchar, alCancelar: alCancelar, fuera: fuera, bonoEco: bonoEco, htmlInforme: htmlInforme, _vista: function () { return V; } };
})();
