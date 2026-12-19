#!/usr/bin/env python3
"""Brother Kingdom · v14.53: la partida con las armaduras juntas (eqPack) se abre entera en otro teléfono, y una versión vieja del juego no las pierde. Uso: python3 juego3d/pruebas/partida-grande-telefono.py [carpeta del juego viejo]"""
import asyncio, functools, http.server, os, re, socketserver, subprocess, sys, threading
from playwright.async_api import async_playwright
J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lee = lambda f, b=J: open(os.path.join(b, f), encoding='utf-8').read()
FALSO = re.search(r'FALSO = """(.*?)"""', lee('pruebas/cuentas-no-se-mezclan.py'), re.S).group(1)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
NUBE = subprocess.run(['node', '-e', "const G=require('" + J + "/js/tk-guardado.js');" + """const l=[];for(let i=0;i<13000;i++)l.push({i:'p'+i.toString(36),t:['arma','casco','botas'][i%3],r:'mitico',n:1,h:null,s:i%2?'sol':undefined});
const e={monedas:5000,gemas:3,castillo:16,muralla:15,xp:2743466,escala12:true,eqRegalo:true,regaloBienvenidaReclamado:true,oleada:2,mapa2:true,edificios:[],eqItems:l,mochila:{acel_1h:2},kpTotal:77,actualizado:Date.now()};console.log(JSON.stringify(G.empacar(e,1e6)))"""], capture_output=True, text=True, check=True).stdout
async def main():
    mal, err = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t); c or mal.append(t)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for nom, base in [('nuevo', J)] + ([('viejo', sys.argv[1])] if len(sys.argv) > 1 else []):
            s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=base)); threading.Thread(target=s.serve_forever, daemon=True).start()
            c = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await c.new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:200]))
            await pg.route('**/js/cuentas.js*', (lambda txt: lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=txt))(lee('js/cuentas.js', base) + FALSO))
            await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await pg.wait_for_function('() => !!window.__juego && !!window.__cambiar', timeout=90000); await pg.wait_for_timeout(1500)
            await pg.evaluate("(x) => { sessionStorage.setItem('t_nube', JSON.stringify({ Felix: JSON.parse(x) })); window.__entrar('Felix'); }", NUBE); await pg.wait_for_timeout(9000)
            r = await pg.evaluate("() => { var e = __juego.estado(); return { c: e.castillo, n: e.eqItems.length, pack: e.eqPack ? e.eqPack.n : 0, kp: e.kpTotal }; }"); print('  ', nom, r)
            if nom == 'nuevo':
                ok(r['c'] == 16 and r['n'] == 13000 and not r['pack'] and r['kp'] == 77, 'Otro teléfono: entra y tiene las 13.000 armaduras'); await pg.screenshot(path='/tmp/pg.png')
            else: ok(r['c'] == 16 and r['pack'] + r['n'] == 13000, 'Versión vieja: no las enseña todas, pero las conserva y no se pierden')
            await c.close(); s.shutdown()
        ok(not err, 'sin errores de JavaScript ' + ' | '.join(err[:3])); await nav.close()
    sys.exit(1 if mal else 0)
asyncio.run(main())
