/* Brother Kingdom · AYUDA DEL CUARTEL (v13.89, dic 2026)
 * El dueño pidió (con un vídeo de referencia) un botón ℹ️ en el Cuartel con una explicación breve de cómo funcionan las tropas
 * y cuál es más fuerte contra cuál. Textos propios del juego, sacados de las reglas reales del combate (GANA_A / multContra).
 * Solo añade su ventana (#tk-ayuda-cuartel) y escucha los toques en los botones .tk-ayuda-cuartel-btn; no toca nada más.
 */
(function () {
  'use strict';
  if (window.TK_AYUDA_CUARTEL) return;
  function L(a, b) { try { return (window.__juego && __juego.idioma && __juego.idioma() === 'en') ? b : a; } catch (e) { return a; } }

  var css = document.createElement('style');
  css.textContent =
    '.tk-ayuda-cuartel-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:6px 0 8px;padding:9px 10px;border-radius:10px;' +
    'border:1px solid #c9a25a;background:linear-gradient(180deg,#6a4523,#3d2712);color:#fff1c8;font:700 14px system-ui,-apple-system,sans-serif;cursor:pointer}' +
    '#tk-ayuda-cuartel{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '#tk-ayuda-cuartel .tac-caja{width:100%;max-width:460px;max-height:calc(100% - 24px);display:flex;flex-direction:column;border-radius:14px;overflow:hidden;' +
    'background:#2b1c0f;border:2px solid #c9a25a;box-shadow:0 8px 30px rgba(0,0,0,.6);color:#f3e6c8;font:14px/1.45 system-ui,-apple-system,sans-serif}' +
    '#tk-ayuda-cuartel .tac-cab{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:linear-gradient(180deg,#5a3a1e,#3a2410);border-bottom:1px solid #c9a25a}' +
    '#tk-ayuda-cuartel .tac-cab b{font-size:16px;color:#ffe39a}' +
    '#tk-ayuda-cuartel .tac-x{width:34px;height:34px;border-radius:50%;border:1px solid #c9a25a;background:#2b1c0f;color:#fff;font-size:18px;cursor:pointer}' +
    '#tk-ayuda-cuartel .tac-cuerpo{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 14px 16px}' +
    '#tk-ayuda-cuartel h4{margin:12px 0 4px;color:#ffd36a;font-size:15px}' +
    '#tk-ayuda-cuartel p{margin:4px 0}' +
    '#tk-ayuda-cuartel ul{margin:4px 0;padding-left:20px}' +
    '#tk-ayuda-cuartel li{margin:2px 0}' +
    '#tk-ayuda-cuartel .tac-tri{display:grid;gap:6px;margin:6px 0}' +
    '#tk-ayuda-cuartel .tac-fila{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(201,162,90,.45)}' +
    '#tk-ayuda-cuartel .tac-fila span{white-space:nowrap}' +
    '#tk-ayuda-cuartel .tac-fila .tac-g{color:#9be27a;font-weight:800}' +
    '#tk-ayuda-cuartel .tac-fila .tac-p{color:#ff9a8a;font-weight:800}' +
    '#tk-ayuda-cuartel .tac-fila em{margin-left:auto;font-style:normal;font-weight:800;color:#ffe39a;white-space:nowrap}';
  document.head.appendChild(css);

  function boton() {
    return '<button type="button" class="tk-ayuda-cuartel-btn">ℹ️ ' + L('Cómo funcionan las tropas', 'How troops work') + '</button>';
  }

  function fila(a, b, x) {
    return '<div class="tac-fila"><span class="tac-g">' + a + '</span><span>' + L('gana a', 'beats') + '</span><span class="tac-p">' + b + '</span><em>' + x + '</em></div>';
  }

  function contenido() {
    var inf = '⚔️ ' + L('Infantería', 'Infantry'), cab = '🐎 ' + L('Caballería', 'Cavalry'), art = '🏹 ' + L('Artillería', 'Artillery');
    return '' +
      '<h4>' + L('Para qué sirve el Cuartel', 'What the Barracks is for') + '</h4>' +
      '<p>' + L('Aquí entrenas tu ejército. Tus tropas defienden tu ciudad, atacan a otros jugadores y traen recursos a casa. Cuanto más ejército, más poder.',
                'Here you train your army. Your troops defend your city, attack other players and bring resources home. The bigger your army, the more power you have.') + '</p>' +
      '<ul><li>' + L('Cada cuartel que construyes es una cola de entrenamiento más, y con más cuarteles se entrena más rápido.', 'Each barracks you build is one more training queue, and more barracks train faster.') + '</li>' +
      '<li>' + L('Subir el Cuartel y otros edificios (Establo, Campo de Tiro, Herrería) abre tropas nuevas.', 'Upgrading the Barracks and other buildings (Stable, Range, Forge) unlocks new troops.') + '</li>' +
      '<li>' + L('Cada tropa pide población libre y recursos. Si cancelas una cola, recuperas la mitad.', 'Each troop needs free population and resources. If you cancel a queue, you get half back.') + '</li></ul>' +

      '<h4>' + L('Los datos de una tropa', 'A troop\'s stats') + '</h4>' +
      '<ul><li><b>' + L('Ataque', 'Attack') + '</b>: ' + L('el daño que hace.', 'the damage it deals.') + '</li>' +
      '<li><b>' + L('Vida', 'Health') + '</b>: ' + L('el daño que aguanta antes de caer.', 'the damage it takes before falling.') + '</li>' +
      '<li><b>' + L('Velocidad', 'Speed') + '</b>: ' + L('lo rápido que marcha por el mapa.', 'how fast it marches across the map.') + '</li>' +
      '<li><b>' + L('Carga', 'Load') + '</b>: ' + L('los recursos que puede traer de vuelta.', 'the resources it can bring back.') + '</li>' +
      '<li><b>' + L('Mantenimiento', 'Upkeep') + '</b>: ' + L('la comida que come cada hora.', 'the food it eats every hour.') + '</li>' +
      '<li><b>' + L('Poder', 'Power') + '</b>: ' + L('lo que suma a tu poder y a los torneos.', 'what it adds to your power and tournaments.') + '</li></ul>' +

      '<h4>' + L('Quién gana a quién', 'Who beats whom') + '</h4>' +
      '<p>' + L('Hay tres familias de tropas y cada una tiene ventaja sobre otra, como piedra, papel y tijera:', 'There are three troop families and each has the edge over another, like rock, paper, scissors:') + '</p>' +
      '<div class="tac-tri">' + fila(inf, cab, L('×3,2', '×3.2')) + fila(cab, art, L('×1,9', '×1.9')) + fila(art, inf, L('×1,8', '×1.8')) + '</div>' +
      '<ul><li>' + inf + ': ' + L('milicianos, espadachines, guardianes…', 'militia, swordsmen, guardians…') + '</li>' +
      '<li>' + cab + ': ' + L('exploradores, jinetes, caballería…', 'scouts, riders, cavalry…') + '</li>' +
      '<li>' + art + ': ' + L('arqueros, ballesteros y tropas que disparan de lejos.', 'archers, crossbowmen and troops that shoot from afar.') + '</li></ul>' +
      '<p>' + L('Mezcla familias en tu ejército: así siempre tienes algo fuerte contra lo que mande el enemigo.', 'Mix families in your army: that way you always have something strong against what the enemy sends.') + '</p>' +

      '<h4>' + L('Máquinas de asedio', 'Siege engines') + '</h4>' +
      '<ul><li>' + L('El ariete, la catapulta y la torre están hechos para romper murallas: contra tropas hacen la mitad de daño. El ariete es el mejor contra la muralla.', 'The ram, catapult and tower are built to break walls: against troops they deal half damage. The ram is the best against walls.') + '</li>' +
      '<li>' + L('La balista dispara de lejos y pega normal a las tropas.', 'The ballista shoots from afar and hits troops normally.') + '</li>' +
      '<li>' + L('La Torre de asedio aguanta mucho y cae de las últimas: es T4, y antes caen las T1, T2 y T3.', 'The Siege tower is very tough and falls among the last: it is T4, and T1, T2 and T3 fall first.') + '</li>' +
      '<li>' + L('Las tropas normales hacen poco daño a la muralla y a sus defensas.', 'Normal troops do little damage to the wall and its defenses.') + '</li></ul>' +

      '<h4>' + L('Niveles de tropa (estrellas)', 'Troop tiers (stars)') + '</h4>' +
      '<ul><li>' + L('Las tropas con más estrellas (T2, T3, T4…) son más fuertes, pero cuestan más y tardan más.', 'Troops with more stars (T2, T3, T4…) are stronger, but cost more and take longer.') + '</li>' +
      '<li>' + L('Escudo por nivel: mientras te queden tropas T1 vivas, tus tropas de más nivel no tienen bajas. Vale para el que ataca y para el que defiende.', 'Tier shield: while you have T1 troops alive, your higher-tier troops take no losses. This works for attacker and defender.') + '</li></ul>' +

      /* v14.45 (dueño): consejos de ataque y defensa, comprobados con el motor de combate */
      '<h4>🗡️ ' + L('Cómo atacar', 'How to attack') + '</h4>' +
      '<ul>' +
      '<li>' + L('<b>Espía primero.</b> Mira sus tropas y su muralla, no su poder.', '<b>Scout first.</b> Look at their troops and wall, not their power.') + '</li>' +
      '<li>' + L('<b>Manda el doble de tropas que él.</b> Ganas más veces y pierdes muchas menos.', '<b>Send twice their troops.</b> You win more often and lose far fewer.') + '</li>' +
      '<li>' + L('<b>Tiene tiradores o arqueros:</b> caballería pesada o Tiradores Élite.', '<b>They have marksmen or archers:</b> heavy cavalry or Elite Marksmen.') + '</li>' +
      '<li>' + L('<b>Tiene caballería:</b> guardianes con arqueros largos.', '<b>They have cavalry:</b> guardians with longbowmen.') + '</li>' +
      '<li>' + L('<b>Tiene infantería:</b> arqueros largos y ballesteros.', '<b>They have infantry:</b> longbowmen and crossbowmen.') + '</li>' +
      '<li>' + L('<b>Tiene de todo un poco:</b> guardianes con arqueros largos.', '<b>They have a bit of everything:</b> guardians with longbowmen.') + '</li>' +
      '<li>' + L('<b>¿Vas con Tiradores Élite?</b> Lleva 2 arietes por cada 8 tiradores.', '<b>Using Elite Marksmen?</b> Bring 2 rams for every 8 marksmen.') + '</li>' +
      '<li>' + L('<b>Lleva tu mejor caballero de líder,</b> con su armadura completa.', '<b>Lead with your best knight,</b> in full armor.') + '</li></ul>' +

      '<h4>🛡️ ' + L('Cómo defenderte', 'How to defend') + '</h4>' +
      '<ul>' +
      '<li>' + L('<b>Contra tiradores y arqueros:</b> caballería pesada, el doble que ellos.', '<b>Against marksmen and archers:</b> heavy cavalry, twice as many as them.') + '</li>' +
      '<li>' + L('<b>Contra caballería:</b> guardianes.', '<b>Against cavalry:</b> guardians.') + '</li>' +
      '<li>' + L('<b>Contra infantería:</b> arqueros y ballesteros.', '<b>Against infantry:</b> archers and crossbowmen.') + '</li>' +
      '<li>' + L('<b>No tengas un solo tipo de tropa.</b> Guardianes con arqueros largos es buena base.', '<b>Do not keep a single troop type.</b> Guardians with longbowmen are a good base.') + '</li>' +
      '<li>' + L('<b>Pon a tu mejor caballero a defender,</b> con su armadura completa.', '<b>Put your best knight on defense,</b> in full armor.') + '</li>' +
      '<li>' + L('<b>Si no puedes ganar,</b> apaga la Defensa de tropas: no mueren, pero te pueden robar recursos.', '<b>If you cannot win,</b> turn Troop defense off: they do not die, but resources can be stolen.') + '</li></ul>' +

      '<h4>' + L('Qué más cuenta en la batalla', 'What else counts in battle') + '</h4>' +
      '<ul><li>' + L('Lo investigado en la Academia (ataque, vida…).', 'Your Academy research (attack, health…).') + '</li>' +
      '<li>' + L('Tu caballero y sus armaduras, y hasta 3 héroes en la marcha.', 'Your knight and their armor, and up to 3 heroes in the march.') + '</li>' +
      '<li>' + L('Los dos disparan a la vez desde la primera ronda. La muralla del que defiende también pelea, y hay que tirarla antes de tocar a sus tropas.', 'Both sides shoot at once from the first round. The defender\'s wall fights too, and it must fall before their troops can be hit.') + '</li>' +
      '<li>' + L('Defensa de tropas: encendida, todas tus tropas en casa defienden. Apagada, no defienden ni mueren, pero te pueden robar recursos.', 'Troop defense: on, all your troops at home defend. Off, they neither defend nor die, but resources can be stolen.') + '</li></ul>';
  }

  function abrir() {
    cerrar();
    var d = document.createElement('div'); d.id = 'tk-ayuda-cuartel';
    d.innerHTML = '<div class="tac-caja" role="dialog"><div class="tac-cab"><b>ℹ️ ' + L('Cuartel · Ayuda', 'Barracks · Help') + '</b><button type="button" class="tac-x" aria-label="✕">✕</button></div><div class="tac-cuerpo">' + contenido() + '</div></div>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.tac-x')) cerrar(); });
    document.body.appendChild(d);
  }
  function cerrar() { var d = document.getElementById('tk-ayuda-cuartel'); if (d) d.remove(); }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.tk-ayuda-cuartel-btn');
    if (!b) return;
    e.preventDefault(); e.stopPropagation(); abrir();
  }, true);

  window.TK_AYUDA_CUARTEL = { boton: boton, abrir: abrir, cerrar: cerrar };
})();
