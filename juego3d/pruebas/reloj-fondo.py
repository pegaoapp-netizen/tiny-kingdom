#!/usr/bin/env python3
"""Brother Kingdom · obras y entrenamiento siguen con la pantalla bloqueada, en otra app o con el juego cerrado (v15.19). No se publica.
  python3 juego3d/pruebas/reloj-fondo.py"""
import asyncio, functools, http.server, os, re, socketserver, sys, threading
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
# reloj que se puede adelantar y dibujo que se puede parar, como cuando el teléfono bloquea la pantalla
INI = """(()=>{const D=Date,n=D.now.bind(D);let raf=window.requestAnimationFrame.bind(window),cola=[];window.__salto=+(localStorage.zz_salto||0);
class F extends D{constructor(...a){a.length?super(...a):super(n()+window.__salto)}static now(){return n()+window.__salto}}window.Date=F;
window.__oculto=false;Object.defineProperty(document,'hidden',{get:()=>window.__oculto});Object.defineProperty(document,'visibilityState',{get:()=>window.__oculto?'hidden':'visible'});
window.requestAnimationFrame=f=>window.__oculto?(cola.push(f),0):raf(f);
window.__poner=v=>{window.__oculto=v;if(!v){cola.splice(0).forEach(f=>raf(f))}document.dispatchEvent(new Event('visibilitychange'))};
window.__pasar=s=>{window.__salto+=s*1000;localStorage.zz_salto=window.__salto}})()"""
LEER = "()=>{var e=__juego.estado();window.dispatchEvent(new Event('pagehide'));return {castillo:e.obraCastillo?e.obraCastillo.t:-1,obra:(e.obras.filter(Boolean)[0]||{t:-1}).t,cola:e.colaEntreno.length?e.colaEntreno[0][2]:-1,tropas:e.tropas.miliciano||0,edif:e.edificios.filter(Boolean).length}}"
async def main():
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=RAIZ)); threading.Thread(target=s.serve_forever, daemon=True).start(); url = 'http://127.0.0.1:%d/index.html' % s.server_address[1]; er, mal = [], []
    async with async_playwright() as p:
        n = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await n.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES'); await c.add_init_script(INI); pg = await c.new_page(); pg.on('pageerror', lambda e: er.append(str(e)))
        async def entrar():
            await pg.wait_for_function('()=>!!window.__juego&&window.__juegoListo', timeout=90000); await pg.wait_for_timeout(6000)
            b = pg.get_by_text(re.compile('^(Empezar ahora|Jugar sin cuenta|Continuar)$|Empezar ahora'))
            if await b.count(): await b.first.click()
            await pg.wait_for_timeout(8000)
        await pg.goto(url); await entrar()
        # se prepara una partida con una obra, el castillo y una cola larga y se vuelve a entrar
        ok = await pg.evaluate("""()=>{window.dispatchEvent(new Event('pagehide'));for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);try{var v=JSON.parse(localStorage.getItem(k));if(v&&typeof v.monedas==='number'){
          var q=v.edificios.findIndex(e=>e&&e.tipo==='granja');v.obras[q]={tipo:'granja',nivel:2,t:0,total:5000};v.obraCastillo={nivel:2,t:0,total:5000};v.colaEntreno=[['miliciano',1,0,1,20000,0,5,1],['miliciano',1,0,2,20000,0,5,1]];sessionStorage.zz=JSON.stringify([k,JSON.stringify(v)]);return true}}catch(e){}}return false}""")
        if not ok: print('MAL: sin partida'); sys.exit(1)
        await pg.add_init_script("if(sessionStorage.zz){var z=JSON.parse(sessionStorage.zz);sessionStorage.removeItem('zz');localStorage.setItem(z[0],z[1])}")
        await pg.reload(); await entrar()
        def mira(nom, a, b, mn, mx):
            for k in ('castillo', 'obra', 'cola'):
                d = b[k] - a[k]; print('%-34s %-9s +%.0f s' % (nom, k, d))
                if not mn <= d <= mx * (2.5 if k == 'cola' else 1): mal.append('%s: %s +%.0f' % (nom, k, d))
        a = await pg.evaluate(LEER); await pg.evaluate('()=>__poner(true)'); await pg.evaluate('()=>__pasar(300)'); await pg.evaluate('()=>__poner(false)'); await pg.wait_for_timeout(1500); b = await pg.evaluate(LEER)
        mira('pantalla bloqueada 5 min', a, b, 295, 330)
        # en segundo plano el juego guarda y después el teléfono lo cierra del todo
        a = b; await pg.evaluate('()=>__poner(true)'); await pg.evaluate('()=>__pasar(400)'); await pg.evaluate("()=>window.dispatchEvent(new Event('pagehide'))"); await pg.reload(); await entrar(); b = await pg.evaluate(LEER)
        mira('guarda en 2.º plano y se cierra', a, b, 395, 460)
        # con la pantalla encendida no se cuenta doble
        a = b; t0 = await pg.evaluate('()=>performance.now()'); await pg.wait_for_timeout(10000); b = await pg.evaluate(LEER); real = (await pg.evaluate('()=>performance.now()') - t0) / 1000
        mira('pantalla encendida %.0f s' % real, a, b, real - 3, real + 3)
        # termina todo mientras está bloqueado
        a = b; await pg.evaluate('()=>__poner(true)')
        for _ in range(12): await pg.evaluate('()=>__pasar(500)'); await pg.wait_for_timeout(1100)
        await pg.evaluate('()=>__poner(false)'); await pg.wait_for_timeout(4000); b = await pg.evaluate(LEER); print(a, b)
        niv = await pg.evaluate("()=>{var e=__juego.estado();return [e.castillo,e.edificios.some(x=>x&&x.tipo==='granja'&&x.nivel===2)]}"); print(niv)
        if niv != [2, True] or b['obra'] != -1 or b['castillo'] != -1: mal.append('las obras no terminaron')
        await pg.screenshot(path='/tmp/ciudad.png')
        if er: mal.append(str(er[:3]))
    print('MAL: ' + ' | '.join(mal) if mal else 'todo bien'); sys.exit(1 if mal else 0)
asyncio.run(main())
