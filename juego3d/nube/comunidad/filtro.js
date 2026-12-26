/* Plaza del Reino · FILTRO de groserías, enlaces, datos personales y spam. Devuelve '' si el texto vale, o el motivo. */
'use strict';
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
function limpio(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '').toLowerCase(); }
/* palabras enteras (con plurales): así «disputa» o «computadora» no se confunden con un insulto */
const FEAS = new Set(('puta puto putas putos putada hijueputa hijoputa hdp jueputa malparido malparida gonorrea pendejo pendeja pendejos pendejas cabron cabrona cabrones mierda mierdas verga vergas ' +
  'pinga pingas singao singado singada singar comemierda comepinga coño cono chinga chingar chingada chingado chingas culero culera culeros culo culos marica maricon maricones maricona joto jotos ' +
  'zorra zorras perra prostituta imbecil imbeciles idiota idiotas estupido estupida estupidos estupidas retrasado retrasada mongolico mongolica subnormal gilipollas polla pollas follar follate ' +
  'carajo tarado tarada bastardo bastarda negrata sudaca porno pornografia xxx nudes ' +
  'fuck fucker fucking fucked fuk motherfucker shit bullshit bitch bitches asshole assholes dick dicks cunt cunts whore whores slut sluts faggot faggots fag nigger niggers nigga retard retarded cock pussy porn bastard kys').split(' ').map(limpio));
FEAS.delete('cono'); /* «cono» es una palabra normal al quitar la ñ: «coño» se mira aparte */
function groseria(t) {
  if (/co[ñÑ]o/i.test(String(t).normalize('NFC'))) return true;
  const n = limpio(t).replace(/[013457@$]/g, (c) => LEET[c]).replace(/([a-z])\1{2,}/g, '$1');
  const pal = n.split(/[^a-z]+/).filter(Boolean);
  if (pal.some((p) => FEAS.has(p) || FEAS.has(p.replace(/(.)\1+/g, '$1')))) return true;
  /* letras separadas: p u t a · p.u.t.a */
  const sueltas = n.match(/(?:\b[a-z][\s._*-]+){3,}[a-z]\b/g) || [];
  return sueltas.some((s) => FEAS.has(s.replace(/[^a-z]/g, '')));
}
function enlace(t) {
  const n = limpio(t).replace(/(?:https?:\/\/)?(?:www\.)?brotherkingdom\.com[^\s]*/g, ' ').replace(/\s*\(?(?:punto|dot)\)?\s*(?=com\b|net\b|org\b)/g, '.');
  /* .es, .me, .do… también son palabras («está en nivel 15.Me gusta»): solo cuentan como enlace si llevan una barra detrás */
  return /https?:|www\.|\b(?:wa|t|bit|discord)\.(?:me|ly|gg)\b|\b(?=[a-z0-9-]*[a-z])[a-z0-9-]{2,}\.(?:com|net|org|io|gg|ly|xyz|info|shop|site|cc|online|vip)\b|\b[a-z0-9-]{2,}\.[a-z]{2,6}\/\S/.test(n);
}
function personal(t) {
  const n = limpio(t);
  if (/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/.test(n)) return true;
  /* un teléfono son 9 cifras o más seguidas; los números del juego (191.500.000) no cuentan */
  const s = n.replace(/\b\d{1,3}(?:[.,]\d{3})+\b/g, ' ');
  return /(?:^|[^\d])\+?\d(?:[\s().-]{0,2}\d){8,14}(?!\d)/.test(s);
}
function spam(t) {
  const s = String(t || '');
  if (/(.)\1{11,}/u.test(s)) return true;
  const pal = limpio(s).split(/[^a-z0-9]+/).filter((p) => p.length > 1);
  if (pal.length >= 12 && new Set(pal).size / pal.length < 0.25) return true;
  const let_ = s.replace(/[^\p{L}]/gu, '');
  return let_.length > 60 && let_ === let_.toUpperCase();
}
function revisar(t) {
  /* los enlaces van después de los correos para dar el motivo exacto */
  return groseria(t) ? 'groseria' : personal(t) ? 'personal' : enlace(t) ? 'enlace' : spam(t) ? 'spam' : '';
}
/* palabras para el buscador, con sus principios (3 a 8 letras) */
function palabras(t) {
  const out = new Set();
  for (const p of limpio(t).split(/[^a-z0-9]+/)) { if (p.length < 3) continue; for (let i = 3; i <= Math.min(8, p.length); i++) out.add(p.slice(0, i)); if (out.size > 220) break; }
  return [...out].slice(0, 220);
}
module.exports = { revisar, palabras, limpio };
