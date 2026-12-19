#!/usr/bin/env python3
"""Brother Kingdom · prueba de la Marcha con caballero, 2 comandantes y 3 héroes (v14.35). No se publica (carpeta pruebas/).
Usa heroes-v2-falso.js (el código del servidor con datos en memoria; antes: npm install en nube/functions).
Uso: python3 juego3d/pruebas/marcha-tres-heroes.py /tmp/marcha"""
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
            # formación guardada con dos caballeros comandantes: se respeta
            await pg.evaluate("""() => { var e = __juego.estado(); e.caballeros = ['cb_x1', 'cb_x2', 'cb_x3'].map(function (id, i) { return Object.assign({}, (e.caballeros || [])[0] || {}, { id: id, nombre: ['Aldric', 'Berno', 'Ciro'][i], n: ['Aldric', 'Berno', 'Ciro'][i], nivel: 20 + i, villa: 0 }); });
              var q = __juego.slots.filter(function (x) { return !x.edificio; })[0]; q.edificio = { tipo: 'salon', nivel: 5 };
              e.formacion = { guardada: true, heroe: 'cb_x1', extra: ['cb_x2', 'cb_x3'], tropas: {} }; __juego.abrirMarchaJugadorPrueba(); }"""); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=SAL + '/1_vacia.png')
            ok(await pg.locator('#marcha [data-mc="comandante"]').count() == 2, 'siguen los 2 caballeros comandantes')
            ok(await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"]').count() == 3, 'salen 3 huecos de héroe')
            await pg.locator('#marcha [data-mc="cambiar"]').click(); await pg.wait_for_timeout(300); n = await pg.locator('#marcha [data-mc="heroe"]:not([data-id=""])').count(); print('  caballeros para elegir:', n)
            if n: await pg.locator('#marcha [data-mc="heroe"][data-id="cb_x1"]').click()
            else: await pg.locator('#marcha [data-mc="volver"]').click()
            await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"]').first.click()
            for k in ('sol', 'brisa', 'trueno'): await pg.locator('#marcha [data-mc="h2"][data-id="%s"]' % k).click(); await pg.wait_for_timeout(250)
            await pg.evaluate("""() => { var i = document.querySelector('#marcha input.mc-num[data-k="espadachin"]'); i.value = 100; i.dispatchEvent(new Event('input', { bubbles: true })); }""")
            await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=SAL + '/2_llena.png')
            ok(await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"] b').count() == 3, 'los 3 héroes salen en sus huecos')
            await pg.locator('#marcha [data-mc="guardar"]').click()
            await pg.locator('#marcha [data-mc="marchar"]').click(); await pg.wait_for_timeout(3000)
            r = await pg.evaluate("""() => { var e = __juego.estado(), m = (e.marchaTropas || {}).pruebaM2 || {}; return { doc: !!window.__doc, cab: m.heroe, extra: m.extra, h2: m.h2, form: e.formacion, srv: TkHeroes2._vista().marchas.map(function (x) { return x.id + ':' + x.h.join(); }) }; }"""); print('  ', json.dumps(r, ensure_ascii=False))
            mq = await pg.evaluate('() => window.__doc.marcha'); ok(mq == {'v': 0, 'l': 'cb_x1', 'x': ['cb_x2', 'cb_x3'], 'h': ['sol', 'brisa', 'trueno']}, 'v14.68: el ataque lleva dentro sus caballeros y héroes')
            ok(r['doc'] and len(r['h2'] or []) == 3 and r['extra'] == ['cb_x2', 'cb_x3'], 'la marcha sale con los 3 héroes y los 2 comandantes'); ok(n and r['cab'], 'la marcha lleva su caballero')
            ok(r['srv'] == ['pruebaM2:sol,brisa,trueno'], 'el servidor aparta a los 3 héroes')
            # v14.56: Fortaleza vacía y un héroe puesto de escuadrón: se unen desde la propia marcha (el servidor los asigna)
            await asyncio.sleep(.2); urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8799/reloj', data=b'{"mas": 7200000}'), timeout=20).read()
            falso(json.dumps({'data': {'accion': 'asignar', 'villa': 0, 'heroes': []}}).encode()); await pg.evaluate('() => TkHeroes2.cargar()'); await pg.wait_for_timeout(500); await pg.evaluate('() => TkHeroes2.cargar()')
            await pg.evaluate("""() => { var e = __juego.estado(); e.marchaTropas = {}; /* la marcha anterior ya volvió */ e.heroes = { sol: { nivel: 40, mar: 3 }, luna: { nivel: 40, mar: 2 } }; e.formacion = { guardada: true, heroe: 'cb_x1', extra: [], tropas: {}, heroeH: 'luna' }; e.ultimaMarcha = null; __juego.abrirMarchaJugadorPrueba(); }"""); await pg.wait_for_timeout(900)
            ok(await pg.evaluate("() => Object.keys(TkHeroes2._vista().ciu).length") == 0, 'Fortaleza vacía')
            await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"]').first.click(); await pg.wait_for_timeout(400)
            ok(await pg.locator('#mc-heroeH').count() == 0 and 'escuadr' not in (await pg.locator('#marcha').inner_text()).lower(), 'v14.60: ya no sale «Héroe con su escuadrón»'); await pg.screenshot(path=SAL + '/3_sin_fortaleza.png')
            for k in ('sol', 'luna', 'titan'): await pg.locator('#marcha [data-mc="h2"][data-id="%s"]' % k).click()  # seguidos, sin esperar
            await pg.wait_for_timeout(1500); await pg.screenshot(path=SAL + '/4_unidos.png'); ok('Tropas de tus héroes' in await pg.locator('#marcha').inner_text(), 'se ve cuántas tropas llevan')
            ok(await pg.evaluate("() => (TkHeroes2._vista().ciu['0'] || []).join()") == 'sol,luna,titan', 'el servidor los asigna a la Fortaleza')
            ok(await pg.locator('#marcha [data-mc="h2"].naranja').count() == 3, 'los tres quedan unidos')
            await pg.locator('#marcha [data-mc="h2"][data-id="titan"]').click(); await pg.wait_for_timeout(200); ok(await pg.locator('#marcha [data-mc="h2"].naranja').count() == 2, 'Abandonar lo saca'); await pg.locator('#marcha [data-mc="h2"][data-id="titan"]').click()
            await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=SAL + '/5_huecos.png')
            ok(await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"] b').count() == 3, 'los 3 huecos quedan llenos')
            await pg.evaluate("""() => { var b = document.querySelector('#marcha [data-mc="tropas2"]'); Cuentas.atacar = function (d) { window.__doc3 = JSON.parse(JSON.stringify(d)); return Promise.resolve({ id: 'pruebaM3' }); }; b.click(); var i = document.querySelector('#marcha input.mc-num[data-k="espadachin"]'); i.value = 50; i.dispatchEvent(new Event('input', { bubbles: true })); }""")
            await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.locator('#marcha [data-mc="marchar"]').click(); await pg.wait_for_timeout(3000)
            # v14.61: cada héroe unido lleva sus tropas (aquí Marcha 3 y 2: 4.500 y 2.000); Titán no es suyo y no lleva
            r = await pg.evaluate("() => { var m = __juego.estado().marchaTropas.pruebaM3 || {}; return { doc: __doc3.tropasA, mias: m.tropas, esc: m.esc, h2: m.h2, heroeA: __doc3.heroeA || null }; }"); print('  ', json.dumps(r))
            esc = r['esc'] or {}; ok(sum(esc.values()) == 6500, 'los héroes unidos llevan sus tropas: 4.500 + 2.000'); ok(all(r['doc'].get(k, 0) == r['mias'].get(k, 0) + esc.get(k, 0) for k in set(r['doc']) | set(esc)), 'pelean con las tuyas, sin salir de tu ejército')
            ok('pruebaM3:sol,luna,titan' in await pg.evaluate("() => TkHeroes2._vista().marchas.map(function (x) { return x.id + ':' + x.h.join(); })"), 'la marcha sale con los tres')
            # v14.57: el caballero Comandante se queda defendiendo; al desasignarlo ya puede salir
            await pg.evaluate("""() => { var e = __juego.estado(); e.marchaTropas = {}; e.cargosCab = { comandante: 'cb_x1' }; e.formacion = { guardada: true, heroe: 'cb_x1', extra: ['cb_x2', 'cb_x1'], tropas: {} }; __juego.abrirMarchaJugadorPrueba(); }"""); await pg.wait_for_timeout(700)
            ids = "() => [].slice.call(document.querySelectorAll('#marcha [data-mc=heroe]')).map(function (b) { return b.dataset.id; })"
            ok('Sin caballero' in await pg.locator('#marcha .mc1-hbtn').inner_text(), 'la formación guardada no saca al defensor')
            await pg.locator('#marcha [data-mc="cambiar"]').click(); await pg.wait_for_timeout(700); l = await pg.evaluate(ids); ok('cb_x1' not in l and 'cb_x3' in l, 'el defensor no sale en la lista: ' + ','.join(l)); ok(await pg.locator('#marcha .nota-cabdef').count() == 1, 'dice quién se queda defendiendo'); await pg.screenshot(path=SAL + '/6_defensor.png')
            await pg.locator('#marcha [data-mc="volver"]').click(); await pg.locator('#marcha [data-mc="comandante"]').last.click(); ok('cb_x1' not in await pg.evaluate(ids), 'tampoco como comandante de la marcha')
            await pg.evaluate("() => { document.getElementById('marcha').remove(); __juego.abrirCargosPrueba(); }"); await pg.wait_for_timeout(900); await pg.locator('#panel [data-accion="cg-quitar"]').scroll_into_view_if_needed(); await pg.screenshot(path=SAL + '/7_cargos.png')
            await pg.locator('#panel [data-accion="cg-quitar"]').click(); await pg.wait_for_timeout(500); ok(await pg.evaluate("() => !(__juego.estado().cargosCab || {}).comandante"), 'Desasignar lo quita del puesto')
            await pg.evaluate("() => __juego.abrirMarchaJugadorPrueba()"); await pg.wait_for_timeout(500); ok('Sin caballero' not in await pg.locator('#marcha .mc1-hbtn').inner_text(), 'ya puede salir a marchar')
            # v14.58: igual con los cuatro cargos
            for cg in ('obras', 'sabio', 'tesorero', 'comandante'):
                await pg.evaluate("(cg) => { var e = __juego.estado(); e.cargosCab = {}; e.cargosCab[cg] = 'cb_x2'; e.formacion = { guardada: true, heroe: 'cb_x2', extra: ['cb_x2'], tropas: {} }; __juego.abrirMarchaJugadorPrueba(); }", cg); await pg.locator('#marcha [data-mc="cambiar"]').click(); l = await pg.evaluate(ids)
                ok('cb_x2' not in l and 'cb_x1' in l and await pg.locator('#marcha .nota-cabdef').count() == 1, 'con cargo no marcha: ' + cg)
            await pg.evaluate("() => { __juego.estado().cargosCab = { obras: 'cb_x1', comandante: 'cb_x2' }; __juego.abrirMarchaJugadorPrueba(); }"); await pg.locator('#marcha [data-mc="cambiar"]').click(); await pg.wait_for_timeout(700); await pg.screenshot(path=SAL + '/8_cargos.png')
            # v14.58: quien está de marcha, peleando, acampado o volviendo no sale en otra hasta llegar a la ciudad
            async def abre(js):
                await pg.evaluate("() => { var e = __juego.estado(); e.cargosCab = {}; e.marchaTropas = {}; e.regresos = []; e.casillas = {}; e.formacion = { guardada: true, heroe: 'cb_x1', extra: ['cb_x2'], tropas: {} }; (" + js + ")(e); __juego.abrirMarchaJugadorPrueba(); }")
                tit = await pg.locator('#marcha .mc1-hbtn').inner_text(); await pg.locator('#marcha [data-mc="cambiar"]').click(); return tit, await pg.evaluate(ids)
            t, l = await abre("e => { e.regresos = [{ id: 'r1', de: {x:5,y:5}, a: {x:1,y:1}, sale: Date.now(), llega: Date.now() + 200000, botin: null, nombre: 'B', lleva: { heroe: 'cb_x1', extra: ['cb_x2'], heroeH: null, h2: ['sol'] } }]; }")
            ok('cb_x1' not in l and 'cb_x2' not in l and 'cb_x3' in l and 'Sin caballero' in t, 'volviendo: ni el caballero ni su comandante salen'); ok('vuelve en' in await pg.locator('#marcha .nota-cabfuera').inner_text(), 'dice cuánto falta'); await pg.screenshot(path=SAL + '/9_vuelven.png')
            ok(await pg.evaluate("() => TkHeroes2.validos({ h2: ['sol', 'luna', 'titan'] }).indexOf('sol') < 0"), 'el héroe que vuelve tampoco sale')
            t, l = await abre("e => { e.casillas = { x_1_1: { tipo: 'bosque', nivel: 1, g: { tropas: {}, heroe: 'cb_x1', extra: ['cb_x2'], a: {x:1,y:1}, seg: 30 } } }; }"); ok('cb_x1' not in l and 'cb_x2' not in l, 'acampados: no salen')
            t, l = await abre("e => { e.regresos = [{ id: 'r1', de: {x:5,y:5}, a: {x:1,y:1}, sale: 1, llega: Date.now() - 1000, botin: null, nombre: 'B', lleva: { heroe: 'cb_x1', extra: ['cb_x2'] } }]; }"); ok('cb_x1' in l and 'cb_x2' in l and 'Sin caballero' not in t, 'ya en la ciudad: pueden salir otra vez')
            # v14.59: de refuerzo con un aliado; libre cuando el refuerzo ya no está
            await pg.evaluate("() => { Cuentas.refuerzosRecibidos = function () { return Promise.resolve([]); }; Cuentas.refuerzosEnviados = function () { return Promise.resolve([{ id: 'ref1', de: 'A', para: 'B', tropas: { arquero: 5 }, devuelto: false }]); }; }")
            t, l = await abre("e => { e.cabRef = { ref1: { c: 'cb_x1', t: 1 } }; }"); ok('cb_x1' not in l and 'cb_x2' in l and 'Sin caballero' in t, 'de refuerzo: no sale')
            await pg.evaluate("() => { __juego.revisarRefPrueba(); }"); await pg.wait_for_timeout(400); ok(await pg.evaluate("() => !!__juego.estado().cabRef.ref1"), 'sigue fuera mientras el refuerzo existe')
            await pg.evaluate("() => { Cuentas.borrarRefuerzo = function () { return Promise.resolve(); }; Cuentas.refuerzosEnviados = function () { return Promise.resolve([{ id: 'ref1', de: 'A', para: 'B', paraNombre: 'B', tropas: { arquero: 5 }, devuelto: true }]); }; __juego.revisarRefPrueba(); }"); await pg.wait_for_timeout(600); ok(await pg.evaluate("() => !__juego.estado().cabRef.ref1"), 'el aliado lo devuelve: queda libre')
            await pg.evaluate("() => { __juego.estado().cabRef = { ref2: { c: 'cb_x1', t: 1 } }; Cuentas.refuerzosEnviados = function () { return Promise.resolve([]); }; __juego.revisarRefPrueba(); }"); await pg.wait_for_timeout(400); ok(await pg.evaluate("() => !__juego.estado().cabRef.ref2"), 'si el refuerzo ya no existe: queda libre')
            # v14.63: máximo de la marcha = doble del Punto de reunión, aunque el caballero sea fortísimo
            await pg.evaluate("""() => { var e = __juego.estado(); e.cargosCab = {}; e.marchaTropas = {}; e.regresos = []; e.casillas = {}; e.cabRef = {}; e.reserva.espadachin = 3000000; e.buffs = e.buffs || {};
              var q = __juego.slots.filter(function (x) { return !x.edificio; })[0]; q.edificio = { tipo: 'relevo', nivel: 20 };
              e.caballeros.forEach(function (c) { c.nivel = 255; c.mult = 50; });
              e.formacion = { guardada: true, heroe: 'cb_x1', extra: ['cb_x2', 'cb_x3'], tropas: { espadachin: 1100000, arquero: 10 } }; __juego.abrirMarchaJugadorPrueba(); }"""); await pg.wait_for_timeout(600)
            n = int((await pg.locator('#mc-total').inner_text()).replace('.', '')); print('   tropas:', n); ok(0 < n <= 400000, 'una formación vieja de 1,1 millones se ajusta al tope'); ok('Máximo por marcha: 400.000' in await pg.locator('#marcha').inner_text(), 'dice el máximo'); await pg.screenshot(path=SAL + '/10_maximo.png', full_page=False)
            await pg.locator('#marcha [data-mc="tropas2"]').first.click(); await pg.locator('#marcha [data-mc="todo"]').click(); await pg.wait_for_timeout(300); n2 = int((await pg.locator('#mc-total').inner_text()).replace('.', '')); print('   todas:', n2); ok(n2 <= 400000 and n2 >= n, '«Todas» tampoco pasa del máximo')
            await pg.locator('#marcha [data-mc="volver"]').first.click(); await pg.evaluate("() => { __juego.estado().mochila.ampliar_marcha = 2; }"); await pg.locator('#marcha [data-mc="pot"][data-k="ampliar_marcha"]').click(); await pg.wait_for_timeout(300)
            await pg.locator('#marcha [data-mc="tropas2"]').first.click(); await pg.locator('#marcha [data-mc="todo"]').click(); await pg.wait_for_timeout(300); n3 = int((await pg.locator('#mc-total').inner_text()).replace('.', '')); ok(n3 == 400000, 'con el +25 %% llega justo a 400.000 y ahí se para (%d)' % n3)
            await pg.locator('#marcha [data-mc="volver"]').first.click(); await pg.locator('#marcha [data-mc="pot"][data-k="ampliar_marcha"]').click(); await pg.wait_for_timeout(200); ok(await pg.evaluate("() => __juego.estado().mochila.ampliar_marcha") == 1, 'en el máximo no gasta otro potenciador')
            await pg.evaluate("() => { var c = document.querySelector('#marcha .mc1-info'); c && c.scrollIntoView({ block: 'center' }); }"); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/10_maximo.png')
            errores = [x for x in vistos if 'userData' not in x]  # el Salón de la prueba no tiene modelo 3D
            ok(not errores, 'sin errores de JavaScript ' + ' | '.join(errores[:4])); await nav.close()
    finally: nodo.kill()
    sys.exit(1 if fallos else 0)
asyncio.run(main())
