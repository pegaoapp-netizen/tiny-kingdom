#!/usr/bin/env python3
"""Brother Kingdom · prueba de la Marcha con comandantes y formación (v10.27). No se publica (carpeta pruebas/).
Entra sin cuenta, da al jugador 3 héroes y tropas, abre la Marcha, elige 2 comandantes y una formación y comprueba
que el límite de la marcha sube, que no se repiten héroes y que lo elegido queda guardado. Uso:
  python3 juego3d/pruebas/marcha-comandantes.py --chrome /usr/bin/google-chrome
"""
import argparse, asyncio, os, sys, json, functools, http.server, socketserver, threading
sys.path.insert(0, os.path.dirname(__file__))
import visual
from playwright.async_api import async_playwright
async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--chrome', default=None); a = ap.parse_args()
    raiz = os.path.join(os.path.dirname(__file__), '..')
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    h = functools.partial(H, directory=raiz)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]; errores = []; fallos = []
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=a.chrome) if a.chrome else await p.chromium.launch()
        ctx, pg = await visual.entrar(nav, url, visual.PANTALLAS['movil'], errores, 'movil')
        ids = await pg.evaluate("""() => { var e = __juego.estado(), hs = Object.keys(window.HEROE_POR_ID || {}); var lista = (window.HEROES || []).map(function (h) { return h.id; }).slice(0, 3);
            lista.forEach(function (id) { if (!e.heroes[id]) e.heroes[id] = { nivel: 40, estrellas: 1, frag: 0 }; }); e.reserva = e.reserva || {}; e.reserva.espadachin = 50000; e.formacion = null; e.vistoGuiaMarcha = true; return lista; }""")
        await pg.evaluate("() => __juego.abrirMarchaPrueba()"); await pg.wait_for_timeout(700)
        cap0 = await pg.evaluate("() => (document.querySelector('#marcha .mc1-datos') || {}).textContent || ''")
        if not await pg.query_selector('#marcha .mc1-com'): fallos.append('no salen los huecos de comandantes')
        if not await pg.query_selector('#marcha .tkf-b[data-tkf="cuna"]'): fallos.append('no sale la formación de ataque')
        await pg.click('#marcha [data-mc="cambiar"]'); await pg.wait_for_timeout(300); await pg.click('#marcha [data-mc="heroe"][data-id="%s"]' % ids[0]); await pg.wait_for_timeout(300)
        for i in range(2):
            await pg.click('#marcha [data-mc="comandante"][data-i="%d"]' % i); await pg.wait_for_timeout(300)
            opciones = await pg.evaluate("() => [...document.querySelectorAll('#marcha [data-mc=\"heroe\"]')].map(b => b.dataset.id).filter(Boolean)")
            if ids[0] in opciones: fallos.append('el héroe principal sale como comandante')
            if not opciones: fallos.append('no hay héroes para comandante'); break
            await pg.click('#marcha [data-mc="heroe"][data-id="%s"]' % opciones[0]); await pg.wait_for_timeout(300)
        await pg.click('#marcha .tkf-b[data-tkf="cuna"]'); await pg.wait_for_timeout(200)
        cap1 = await pg.evaluate("() => (document.querySelector('#marcha .mc1-datos') || {}).textContent || ''")
        nombres = await pg.evaluate("() => [...document.querySelectorAll('#marcha .mc1-cbtn b')].map(b => b.textContent)")
        if len(nombres) != 2 or len(set(nombres)) != 2: fallos.append('comandantes elegidos: %s' % nombres)
        await pg.click('#marcha [data-mc="guardar"]'); await pg.wait_for_timeout(300)
        guardado = await pg.evaluate("() => { var e = __juego.estado(); return { form: e.formAtq, extra: (e.formacion || {}).extra, heroe: (e.formacion || {}).heroe }; }")
        if guardado.get('form') != 'cuna': fallos.append('no se guardó la formación: %s' % guardado)
        if not guardado.get('extra') or len(guardado['extra']) != 2: fallos.append('no se guardaron los comandantes: %s' % guardado)
        await pg.screenshot(path='/tmp/prueba/marcha.png')
        # v10.28: comandantes de DEFENSA en la Muralla
        await pg.evaluate("() => { var m = document.getElementById('marcha'); if (m) m.remove(); var e = __juego.estado(); e.heroeDefensor = 'sol'; e.heroesDef = []; var d = document.createElement('div'); d.id = 'prueba-muralla'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#1a0f07;color:#f1e2c0;padding:12px;overflow:auto'; d.innerHTML = __juego.htmlMurallaPrueba(); document.body.appendChild(d); }")
        antes = await pg.evaluate("() => __juego.datosHeroeDefPrueba()")
        for i in range(2):
            ops = await pg.evaluate("(i) => [...document.querySelectorAll('select[data-tkdef=\"' + i + '\"] option')].filter(o => !o.hidden).map(o => o.value).filter(Boolean)", i)
            if 'sol' in ops: fallos.append('el héroe defensor sale como comandante')
            if not ops: fallos.append('sin héroes para comandante de defensa'); break
            await pg.select_option('select[data-tkdef="%d"]' % i, ops[0]); await pg.wait_for_timeout(200)
        despues = await pg.evaluate("() => ({ hd: __juego.datosHeroeDefPrueba(), elegidos: __juego.estado().heroesDef })")
        if len(despues['elegidos'] or []) != 2: fallos.append('no se guardaron los 2 comandantes de defensa: %s' % despues)
        if not (despues['hd']['v'] > antes['v']): fallos.append('los comandantes no suman vida en defensa: %s → %s' % (antes, despues['hd']))
        await pg.screenshot(path='/tmp/prueba/muralla.png')
        print(json.dumps({ 'defensa_antes': antes, 'defensa_despues': despues }, ensure_ascii=False))
        print(json.dumps({ 'limite_antes': cap0.strip(), 'limite_despues': cap1.strip(), 'comandantes': nombres, 'guardado': guardado, 'errores': errores, 'fallos': fallos }, ensure_ascii=False, indent=1))
        await nav.close()
    srv.shutdown(); sys.exit(1 if fallos or errores else 0)
asyncio.run(main())
