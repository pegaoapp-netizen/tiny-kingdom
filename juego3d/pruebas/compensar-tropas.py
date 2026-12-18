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
            await tab('objetos'); r = await js("() => { var f = [].slice.call(document.querySelectorAll('#panel .comp-o')).map(function (i) { return i.closest('.tkrg-t'); }); return { n: f.length, tot: Object.keys(OBJETOS).length, img: f.filter(function (x) { return x.querySelector('.tkrg-f img'); }).length, sin: f.filter(function (x) { return !x.querySelector('.tkrg-f').innerHTML; }).length }; }"); print('  ', r)
            rotas = await js("() => Promise.all([].slice.call(document.querySelectorAll('#panel .comp-o')).map(function (i) { var m = i.closest('.tkrg-t').querySelector('img'); return m ? fetch(m.getAttribute('src'), { method: 'HEAD' }).then(function (x) { return x.ok ? '' : m.getAttribute('src'); }) : ''; })).then(function (l) { return l.filter(Boolean); })"); ok(not rotas, 'ningún dibujo roto ' + str(rotas))
            r0 = r['n']; ok(r['n'] == r['tot'] and r['sin'] == 0, 'Objetos: salen todos con su dibujo'); await pg.wait_for_timeout(1500)
            await pg.locator('#panel .tkrg-bus').fill('acelerador 8'); ok(await vis('.comp-o') == 1, 'el buscador encuentra el objeto'); print('  ', await js("() => [].slice.call(document.querySelectorAll('#panel .comp-o')).filter(function (e) { return e.offsetParent; }).map(function (e) { return e.dataset.t; }).join()"), await js("() => document.querySelector('#panel .tkrg-bus').value")); await poner('comp-o', 'acel_8h', 2)
            await pg.locator('#panel .tkrg-chip[data-g="cofre"]').click(); ok(await vis('.comp-o') > 3 and await vis('.comp-o[data-t=acel_8h]') == 0, 'cada categoría enseña lo suyo'); await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(1200); await pg.screenshot(path=SAL + '/comp_objetos.png')
            await pg.locator('#panel .tkrg-chip[data-g="*"]').click(); ok(await vis('.comp-o') == 1, '«Elegidos» enseña solo lo elegido')
            await js("() => document.querySelector('[data-accion=comp-para][data-p=todos]').click()"); await pg.wait_for_timeout(400)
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
            # v14.46: Quitar se ve como Dar y resta de verdad
            await js("() => { __juego.abrirCompensarPrueba(); document.querySelector('[data-accion=comp-modo][data-m=quitar]').click(); }"); await pg.wait_for_timeout(600)
            ok(await js("() => [].slice.call(document.querySelectorAll('#panel [data-rgcat]')).map(function (b) { return b.dataset.rgcat; }).join()") == 'tropas,objetos,recursos', 'Quitar: botones Tropas, Objetos y Gemas y recursos')
            ok(await vis('.comp-t') == total and await js("() => document.querySelectorAll('#panel .comp-o').length") == r0, 'Quitar: salen las mismas tropas y objetos que en Dar')
            await poner('comp-t', 'tirador_elite', 300); await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(900); await pg.screenshot(path=SAL + '/quitar_tropas.png')
            await tab('objetos'); await pg.locator('#panel .tkrg-chip[data-g="acelerar"]').click(); await poner('comp-o', 'acel_8h', 1); ok(await vis('.tkrg-mas') == 0, 'Quitar: sin «+1 de todos»'); await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(900); await pg.screenshot(path=SAL + '/quitar_objetos.png')
            await tab('recursos'); await pg.locator('#comp-oro').fill('100'); await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(400); await pg.screenshot(path=SAL + '/quitar_recursos.png')
            await js("() => { var b = document.createElement('button'); b.setAttribute('data-accion', 'comp-elegir'); b.setAttribute('data-uid', 'A'); b.setAttribute('data-n', 'Rival'); document.querySelector('#comp-res').appendChild(b); b.click(); }"); await pg.wait_for_timeout(500)
            ok(await js("() => ['.comp-t[data-t=tirador_elite]', '.comp-o[data-t=acel_8h]', '#comp-oro'].map(function (q) { return document.querySelector('#panel ' + q).value; }).join()") == '300,1,100', 'Quitar: al elegir jugador no se pierde lo escrito')
            await js("""() => { window.__ret = []; var f0 = firebase.firestore(), c0 = f0.collection.bind(f0), dar = function () { return { forEach: function (fn) { __ret.forEach(function (d, i) { fn({ id: 'ret' + i, data: function () { return d; }, ref: { delete: function () { return Promise.resolve(); } } }); }); } }; };
              var falsa = { add: function (d) { __ret.push(JSON.parse(JSON.stringify(d))); return Promise.resolve({ id: 'x' }); }, where: function () { return { limit: function () { return { get: function () { return Promise.resolve(dar()); } }; } }; } }; f0.collection = function (n) { return n === 'retiros' ? falsa : c0(n); }; window.__f0 = f0; firebase.firestore = function () { return f0; }; document.querySelector('[data-accion="comp-retirar"]').click(); }"""); await pg.wait_for_timeout(400)
            ok(await js("() => __ret.length") == 0 and '300' in await js("() => document.getElementById('cj-si').closest('div').parentNode.innerText"), 'Quitar: pregunta antes y dice qué se quita'); await js("() => document.getElementById('cj-si').click()"); await pg.wait_for_timeout(600)
            q = (await js("() => __ret"))[0]; print('  ', json.dumps(q['quitar'])); ok(q['para'] == 'A' and q['quitar'] == {'objetos': {'acel_8h': 1}, 'tropas': {'tirador_elite': 300}, 'oro': 100}, 'Quitar: sale el paquete correcto')
            await js("() => { var e = __juego.estado(); e.reserva.tirador_elite = 500; e.mochila = { acel_8h: 5 }; e.monedas = 1000000; window.__a = __juego.cuentaTipoPrueba('tirador_elite'); __juego.recibirRetirosPrueba(); }"); await pg.wait_for_timeout(700)
            x = await js("() => { var e = __juego.estado(); return { t: __a - __juego.cuentaTipoPrueba('tirador_elite'), o: e.mochila.acel_8h, m: (e.buzon || []).filter(function (z) { return /Se quitó/.test(JSON.stringify(z)); }).length }; }"); print('  ', x); ok(x['t'] == 300 and x['o'] == 4 and x['m'] == 1, 'Quitar: al jugador se le resta lo justo y le llega el correo')
            await js("() => __juego.recibirRetirosPrueba()"); await pg.wait_for_timeout(500); ok(await js("() => __a - __juego.cuentaTipoPrueba('tirador_elite')") == 300, 'Quitar: no se resta dos veces')
            await js("() => { __ret = [{ para: 'A', quitar: { tropas: { tirador_elite: 999999 } } }]; __juego.estado().retirosHechos = {}; __juego.recibirRetirosPrueba(); }"); await pg.wait_for_timeout(500); ok(await js("() => __juego.cuentaTipoPrueba('tirador_elite')") == 0, 'Quitar: nunca baja de 0')
            await js("() => { __juego.estado().reserva = {}; }")
            # Regalar a un jugador (dueño)
            await js("() => { window.__reg = []; firebase.firestore().batch = function () { var l = []; return { set: function (q, d) { l.push(JSON.parse(JSON.stringify(d))); }, commit: function () { l.forEach(function (d) { __reg.push(d); }); return Promise.resolve(); } }; }; __juego.abrirRegalarPrueba({ uid: 'B', nombre: 'Beto' }); }"); await pg.wait_for_timeout(600)
            ok(await vis('.rg-t') >= await js("() => document.querySelectorAll('#panel .tkrg-t .rg-t').length"), 'Regalar › Tropas: sale toda la tropa'); await poner('rg-t', 'tirador_elite', 250)
            await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(400); await pg.screenshot(path=SAL + '/regalar.png')
            await tab('recursos'); await pg.locator('#panel .rg-r[data-r="madera"]').fill('900'); await tab('heroe'); await js("() => { var e = document.getElementById('rg-heroe'); e.value = e.options[1].value; e.dispatchEvent(new Event('change', { bubbles: true })); }"); await tab('equipo'); ok(await vis('[data-accion=rg-set-completo]') == 1, 'el juego completo está en Equipo')
            await tab('objetos'); await pg.locator('#panel .tkrg-chip[data-g="obras"]').click(); nob = await vis('.rg-o'); await pg.locator('#panel .tkrg-g[data-g="obras"] .tkrg-mas').click(); await pg.locator('#panel .tkrg-barra').evaluate("e => e.scrollIntoView({ block: 'start' })"); await pg.wait_for_timeout(1200); await pg.screenshot(path=SAL + '/reg_objetos.png')
            await pg.locator('#rg-nota').fill('¡Gracias por ayudar!')
            await pg.locator('#panel .rg-enviar').click(); await pg.wait_for_timeout(700); g = await js("() => __reg[0]"); print('  ', json.dumps({k: g[k] for k in ('tropas', 'recursos', 'nota')}))
            ok(g['tropas'] == {'tirador_elite': 250} and g['recursos'] == {'madera': 900} and '[HEROE:' in g['nota'], 'Regalar manda lo de todas las partes juntas')
            todo = await js("() => __reg"); print('  ', [x['nota'] for x in todo])
            ok(all(len(x['nota']) <= 120 for x in todo) and sum(x['nota'].count('[OBJ:') for x in todo) == nob and all(not x['tropas'] for x in todo[1:]), 'muchos objetos: se reparten en regalos seguidos sin repetir tropas')
            await js("() => { var e = __juego.estado(); e.mochila = {}; e.reserva = {}; window.__t0 = __juego.cuentaTipoPrueba('tirador_elite'); var l = __reg.map(function (g, i) { g.id = 'r' + i; return g; }); Cuentas.borrarRegalo = function () { return Promise.resolve(); }; Cuentas.regalosRecibidos = function () { var x = l; l = []; return Promise.resolve(x); }; __juego.recibirRegalosPrueba(); }"); await pg.wait_for_timeout(1500)
            r = await js("() => ({ m: __juego.estado().mochila, r: { tirador_elite: __juego.cuentaTipoPrueba('tirador_elite') - window.__t0 }, n: __juego.estado().buzon.filter(function (x) { return /Regalo de/.test(x.titulo || x.t || JSON.stringify(x)); }).length })"); print('  ', json.dumps(r)); ok(len(r['m']) == nob and all(v == 1 for v in r['m'].values()) and r['r'].get('tirador_elite') == 250, 'el jugador recibe todos los objetos y las tropas una vez')
            errores = [x for x in vistos if 'userData' not in x]
            ok(not errores, 'sin errores de JavaScript ' + ' | '.join(errores[:4])); await nav.close()
    finally: nodo.kill()
    sys.exit(1 if fallos else 0)
asyncio.run(main())
