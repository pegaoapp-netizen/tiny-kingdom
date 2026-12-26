#!/usr/bin/env python3
"""Brother Kingdom · prueba (v15.21): con 1000 reinos, el Mundo enseña a TODOS los vecinos, también al arrastrar, y se puede tocar uno. Uso: python3 juego3d/pruebas/mapa-zonas.py"""
import asyncio, functools, http.server, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lee = lambda f: open(os.path.join(J, f), encoding='utf-8').read()
FALSO = re.search(r'FALSO = """(.*?)"""', lee('pruebas/cuentas-no-se-mezclan.py'), re.S).group(1) + """
;(function () { /* 1000 reinos y 1500 terrenos en una nube de mentira */
  var A = {}, C = {}, s = 11, az = function (a, b) { s = s * 16807 % 2147483647; return a + Math.floor(s / 2147483647 * (b - a)); }, ID = { id: 1 }, T = Date.now(); window.__lect = 0; window.__nube = { A: A, C: C };
  for (var i = 0; i < 1000; i++) A['Rey' + i] = { nombre: 'Rey' + i, nivel: 5 + i % 40, poder: i * 100, kp: 0, alianza: null, x: az(270, 530), y: az(270, 530), mapa: 800, actualizado: T - 60000, escudo: 0, espia: { nivelJ: 5, castillo: 1 + i % 20, muralla: 3, tropas: {} } };
  for (i = 0; i < 1500; i++) C['m800_' + az(270, 530) + '_' + az(270, 530)] = { dueno: 'Rey' + i % 1000, nombre: 'Rey', alianza: '', mapa: 800 };
  function q(D, fs, l) { return { where: function (f, o, v) { return q(D, fs.concat([[f, o, v]]), l); }, limit: function (n) { return q(D, fs, n); }, doc: function (id) { return { get: function () { return Promise.resolve({ exists: !!D[id], id: id, data: function () { return D[id]; } }); }, set: function () { return Promise.resolve(); }, delete: function () { return Promise.resolve(); } }; }, get: function () { var k = Object.keys(D).filter(function (id) { return fs.every(function (f) { var x = f[0] === ID ? id : D[id][f[0]], v = f[2]; return f[1] === 'in' ? v.indexOf(x) >= 0 : f[1] === '==' ? x === v : f[1] === '>=' ? x >= v : f[1] === '<=' ? x <= v : x < v; }); }).slice(0, l || 1e9); window.__lect += Math.max(1, k.length); return Promise.resolve({ docs: k.map(function (id) { return { id: id, data: function () { return JSON.parse(JSON.stringify(D[id])); } }; }) }); } }; }
  var viejo = firebase.firestore, fsN = function () { var b = null; try { b = viejo && viejo.call(firebase); } catch (e) {} return { collection: function (c) { return c === 'aldeas' ? q(A, []) : c === 'casillas' ? q(C, []) : b.collection(c); }, runTransaction: function () { return Promise.reject(new Error('x')); } }; }; fsN.FieldPath = { documentId: function () { return ID; } }; window.__fsN = fsN;
  Cuentas.aldeas = function () { var l = Object.keys(A).slice(-150).map(function (k) { var o = JSON.parse(JSON.stringify(A[k])); o.uid = k; return o; }); return Promise.resolve(l); }; Cuentas.casillas = function () { window.__viejoMapa = 1; return Promise.resolve([]); }; Cuentas.publicarAldea = function () { return Promise.resolve(); }; Cuentas.leerAldea = function (u) { return Promise.resolve(A[u] || null); }; Cuentas.alianza = function () { return Promise.resolve(null); }; })();"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=J)); threading.Thread(target=s.serve_forever, daemon=True).start(); mal, err = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t); c or mal.append(t)
    src = lee('js/juego.js'); m = '  window.__juego = {'; assert src.count(m) == 1; src = src.replace(m, '  window.__mapa = { abrir: abrirMundo, ir: function (x, y) { var p = posCelda(x, y); M3.zoom = null; M3.obj.copy(p); }, tocar: elegirCelda, estado: function () { var c = M3.centroCosas; return { c: c, uids: aldeasCache.map(function (a) { return a.uid; }), terr: Object.keys(casillasNube), dib: M3.cosas.children.length }; } };\n' + m)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        FALTAN = """() => { var e = __mapa.estado(), v = {}, t = {}; e.uids.forEach(function (u) { v[u] = 1; }); e.terr.forEach(function (k) { t[k] = 1; }); var A = __nube.A, cerca = Object.keys(A).filter(function (u) { return Math.abs(A[u].x - e.c.x) <= 20 && Math.abs(A[u].y - e.c.y) <= 20; }), T = Object.keys(__nube.C).map(function (k) { return k.slice(5); }).filter(function (k) { var p = k.split('_'); return Math.abs(p[0] - e.c.x) <= 20 && Math.abs(p[1] - e.c.y) <= 20; });
          return { centro: e.c, vecinos: cerca.length, faltan: cerca.filter(function (u) { return !v[u]; }).length, terrenos: T.length, faltanT: T.filter(function (k) { return !t[k]; }).length, lecturas: __lect, dibujados: e.dib }; }"""
        c = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await c.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:200]))
        js = lambda b: (lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=b))
        await pg.route('**/js/cuentas.js*', js(lee('js/cuentas.js') + FALSO)); await pg.route('**/js/juego.js*', js(src))
        await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await pg.wait_for_function('() => !!window.__mapa && !!window.__cambiar', timeout=90000); await pg.wait_for_timeout(2000)
        try: await pg.evaluate("() => window.__entrar('Yo')")
        except Exception: pass
        await pg.wait_for_timeout(7000); await pg.evaluate("() => { firebase.firestore = __fsN; var v = TK_SRV.activo; TK_SRV.activo = function (k) { return k === 'mapa-zonas' ? true : v.call(TK_SRV, k); }; __mapa.abrir(); }"); await pg.wait_for_timeout(5000)
        for x, y in ((None, None), (400, 400), (415, 400), (480, 330)):
            if x: await pg.evaluate('p => __mapa.ir(p[0], p[1])', [x, y]); await pg.wait_for_timeout(3500)
            r = await pg.evaluate(FALTAN); print('  ', r); ok(r['faltan'] == 0 and r['faltanT'] == 0, 'Mirando X %s Y %s: %s vecinos y %s terrenos, no falta ninguno' % (r['centro']['x'], r['centro']['y'], r['vecinos'], r['terrenos']))
            if x == 400: await pg.screenshot(path='/tmp/mapa.png')
        u = await pg.evaluate("() => { var e = __mapa.estado(), A = __nube.A, u = Object.keys(A).filter(function (u) { return Math.abs(A[u].x - e.c.x) < 8 && Math.abs(A[u].y - e.c.y) < 8; })[0]; __mapa.tocar(A[u].x, A[u].y); return u; }"); await pg.wait_for_timeout(1500)
        t = await pg.evaluate("() => { var f = document.getElementById('ficha-ciudad'); return f ? f.innerText : ''; }"); print('  ', u, t.replace('\n', ' | ')[:160]); ok(u in t, 'Tocar a un vecino abre su ficha'); await pg.screenshot(path='/tmp/mapa-ficha.png')
        ok(not await pg.evaluate('() => window.__viejoMapa'), 'No baja los terrenos de todo el mapa'); await c.close()
        ok(not err, 'sin errores de JavaScript ' + ' | '.join(err[:3])); await nav.close()
    sys.exit(1 if mal else 0)
asyncio.run(main())
