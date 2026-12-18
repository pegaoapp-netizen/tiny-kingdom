#!/usr/bin/env python3
"""Brother Kingdom · prueba (v14.42): la ficha de un reino en el Mundo enseña sus datos de ahora, no los de cuando se abrió el mapa. Uso: python3 juego3d/pruebas/ficha-mapa.py"""
import asyncio, functools, http.server, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lee = lambda f: open(os.path.join(J, f), encoding='utf-8').read()
FALSO = re.search(r'FALSO = """(.*?)"""', lee('pruebas/cuentas-no-se-mezclan.py'), re.S).group(1) + """
;(function () { var viejo = { nombre: 'Rival', nivel: 62, poder: 1161321, kp: 6738692, alianza: 'BK', x: 410, y: 400, mapa: 800, actualizado: 1, escudo: 0, espia: { nivelJ: 62, castillo: 45, muralla: 45, tropas: {} } }, nuevo = { nombre: 'Rival', nivel: 34, poder: 26571646, kp: 47094979, alianza: 'LR', x: 410, y: 400, mapa: 800, actualizado: 2, escudo: 0, espia: { nivelJ: 34, castillo: 14, muralla: 14, tropas: {} } };
  var c = function (o) { o = JSON.parse(JSON.stringify(o)); o.uid = 'Rival1'; return o; }; window.__lecturas = 0; Cuentas.aldeas = function () { return Promise.resolve([c(viejo)]); }; Cuentas.casillas = function () { return Promise.resolve([]); };
  Cuentas.leerAldea = function () { window.__lecturas++; var n = c(nuevo); delete n.uid; return Promise.resolve(n); }; Cuentas.aldeasCerca = function () { return Promise.resolve([c(nuevo)]); }; Cuentas.publicarAldea = function () { return Promise.resolve(); };
  Cuentas.alianza = function (t) { return Promise.resolve({ tag: t, nombre: t === 'LR' ? 'LA_RESISTENCIA' : 'Brother_Kingdom' }); }; })();"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=J)); threading.Thread(target=s.serve_forever, daemon=True).start(); mal, err = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t); c or mal.append(t)
    src = lee('js/juego.js'); m = '  window.__juego = {'; assert src.count(m) == 1; src = src.replace(m, '  window.__mapa = { abrir: abrirMundo, ir: irACoordenadas, ficha: function () { abrirFichaCiudad(aldeasCache.filter(function (a) { return a.uid === "Rival1"; })[0], false); } };\n' + m)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for via in ('ficha', 'ir'):
            c = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await c.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:200]))
            js = lambda b: (lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=b))
            await pg.route('**/js/cuentas.js*', js(lee('js/cuentas.js') + FALSO)); await pg.route('**/js/juego.js*', js(src))
            await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await pg.wait_for_function('() => !!window.__mapa && !!window.__cambiar', timeout=90000); await pg.wait_for_timeout(2000)
            try: await pg.evaluate("() => window.__entrar('Yo')")
            except Exception: pass
            await pg.wait_for_timeout(7000); await pg.evaluate('() => __mapa.abrir()'); await pg.wait_for_timeout(5000)
            await pg.evaluate('() => __mapa.ficha()' if via == 'ficha' else '() => { __mapa.ir(410, 400); }'); await pg.wait_for_timeout(3000)
            t = await pg.evaluate("() => { var f = document.querySelector('#ficha-ciudad .fc-datos'); return f ? f.innerText : ''; }"); print('  ', via, t.replace('\n', ' | '))
            ok('Nv.34' in t and 'LA_RESISTENCIA' in t and '26.571.646' in t and '47.094.979' in t and 'Brother' not in t, ('Tocar el castillo' if via == 'ficha' else '«Ver su reino»') + ': salen los datos de ahora')
            if via == 'ficha':
                n = await pg.evaluate('() => __lecturas'); await pg.evaluate('() => __mapa.ficha()'); await pg.wait_for_timeout(1500); ok(await pg.evaluate('() => __lecturas') == n and await pg.locator('#ficha-ciudad').count() == 1, 'Abrirla otra vez enseguida no lee de más ni sale dos veces')
                await pg.screenshot(path='/tmp/ficha.png'); await pg.evaluate("() => document.getElementById('fc-x').click()"); ok(await pg.locator('#ficha-ciudad').count() == 0, 'Se cierra y no vuelve sola')
            await c.close()
        ok(not err, 'sin errores de JavaScript ' + ' | '.join(err[:3])); await nav.close()
    sys.exit(1 if mal else 0)
asyncio.run(main())
