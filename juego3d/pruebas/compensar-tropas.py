#!/usr/bin/env python3
"""Brother Kingdom · tropas en la Compensación del dueño (v14.37): elegir, mandar, recibir y cobrar. No se publica (carpeta pruebas/).
Usa heroes-v2-falso.js (el código del servidor con datos en memoria; antes: npm install en nube/functions).
Uso: python3 juego3d/pruebas/compensar-tropas.py /tmp/comp"""
import asyncio, functools, http.server, json, os, re, socketserver, subprocess, sys, threading, urllib.request
from playwright.async_api import async_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = sys.argv[1] if len(sys.argv) > 1 else '/tmp/marcha'; os.makedirs(SAL, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def falso(datos):
    r = urllib.request.Request('http://127.0.0.1:8799/heroesV2', data=datos, headers={'Content-Type': 'application/json'}); return urllib.request.urlopen(r, timeout=20).read().decode()
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=os.path.dirname(AQUI))); threading.Thread(target=s.serve_forever, daemon=True).start()
    nodo = subprocess.Popen(['node', os.path.join(AQUI, 'heroes-v2-falso.js'), '8799'], stdout=subprocess.PIPE); nodo.stdout.readline()
    fallos, vistos = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t)
        if not c: fallos.append(t)
    try:
        async with async_playwright() as p:
            nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='es-ES'); pg = await ctx.new_page(); pg.set_default_timeout(15000)
            pg.on('pageerror', lambda e: vistos.append(str(e)))
            async def ruta(r): await r.fulfill(status=200, content_type='application/json', body=await asyncio.to_thread(falso, (r.request.post_data or '{}').encode()))
            await pg.route('**/heroesV2', ruta)
            await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await pg.wait_for_function('() => !!window.__juego && !!window.TkHeroes2 && !!window.__tkH2', timeout=90000); await pg.wait_for_timeout(3000)
            await pg.get_by_text(re.compile('Empezar ahora|Start now|Jugar sin cuenta')).first.click(); await pg.wait_for_timeout(8000)
            await pg.add_style_tag(content='#tkt,#cofre-bienvenida,#nivel-nuevo,#recompensas,#cal-ventana,.tkt-carta{display:none!important}')
            await pg.evaluate("""() => { var a = firebase.auth(); Object.defineProperty(a, 'currentUser', { configurable: true, get: function () { return { uid: 'A', getIdToken: function () { return Promise.resolve('x'); } }; } });
              var e = __juego.estado(); e.reserva = e.reserva || {}; e.reserva.espadachin = 5000; e.vistoGuiaMarcha = true;
              Cuentas.usuario = function () { return { uid: 'A' }; }; Cuentas.disponible = function () { return true; }; Cuentas.nombrePublico = function () { return 'Prueba'; };
              Cuentas.atacar = function (d) { window.__doc = d; return Promise.resolve({ id: 'pruebaM2' }); }; Cuentas.resolverAtaque = function () { return Promise.resolve(); }; }""")
            await pg.evaluate("""() => { Cuentas.correo = function () { return 'maikelr@jugador.tinykingdom.app'; }; window.__env = []; Cuentas.enviarCompensacion = function (d) { __env.push(JSON.parse(JSON.stringify(d))); return Promise.resolve(); }; }""")
            await pg.evaluate("() => __juego.abrirCompensarPrueba()"); await pg.wait_for_timeout(600)
            js = lambda q: pg.evaluate(q)
            vis = lambda c: js("() => [].slice.call(document.querySelectorAll('#panel " + c + "')).filter(function (e) { return e.offsetParent; }).length")
            tab = lambda c: pg.locator('#panel [data-rgcat="%s"]' % c).click()
            async def poner(c, k, n): await pg.locator('#panel .%s[data-t="%s"]' % (c, k)).fill(str(n))
            total = await js("() => document.querySelectorAll('#panel .comp-t').length"); ok(total > 10 and await vis('.comp-t') == total, 'Compensación › Tropas: sale toda la tropa (%d)' % total)
            ok(await js("() => document.querySelector('#panel .comp-t').dataset.t") == 'tirador_elite', 'el Tirador Élite sale el primero')
            await pg.locator('#comp-titulo').fill('Premio del torneo'); await poner('comp-t', 'tirador_elite', 500); await poner('comp-t', 'guardian', 5000000000)
            await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(500); await pg.screenshot(path=SAL + '/comp_tropas.png')
            await tab('recursos'); ok(await vis('.comp-t') == 0 and await vis('#comp-oro') == 1, 'cada botón enseña solo lo suyo'); await pg.locator('#comp-oro').fill('777')
            await tab('objetos'); await js("() => { document.getElementById('comp-obj').value = 'acel_8h'; document.getElementById('comp-cant').value = 2; }"); await pg.locator('#panel [data-accion="comp-anadir"]').click(); await pg.wait_for_timeout(400)
            ok(await vis('.comp-it') == 1, 'el objeto añadido se ve en Objetos'); await pg.screenshot(path=SAL + '/comp_objetos.png')
            ok(await js("() => ['comp-titulo', 'comp-oro'].map(function (i) { return document.getElementById(i).value; }).join() + document.querySelector('#panel .comp-t[data-t=tirador_elite]').value") == 'Premio del torneo,777500', 'no se pierde lo escrito al cambiar o añadir')
            await js("() => document.querySelector('[data-accion=\"comp-enviar\"]').click()"); await pg.wait_for_timeout(400)
            ok(await js("() => __env.length") == 0 and await pg.locator('#cj-si').count() == 1, 'a todos: pregunta antes de mandar')
            await js("() => document.getElementById('cj-si').click()"); await pg.wait_for_timeout(800)
            d = (await js("() => __env"))[0]; print('  ', json.dumps(d['premio']))
            ok(d['para'] == 'todos' and d['premio'] == {'objetos': {'acel_8h': 2}, 'oro': 777, 'tropas': {'tirador_elite': 500, 'guardian': 1000000}}, 'sale el paquete con las tropas y con tope de 1 millón')
            # el jugador la recibe y la cobra
            await js("""() => { var d = __env[0]; d.id = 'comp_prueba1'; d.para = 'A'; Cuentas.misCompensaciones = function () { return Promise.resolve([d]); }; __juego.estado().reserva = {}; __juego.recibirCompPrueba(); }"""); await pg.wait_for_timeout(1200)
            r = await js("() => { var m = (__juego.estado().buzon || []).filter(function (x) { return x.comp; })[0]; return { m: !!m, a: m && __juego.reclamarPrueba(m), b: m && __juego.reclamarPrueba(m), res: __juego.estado().reserva }; }"); print('  ', json.dumps(r))
            ok(r['m'] and r['a'] and not r['b'] and r['res'].get('tirador_elite') == 500 and r['res'].get('guardian') == 1000000, 'el jugador cobra las tropas una sola vez')
            # Regalar a un jugador (dueño)
            await js("() => { window.__reg = []; Cuentas.enviarRegalo = function (d) { __reg.push(JSON.parse(JSON.stringify(d))); return Promise.resolve(); }; __juego.abrirRegalarPrueba({ uid: 'B', nombre: 'Beto' }); }"); await pg.wait_for_timeout(600)
            ok(await vis('.tkrg-t') == await js("() => document.querySelectorAll('#panel .tkrg-t').length"), 'Regalar › Tropas: sale toda la tropa'); await poner('rg-t', 'tirador_elite', 250)
            await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(400); await pg.screenshot(path=SAL + '/regalar.png')
            await tab('recursos'); await pg.locator('#panel .rg-r[data-r="madera"]').fill('900'); await tab('heroe'); await js("() => { var e = document.getElementById('rg-heroe'); e.value = e.options[1].value; e.dispatchEvent(new Event('change', { bubbles: true })); }"); await tab('equipo'); ok(await vis('[data-accion=rg-set-completo]') == 1, 'el juego completo está en Equipo')
            await pg.locator('#panel .rg-enviar').click(); await pg.wait_for_timeout(700); g = await js("() => __reg[0]"); print('  ', json.dumps({k: g[k] for k in ('tropas', 'recursos', 'nota')}))
            ok(g['tropas'] == {'tirador_elite': 250} and g['recursos'] == {'madera': 900} and '[HEROE:' in g['nota'], 'Regalar manda lo de todas las partes juntas')
            errores = [x for x in vistos if 'userData' not in x]
            ok(not errores, 'sin errores de JavaScript ' + ' | '.join(errores[:4])); await nav.close()
    finally: nodo.kill()
    sys.exit(1 if fallos else 0)
asyncio.run(main())
