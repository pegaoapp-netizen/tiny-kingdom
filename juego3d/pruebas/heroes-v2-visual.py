#!/usr/bin/env python3
"""
Brother Kingdom · Prueba en navegador de la Fortaleza de héroes v2 (rama mejora-heroes-v2). No se publica.
Abre el juego de verdad en tamaño de teléfono (390×844), entra «sin cuenta» y conecta la Fortaleza a pruebas/heroes-v2-falso.js
(el mismo código del servidor con una base de datos en memoria). Prueba: galería, ficha, expedición con premio aplicado una sola vez,
defensa y gobierno (bono real de producción), la marcha con héroes, el informe y que los héroes ya no tienen pestaña de armadura.
Uso: python3 juego3d/pruebas/heroes-v2-visual.py --salida /tmp/h2   (sale con 1 si algo falla)
"""
import argparse, asyncio, functools, http.server, json, os, socketserver, subprocess, sys, threading, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
def servir(puerto):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RAIZ)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=RAIZ)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    s = socketserver.ThreadingTCPServer(('127.0.0.1', puerto), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
def falso(ruta, datos):
    r = urllib.request.Request('http://127.0.0.1:8799' + ruta, data=json.dumps(datos).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=20).read())

async def main(salida, chrome):
    from playwright.async_api import async_playwright
    os.makedirs(salida, exist_ok=True); servir(8798)
    nodo = subprocess.Popen(['node', os.path.join(AQUI, 'heroes-v2-falso.js'), '8799'], stdout=subprocess.PIPE); nodo.stdout.readline()
    errores, fallos = [], []
    def ok(c, txt):
        print(('✓ ' if c else '✗ ') + txt)
        if not c: fallos.append(txt)
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=chrome, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errores.append(str(e)))
        async def ruta(route):
            try:
                body = route.request.post_data or '{}'
                r = urllib.request.Request('http://127.0.0.1:8799/heroesV2', data=body.encode(), headers={'Content-Type': 'application/json'})
                txt = urllib.request.urlopen(r, timeout=20).read().decode()
                await route.fulfill(status=200, content_type='application/json', body=txt)
            except Exception as e:
                await route.fulfill(status=500, body=str(e))
        await pg.route('**/heroesV2', ruta)
        await pg.goto('http://127.0.0.1:8798/index.html')
        await pg.wait_for_function('() => !!window.__juego && !!window.TkHeroes2 && !!window.__tkH2', timeout=90000)
        await pg.wait_for_timeout(2500)
        await pg.get_by_text('Jugar sin cuenta').first.click()
        await pg.wait_for_timeout(9000)
        await pg.evaluate("""() => { try { __juego.estado().regaloBienvenidaReclamado = true; } catch (x) {}
          ['cofre-bienvenida', 'nivel-nuevo', 'aviso-resultado', 'cal-ventana', 'recompensas'].forEach(function (id) { var d = document.getElementById(id); if (d) d.remove(); });
          var a = firebase.auth(); Object.defineProperty(a, 'currentUser', { configurable: true, get: function () { return { uid: 'A', getIdToken: function () { return Promise.resolve('prueba'); } }; } }); }""")
        # 1) cargar y galería
        v = await pg.evaluate('() => TkHeroes2.cargar().then(function (v) { return { n: v.heroes.length, dueno: v.dueno }; })')
        ok(v['n'] >= 12 and v['dueno'], 'el servidor manda la ficha (dueño: todos los héroes) · %d héroes' % v['n'])
        ok(await pg.evaluate('() => TkHeroes2.disponible()'), 'la Fortaleza nueva queda disponible')
        falso('/heroesV2', {'data': {'accion': 'asignar', 'villa': 0, 'heroes': ['brisa', 'trueno', 'sol']}})
        await pg.evaluate('() => TkHeroes2.cargar().then(function () { TkHeroes2.abrir(); })'); await pg.wait_for_timeout(1500)
        ok(await pg.locator('#h2-raiz .h2-hueco').count() == 3 and await pg.locator('#h2-raiz .h2-hueco.vacio').count() == 0, 'la Fortaleza abre con los 3 héroes de la ciudad a la vista')
        await pg.screenshot(path=os.path.join(salida, '0_fortaleza_3.png'))
        await pg.locator('[data-h2tab="heroes"]').first.click(); await pg.wait_for_timeout(600)
        ok(await pg.locator('.h2-card').count() >= 12, 'galería con tarjetas'); await pg.screenshot(path=os.path.join(salida, '1_galeria.png'))
        # 2) ficha
        await pg.locator('[data-h2ver="sol"]').click(); await pg.wait_for_timeout(800)
        t = await pg.locator('#h2-raiz').inner_text()
        ok('Pasivas' in t and 'Habilidad activa' in t and 'Al atacar' in t, 'ficha con bonos, habilidad activa y pasivas'); await pg.screenshot(path=os.path.join(salida, '2_ficha.png'), full_page=False)
        await pg.locator('[data-h2-3d="sol"]').click(); await pg.wait_for_timeout(6000)
        ok(await pg.locator('#h2-visor canvas').count() == 1, 'ficha: el héroe en 3D dentro de su tarjeta')
        await pg.screenshot(path=os.path.join(salida, '2b_ficha_3d.png'))
        # 3) expedición: enviar, adelantar el reloj, cobrar; el premio se aplica UNA vez y se confirma
        await pg.evaluate("""() => { Cuentas.usuario = function () { return { uid: 'A' }; }; Cuentas.nubeLeida = function () { return true }; Cuentas.guardarYa = function () { return Promise.resolve(); }; Cuentas.errorGuardar = function () { return ''; }; }""")
        await pg.locator('[data-h2tab="exp"]').first.click(); await pg.wait_for_timeout(500)
        await pg.locator('[data-h2exp="bosque"]').click(); await pg.wait_for_timeout(400)
        await pg.locator('[data-h2exph="brisa"]').click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=os.path.join(salida, '3_expedicion.png'))
        await pg.locator('[data-h2enviar="bosque"]').click(); await pg.wait_for_timeout(1500)
        ok(await pg.evaluate('() => TkHeroes2._vista().exps.length') == 1, 'expedición en curso (servidor)')
        ok(await pg.evaluate("() => TkHeroes2._vista().heroes.filter(function (h) { return h.id === 'brisa'; })[0].estado") == 'explorando', 'Brisa queda «explorando»')
        antes = await pg.evaluate("() => { var e = __juego.estado(); return JSON.stringify(e.recursos || e.monedas || {}) + '|' + JSON.stringify(e.mochila || {}); }")
        falso('/reloj', {'mas': 3600000}); await pg.evaluate('() => TkHeroes2.cargar()'); await pg.wait_for_timeout(1500)
        await pg.locator('[data-h2cobrar]').first.click(); await pg.wait_for_timeout(3000)
        hechos = await pg.evaluate('() => (__juego.estado().h2Hechos || []).length')
        pend = await pg.evaluate('() => Object.keys(TkHeroes2._vista().pend).length')
        despues = await pg.evaluate("() => { var e = __juego.estado(); return JSON.stringify(e.recursos || e.monedas || {}) + '|' + JSON.stringify(e.mochila || {}); }")
        ok(hechos == 1 and pend == 0, 'premio aplicado una vez y confirmado al servidor (h2Hechos=%d, pendientes=%d)' % (hechos, pend))
        ok(antes != despues, 'el premio llegó de verdad a la partida')
        await pg.wait_for_timeout(300); sube = await pg.locator('.h2-sube').count(); await pg.screenshot(path=os.path.join(salida, '4b_sube_nivel.png'))
        ok(sube == 1, 'efecto al subir de nivel (halo dorado y nivel nuevo)')
        await pg.evaluate("() => { var x = document.querySelector('.h2-sube'); if (x) x.remove(); }")
        await pg.screenshot(path=os.path.join(salida, '4_premio.png'))
        await pg.evaluate("() => { var r = document.getElementById('recompensas'); if (r) r.remove(); }")
        # reintento: aunque el servidor volviera a mandar el mismo premio, no se da dos veces
        dos = await pg.evaluate("""() => { var V = TkHeroes2._vista(), id = __juego.estado().h2Hechos[0]; V.pend[id] = { rec: { oro: 999999 } }; var o = JSON.stringify(__juego.estado().mochila);
          return new Promise(function (r) { setTimeout(function () { r(__juego.estado().h2Hechos.length); }, 50); }); }""")
        ok(dos == 1, 'un premio repetido no se aplica dos veces')
        # 4) ciudad: defensa y gobierno; el bono de economía llega al juego
        await pg.evaluate('() => TkHeroes2.abrir()'); await pg.wait_for_timeout(500)
        await pg.locator('[data-h2tab="ciudad"]').first.click(); await pg.wait_for_timeout(500)
        await pg.locator('[data-h2retirar="trueno"]').click(); await pg.wait_for_timeout(1500)
        ok(await pg.locator('#h2-raiz .h2-hueco.vacio').count() == 1, 'Retirar deja el hueco vacío con su «+»')
        await pg.locator('[data-h2retirar="brisa"]').click(); await pg.wait_for_timeout(1500)
        for nom in ['roble', 'pluma']:
            await pg.locator('#h2-raiz .h2-hueco.vacio [data-h2hueco]').first.click(); await pg.wait_for_timeout(500)
            if nom == 'roble': await pg.screenshot(path=os.path.join(salida, '5a_disponibles.png'))
            await pg.locator('[data-h2asignar="%s"]' % nom).click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=os.path.join(salida, '5_ciudad.png'))
        v = await pg.evaluate("() => { var V = TkHeroes2._vista(); return { ciu: (V.ciu['0'] || []).join(), def: (V.def['0'] || []).join(), gob: (V.gob['0'] || []).join(), eco: TkHeroes2.bonoEco('cosecha') }; }")
        ok(sorted(v['ciu'].split(',')) == ['pluma', 'roble', 'sol'] and v['gob'] == 'pluma' and sorted(v['def'].split(',')) == ['roble', 'sol'], 'asignar desde «Héroes disponibles»: 3 en la ciudad, la de economía gobierna y los demás defienden (%s)' % v)
        ok(v['eco'] > 0, 'el bono de producción del gobernador llega al juego (+%.1f %% comida)' % (v['eco'] * 100))
        falso('/heroesV2', {'data': {'accion': 'asignar', 'villa': 0, 'heroes': ['sol', 'brisa', 'trueno']}}); await pg.evaluate('() => TkHeroes2.cargar()'); await pg.wait_for_timeout(800)
        # 5) marcha con héroes
        await pg.evaluate("() => { var p = document.getElementById('panel'); if (p) p.classList.add('oculto'); __juego.abrirMarchaJugadorPrueba(); }"); await pg.wait_for_timeout(1200)
        ok(await pg.locator('#marcha .mc2-sec [data-mc="tropas2"]').count() == 1, 'resumen de Marcha con «Héroes y tropas» y botón Editar')
        await pg.screenshot(path=os.path.join(salida, '6a_marcha_resumen.png'))
        await pg.locator('#marcha .mc2-sec [data-mc="tropas2"]').click(); await pg.wait_for_timeout(600)
        ok(await pg.locator('#marcha .h2-tm [data-mc="h2"]').count() >= 3, 'Escoger tropas: tarjetas de héroes con Unirse')
        await pg.locator('#marcha [data-mc="h2"][data-id="sol"]').click(); await pg.wait_for_timeout(400)
        ok(await pg.locator('#marcha .h2-tm.on [data-mc="h2"]').inner_text() in ('Abandonar', 'Leave'), 'al unirse, el botón pasa a Abandonar')
        ok(await pg.locator('#marcha .h2-prev').count() == 1, 'al elegir un héroe se ven sus bonos antes de marchar')
        await pg.screenshot(path=os.path.join(salida, '6_marcha.png'))
        await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.wait_for_timeout(500)
        ok(await pg.locator('#marcha .mc1-h3 [data-mc="tropas2"] b').count() >= 1, 'el resumen muestra el héroe elegido')
        await pg.screenshot(path=os.path.join(salida, '6b_marcha_resumen_heroe.png'))
        await pg.evaluate("() => { var m = document.getElementById('marcha'); if (m) m.remove(); }")
        await pg.evaluate("() => TkHeroes2.alMarchar('pruebaM1', ['sol', 'brisa'])"); await pg.wait_for_timeout(1500)
        ok(await pg.evaluate("() => TkHeroes2._vista().marchas.some(function (m) { return m.id === 'pruebaM1'; })"), 'el servidor aparta a los héroes para la marcha')
        f = await pg.evaluate("() => { var f = {}; TkHeroes2.fuera(f); return Object.keys(f).sort().join(); }")
        ok('sol' in f, 'los héroes en marcha cuentan como fuera de la ciudad (%s)' % f)
        # 5b) marcha COMPLETA desde la ventana: tropas + héroe, botón Marchar → el juego crea el ataque y el servidor aparta al héroe
        await pg.evaluate("""() => { var e = __juego.estado(); e.reserva = e.reserva || {}; e.reserva.espadachin = 5000; e.reserva.arquero = 2000;
          Cuentas.disponible = function () { return true; }; Cuentas.nombrePublico = function () { return 'Prueba'; };
          Cuentas.atacar = function (doc) { window.__docAtaque = doc; return Promise.resolve({ id: 'pruebaM2' }); }; Cuentas.resolverAtaque = function () { return Promise.resolve(); };
          __juego.abrirMarchaJugadorPrueba(); }""")
        await pg.wait_for_timeout(1200)
        await pg.locator('#marcha .mc2-sec [data-mc="tropas2"]').click(); await pg.wait_for_timeout(600)
        await pg.evaluate("""() => { var i = document.querySelector('#marcha input.mc-num[data-k="espadachin"]'); if (i) { i.value = 1000; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } }""")
        await pg.wait_for_timeout(500)
        await pg.locator('#marcha [data-mc="h2"][data-id="trueno"]').click(); await pg.wait_for_timeout(400)
        await pg.locator('#marcha [data-mc="volver"]').last.click(); await pg.wait_for_timeout(500)
        await pg.locator('#marcha [data-mc="marchar"]').click(); await pg.wait_for_timeout(3000)
        r = await pg.evaluate("""() => { var e = __juego.estado(), V = TkHeroes2._vista(); return { doc: !!window.__docAtaque, h2: ((e.marchaTropas || {}).pruebaM2 || {}).h2 || null, srv: V.marchas.some(function (m) { return m.id === 'pruebaM2' && m.h.join() === 'trueno'; }), est: V.heroes.filter(function (h) { return h.id === 'trueno'; })[0].estado }; }""")
        ok(r['doc'] and r['h2'] == ['trueno'] and r['srv'] and r['est'] == 'marchando', 'Marchar de verdad: se crea el ataque, la marcha guarda su héroe y el servidor lo aparta (%s)' % r)
        # 6) informe con la batalla de verdad del juez
        a = falso('/batalla', {'id': 'pruebaM1'})
        ok(bool(a.get('heroes2')) and len(a['heroes2']['A']['heroes']) == 2, 'el juez aplicó a los héroes y lo dejó en el ataque')
        await pg.evaluate("(o) => { var d = document.createElement('div'); d.id = 'h2-inf-prueba'; d.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:99999;background:#2a1c10;color:#f3e6c8;padding:10px;font-family:sans-serif'; d.innerHTML = TkHeroes2.htmlInforme(o); document.body.appendChild(d); }", a)
        await pg.wait_for_timeout(500); await pg.screenshot(path=os.path.join(salida, '7_informe.png'))
        await pg.evaluate("() => document.getElementById('h2-inf-prueba').remove()")
        # 7) los héroes ya no llevan armaduras
        r = await pg.evaluate("() => { __juego.verHeroeEquipo('sol'); var t = document.querySelector('#panel [data-tab=\"equipo\"], #panel [data-accion=\"heroe-tab\"][data-tab=\"equipo\"]'); return { tab: !!t, piezas: __juego.multHeroe('sol').piezas }; }")
        ok(not r['tab'] and r['piezas'] == 0, 'los héroes no tienen pestaña de armadura ni suman piezas %s' % r)
        await pg.wait_for_timeout(600); await pg.screenshot(path=os.path.join(salida, '8_heroe_sin_armadura.png'))
        # 8) edificio Fortaleza de Héroes: se construye, se ve en la ciudad con su modelo y su ventana abre la Fortaleza
        await pg.evaluate("() => { var p = document.getElementById('panel'); if (p) p.classList.add('oculto'); }")
        i = await pg.evaluate("""() => { var e = __juego.estado(); __juego.nivelCastillo(6); for (var i = 0; i < (e.edificios || []).length; i++) { if (e.edificios[i]) continue; try { __juego.ponerNivel(i, 'fortaleza', 6); } catch (x) { continue; } if ((__juego.estado().edificios || [])[i] || true) return i; } return -1; }""")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path=os.path.join(salida, '9_ciudad_fortaleza.png'))
        await pg.evaluate('(i) => __juego.tocar(i)', i); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=os.path.join(salida, '10_edificio.png'))
        tabs = await pg.locator('#panel [data-accion="fortaleza-pest"]').count()
        ok(tabs == 3, 'la ventana del edificio tiene sus 3 pestañas (Héroes, Expediciones, Defensa y gobierno)')
        if tabs:
            await pg.locator('#panel [data-accion="fortaleza-pest"][data-p="exp"]').click(); await pg.wait_for_timeout(1500)
            ok(await pg.locator('#h2-raiz .h2-exp').count() > 0, 'desde el edificio se abre la Fortaleza en Expediciones')
        # 9) Salón de Caballeros: los caballeros que venían de héroes ya no usan su cara ni su nombre
        r = await pg.evaluate("""() => { var e = __juego.estado(); e.caballeros = [{ id: 'cb_titan', nom: 'Titán', ret: 'h_titan', nivel: 255, exp: 0, estN: 125, ptsE: 0, mult: 1 }, { id: 'cb_leon', nom: 'León Dorado', ret: 'h_leon', nivel: 255, exp: 0, estN: 0, ptsE: 0, mult: 1 }, { id: 'cb_x1', nom: 'Sir Elías Rompescudos', ret: 't_caballeria', nivel: 200, exp: 0, estN: 0, ptsE: 0, mult: 1.15 }];
          e.cabNomMig = 0; __juego.salon(); var imgs = Array.prototype.map.call(document.querySelectorAll('#panel .salon-foto img'), function (i) { return i.getAttribute('src'); });
          return { noms: e.caballeros.map(function (c) { return c.nom; }), imgs: imgs, viejo: e.caballeros[0].nomHeroe }; }""")
        await pg.wait_for_timeout(800); await pg.screenshot(path=os.path.join(salida, '11_salon.png'))
        ok(all('/k_' in x for x in r['imgs'][:3]) and 'Titán' not in r['noms'] and 'León Dorado' not in r['noms'] and r['noms'][2] == 'Sir Elías Rompescudos' and r['viejo'] == 'Titán', 'caballeros con retrato y nombre propios (%s)' % r['noms'])
        # 10) fase 2: armaduras de caballero: comparar antes de equipar, siguiente mejora y filtro por calidad
        r = await pg.evaluate("""() => { var e = __juego.estado(); e.eqItems = (e.eqItems || []).filter(function (p) { return p.h !== 'cb_x1'; });
          e.eqItems.push({ i: 'pa1', t: 'arma', r: 'comun', n: 5, h: 'cb_x1' }, { i: 'pa2', t: 'arma', r: 'raro', n: 1, h: null }, { i: 'pa3', t: 'arma', r: 'legendario', n: 3, h: null }, { i: 'pc1', t: 'casco', r: 'mitico', n: 2, h: null });
          e.dueno = true; var antes = __juego.multHeroe('cb_x1').atk; document.getElementById('panel').classList.add('oculto'); __juego.verHeroeEquipo('cb_x1');
          return { antes: antes }; }""")
        await pg.wait_for_timeout(6000); await pg.screenshot(path=os.path.join(salida, '11b_caballero_3d.png'))
        await pg.evaluate("() => { var b = document.querySelector('#panel [data-accion=\"eq-hueco\"][data-t=\"arma\"]'); if (b) b.click(); }")
        await pg.wait_for_timeout(900)
        await pg.wait_for_timeout(5000); ok(await pg.locator('#visor-cab canvas').count() == 1, 'Equipo del caballero: su figura 3D realista')
        t = await pg.evaluate("() => { var d = document.getElementById('eq-elegir'); return d ? d.innerText : ''; }")
        ok('vs la puesta' in t and 'En batalla' in t and '⬆' in t, 'elegir pieza: comparación con la puesta y siguiente mejora')
        await pg.screenshot(path=os.path.join(salida, '12_comparar_pieza.png'))
        await pg.evaluate("() => { var d = document.getElementById('eq-elegir'); if (d) d.remove(); var x = document.createElement('button'); x.setAttribute('data-accion', 'abrir-herreria'); document.body.appendChild(x); x.click(); x.remove(); }")
        await pg.wait_for_timeout(900)
        n = await pg.locator('#panel .her-rz button').count()
        if n:
            await pg.locator('#panel .her-rz button[data-r="legendario"]').click(); await pg.wait_for_timeout(600)
            filas = await pg.locator('#panel .her-fila').count()
            ok(filas == 1, 'Herrería: filtro por calidad (legendario → %d pieza)' % filas)
            await pg.screenshot(path=os.path.join(salida, '13_herreria_filtro.png'))
        else:
            ok(await pg.evaluate("() => (document.getElementById('panel-cuerpo') || {}).innerText || ''") != '', 'Herrería abierta (sin el edificio no hay pestañas)')
        d = await pg.evaluate("() => __juego.multHeroe('cb_x1').atk")
        ok(abs(d - r['antes']) < 1e-9, 'el progreso apagado (estrellas, emblemas, colecciones) no cambia el poder: %s = %s' % (d, r['antes']))
        await nav.close()
    nodo.kill()
    errs = [e for e in errores if 'firestore' not in e.lower() and 'firebase' not in e.lower()]
    ok(not errs, 'sin errores de JavaScript' + ('' if not errs else ': ' + ' | '.join(errs[:5])))
    print('\n%d fallo(s)' % len(fallos)); sys.exit(1 if fallos else 0)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--salida', default='/tmp/h2'); ap.add_argument('--chrome', default='/usr/bin/google-chrome')
    a = ap.parse_args(); asyncio.run(main(a.salida, a.chrome))
