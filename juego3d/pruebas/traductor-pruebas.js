/* PRUEBA del traductor del chat (v15.20): node pruebas/traductor-pruebas.js. ¿Reconoce el idioma de los mensajes y traduce al idioma del juego? */
const fs = require('fs'), path = require('path'), t = fs.readFileSync(path.join(__dirname, '../js/tk-traductor.js'), 'utf8');
const trozo = t.slice(t.indexOf('  var IDIOMAS'), t.indexOf('  // ---- Motores')) + t.slice(t.indexOf('  var COMUNES'), t.indexOf('  // ---- Traducciones guardadas'));
const abrir = (juego, tel) => new Function('document', 'navigator', trozo + ';return {destino:destino,de:idiomaDe}')({ documentElement: { lang: juego } }, { languages: [tel], language: tel });
let mal = 0; const ok = (n, b) => { console.log((b ? '✓ ' : '✗ ') + n); if (!b) mal++; };
ok('juego en inglés y teléfono en español: traduce al inglés', abrir('en', 'es-US').destino === 'en');
ok('juego en español y teléfono en inglés: traduce al español', abrir('es', 'en-US').destino === 'es');
ok('teléfono en portugués: sigue en portugués', abrir('en', 'pt-BR').destino === 'pt');
ok('juego en alemán: traduce al alemán', abrir('de', 'de-DE').destino === 'de');
const M = { es: ['Buenos días', 'Hola supor', 'Que tal ?', 'Necesito tropas', 'Holaaa', 'Estoy atacando ahora', 'alguien me ayuda', 'únete a la alianza', 'buenas noches a todos', 'gracias hermano', 'no me ataques por favor', 'donde estás'],
  en: ['Good morning', 'Need troops', 'hello everyone', "don't attack me please", 'join my alliance', 'who is attacking', 'thanks brother', 'I need gold', 'where are you', 'good game', "I'm going to attack"],
  pt: ['bom dia, você precisa de ajuda', 'não ataque minha vila', 'muito obrigado'], fr: ['bonjour, je suis très bien', 'merci pour votre aide'], de: ['ich bin nicht da', 'danke, sehr gut'] };
for (const juego of ['es', 'en']) { const T = abrir(juego, 'es-US'); for (const l in M) M[l].forEach(x => { const r = T.de(x); ok('juego ' + juego + ' · «' + x + '» → ' + (r ? r.l : 'nada'), r && r.l === l); }); }
ok('sin pistas lo dice', abrir('es', 'es').de('zxqwv plomk').seguro === false);
process.exit(mal ? 1 : 0);
