#!/usr/bin/env python3
"""Brother Kingdom · prueba en el juego de las reglas iguales de batalla (v14.36): heridos del atacante e informe. No se publica (carpeta pruebas/).
Usa heroes-v2-falso.js (el código del servidor con datos en memoria; antes: npm install en nube/functions).
Uso: python3 juego3d/pruebas/reglas-iguales-visual.py /tmp/reglas"""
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
            falso(json.dumps({'data': {'accion': 'asignar', 'villa': 0, 'heroes': ['sol', 'brisa', 'trueno']}}).encode()); await pg.evaluate('() => TkHeroes2.cargar()')
            res = json.loads(subprocess.check_output(['node', os.path.join(AQUI, 'reglas-iguales.js'), '--ejemplo']))
            await pg.evaluate("""() => { var e = __juego.estado(), l = __juego.slots.filter(function (x) { return !x.edificio; }); l[0].edificio = { tipo: 'enfermeria', nivel: 10 }; e.formacion = null; e.heridos = {}; e.reserva = { espadachin: 5000 }; __juego.abrirMarchaJugadorPrueba(); }"""); await pg.wait_for_timeout(1000)
            await pg.locator('#marcha .mc2-sec [data-mc="tropas2"]').click()
            await pg.evaluate("""() => { var i = document.querySelector('#marcha input.mc-num[data-k="espadachin"]'); i.value = 1000; i.dispatchEvent(new Event('input', { bubbles: true })); }""")
            await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.locator('#marcha [data-mc="marchar"]').click(); await pg.wait_for_timeout(2500)
            await pg.evaluate("(r) => { Cuentas.cobrarAtaque = function () { return Promise.resolve(); }; Object.assign(window.__doc, r, { llega: Date.now() - 1000, resuelto: true }); }", res); await pg.wait_for_timeout(6000)
            r = await pg.evaluate("() => { var e = __juego.estado(); return { her: e.heridos.espadachin || 0, res: e.reserva.espadachin, html: ((e.correo || e.correos || []).filter(function (c) { return /Jugador de prueba/.test(JSON.stringify(c)); })[0] || null) }; }")
            perd = res['perdA']['espadachin']; print('  perdidos', perd, 'heridos', r['her'], 'quedan', r['res'], 'fhA', res['informe']['fhA'])
            ok(perd > 100 and abs(r['her'] - round(perd * res['informe']['fhA'])) <= 1, 'el atacante manda a la Enfermería la parte que dijo el juez')
            ok(abs(r['her'] - res['informe']['atacante']['heridos']) <= 1, 'el informe del servidor dice los mismos heridos')
            await pg.evaluate("(x) => { var d = document.createElement('div'); d.id = 'inf'; d.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:99999;background:#2a1c10;padding:8px'; d.innerHTML = TkInforme.completo(Object.assign({ yo: 'A', tuyo: 'A', fecha: Date.now(), atacante: { nombre: 'Ana (Tú)', tropas: { espadachin: { ini: 1000, perdidos: x.perdA.espadachin, heridos: x.informe.atacante.heridos } }, lucharon: 1000, muertos: x.informe.atacante.muertos, heridos: x.informe.atacante.heridos, sobreviven: x.informe.atacante.sobrevivieron }, defensor: { nombre: 'Beto', tropas: { espadachin: { ini: 1000, perdidos: x.perdD.espadachin } } }, mhA: x.bonA, mhD: x.bonD }, x)); document.body.appendChild(d); }", res)
            t = await pg.evaluate("() => document.getElementById('inf').textContent"); ok('a la vez' in t and 'Atacando o defendiendo' in t and 'Dispara primero el defensor' not in t, 'el informe explica las reglas iguales')
            for k, et in enumerate(('Detalles', 'Battle Log')):
                b = pg.locator('#inf').get_by_text(et, exact=False).first
                if await b.count(): await b.click(); await pg.wait_for_timeout(400)
                await pg.screenshot(path=SAL + '/informe_%d.png' % k)
            errores = [x for x in vistos if 'userData' not in x]  # el Salón de la prueba no tiene modelo 3D
            ok(not errores, 'sin errores de JavaScript ' + ' | '.join(errores[:4])); await nav.close()
    finally: nodo.kill()
    sys.exit(1 if fallos else 0)
asyncio.run(main())
