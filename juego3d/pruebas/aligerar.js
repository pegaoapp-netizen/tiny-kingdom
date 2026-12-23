// Brother Kingdom · ALIGERAR (v14.95). Quita los comentarios de js/*.js justo antes de publicar la web (los jugadores no los necesitan y pesan mucho).
// Solo trabaja en la copia de GitHub Actions (o con --en CARPETA): el código del repositorio se queda igual, con todos sus comentarios.
// No cambia nombres ni número de línea: los avisos de error siguen diciendo la línea de verdad. Si algo falla, se publica el archivo tal cual.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const i = process.argv.indexOf('--en'), en = i > 0 ? path.resolve(process.argv[i + 1]) : '';
if (!en && process.env.GITHUB_ACTIONS !== 'true') { console.log('Aligerar: no hace nada fuera de GitHub Actions.'); process.exit(0); }
const dirs = [path.join(en || path.join(__dirname, '..'), 'js')]; dirs.push(path.join(dirs[0], 'sistemas'));
let acorn; try { const t = path.join(os.tmpdir(), 'bk-aligerar'); fs.mkdirSync(t, { recursive: true });
  if (!fs.existsSync(path.join(t, 'node_modules/acorn'))) cp.execSync('npm install --no-audit --no-fund --silent --prefix "' + t + '" acorn@8.14.0', { stdio: 'pipe' });
  acorn = require(path.join(t, 'node_modules/acorn')); } catch (e) { console.log('Aligerar: no se pudo preparar; se publica sin aligerar.'); process.exit(0); }
let antes = 0, despues = 0, n = 0;
const tokens = (s) => { const l = []; for (const t of acorn.tokenizer(s, { ecmaVersion: 'latest' })) l.push(t.type.label + '\u0000' + s.slice(t.start, t.end)); return l; };
for (const d of dirs) for (const f of fs.existsSync(d) ? fs.readdirSync(d) : []) {
  if (!f.endsWith('.js') || /^(three\.min|firebase-.*)\.js$/.test(f)) continue;
  const ruta = path.join(d, f), src = fs.readFileSync(ruta, 'utf8');
  try {
    const cs = []; acorn.parse(src, { ecmaVersion: 'latest', onComment: (b, t, a, z) => cs.push([a, z, t]) });
    let out = '', p = 0; cs.forEach(([a, z, t]) => { if (/@license|@preserve|copyright/i.test(t)) return; out += src.slice(p, a) + (src.slice(a, z).replace(/[^\n]/g, '') || ' '); p = z; }); out += src.slice(p);
    new vm.Script(out, { filename: f });
    const x = tokens(src), y = tokens(out); if (x.length !== y.length || x.some((v, k) => v !== y[k]) || src.split('\n').length !== out.split('\n').length) throw new Error('no quedó igual');
    fs.writeFileSync(ruta, out); antes += src.length; despues += out.length; n++;
  } catch (e) { console.log('Aligerar: ' + f + ' se queda como estaba (' + e.message + ').'); }
}
console.log('Aligerar: ' + n + ' archivos, de ' + Math.round(antes / 1024) + ' a ' + Math.round(despues / 1024) + ' KB (el mismo código, sin comentarios).');
