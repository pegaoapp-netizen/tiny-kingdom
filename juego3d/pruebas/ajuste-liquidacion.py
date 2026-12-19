#!/usr/bin/env python3
"""Brother Kingdom · prueba (v14.52): el ajuste de Liquidación del servidor se resta UNA vez del perfil (también al volver a abrir) y no toca al que no lo tiene. Uso: python3 juego3d/pruebas/ajuste-liquidacion.py"""
import asyncio, functools, http.server, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lee = lambda f: open(os.path.join(J, f), encoding='utf-8').read()
FALSO = re.search(r'FALSO = """(.*?)"""', lee('pruebas/cuentas-no-se-mezclan.py'), re.S).group(1) + """
;(function () { window.__pub = []; Cuentas.publicarAldea = function (d) { window.__pub.push(d.kp); return Promise.resolve(); };
  var a = Object.assign({}, window.firebase || {}); a.firestore = function () { var q = { get: function () { return Promise.resolve({ empty: true, docs: [], forEach: function () {} }); }, onSnapshot: function () { return function () {}; }, set: function () { return Promise.resolve(); }, add: function () { return Promise.resolve({ id: 'x' }); }, update: function () { return Promise.resolve(); }, delete: function () { return Promise.resolve(); } };
    ['where', 'orderBy', 'limit'].forEach(function (k) { q[k] = function () { return q; }; });
    return { collection: function (c) { return Object.assign({}, q, { doc: function (id) { return Object.assign({}, q, { collection: function () { return q; }, get: function () { var si = c === 'liquidacion' && id === 'aj_Felix'; return Promise.resolve({ exists: si, id: id, data: function () { return si ? { id: 'liq_1', resta: 71594394, sem: 1 } : {}; } }); } }); } }); } }; };
  window.firebase = a; })();"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=J)); threading.Thread(target=s.serve_forever, daemon=True).start(); mal, err = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t); c or mal.append(t)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for quien, antes, queda in (('Felix', 98853857, 27259463), ('Otro', 98853857, 98853857), ('Felix', 7790723, 7790723)):
            c = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await c.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:200]))
            await pg.route('**/js/cuentas.js*', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=lee('js/cuentas.js') + FALSO))
            url = 'http://127.0.0.1:%d/index.html' % s.server_address[1]
            async def abre():
                await pg.wait_for_function('() => !!window.__juego && !!window.__cambiar', timeout=90000); await pg.wait_for_timeout(1500)
            await pg.goto(url); await abre(); await pg.evaluate("(q) => window.__entrar(q)", quien); await pg.wait_for_timeout(5000)
            await pg.evaluate("(k) => { var e = __juego.estado(); e.kpTotal = k; delete e.ajusteLiqId; return __juego.ajusteLiqPrueba(); }", antes); await pg.wait_for_timeout(1500)
            r = await pg.evaluate("() => ({ k: __juego.estado().kpTotal, p: __pub.slice(-1)[0] })"); ok(r['k'] == queda and (quien == 'Otro' or r['p'] == queda), '%s %d → %s (mapa %s)' % (quien, antes, r['k'], r['p']))
            if quien == 'Felix' and antes > 8e7:
                await pg.evaluate("() => __juego.ajusteLiqPrueba()"); await pg.wait_for_timeout(1000); await pg.reload(); await abre(); await pg.wait_for_timeout(4000); await pg.evaluate("() => __juego.ajusteLiqPrueba()"); await pg.wait_for_timeout(1500)
                k = await pg.evaluate("() => __juego.estado().kpTotal"); ok(k == queda, 'Al volver a abrir no se resta otra vez: %s' % k); await pg.screenshot(path='/tmp/aj.png')
            await c.close()
        ok(not err, 'sin errores de JavaScript ' + ' | '.join(err[:3])); await nav.close()
    sys.exit(1 if mal else 0)
asyncio.run(main())
