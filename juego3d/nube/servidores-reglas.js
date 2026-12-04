#!/usr/bin/env node
/* Brother Kingdom · REGLAS POR SERVIDOR (dic 2026)
 *
 * Se sigue editando UN solo archivo: nube/firestore.rules (como siempre).
 * Este programa saca de él las reglas de cada tipo de servidor, con un candado delante de TODAS las reglas:
 *   - firestore.s0.rules     → base (default) = servidor privado de pruebas: solo el dueño, los socios (config/socios)
 *                              y las cuentas autorizadas en config/servidor.
 *   - firestore.reinos.rules → bases reino-1, reino-2…: el dueño y el equipo siempre; los jugadores solo si el
 *                              servidor está «abierto» (o su cuenta está autorizada). Cerrado / mantenimiento = fuera.
 * El candado está en las reglas de Firestore, no solo en la pantalla: aunque alguien tenga una app vieja o trucada, no lee ni escribe nada.
 *
 * Uso:  node nube/servidores-reglas.js                 (genera las reglas y firebase.json con las bases de servidores.json)
 *       node nube/servidores-reglas.js --bases reino-1,reino-2   (las bases que existen en la nube; lo usa el trabajo de publicar)
 *       node nube/servidores-reglas.js --comprobar      (falla si las reglas generadas no están al día: lo usa pruebas/revisar)
 */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = __dirname;

/* Añade «acceso() &&» delante de la condición de cada «allow …: if …;» (respeta comentarios, textos y paréntesis) */
function candado(texto) {
  let out = '', i = 0, n = texto.length, cuenta = 0;
  while (i < n) {
    if (texto.startsWith('//', i)) { const f = texto.indexOf('\n', i); const e = f < 0 ? n : f; out += texto.slice(i, e); i = e; continue; }
    if (texto.startsWith('/*', i)) { const e = texto.indexOf('*/', i + 2) + 2; out += texto.slice(i, e); i = e; continue; }
    const m = /^allow\s+[a-z, ]+:\s*if\s/.exec(texto.slice(i, i + 80));
    if (m && /[\s;{}]/.test(texto[i - 1] || ' ')) {
      out += m[0]; i += m[0].length;
      /* la condición llega hasta el «;» de fuera de paréntesis, textos y comentarios */
      let cond = '', prof = 0;
      while (i < n) {
        const c = texto[i];
        if (texto.startsWith('//', i)) { const f = texto.indexOf('\n', i); cond += texto.slice(i, f); i = f; continue; }
        if (texto.startsWith('/*', i)) { const e = texto.indexOf('*/', i + 2) + 2; cond += texto.slice(i, e); i = e; continue; }
        if (c === "'" || c === '"') { let j = i + 1; while (j < n && texto[j] !== c) { if (texto[j] === '\\') j++; j++; } cond += texto.slice(i, j + 1); i = j + 1; continue; }
        if (c === '(' || c === '[' || c === '{') prof++;
        if (c === ')' || c === ']' || c === '}') prof--;
        if (c === ';' && prof === 0) break;
        cond += c; i++;
      }
      if (i >= n) throw new Error('Regla sin «;» final cerca de: ' + cond.slice(0, 80));
      /* los comentarios de línea dentro de la condición se quedan dentro del paréntesis (cada uno acaba en salto de línea) */
      out += 'acceso() && (' + cond + '\n        )'; cuenta++;
      continue;
    }
    out += texto[i]; i++;
  }
  return { texto: out, cuenta: cuenta };
}

const CFG = '/databases/$(database)/documents/config/servidor';
const ACCESO = {
  s0: [
    '    // ===== SERVIDORES: candado del servidor PRIVADO de pruebas (generado por nube/servidores-reglas.js; NO editar aquí) =====',
    '    // Solo el dueño, los socios del equipo (config/socios) y las cuentas autorizadas desde el panel del dueño.',
    '    function acceso() {',
    '      return esDueno() || esSocio()',
    '        || (request.auth != null && exists(' + CFG + ')',
    '            && request.auth.uid in get(' + CFG + ').data.get(\'autorizados\', []));',
    '    }'
  ].join('\n'),
  reinos: [
    '    // ===== SERVIDORES: candado de un servidor de JUGADORES (reino-1, reino-2…) (generado por nube/servidores-reglas.js; NO editar aquí) =====',
    '    // El dueño y el equipo entran siempre (para preparar y probar). Los jugadores solo con el servidor «abierto»',
    '    // o si su cuenta está autorizada. Mientras esté «preparando», «cerrado» o en «mantenimiento», nadie más lee ni escribe nada.',
    '    function acceso() {',
    '      return esDueno()',
    '        || (request.auth != null && exists(' + CFG + ')',
    '            && (get(' + CFG + ').data.get(\'estado\', \'cerrado\') == \'abierto\'',
    '                || request.auth.uid in get(' + CFG + ').data.get(\'autorizados\', [])',
    '                || request.auth.uid in get(' + CFG + ').data.get(\'equipo\', [])));',
    '    }'
  ].join('\n')
};

function generar(tipo) {
  const fuente = fs.readFileSync(path.join(DIR, 'firestore.rules'), 'utf8');
  const r = candado(fuente);
  const marca = 'match /databases/{database}/documents {';
  if (r.texto.indexOf(marca) < 0) throw new Error('No encuentro «' + marca + '» en firestore.rules');
  const cab = '// ARCHIVO GENERADO por nube/servidores-reglas.js desde firestore.rules (' + tipo + '). No lo edites: edita firestore.rules y vuelve a generarlo.\n';
  return { texto: cab + r.texto.replace(marca, marca + '\n' + ACCESO[tipo] + '\n'), cuenta: r.cuenta };
}

function firebaseJson(bases) {
  const p = path.join(DIR, 'firebase.json'), j = JSON.parse(fs.readFileSync(p, 'utf8'));
  j.firestore = [{ database: '(default)', rules: 'firestore.s0.rules', indexes: 'firestore.indexes.json' }]
    .concat(bases.map(function (b) { return { database: b, rules: 'firestore.reinos.rules', indexes: 'firestore.indexes.json' }; }));
  return JSON.stringify(j, null, 2) + '\n';
}

function main() {
  const args = process.argv.slice(2);
  const iB = args.indexOf('--bases');
  const lista = JSON.parse(fs.readFileSync(path.join(DIR, 'servidores.json'), 'utf8')).bases;
  const bases = (iB >= 0 ? String(args[iB + 1] || '').split(',') : lista).map(function (s) { return s.trim(); }).filter(function (s) { return /^reino-[1-9][0-9]{0,2}$/.test(s); });
  const s0 = generar('s0'), re = generar('reinos'), fj = firebaseJson(bases);
  const archivos = { 'firestore.s0.rules': s0.texto, 'firestore.reinos.rules': re.texto };
  if (iB < 0) archivos['firebase.json'] = fj; /* con --bases (en la publicación) también, pero no se guarda en git */
  else archivos['firebase.json'] = fj;
  if (args.indexOf('--comprobar') >= 0) {
    const mal = Object.keys(archivos).filter(function (k) { return !fs.existsSync(path.join(DIR, k)) || fs.readFileSync(path.join(DIR, k), 'utf8') !== archivos[k]; });
    if (mal.length) { console.error('Las reglas de los servidores no están al día: ' + mal.join(', ') + '. Ejecuta: node juego3d/nube/servidores-reglas.js'); process.exit(1); }
    console.log('Reglas de servidores al día (' + s0.cuenta + ' reglas con candado).'); return;
  }
  Object.keys(archivos).forEach(function (k) { fs.writeFileSync(path.join(DIR, k), archivos[k]); });
  console.log('Generadas: ' + Object.keys(archivos).join(', ') + ' · ' + s0.cuenta + ' reglas con candado · bases: (default), ' + bases.join(', '));
}
if (require.main === module) main();
module.exports = { candado: candado, generar: generar };
