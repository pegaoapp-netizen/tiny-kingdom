/* Brother Kingdom · FICHA DE DEFENSA PARA EL SERVIDOR (v10.37).
 * Error del dueño: «cuando ataco una ciudad solo aparecen determinados tipos y cantidades de tropas defensoras».
 * Causa: el servidor peleaba con la ficha PÚBLICA del defensor (aldeas/{uid}.espia). Si esa ficha no traía tropas (las cuentas del equipo
 * la publican oculta, y si la nube rechazaba la ficha completa el juego la volvía a subir sin tropas), el servidor se inventaba un ejército
 * de 5 tipos fijos a partir de una «defensa» limitada a 100 millones. Además cada tipo se cortaba en 1.000 millones.
 * Ahora cada jugador guarda también defensas/{uid}: todas sus tropas, cuáles están fuera y por qué. Solo la lee el servidor (nadie más),
 * así no se pierde nada aunque la ficha pública esté oculta. */
(function () {
  function db() { return window.firebase && firebase.apps && firebase.apps.length ? firebase.firestore() : null; }
  function uid() { try { var u = firebase.auth().currentUser; return u ? u.uid : null; } catch (e) { return null; } }
  function limpio(m) { var o = {}; Object.keys(m || {}).slice(0, 40).forEach(function (k) { var v = Math.floor(+m[k] || 0); if (v > 0 && /^[a-z_]{2,30}$/.test(k)) o[k] = Math.min(v, 1e12); }); return o; }
  function publicar(d) {
    var b = db(), yo = uid(); if (!b || !yo || !d) return Promise.resolve();
    var f = d.fuera || {};
    var doc = { t: Date.now(), off: !!d.off, villa: Math.max(0, Math.min(9, Math.floor(+d.villa || 0))), disp: limpio(d.disp), her: limpio(d.her), ref: limpio(d.ref), inv: limpio(d.inv),
      fuera: { marcha: limpio(f.marcha), guarnicion: limpio(f.guarnicion), regreso: limpio(f.regreso), pve: limpio(f.pve) } };
    return b.collection('defensas').doc(yo).set(doc).catch(function (e) { try { console.warn('No se pudo guardar la ficha de defensa:', e && (e.code || e.message)); } catch (x) {} });
  }
  window.TkDefensa = { publicar: publicar };
})();
