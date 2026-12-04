#!/usr/bin/env python3
"""Brother Kingdom · prueba del cliente de SERVIDORES (js/tk-servidores.js), sin tocar la nube.
Abre el juego en un navegador real (390×844) con las funciones de la nube simuladas y comprueba:
  - teléfono nuevo → Reino 1; teléfono con partida de antes → servidor de pruebas (s0);
  - lo guardado en el teléfono va separado por servidor (la partida de s0 no se ve en Reino 1);
  - firebase.firestore() usa la base de datos del servidor (reino-1) y en s0 la de siempre;
  - cada llamada a las funciones lleva «_srv»;
  - botón del servidor en la pantalla de entrar, lista de servidores y panel del dueño (capturas).
Uso: python3 juego3d/pruebas/servidores-cliente.py [--salida /tmp/srv]
"""
import argparse, asyncio, functools, http.server, json, os, socketserver, sys, threading

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LISTA = [{'id': 's0', 'nombre': 'Servidor de pruebas', 'estado': 'privado', 'puedes': True, 'orden': 0, 'inicio': 1764800000000, 'aforo': 'bajo', 'mio': {'nombre': 'CentinelaReal', 'poder': 409327523, 'nivel': 30}},
         {'id': 'reino-1', 'nombre': 'S01 – GÉNESIS', 'descripcion': 'Un nuevo mundo. Miles de guerreros. Una sola corona.\n\nConstruye tu reino, forja tus alianzas y conquista la historia.', 'estado': 'abierto', 'puedes': True, 'orden': 1, 'inicio': 1796400000000, 'aforo': 'medio'},
         {'id': 'reino-2', 'nombre': 'S02 – ASCENSO', 'estado': 'abierto', 'puedes': True, 'orden': 2, 'inicio': 1797000000000, 'aforo': 'bajo', 'mio': {'nombre': 'CentinelaReal', 'poder': 1520}},
         {'id': 'reino-3', 'nombre': 'S03', 'estado': 'cerrado', 'puedes': False, 'orden': 3}]
VER = [dict(x, autorizados=['u1', 'u2'], autorizadosNombres=['Cristhian', 'Felix'], funciones={'campana-nueva': True}, eventos={'navidad': False}) for x in LISTA]

def servidor():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(H, directory=RAIZ)
    s = socketserver.TCPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/' % s.server_address[1]

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--salida', default='/tmp/srv'); a = ap.parse_args()
    os.makedirs(a.salida, exist_ok=True)
    from playwright.async_api import async_playwright
    srv, url = servidor(); fallos = []; llamadas = []
    def ok(c, t): print(('✅ ' if c else '❌ ') + t); (None if c else fallos.append(t))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        async def funciones(route):
            req = route.request; cuerpo = {}
            try: cuerpo = json.loads(req.post_data or '{}')
            except Exception: pass
            llamadas.append((req.url.split('/')[-1], cuerpo.get('data', {})))
            d = cuerpo.get('data', {}) or {}
            if req.url.endswith('/servidoresV2'):
                acc = d.get('accion')
                res = {'lista': LISTA, 'equipo': True} if acc == 'lista' else {'lista': VER} if acc == 'ver' else \
                      {'salud': {'jugadores': 1234, 'activos24h': 321, 'activos1h': 45, 'ataquesPendientes': 7, 'incidencias24h': 2, 'soporte24h': 1, 'juez': {'t': 1, 'ms': 2100, 'resueltos': 12}, 'problemas': []}} if acc == 'salud' else \
                      {'ok': True, 'id': d.get('srv'), 'nombre': 'Reino 1', 'estado': 'preparando', 'lista': LISTA, 'equipo': True, 'funciones': {}}
                await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'result': res}))
            else:
                await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'result': {'ok': True}}))
        await ctx.route('**/*.cloudfunctions.net/**', funciones)
        await ctx.route('**/firestore.googleapis.com/**', lambda r: r.abort())
        pg = await ctx.new_page(); errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.goto(url + 'index.html?jugar=1'); await pg.wait_for_timeout(2500)

        # 1) teléfono nuevo → Reino 1
        ok(await pg.evaluate('TK_SRV.actual()') == 'reino-1', 'teléfono nuevo entra en Reino 1')
        # 2) firestore con base reino-1
        base = await pg.evaluate('(function(){var d=firebase.firestore(); return d._delegate._databaseId.database + "|" + (d === firebase.firestore()) + "|" + typeof d.collection("jugadores").doc("x").get})()')
        ok(base == 'reino-1|true|function', 'firebase.firestore() usa la base reino-1 (' + base + ')')
        ok(await pg.evaluate('typeof firebase.firestore.FieldValue.serverTimestamp') == 'function', 'firebase.firestore.FieldValue sigue disponible')
        # 3) guardado separado por servidor
        await pg.evaluate("localStorage.setItem('tinykingdom_v1_abc', 'partida-reino1'); localStorage.setItem('tinykingdom_pref', '{\"idioma\":\"es\"}')")
        claves = await pg.evaluate('(function(){var o=[];for(var i=0;i<localStorage.length;i++)o.push(localStorage.key(i));return o})()')
        ok('srv:reino-1:tinykingdom_v1_abc' in claves and 'tinykingdom_v1_abc' not in claves, 'la partida de Reino 1 se guarda aparte')
        ok('tinykingdom_pref' in claves, 'las preferencias del teléfono (idioma…) se comparten')
        # 4) _srv en las llamadas
        await pg.evaluate("fetch('https://us-central1-x.cloudfunctions.net/guardarPartida',{method:'POST',body:JSON.stringify({data:{accion:'hora'}})})"); await pg.wait_for_timeout(500)
        g = [d for n, d in llamadas if n == 'guardarPartida']
        ok(bool(g) and g[-1].get('_srv') == 'reino-1', 'las llamadas a la nube llevan _srv=reino-1')
        # 5) pantalla de entrar con el botón del servidor
        btn = await pg.query_selector('#bk-srv-login')
        ok(btn is not None, 'botón «Servidor: Reino 1» en la pantalla de entrar')
        await pg.screenshot(path=os.path.join(a.salida, '1-entrar.png'))
        if btn: await btn.click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=os.path.join(a.salida, '2-lista.png'))
        ok(await pg.evaluate("document.querySelectorAll('#bk-srv [data-ir]').length") >= 1, 'la lista de servidores sale y deja elegir')
        # 6) panel del dueño
        await pg.evaluate("TK_SRV.panel()"); await pg.wait_for_timeout(800)
        await pg.screenshot(path=os.path.join(a.salida, '3-panel.png'))
        await pg.evaluate("document.querySelector('#bk-srv [data-sel=\"reino-1\"]').click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#bk-srv [data-salud]').click()"); await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(a.salida, '4-panel-reino1.png'), full_page=False)
        ok(await pg.evaluate("document.querySelector('#bks-salud').textContent.indexOf('1.234')>=0 || document.querySelector('#bks-salud').textContent.indexOf('1,234')>=0"), 'el panel enseña los jugadores del servidor')
        # 7) cambiar a s0: ve su partida de siempre, no la de Reino 1
        await pg.evaluate("localStorage.removeItem('bk_servidor')")
        pg2 = await ctx.new_page(); pg2.on('pageerror', lambda e: errores.append(str(e)))
        await pg2.goto(url + 'index.html?jugar=1&servidor=s0'); await pg2.wait_for_timeout(2000)
        ok(await pg2.evaluate('TK_SRV.actual()') == 's0', 'con ?servidor=s0 se entra al servidor de pruebas')
        ok(await pg2.evaluate("localStorage.getItem('tinykingdom_v1_abc')") is None, 'en s0 no se ve la partida de Reino 1')
        ok(await pg2.evaluate('firebase.firestore()._delegate._databaseId.database') == '(default)', 's0 usa la base de datos de siempre')
        await pg2.evaluate("fetch('https://us-central1-x.cloudfunctions.net/heroesV2',{method:'POST',body:JSON.stringify({data:{accion:'estado'}})})"); await pg2.wait_for_timeout(400)
        h = [d for n, d in llamadas if n == 'heroesV2']
        ok(bool(h) and h[-1].get('_srv') == 's0', 'en s0 las llamadas llevan _srv=s0')
        # 8) teléfono con partida de antes (sin haber elegido) → s0
        ctx2 = await b.new_context(viewport={'width': 390, 'height': 844})
        await ctx2.route('**/*.cloudfunctions.net/**', funciones); await ctx2.route('**/firestore.googleapis.com/**', lambda r: r.abort())
        pg3 = await ctx2.new_page(); await pg3.goto(url + 'acerca.html')
        await pg3.evaluate("localStorage.setItem('tinykingdom_v1_viejo', '{}')")
        await pg3.goto(url + 'index.html?jugar=1'); await pg3.wait_for_timeout(1500)
        ok(await pg3.evaluate('TK_SRV.actual()') == 's0', 'teléfono con la partida de antes → servidor de pruebas (s0)')
        ok(await pg3.evaluate("localStorage.getItem('tinykingdom_v1_viejo')") == '{}', 'la partida de antes sigue intacta')
        malos = [e for e in errores if 'tk-servidores' in e or 'TK_SRV' in e]
        ok(not malos, 'sin errores de tk-servidores.js' + (': ' + '; '.join(malos[:3]) if malos else ''))
        await b.close()
    srv.shutdown()
    print('\n' + ('TODO BIEN' if not fallos else 'FALLOS: %d' % len(fallos)))
    sys.exit(1 if fallos else 0)

asyncio.run(main())
