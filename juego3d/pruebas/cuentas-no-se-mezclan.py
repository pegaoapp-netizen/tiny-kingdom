#!/usr/bin/env python3
"""Brother Kingdom · prueba: al cerrar sesión y entrar con otra cuenta en el mismo teléfono, los reinos no se mezclan (v14.39).
17/12/2026: ModeradorCaribe salió, CristhianT entró 9 s después y su reino quedó pisado. Uso: python3 juego3d/pruebas/cuentas-no-se-mezclan.py"""
import asyncio, functools, http.server, json, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
JUEGO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
FALSO = """
;(function () { var S = sessionStorage, lee = function (k) { return JSON.parse(S.getItem(k) || 'null'); }, pon = function (k, v) { S.setItem(k, JSON.stringify(v)); };
  window.__entrar = function (id) { var u = id ? { uid: id, email: id.toLowerCase() + '@x.y', displayName: id, getIdToken: function () { return Promise.resolve('x'); } } : null; pon('t_u', id || null); window.__tu = u; if (window.__cambiar) window.__cambiar(u); };
  var id0 = lee('t_u'); window.__tu = id0 ? { uid: id0, email: id0.toLowerCase() + '@x.y', displayName: id0, getIdToken: function () { return Promise.resolve('x'); } } : null;
  Cuentas.disponible = Cuentas.listo = function () { return true; }; Cuentas.usuario = function () { return window.__tu; }; Cuentas.nombre = Cuentas.nombrePublico = function () { return window.__tu ? window.__tu.uid : ''; }; Cuentas.correo = function () { return window.__tu ? window.__tu.email : ''; };
  Cuentas.alCambiar = function (f) { window.__cambiar = f; f(window.__tu); };
  Cuentas.cargarPartida = function () { var id = window.__tu.uid; return new Promise(function (ok) { setTimeout(function () { var p = (lee('t_nube') || {})[id]; ok(p ? { estado: JSON.parse(JSON.stringify(p)), actualizado: p.actualizado } : null); }, 1500); }); };
  Cuentas.guardarPartida = function (e) { if (!window.__tu) return; var n = lee('t_nube') || {}; n[window.__tu.uid] = JSON.parse(JSON.stringify(e)); pon('t_nube', n); }; Cuentas.guardarYa = function () { return Promise.resolve(); }; Cuentas.leerRespaldo = function () { return Promise.resolve(null); }; Cuentas.guardarRespaldo = function () {}; Cuentas.nubeLeida = function () { return true; }; Cuentas.errorGuardar = function () { return ''; };
  Cuentas.salir = function () { return new Promise(function (ok) { setTimeout(function () { window.__entrar(null); ok(); }, 200); }); }; })();"""
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=JUEGO)); threading.Thread(target=s.serve_forever, daemon=True).start()
    fallos, errores = [], []
    def ok(c, t):
        print(('✓ ' if c else '✗ ') + t)
        if not c: fallos.append(t)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        async def caso(nombre, pasos):
            ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errores.append(str(e)))
            src = open(os.path.join(JUEGO, 'js/cuentas.js'), encoding='utf-8').read() + FALSO
            await pg.route('**/js/cuentas.js*', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=src))
            await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await listo(pg)
            now = await pg.evaluate('Date.now()'); base = lambda xp, c, oro, t: {'monedas': oro, 'comida': 5000, 'madera': 5000, 'piedra': 5000, 'gemas': 5, 'xp': xp, 'xp2': 1, 'xp5': 1, 'castillo': c, 'escala12': True, 'mapa2': True, 'mapaCuadricula': True, 'tamMundo': 800, 'muralla': 1, 'edificios': [], 'reserva': {'tirador_elite': t}, 'mochila': {}, 'heroes': {'sol': {'nivel': 1, 'estrellas': 1, 'frag': 0}}, 'regaloBienvenidaReclamado': True, 'actualizado': now - 3600000}
            await pg.evaluate("(n) => sessionStorage.setItem('t_nube', JSON.stringify(n))", {'Moderador': base(14902791, 45, 111, 25), 'Cristhian': base(4000000, 20, 222, 300000)})
            await pasos(pg); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("() => { var n = JSON.parse(sessionStorage.getItem('t_nube')), e = __juego.estado(), f = function (x) { return x && { xp: Math.round(x.xp), oro: Math.round(x.monedas), castillo: x.castillo, tiradores: (x.reserva || {}).tirador_elite || 0 }; }; return { pantalla: f(e), yo: Cuentas.usuario() && Cuentas.usuario().uid, M: f(n.Moderador), C: f(n.Cristhian), invitado: !!JSON.parse(localStorage.getItem('tinykingdom_v1') || 'null') }; }"); print('  ', nombre, json.dumps(r))
            ok(r['yo'] == 'Cristhian' and r['pantalla']['castillo'] == 20 and r['C']['castillo'] == 20 and r['C']['tiradores'] > 299000, nombre + ': CristhianT conserva su reino')
            ok(r['M']['castillo'] == 45 and r['M']['tiradores'] < 100, nombre + ': el otro reino tampoco cambia'); await ctx.close()
        async def listo(pg): await pg.wait_for_function('() => !!window.__juego && !!window.__cambiar', timeout=90000); await pg.wait_for_timeout(2500)
        async def entra(pg, q):
            try: await pg.evaluate('(q) => window.__entrar(q)', q)
            except Exception: pass
        async def sale(pg):
            try: await pg.evaluate('() => { __juego.guardarPrueba ? __juego.guardarPrueba() : 0; Cuentas.salir(); }')
            except Exception: pass
        async def normal(pg):
            await entra(pg, 'Moderador'); await pg.wait_for_timeout(5000); await sale(pg); await pg.wait_for_timeout(2500); await listo(pg); await entra(pg, 'Cristhian')
            # mientras llega la nube, responde tarde algo del reino de antes (el guardián, un premio, un héroe) y guarda
            await pg.wait_for_timeout(500)
            try: await pg.evaluate('() => window.__tkSeg.aplicar({ gemas: 7 })')
            except Exception: pass
            await pg.wait_for_timeout(5000); await listo(pg)
        async def pestana(pg):
            # otra pestaña entra con otra cuenta: Firebase cambia la sesión de esta mientras se está jugando
            await entra(pg, 'Moderador'); await pg.wait_for_timeout(6000); await entra(pg, 'Cristhian')
            try: await pg.evaluate('() => window.__tkSeg.aplicar({ gemas: 7 })')
            except Exception: pass
            await pg.wait_for_timeout(6000); await listo(pg)
        # pantalla de entrar: sin cuenta, recargar, y el reino de invitado pasa a la cuenta nueva con su nombre
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.route('**/js/cuentas.js*', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=open(os.path.join(JUEGO, 'js/cuentas.js'), encoding='utf-8').read() + FALSO))
        await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await listo(pg)
        ok(await pg.get_by_text('Crear cuenta').count() >= 1 and await pg.get_by_text(re.compile('Empezar ahora|Jugar sin cuenta')).count() >= 1, 'Pantalla de entrar: se puede crear cuenta y jugar sin cuenta'); await pg.screenshot(path='/tmp/entrar.png')
        await pg.get_by_text(re.compile('Empezar ahora|Jugar sin cuenta')).first.click(); await pg.wait_for_timeout(6000); await pg.evaluate("() => { var e = __juego.estado(); e.monedas = 4321; e.mochila.acel_1h = 7; window.__tkSeg.aplicar({ gemas: 9 }); }"); await pg.reload(); await listo(pg); await pg.wait_for_timeout(3000)
        ok(await pg.evaluate("() => (__juego.estado().mochila || {}).acel_1h") == 7, 'Sin cuenta: al volver a abrir sigue tu reino')
        await pg.evaluate("() => { window.__vivo = 1; window.__entrar('Nuevo'); }"); await pg.wait_for_timeout(6000); await listo(pg)
        r = await pg.evaluate("() => ({ v: window.__vivo, m: (__juego.estado().mochila || {}).acel_1h, n: ((JSON.parse(sessionStorage.getItem('t_nube')) || {}).Nuevo || {}).mochila })"); print('  ', r)
        ok(r['m'] == 7 and (r['n'] or {}).get('acel_1h') == 7, 'Crear cuenta: el reino de invitado pasa a la cuenta nueva'); ok(r['v'] == 1, 'Crear cuenta no recarga a medias (se guarda el nombre)'); await ctx.close()
        await caso('Salir y entrar', normal); await caso('Cambio de sesión jugando', pestana)
        # el reino bueno sigue en OTRO teléfono y en la nube está el equivocado: se aparta y se puede recuperar
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.route('**/js/cuentas.js*', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=open(os.path.join(JUEGO, 'js/cuentas.js'), encoding='utf-8').read() + FALSO))
        await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await listo(pg)
        b = lambda c, t, l, h: {'monedas': 1, 'comida': 5000, 'madera': 5000, 'piedra': 5000, 'gemas': 5, 'xp': 4000000, 'xp2': 1, 'xp5': 1, 'castillo': c, 'escala12': True, 'mapa2': True, 'mapaCuadricula': True, 'tamMundo': 800, 'muralla': 1, 'edificios': [], 'reserva': {'tirador_elite': t}, 'mochila': {}, 'logros': {'recolectas': l, 'tropas': l * 10, 'campamentos': 0}, 'heroes': {'sol': {'nivel': 1, 'estrellas': 1, 'frag': 0}}, 'regaloBienvenidaReclamado': True, 'actualizado': h}
        ya = await pg.evaluate('Date.now()'); await pg.evaluate("(x) => { sessionStorage.setItem('t_nube', JSON.stringify({ Cristhian: x[0] })); localStorage.setItem('tinykingdom_v1_Cristhian', JSON.stringify(x[1])); }", [b(45, 25, 5, ya - 1000), b(20, 300000, 900, ya - 9000000)])
        await entra(pg, 'Cristhian'); await pg.wait_for_timeout(15000); await pg.screenshot(path='/tmp/rescate.png')
        ok(await pg.locator('#cj-si').count() == 1 and 'otro reino' in await pg.evaluate("() => document.getElementById('confirmar-juego').textContent"), 'Otro teléfono: ofrece el reino bueno que quedaba ahí')
        if await pg.locator('#cj-si').count(): await pg.evaluate("() => document.getElementById('cj-si').click()")
        await pg.wait_for_timeout(4000); await listo(pg); await pg.wait_for_timeout(3000)
        r = await pg.evaluate("() => { var e = __juego.estado(), n = JSON.parse(sessionStorage.getItem('t_nube')).Cristhian; return { c: e.castillo, n: n.castillo, t: n.reserva.tirador_elite, queda: Object.keys(localStorage).filter(function (k) { return /rescate/.test(k); }).length }; }"); print('  ', r)
        ok(r['c'] == 20 and r['n'] == 20 and r['t'] > 299000 and r['queda'] == 0, 'Otro teléfono: el reino bueno vuelve, también en la nube'); await ctx.close()
        # v14.40: el dueño repuso el reino en la nube y en el teléfono sigue la copia mezclada, que parece mucho más grande: manda el repuesto, también al volver a abrir
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES', service_workers='block'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.route('**/js/cuentas.js*', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=open(os.path.join(JUEGO, 'js/cuentas.js'), encoding='utf-8').read() + FALSO))
        await pg.goto('http://127.0.0.1:%d/index.html' % s.server_address[1]); await listo(pg)
        ya = await pg.evaluate('Date.now()'); bueno = dict(b(14, 432875, 9, ya - 5000), repuesto=ya - 5000); malo = dict(b(45, 25, 900, ya - 1000), xp=14902791, muralla=45)
        await pg.evaluate("(x) => { sessionStorage.setItem('t_nube', JSON.stringify({ Cristhian: x[0] })); localStorage.setItem('tinykingdom_v1_Cristhian', JSON.stringify(x[1])); localStorage.setItem('tk_rescate_Cristhian', JSON.stringify({ g: x[1], t: 1, n: 0 })); }", [bueno, malo])
        await entra(pg, 'Cristhian'); await pg.wait_for_timeout(12000); lee = "() => { var e = __juego.estado(), n = JSON.parse(sessionStorage.getItem('t_nube')).Cristhian; return { c: e.castillo, n: n.castillo, t: (n.reserva || {}).tirador_elite, sello: n.repuesto > 0, queda: Object.keys(localStorage).filter(function (k) { return /rescate/.test(k); }).length }; }"
        r = await pg.evaluate(lee); print('  ', r); ok(r['c'] == 14 and r['n'] == 14 and r['t'] > 432000 and r['sello'] and r['queda'] == 0, 'Reino repuesto: manda sobre la copia mezclada del teléfono')
        await pg.evaluate("() => { __juego.estado().monedas = 777777; window.__tkSeg.aplicar({ gemas: 8 }); }"); await pg.wait_for_timeout(1500); await pg.reload(); await listo(pg); await pg.wait_for_timeout(6000)
        r = await pg.evaluate("() => ({ c: __juego.estado().castillo, o: __juego.estado().monedas })"); print('  ', r); ok(r['c'] == 14 and r['o'] >= 777777, 'Reino repuesto: después se juega y se guarda normal'); await ctx.close()
        ok(not [x for x in errores if 'firestore' not in x], 'sin errores de JavaScript ' + ' | '.join(errores[:3])); await nav.close()
    sys.exit(1 if fallos else 0)
asyncio.run(main())
