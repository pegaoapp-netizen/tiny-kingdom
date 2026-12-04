// v11.08 (dueño): LA HISTORIA DE BROTHER KINGDOM — los tres hermanos fundadores. Historia propia, no copiada.
// Para cambiar el texto (por ejemplo cuando se decidan los nombres de los hermanos) cambia SOLO HISTORIA de aquí abajo
// y sube el número ?v= de tk-historia.js en index.html. La web tiene su copia en bienvenida.html y acerca.html.
var HISTORIA = {
  // nombres de los tres hermanos: todavía sin decidir (dueño, 2-dic-2026)
  lema: { es: 'Un hermano no abandona al otro.', en: 'A brother never leaves a brother behind.' },
  corta: {
    es: ['Hace mucho tiempo, tres hermanos juraron que ningún reino volvería a caer por estar dividido.',
      'Uno levantó el castillo. Otro levantó el ejército. El tercero unió a la gente.',
      'Juntos fundaron el Reino de los Hermanos: Brother Kingdom.',
      'Hoy el reino te necesita a ti: construye tu ciudad, entrena tus caballeros y defiende lo que los hermanos empezaron.'],
    en: ['Long ago, three brothers swore that no kingdom would ever fall again for being divided.',
      'One raised the castle. One raised the army. The third united the people.',
      'Together they founded the Kingdom of the Brothers: Brother Kingdom.',
      'Today the kingdom needs you: build your city, train your knights and defend what the brothers began.']
  },
  larga: {
    es: ['El reino no nació de un rey. Nació de tres hermanos que lo perdieron todo en una guerra entre señores que solo pensaban en sí mismos.',
      'El hermano mayor, el constructor, levantó un castillo sobre la colina con sus propias manos y con la gente que lo siguió. El hermano del medio, el guerrero, reunió a los caballeros que se habían quedado sin señor y les dio un juramento nuevo: nadie pelea solo, nadie se queda atrás. El hermano menor, el que unía, recorrió cada aldea y cada ciudad y convenció a la gente de que juntos eran más fuertes.',
      'Cuando el castillo estuvo en pie, el ejército estuvo listo y la gente estuvo unida, los tres hermanos sellaron el pacto que le da nombre al reino: <b>un hermano no abandona al otro</b>. Por eso en Brother Kingdom nadie juega solo: cada jugador es el señor de su ciudad, pero el reino se defiende entre hermanos, en la alianza, en la batalla y en la ayuda de todos los días.',
      'Pero la paz no duró. Bandidos, trasgos, ogros y señores oscuros vieron un reino joven y creyeron que sería fácil de tomar. Se equivocaron: cada ciudad que se levanta, cada caballero que entrena y cada muralla que sube de nivel es el reino diciendo que sigue en pie.',
      'Tú eres el nuevo señor. Tu ciudad es la primera piedra. Tus caballeros son tus hermanos de armas. Y tu historia empieza hoy.'],
    en: ['The kingdom was not born from a king. It was born from three brothers who lost everything in a war between lords who only thought of themselves.',
      'The eldest brother, the builder, raised a castle on the hill with his own hands and with the people who followed him. The middle brother, the warrior, gathered the knights who had been left without a lord and gave them a new oath: no one fights alone, no one is left behind. The youngest brother, the one who united, traveled to every village and every city and convinced the people that together they were stronger.',
      'When the castle stood, the army was ready and the people were united, the three brothers sealed the pact that gives the kingdom its name: <b>a brother never leaves a brother behind</b>. That is why in Brother Kingdom no one plays alone: every player is the lord of their own city, but the kingdom is defended among brothers, in the alliance, in battle and in everyday help.',
      'But peace did not last. Bandits, goblins, ogres and dark lords saw a young kingdom and thought it would be easy to take. They were wrong: every city that rises, every knight who trains and every wall that levels up is the kingdom saying it still stands.',
      'You are the new lord. Your city is the first stone. Your knights are your brothers in arms. And your story begins today.']
  }
};
(function () {
  function idi(i) { if (i) return i === 'en' ? 'en' : 'es'; try { var p = JSON.parse(localStorage.getItem('tinykingdom_pref') || '{}').idioma; if (p) return p === 'en' ? 'en' : 'es'; } catch (e) {} return (navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'es' : 'en'; }
  var css = '#tk-historia { position: fixed; inset: 0; z-index: 99000; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)); background: rgba(8,4,2,.72); }' +
    '#tk-historia .th-hoja { position: relative; display: flex; flex-direction: column; width: 100%; max-width: 520px; max-height: calc(100vh - 20px); max-height: calc(100dvh - 20px); max-height: calc(100dvh - 20px); min-height: 0; box-sizing: border-box; border-radius: 14px; border: 2px solid #c8962e; background: linear-gradient(180deg, #2c1a0c, #1c1007); color: #f3e6c8; box-shadow: 0 10px 40px rgba(0,0,0,.7); font: 15px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; overflow: hidden; }' +
    '#tk-historia .th-cab { flex: 0 0 auto; position: relative; padding: 14px 56px 8px 18px; border-bottom: 1px solid rgba(200,150,46,.35); }' +
    '#tk-historia .th-cuerpo { flex: 1 1 auto; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; padding: 12px 18px 4px; }' +
    '#tk-historia .th-pie { flex: 0 0 auto; padding: 8px 14px 12px; border-top: 1px solid rgba(200,150,46,.35); }' +
'#tk-historia h2 { margin: 0; color: #ffd86a; font-size: 20px; line-height: 1.3; }' +
    '#tk-historia p { margin: 0 0 11px; } #tk-historia b { color: #ffd86a; }' +
    '#tk-historia .th-lema { margin: 14px 0 12px; text-align: center; font-style: italic; color: #ffd86a; font-size: 16px; }' +
    '#tk-historia .th-x { position: absolute; top: 6px; right: 6px; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #c8962e; background: #3a230f; color: #ffd86a; font-size: 18px; cursor: pointer; }' +
    '#tk-historia .th-ok { display: block; width: 100%; margin: 0; padding: 12px; border: 0; border-radius: 10px; background: linear-gradient(180deg, #e8b84a, #b07a1c); color: #2a1404; font: 700 16px system-ui, sans-serif; cursor: pointer; }' +
    '.th-corta { margin: 8px 0 10px; padding: 10px 12px; border-radius: 10px; background: rgba(40,22,8,.55); border: 1px solid rgba(200,150,46,.45); text-align: left; font-size: 13px; line-height: 1.5; color: #f3e6c8; }' +
    '.th-corta p { margin: 0 0 6px; } .th-corta .th-lema2 { margin: 6px 0 0; text-align: center; font-style: italic; color: #ffd86a; }' +
    '.th-corta .th-mas { display: block; margin: 6px auto 0; padding: 4px 10px; border: 1px solid #c8962e; border-radius: 16px; background: transparent; color: #ffd86a; font: 600 13px system-ui, sans-serif; cursor: pointer; }';
  function ponerCss() { if (document.getElementById('tk-historia-css')) return; var s = document.createElement('style'); s.id = 'tk-historia-css'; s.textContent = css; document.head.appendChild(s); }
  function p(lista) { return lista.map(function (t) { return '<p>' + t + '</p>'; }).join(''); }
  window.TKHistoria = {
    lema: function (i) { return HISTORIA.lema[idi(i)]; },
    /* la historia corta, en una cajita, con el botón para leer la larga */
    cortaHTML: function (i) { ponerCss(); i = idi(i); return '<div class="th-corta">' + p(HISTORIA.corta[i]) + '<p class="th-lema2">«' + HISTORIA.lema[i] + '»</p><button type="button" class="th-mas" onclick="TKHistoria.abrir(\'' + i + '\')">📜 ' + (i === 'en' ? 'Read the full story' : 'Leer la historia completa') + '</button></div>'; },
    /* la historia larga en una ventana */
    abrir: function (i, alCerrar) {
      ponerCss(); i = idi(i); var v = document.getElementById('tk-historia'); if (v) v.remove();
      v = document.createElement('div'); v.id = 'tk-historia'; v.setAttribute('role', 'dialog');
      v.innerHTML = '<div class="th-hoja"><div class="th-cab"><button type="button" class="th-x" aria-label="' + (i === 'en' ? 'Close' : 'Cerrar') + '">✕</button><h2>📜 ' + (i === 'en' ? 'The story of the kingdom' : 'La historia del reino') + '</h2></div>' +
        '<div class="th-cuerpo">' + p(HISTORIA.larga[i]) + '<p class="th-lema">«' + HISTORIA.lema[i] + '»</p></div>' +
        '<div class="th-pie"><button type="button" class="th-ok">' + (i === 'en' ? 'To my kingdom!' : '¡A mi reino!') + '</button></div></div>';
      function cerrar() { v.remove(); if (alCerrar) try { alCerrar(); } catch (e) {} }
      v.querySelector('.th-x').addEventListener('click', cerrar); v.querySelector('.th-ok').addEventListener('click', cerrar);
      v.addEventListener('click', function (e) { if (e.target === v) cerrar(); });
      document.body.appendChild(v);
    }
  };
})();
