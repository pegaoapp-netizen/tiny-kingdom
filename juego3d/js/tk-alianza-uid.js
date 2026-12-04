// v11.91 (Felix, grupo «Juego nuevo»):
//  1) «El UID debe ser más oscuro, no se ve casi, o más grande»: en Info del jugador el UID sale completo, oscuro y grande, con 📋 Copiar.
//  2) «El nombre de la alianza te pide 4 letras, sería muy difícil hacer una alianza»: la etiqueta (2 a 4 letras) se rellena sola con
//     el nombre (iniciales), se limpia sola (sin espacios, acentos ni símbolos) y, si ya existe otra alianza con esa etiqueta,
//     se busca una libre y se avisa, en vez de fallar.
(function () {
  var css = document.createElement('style');
  css.textContent = [
    '.pf-uid { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 2px; }',
    '.pf-uid-t { font-size: 13px; font-weight: 700; color: #2b1a08; opacity: 1; }',
    '.pf-uid-t code { font-size: 13px; font-weight: 800; color: #1a0f04; background: rgba(255,255,255,.55); border: 1px solid rgba(60,35,10,.35); padding: 1px 6px; border-radius: 5px; word-break: break-all; user-select: all; -webkit-user-select: all; }',
    '.pf-uid-copiar { font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 8px; border: 1px solid #7a4d17; background: #f6d98a; color: #3a2208; cursor: pointer; }',
    '.al-tag-ayuda { font-size: 12px; margin: 4px 0 0; opacity: .9; }'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* copiar el UID */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.pf-uid-copiar'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var u = b.getAttribute('data-uid') || '', ok = function () { var t = b.textContent; b.textContent = '✅'; setTimeout(function () { b.textContent = t; }, 1400); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(u).then(ok, function () { viejo(); }); return; } } catch (er) {}
    viejo();
    function viejo() { var ta = document.createElement('textarea'); ta.value = u; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (er) {} ta.remove(); }
  }, true);

  /* etiqueta de la alianza */
  function limpiar(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function desdeNombre(n) {
    var pal = String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
    var t = pal.length >= 2 ? pal.map(function (p) { return /^[0-9]+$/.test(p) ? p : p.charAt(0); }).join('') : (pal[0] || '');
    t = limpiar(t).slice(0, 4);
    if (t.length < 2) t = limpiar(pal.join('')).slice(0, 4);
    return t.length >= 2 ? t : '';
  }
  var tocada = false;
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el) return;
    if (el.id === 'al-tag') { var v = limpiar(el.value).slice(0, 4); if (v !== el.value) el.value = v; tocada = !!v; }
    else if (el.id === 'al-nombre') { var tg = document.getElementById('al-tag'); if (tg && (!tocada || !tg.value)) { tg.value = desdeNombre(el.value); tocada = false; } }
  }, true);

  function existe(tag) { return window.Cuentas && Cuentas.alianza ? Cuentas.alianza(tag).then(function (a) { return !!a; }).catch(function () { return false; }) : Promise.resolve(false); }
  function libreDesde(base) {
    var cand = [base]; for (var i = 1; i <= 9; i++) cand.push(base.slice(0, 3) + i);
    for (var j = 2; j <= 9; j++) cand.push(base.slice(0, 2) + j + j);
    function probar(k) { if (k >= cand.length) return Promise.resolve(''); var c = cand[k]; if (c.length < 2) return probar(k + 1); return existe(c).then(function (x) { return x ? probar(k + 1) : c; }); }
    return probar(0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-accion="al-crear"]'); if (!b) return;
    if (b.dataset.tagOk === '1') { b.dataset.tagOk = ''; return; } /* ya revisada: sigue el juego normal */
    var tg = document.getElementById('al-tag'), nm = document.getElementById('al-nombre'), er = document.getElementById('al-error'); if (!tg) return;
    var t = limpiar(tg.value).slice(0, 4) || desdeNombre(nm && nm.value); tg.value = t;
    if (t.length < 2) return; /* el juego explica el error */
    e.preventDefault(); e.stopPropagation(); b.disabled = true;
    libreDesde(t).then(function (l) {
      b.disabled = false;
      if (!l) { if (er) er.textContent = 'Esa etiqueta ya la usa otra alianza. Escribe otra (2 a 4 letras o números).'; return; }
      if (l !== t) { tg.value = l; tocada = true; if (er) er.textContent = '«' + t + '» ya la usa otra alianza. Te pusimos «' + l + '». Toca Crear otra vez (o cámbiala).'; return; }
      b.dataset.tagOk = '1'; b.click();
    });
  }, true);
})();
