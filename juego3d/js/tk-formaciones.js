// v10.26 (combate con profundidad): FORMACIONES de ataque (en la Marcha) y de defensa (en la Muralla).
// Cada una gana a otra y pierde con otra: Cuña > Hostigamiento > Muro de escudos > Cuña. La de Asedio es para murallas.
// El servidor lee la formación del atacante (en el ataque) y la del defensor (formaciones/{uid}) para decidir la batalla.
(function () {
  var LISTA = [
    { id: 'equilibrada', ico: '⚖️', es: 'Equilibrada', en: 'Balanced', d_es: 'Sin ventajas ni puntos débiles.', d_en: 'No strengths or weaknesses.' },
    { id: 'cuna', ico: '🔺', es: 'Cuña', en: 'Wedge', d_es: '+20 % de daño de la primera línea en las rondas 1–3. Gana a Hostigamiento, pierde con Muro de escudos.', d_en: '+20% front-line damage in rounds 1–3. Beats Skirmish, loses to Shield wall.' },
    { id: 'escudos', ico: '🛡️', es: 'Muro de escudos', en: 'Shield wall', d_es: '+25 % de vida de la infantería. Gana a Cuña, pierde con Hostigamiento.', d_en: '+25% infantry health. Beats Wedge, loses to Skirmish.' },
    { id: 'hostigamiento', ico: '🏹', es: 'Hostigamiento', en: 'Skirmish', d_es: 'Los tiradores disparan antes y más fuerte; la infantería aguanta menos. Gana a Muro de escudos, pierde con Cuña.', d_en: 'Ranged units shoot earlier and harder; infantry is weaker. Beats Shield wall, loses to Wedge.' },
    { id: 'asedio', ico: '🪵', es: 'Asedio', en: 'Siege', d_es: '+50 % de daño del asedio contra la muralla y sus torres; las tropas de asedio aguantan menos.', d_en: '+50% siege damage against walls and towers; siege units are weaker.' }
  ];
  function B() { return window.__tkFav || null; }
  function en() { var b = B(); try { return b && b.estado().idioma === 'en'; } catch (e) { return false; } }
  function valida(id) { for (var i = 0; i < LISTA.length; i++) if (LISTA[i].id === id) return id; return null; }
  function botones(campo, actual) {
    actual = valida(actual) || 'equilibrada';
    var sel = LISTA.filter(function (f) { return f.id === actual; })[0];
    return '<div class="tkf-fila" data-tkf-campo="' + campo + '">' + LISTA.map(function (f) {
      return '<button type="button" class="tkf-b' + (f.id === actual ? ' activo' : '') + '" data-tkf="' + f.id + '" title="' + (en() ? f.d_en : f.d_es) + '"><span>' + f.ico + '</span>' + (en() ? f.en : f.es) + '</button>';
    }).join('') + '</div><p class="tkf-des">' + (en() ? sel.d_en : sel.d_es) + '</p>';
  }
  /* v10.31 (dueño: «no se entiende»): chuleta corta de cómo se gana una batalla, en la Marcha */
  function consejos() {
    var es = ['🗡️ Infantería gana a 🐎 Caballería · 🐎 gana a 🏹 Tiradores · 🏹 gana a 🗡️ (si llevas la misma población: un espadachín ocupa 4 y un arquero 2).',
      '🪵 Contra una ciudad con muralla lleva arietes: cuando rompen la puerta, sus tropas pierden el bono de la muralla.',
      '⚖️ En la ronda 1 disparan los dos a la vez. Solo ganas si eliminas a todos los defensores antes de la ronda 20; si no, es empate y tus supervivientes vuelven.',
      '↩️ Al llegar al % de bajas que elijas: si vas perdiendo, tu ejército se retira; si van iguales y la muralla ya cayó, es empate; si vas ganando, sigue hasta el final.',
      '🔺 Formaciones: Cuña gana a Hostigamiento, Hostigamiento a Muro de escudos y Muro de escudos a Cuña.'];
    var ing = ['🗡️ Infantry beats 🐎 Cavalry · 🐎 beats 🏹 Ranged · 🏹 beats 🗡️ (with the same population: a swordsman takes 4, an archer 2).',
      '🪵 Against a walled city bring rams: once they break the gate, their troops lose the wall bonus.',
      '🛡️ The defender shoots first in round 1. You only win if you wipe out every defender before round 20; otherwise it is a draw and your survivors return.',
      '↩️ At the loss % you choose: if you are losing, your army retreats; if both are even and the wall has fallen, it is a draw; if you are winning, it fights on to the end.',
      '🔺 Formations: Wedge beats Skirmish, Skirmish beats Shield wall and Shield wall beats Wedge.'];
    return '<details class="tkf-tips"><summary>💡 ' + (en() ? 'How to win a battle' : 'Cómo se gana una batalla') + '</summary><ul>' + (en() ? ing : es).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></details>';
  }
  /* rama combate-v2: con qué % de bajas se retira tu ejército (los supervivientes vuelven a casa, sin botín) */
  var RET = [50, 70, 0];
  function retirada() { var b = B(), v = null; try { v = b && b.estado().retirada; } catch (e) {} return v == null ? 70 : +v; }
  function botonesRet() { var a = retirada(); return '<div class="tkf-fila" data-tkr-fila="1">' + RET.map(function (v) { return '<button type="button" class="tkf-b' + (v === a ? ' activo' : '') + '" data-tkr="' + v + '">' + (v ? (en() ? 'At ' : 'Al ') + v + ' %' : (en() ? 'Fight to the end' : 'Hasta el final')) + '</button>'; }).join('') + '</div>'; }
  function htmlMarcha(actual) { return '<div class="tkf"><b class="tkf-tit">' + (en() ? '⚔️ Attack formation' : '⚔️ Formación de ataque') + '</b>' + botones('formAtq', actual) + '<b class="tkf-tit" style="margin-top:6px">' + (en() ? '↩️ Retreat with losses of' : '↩️ Retirarse con bajas del') + '</b>' + botonesRet() + consejos() + '</div>'; }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('[data-tkr]'), br = B(); if (!b || !br) return;
    ev.preventDefault(); ev.stopPropagation(); var v = Math.max(0, Math.min(100, +b.getAttribute('data-tkr') || 0));
    br.estado().retirada = v; try { br.sonar('click'); br.guardar(); } catch (e) {}
    var f = b.closest('[data-tkr-fila]'), tmp = document.createElement('div'); tmp.innerHTML = botonesRet(); if (f) f.replaceWith(tmp.firstChild);
  }, true);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* v10.28: hasta 2 comandantes de defensa además del héroe defensor */
  function htmlComandantes(com) {
    if (!com) return '';
    if (!com.lider) return '<p class="nota">🎖️ ' + (en() ? 'Choose a defending hero first (Heroes) to add 2 defense commanders.' : 'Elige primero un héroe defensor (en Héroes) para poder añadir 2 comandantes de defensa.') + '</p>';
    var h = '<div class="tkf-com"><b class="tkf-tit">🎖️ ' + (en() ? 'Defense commanders' : 'Comandantes de defensa') + ' · ' + (en() ? 'with ' : 'con ') + esc(com.lider) + '</b>';
    for (var i = 0; i < 2; i++) {
      var elegido = (com.elegidos || [])[i] || '';
      h += '<select class="tkf-sel" data-tkdef="' + i + '"><option value="">' + (en() ? '— none —' : '— ninguno —') + '</option>' + (com.lista || []).filter(function (x) { return x.id === elegido || (com.elegidos || []).indexOf(x.id) < 0; }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === elegido ? ' selected' : '') + '>' + esc(x.hab + ' ' + x.nombre) + '</option>'; }).join('') + '</select>';
    }
    return h + '<p class="tkf-des">' + (en() ? 'Each one adds part of its bonuses (50 % and 25 %) and uses its skill in the battle.' : 'Cada uno suma parte de sus bonos (50 % y 25 %) y usa su habilidad en la batalla.') + '</p></div>';
  }
  function htmlMuralla(actual, com) { return '<div class="carta tkf" id="tkf-muralla"><h3>' + (en() ? '🛡️ Defense formation' : '🛡️ Formación de defensa') + '</h3><p class="nota">' + (en() ? 'Your troops defend the city with it when you are attacked.' : 'Tus tropas defienden la ciudad con ella cuando te atacan.') + '</p>' + botones('formDef', actual) + htmlComandantes(com) + '</div>'; }
  document.addEventListener('change', function (ev) {
    var sel = ev.target && ev.target.closest && ev.target.closest('select[data-tkdef]'), br = B(); if (!sel || !br) return;
    var e = br.estado(), i = +sel.getAttribute('data-tkdef') || 0; e.heroesDef = (e.heroesDef || []).slice(0, 2); e.heroesDef[i] = sel.value || null;
    e.heroesDef = e.heroesDef.filter(function (x, j, a) { return x && a.indexOf(x) === j; }); try { br.sonar('click'); br.guardar(); } catch (x) {}
    var otro = document.querySelector('select[data-tkdef="' + (1 - i) + '"]'); if (otro) [].forEach.call(otro.options, function (o) { o.hidden = !!o.value && o.value === sel.value; });
  }, true);
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('[data-tkf]'); if (!b) return;
    var fila = b.closest('[data-tkf-campo]'), br = B(); if (!fila || !br) return;
    ev.preventDefault(); ev.stopPropagation();
    var campo = fila.getAttribute('data-tkf-campo'), id = valida(b.getAttribute('data-tkf')) || 'equilibrada';
    br.estado()[campo] = id; try { br.sonar('click'); br.guardar(); } catch (e) {}
    var padre = fila.parentNode, des = padre.querySelector('.tkf-des'); var tmp = document.createElement('div'); tmp.innerHTML = botones(campo, id);
    fila.replaceWith(tmp.firstChild); if (des) des.replaceWith(tmp.lastChild);
  }, true);
  var css = '.tkf { margin: 8px 0; } .tkf-tit { display: block; font-size: 13px; color: #ffd98a; margin-bottom: 4px; }' +
    '.tkf-fila { display: flex; flex-wrap: wrap; gap: 4px; } .tkf-b { flex: 1 1 30%; min-width: 0; padding: 6px 4px; border-radius: 8px; border: 1px solid #a8782a; background: #1e140a; color: #f6e6c0; font: 700 12px system-ui, sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }' +
    '.tkf-b span { margin-right: 3px; } .tkf-b.activo { background: linear-gradient(#a8762c, #6a4214); color: #fff; border-color: #ffd98a; } .tkf-des { margin: 4px 0 0; font-size: 12px; color: #e8d6b0; }';
  /* v10.27: los 2 huecos de comandantes en la Marcha */
  css += '#marcha .mc1-com { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; } #marcha .mc1-com > span { flex: none; font-size: 12px; color: #ffd98a; font-weight: 800; }' +
    '#marcha .mc1-cbtn { flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 6px; padding: 4px 6px; border-radius: 8px; border: 1px dashed #a8782a; background: #1e140a; color: #f6e6c0; text-align: left; }' +
    '#marcha .mc1-cbtn .mc-foto { width: 32px; height: 32px; flex: 0 0 32px; } #marcha .mc1-cbtn span { min-width: 0; display: flex; flex-direction: column; overflow: hidden; } #marcha .mc1-cbtn b, #marcha .mc1-cbtn small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; } #marcha .mc1-cbtn small { font-size: 10.5px; opacity: .85; }' +
    '#marcha .mc1-cvacio { width: 100%; text-align: center; font: 700 12px system-ui, sans-serif; color: #e8c27a; padding: 9px 0; }';
  css += '#marcha .mc1-h3 { flex-wrap: wrap; } #marcha .mc1-h3 > span { flex: 1 0 100%; }'; /* v14.35: título arriba y huecos debajo */
  css += '.tkf-com { margin-top: 10px; } .tkf-sel { width: 100%; margin: 3px 0; padding: 8px; border-radius: 8px; border: 1px solid #a8782a; background: #1e140a; color: #f6e6c0; font: 700 13px system-ui, sans-serif; }';
  css += '.tkf-tips { margin-top: 6px; font-size: 12px; color: #f6e6c0; } .tkf-tips summary { cursor: pointer; color: #ffd98a; font-weight: 800; padding: 4px 0; } .tkf-tips ul { margin: 4px 0 0; padding-left: 16px; line-height: 1.4; } .tkf-tips li { margin: 3px 0; }'; /* v10.31 */
  var st = document.createElement('style'); st.id = 'tk-formaciones'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  window.TkForm = { LISTA: LISTA, valida: valida, htmlMarcha: htmlMarcha, htmlMuralla: htmlMuralla };
})();
