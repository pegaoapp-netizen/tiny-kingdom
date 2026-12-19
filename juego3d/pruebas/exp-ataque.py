#!/usr/bin/env python3
"""Brother Kingdom · atacar no da EXP de jugador, solo a los caballeros de la marcha (v14.47). No se publica (carpeta pruebas/).
  python3 juego3d/pruebas/exp-ataque.py --chrome /usr/bin/google-chrome"""
import argparse, asyncio, os, re, sys, json, functools, http.server, socketserver, threading
from playwright.async_api import async_playwright
async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--chrome', default=None); a = ap.parse_args()
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=os.path.join(os.path.dirname(__file__), '..')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    errores = []; fallos = []
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=a.chrome, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); await pg.wait_for_function('() => !!window.__juego', timeout=90000); await pg.wait_for_timeout(3000)
        await pg.get_by_text(re.compile('Empezar ahora|Jugar sin cuenta')).first.click(); await pg.wait_for_timeout(8000)
        r = await pg.evaluate("""() => { var e = __juego.estado(), o = {};
          e.caballeros = [['cb_a', 1], ['cb_b', 255], ['cb_c', 1], ['cb_d', 1]].map(function (q) { return { id: q[0], nom: 'Sir ' + q[0], ret: 'h_luna', nivel: q[1], exp: 0, estN: 0, ptsE: 0, topeObj: q[1] === 255 ? 255 : 60 }; });
          var ver = function () { return e.caballeros.map(function (c) { return [c.nivel, c.exp]; }); };
          o.xp0 = e.xp || 0; o.kp0 = e.kpTotal || 0;
          __juego.liquidacionPrueba(20658489); o.xp1 = e.xp || 0; o.kp1 = e.kpTotal;
          o.cuantos = __juego.expCabsPrueba({ heroe: 'cb_a', extra: ['cb_b', 'cb_a', null] }, 999999); o.cabs = ver();
          e.reserva = e.reserva || {}; e.reserva.espadachin = 500000; o.xp2 = e.xp || 0;
          __juego.atacarCampPrueba(0, true, 5e7, { sel: { espadachin: 400000 }, heroe: 'cb_c', extra: ['cb_d'] }); o.cabs2 = ver(); o.xp3 = e.xp || 0;
          return o; }""")
        print(json.dumps(r))
        # ataque a otro jugador ya resuelto por el servidor: victoria y derrota
        v = await pg.evaluate("""async () => { var e = __juego.estado(), o = []; Cuentas.cobrarAtaque = function () { return Promise.resolve(); }; Cuentas.nombrePublico = function () { return 'Prueba'; };
          for (var gano of [true, false]) { var id = 'at' + gano; e.marchaTropas = e.marchaTropas || {}; e.marchaTropas[id] = { tropas: { espadachin: 1000 }, heroe: 'cb_c', extra: ['cb_d'], h2: ['sol'] }; e.destinos = e.destinos || {}; e.destinos[id] = { x: 9, y: 9 };
            var x = e.xp || 0, k = e.kpTotal, a = JSON.stringify(e.caballeros), n = e.caballeros[2].nivel, l = Date.now() - 1000;
            __juego.llegarMarchaPrueba({ id: id, defensor: 'D', defensorNombre: 'Rival', resuelto: true, juez: 'servidor', gano: gano, bajas: 0.1, perdA: { espadachin: 100 }, liq: 13963518, muertosD: 400000, luchD: 400000, rondas: 8, fuerza: 1e6, defensa: 9e5, botin: { oro: 10 }, fecha: l - 60000, llega: l });
            await new Promise(function (q) { setTimeout(q, 1500); });
            o.push({ lleva: ((e.regresos || []).filter(function (q) { return q.id === id; })[0] || {}).lleva || null, xp: (e.xp || 0) - x, kp: e.kpTotal - k, cambia: a !== JSON.stringify(e.caballeros), antes: n, ahora: e.caballeros[2].nivel, d: e.caballeros[3].nivel, correo: (e.buzon || []).filter(function (m) { return m.cat === 'guerras' && m.titulo.indexOf('Rival') >= 0; }).length }); }
          return o; }""")
        print(json.dumps(v))
        # v14.64: el informe dice qué caballero dirigió el ataque, aunque después se haya mandado otra marcha
        f = await pg.evaluate("""async () => { var e = __juego.estado(), id = 'atinforme', l = Date.now() - 1000; e.ultimaMarcha = { heroe: 'cb_a', extra: [], tropas: { miliciano: 3 } };
          e.marchaTropas[id] = { tropas: { espadachin: 1000 }, heroe: 'cb_c', extra: ['cb_d'], h2: [] };
          __juego.llegarMarchaPrueba({ id: id, defensor: 'D', defensorNombre: 'Rival', resuelto: true, juez: 'servidor', gano: true, bajas: 0.1, perdA: { espadachin: 100 }, iniA: { espadachin: 1000 }, iniD: { arquero: 500 }, perdD: { arquero: 500 }, liq: 1000, muertosD: 500, luchD: 500, rondas: 2, fuerza: 1e6, defensa: 9e5, botin: {}, fecha: l - 60000, llega: l,
            registro: [{ r: 0, a: 1000, d: 500 }, { r: 1, a: 950, d: 200 }, { r: 2, a: 900, d: 0 }], bonA: { a: 21143, v: 20149, fa: 61, fv: 79 }, bonD: { a: 7282, v: 3518, fa: 18, fv: 36 }, heroeD: 'Sir Sol', informe: { heroes: { A: null, D: { nombre: 'Sir Sol', nivel: 150, set: 0 } } } });
          await new Promise(function (q) { setTimeout(q, 1500); }); var m = (e.buzon || []).filter(function (x) { return x.cat === 'guerras'; })[0], d = document.createElement('div'); d.innerHTML = m.cuerpo;
          var t = d.textContent; return { cab: t.indexOf('Sir cb_c + Sir cb_d') >= 0, otro: t.indexOf('Sir cb_a') >= 0, sin: /Sin héroe|no llevaba/.test(t.split('Quién dirige la defensa')[0]), foto: d.querySelectorAll('.bk2-hfoto img').length, id: m.id }; }""")
        print(json.dumps(f))
        if not f['cab'] or f['otro'] or f['sin'] or f['foto'] < 2: fallos.append('el informe no dice bien quién dirigió el ataque')
        await pg.evaluate("(id) => { document.querySelectorAll('#recompensas,#tkt,.tkt-carta').forEach(function (x) { x.remove(); }); var st = document.createElement('style'); st.textContent = '#cofre-bienvenida,#nivel-nuevo,#recompensas,#cal-ventana,#tkt,.tkt-carta{display:none!important}'; document.head.appendChild(st); __juego.abrirCorreoPrueba(id); }", f['id']); await pg.wait_for_timeout(900)
        c = await pg.evaluate("() => { var b = [].slice.call(document.querySelectorAll('.co-inf-bots button')); return b.map(function (x) { return Math.round(x.getBoundingClientRect().right); }).concat(innerWidth); }"); print(c)
        if len(c) != 4 or max(c[:3]) > c[3] - 8: fallos.append('los botones del informe se salen de la pantalla')
        await pg.evaluate("() => { var l = document.querySelector('.bk2-l2'); if (l) l.click(); var h = document.querySelector('.bk2-heroe'); if (h) h.scrollIntoView({ block: 'center' }); }"); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/marcha/inf1.png')
        await pg.evaluate("() => document.querySelector('.co-inf-bots').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/marcha/inf2.png')
        if any(not q['lleva'] or q['lleva']['heroe'] != 'cb_c' or q['lleva']['extra'] != ['cb_d'] or q['lleva']['h2'] != ['sol'] for q in v): fallos.append('la vuelta no apunta qué caballeros y héroes regresan') # v14.58
        if v[0]['xp'] or v[1]['xp']: fallos.append('atacar a un jugador sigue dando EXP de jugador')
        if not (v[0]['kp'] > 0 and v[1]['kp'] > 0): fallos.append('faltan los puntos de liquidación')
        if not v[0]['ahora'] > v[0]['antes'] or v[0]['d'] != v[0]['ahora']: fallos.append('los caballeros no subieron al ganar')
        if [q['correo'] for q in v] != [1, 2]: fallos.append('no llegó el informe a Correo › Guerras')
        if v[1]['cambia']: fallos.append('los caballeros ganan EXP al perder')
        if r['xp1'] != r['xp0']: fallos.append('la liquidación sigue dando EXP de jugador')
        if not r['kp1'] > r['kp0']: fallos.append('la liquidación dejó de sumar sus puntos')
        if r['cuantos'] != 1: fallos.append('debía ganar EXP solo el caballero que no está al máximo')
        if not r['cabs'][0][0] > 1: fallos.append('el caballero no subió')
        if r['cabs'][0][0] > 13: fallos.append('el tope de 1.500 por ataque no funciona')
        if r['cabs'][1] != [255, 0]: fallos.append('el caballero al máximo cambió')
        if r['xp3'] != r['xp2']: fallos.append('la aldea bárbara da EXP de jugador')
        if r['cabs2'][2] == [1, 0] or r['cabs2'][3] == [1, 0]: fallos.append('los caballeros que vencieron a la aldea no ganaron EXP')
        await nav.close()
    if errores: fallos.append('errores: %s' % errores[:3])
    print('MAL: ' + ' | '.join(fallos) if fallos else 'todo bien'); sys.exit(1 if fallos else 0)
asyncio.run(main())
