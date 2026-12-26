/* PRUEBA del permiso de medición (v15.20): node pruebas/permiso-pruebas.js. Sale con error si algo carga sin permiso. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.join(__dirname, '..'), codigo = fs.readFileSync(path.join(R, 'web/permiso.js'), 'utf8');
let mal = 0; const ok = (n, b) => { console.log((b ? '✓ ' : '✗ ') + n); if (!b) mal++; };
function abrir(sitio, prot, eleccion) {
  const cargados = [], doc = { readyState: 'complete', cookie: '', currentScript: { hasAttribute: () => true }, head: { appendChild: s => cargados.push(s.src) }, addEventListener() {}, getElementById: () => null };
  let aviso = false; doc.createElement = () => ({ setAttribute() {}, addEventListener() {} }); doc.body = { appendChild() { aviso = true; } };
  const w = { location: { hostname: sitio, protocol: prot }, document: doc, localStorage: { getItem: () => eleccion, setItem() {} } }; w.window = w;
  vm.runInNewContext(codigo, w); return { mide: cargados.length, aviso };
}
const web = 'brotherkingdom.com';
let r = abrir(web, 'https:', null); ok('sin contestar: no mide y pregunta', !r.mide && r.aviso);
r = abrir(web, 'https:', 'no'); ok('dijo que no: no mide ni vuelve a preguntar', !r.mide && !r.aviso);
r = abrir(web, 'https:', 'si'); ok('aceptó: mide y no pregunta', r.mide === 1 && !r.aviso);
[['https:', 'si'], ['capacitor:', 'si'], ['http:', null]].forEach(x => { r = abrir('localhost', x[0], x[1]); ok('dentro de la app (' + x[0] + '): ni mide ni pregunta', !r.mide && !r.aviso); });
const sueltos = fs.readdirSync(R).filter(f => f.endsWith('.html') && /googletagmanager/.test(fs.readFileSync(path.join(R, f), 'utf8')));
ok('ninguna página carga la medición por su cuenta', !sueltos.length);
process.exit(mal ? 1 : 0);
