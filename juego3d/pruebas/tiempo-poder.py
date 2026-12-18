#!/usr/bin/env python3
"""Brother Kingdom · más poder = más tiempo de entreno (v14.49), y las órdenes empezadas conservan su tiempo. No se publica (carpeta pruebas/).
  python3 juego3d/pruebas/tiempo-poder.py"""
import asyncio, functools, http.server, json, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=RAIZ)); threading.Thread(target=s.serve_forever, daemon=True).start(); url = 'http://127.0.0.1:%d/index.html' % s.server_address[1]; er, mal = [], []
    async with async_playwright() as p:
        n = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await n.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES'); pg = await c.new_page(); pg.on('pageerror', lambda e: er.append(str(e)))
        await pg.goto(url); await pg.wait_for_function('()=>!!window.__juego', timeout=90000); await pg.wait_for_timeout(3000); await pg.get_by_text(re.compile('Empezar ahora|Jugar sin cuenta')).first.click(); await pg.wait_for_timeout(8000)
        h = await pg.evaluate("()=>{var o={};['miliciano','espadachin','guardian','ariete','catapulta','torre_asedio','tirador_elite'].forEach(k=>o[k]=[TROPAS[k].tiempo,Math.round(__juego.segTropasPrueba(k,1e6)/3600)]);return o}"); print(json.dumps(h))
        if [h[k][1] for k in h] != [24, 48, 72, 72, 72, 96, 168]: mal.append('topes')
        if h['tirador_elite'][0] != max(v[0] for v in h.values()): mal.append('el Tirador Élite no es el más lento')
        # una orden pequeña de antes (338 s por tropa) guardada con su tiempo: al volver a entrar no puede alargarse
        g = await pg.evaluate("()=>{var r=null;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);try{var v=JSON.parse(localStorage.getItem(k));if(v&&typeof v.monedas==='number'){v.colaEntreno=[['tirador_elite',1,5,1,338,0,1,1],['tirador_elite',1,0,2,50000,0,700,1]];r=[k,JSON.stringify(v)]}}catch(e){}}return r}")
        if not g: mal.append('no encuentro la partida guardada')
        else:
            p2 = await c.new_page(); await p2.add_init_script('if(!sessionStorage.zz){sessionStorage.zz=1;localStorage.setItem(%s,%s)}' % (json.dumps(g[0]), json.dumps(g[1]))); await pg.close()
            await p2.goto(url); await p2.wait_for_function('()=>!!window.__juego', timeout=90000); await p2.wait_for_timeout(9000)
            b = p2.get_by_text(re.compile('^(Empezar ahora|Jugar sin cuenta|Continuar)$'))
            if await b.count(): await b.first.click()
            await p2.wait_for_timeout(5000)
            q = await p2.evaluate("()=>{var e=__juego.estado();window.dispatchEvent(new Event('pagehide'));return JSON.stringify(e.colaEntreno)}"); print(q)
            t = [x[4] if len(x) > 4 else None for x in json.loads(q)]
            if t != [338, 50000]: mal.append('la orden empezada cambió de tiempo: %s' % t)
    if er: mal.append(str(er[:2]))
    print('MAL: ' + ' | '.join(mal) if mal else 'todo bien'); sys.exit(1 if mal else 0)
asyncio.run(main())
