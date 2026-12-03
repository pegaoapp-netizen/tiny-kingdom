// v11.20 (dueño, su foto de la Tienda): CABECERA DE LA TIENDA con el caballero, el título y el cofre de gemas (dibujo del dueño),
// y el reloj «Tiempo restante» que cuenta hasta la medianoche (cuando cambia el día).
(function () {
  function dosD(n) { return (n < 10 ? '0' : '') + n; }
  function falta() {
    var a = new Date(), m = new Date(a); m.setHours(24, 0, 0, 0);
    var s = Math.max(0, Math.floor((m - a) / 1000));
    return dosD(Math.floor(s / 3600)) + ':' + dosD(Math.floor(s / 60) % 60) + ':' + dosD(s % 60);
  }
  function cabecera(idioma) {
    var en = idioma === 'en';
    return '<div class="tt-cab"><img src="iconos/ui/tienda_cab' + (en ? '_en' : '') + '.webp?v=1120" alt="" draggable="false">' +
      (en ? '<div class="tt-tit">Shop</div>' : '') +
      '<div class="tt-reloj"><small>' + (en ? 'Time left:' : 'Tiempo restante:') + '</small><b data-tt-reloj>' + falta() + '</b><small>' + (en ? 'The offer ends soon!' : '¡La oferta termina pronto!') + '</small></div></div>';
  }
  setInterval(function () {
    var r = document.querySelectorAll('[data-tt-reloj]'); if (!r.length) return;
    var t = falta(); for (var i = 0; i < r.length; i++) r[i].textContent = t;
  }, 1000);
  window.TKTienda = { cabecera: cabecera };
})();
