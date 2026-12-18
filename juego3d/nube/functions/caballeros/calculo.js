// ARCHIVO GENERADO por caballeros/generar.js desde js/juego.js y js/datos.js. NO LO EDITES A MANO: cambia el juego y vuelve a generarlo.
'use strict';
/* crear(estado): estado = { caballeros: [...], heroes: { id: { nivel } }, eqItems: [...] } sacado del registro del servidor */
function crear(estado) {
var HEROES = [
  { id: 'sol', rareza: 'legendario', clase: 'infanteria', hab: 'grito', vida: 950, dano: 42, alcance: 1.7,
    look: { ropa: 0xe0b040, ropa2: 0xb8862a, sombrero: 'casco', arma: 'espada', capa: 0xd2463a } },
  { id: 'luna', rareza: 'legendario', clase: 'magia', hab: 'rayo', vida: 620, dano: 40, alcance: 7, distancia: true,
    look: { ropa: 0x6a3fb8, ropa2: 0x3f2672, pelo: 0x2a2030, peinado: 'largo', sombrero: 'bruja', arma: 'varita', ojos: 0x8a5ad8, capa: 0x3f2672 } },
  { id: 'ancla', rareza: 'legendario', clase: 'infanteria', hab: 'canon', vida: 1100, dano: 46, alcance: 1.8,
    look: { ropa: 0xb8302a, ropa2: 0x2a2320, pelo: 0xf0eee8, peinado: 'corto', barba: 0xf0eee8, sombrero: 'tricornio', arma: 'sable', capa: 0x7a1a14 } },
  { id: 'brisa', rareza: 'raro', clase: 'arquero', hab: 'lluvia', vida: 560, dano: 30, alcance: 8, distancia: true,
    look: { ropa: 0x2f8a5a, ropa2: 0x1f5a3a, pelo: 0xd2462a, peinado: 'trenza', arma: 'arco', ojos: 0x3a8a4a } },
  { id: 'chispa', rareza: 'raro', clase: 'infanteria', hab: 'bomba', vida: 700, dano: 32, alcance: 1.6,
    look: { ropa: 0x3a6fc0, ropa2: 0x8a5a33, pelo: 0x6a3a1a, peinado: 'mono', sombrero: 'gafas', arma: 'martillo' } },
  { id: 'roble', rareza: 'comun', clase: 'guardian', hab: 'escudo', vida: 1300, dano: 22, alcance: 1.5,
    look: { ropa: 0x7a5434, ropa2: 0x4a3420, pelo: 0xd86a2a, peinado: 'calvo', barba: 0xd86a2a, arma: 'hacha', escudo: 0x8a5a33 } },
  { id: 'trueno', rareza: 'comun', clase: 'infanteria', hab: 'golpe', vida: 900, dano: 30, alcance: 1.6,
    look: { ropa: 0xffd3b0, ropa2: 0x5a4a40, pelo: 0x2a2320, peinado: 'calvo', barba: 0x2a2320, sombrero: 'panuelo', arma: 'hacha2' } },
  { id: 'pluma', rareza: 'comun', clase: 'magia', hab: 'curar', vida: 600, dano: 18, alcance: 6, distancia: true,
    look: { ropa: 0xf2ece0, ropa2: 0xc9b896, pelo: 0xf0c860, peinado: 'largo', sombrero: 'capucha', arma: 'baston', ojos: 0x5a8ad8 } },
  // v6.41: héroes míticos (mucho más fuertes)
  { id: 'leon', rareza: 'mitico', clase: 'infanteria', hab: 'grito', vida: 2000, dano: 82, alcance: 1.8,
    look: { ropa: 0xe0b040, ropa2: 0x8a5a10, pelo: 0xd88a2a, peinado: 'corto', barba: 0xd88a2a, sombrero: 'casco', arma: 'espada', capa: 0x8a1a14 } },
  { id: 'fenix', rareza: 'mitico', clase: 'magia', hab: 'bomba', vida: 1250, dano: 78, alcance: 8, distancia: true,
    look: { ropa: 0xd8401e, ropa2: 0x7a1a0c, pelo: 0xffb030, peinado: 'largo', arma: 'varita', ojos: 0xffb030, capa: 0xffa020 } },
  { id: 'titan', rareza: 'mitico', clase: 'guardian', hab: 'escudo', vida: 2900, dano: 48, alcance: 1.6,
    look: { ropa: 0x6a7480, ropa2: 0x2a2f38, pelo: 0x9a9a9a, peinado: 'corto', barba: 0x9a9a9a, sombrero: 'casco', arma: 'hacha', escudo: 0xe0b040, capa: 0x2a2f38 } },
  { id: 'aguila', rareza: 'mitico', clase: 'arquero', hab: 'lluvia', vida: 1150, dano: 66, alcance: 10, distancia: true,
    look: { ropa: 0x1f3a6a, ropa2: 0xe0b040, pelo: 0xf0eee8, peinado: 'trenza', arma: 'arco', ojos: 0x3a8ad8, capa: 0xe0b040 } },
  // v11.49 (dueño): SIR NIEVE, héroe mítico de ataque del invierno. Un 20 % más fuerte que el más fuerte de antes (León Dorado). Sale cuando el dueño lo lance
  { id: 'sirnieve', rareza: 'mitico', clase: 'infanteria', hab: 'escudo', vida: 2800, dano: 62, alcance: 1.8,
    look: { ropa: 0x8fb4e0, ropa2: 0xdfe8f4, pelo: 0x3a2a20, peinado: 'corto', sombrero: 'casco', arma: 'espada', ojos: 0x5a9ae8, capa: 0xeaf2ff } },
  // v13.24 (dueño, con su retrato): REY NOEL, héroe mítico de ataque de la Navidad. Un 20 % más fuerte que Sir Nieve (el más fuerte de antes; dueño: «ponle 20 % más fuerte»). Va con el Juego del Rey Noel. Sale cuando el dueño lo lance
  { id: 'reynoel', rareza: 'mitico', clase: 'infanteria', hab: 'golpe', vida: 2640, dano: 108, alcance: 1.8,
    look: { ropa: 0xb01e22, ropa2: 0xe0b040, pelo: 0xeeeeee, peinado: 'trenza', barba: 0xf4f4f4, sombrero: 'casco', arma: 'espada', ojos: 0x3a8ad8, escudo: 0xe0b040, capa: 0xb01e22 } },
  // v13.59 (dueño: «unos héroes buenos de defensa»): BASTIÓN, héroe mítico de DEFENSA. Un 15 % más fuerte que Titán (el mejor defensor de antes). Sale cuando el dueño lo lance
  { id: 'bastion', rareza: 'mitico', clase: 'guardian', hab: 'escudo', vida: 3340, dano: 56, alcance: 1.6,
    look: { ropa: 0x4a5a6a, ropa2: 0x1e2630, pelo: 0x2a2320, peinado: 'corto', barba: 0x2a2320, sombrero: 'casco', arma: 'hacha', escudo: 0x3a7ad8, capa: 0x1e3a6a } }
];
var HEROE = {}; HEROES.forEach(function (h) { HEROE[h.id] = h; });
var EQ_KOC = { comun: { pct: 20, foe: 0 }, raro: { pct: 60, foe: 0 }, legendario: { pct: 120, foe: 3 }, mitico: { pct: 300, foe: 6 } };
var PROG_EQ = {
  estrellas: { activo: false, max: 5, cada: 0.05 },
  emblemas: { activo: false, max: 3, cada: 0.04 },
  colecciones: { activo: false, lista: { /* ejemplo: hierro_negro: { es: 'Hierro Negro', en: 'Black Iron', mult: 1.15 } */ } }
};
var ESTELAR_MAX = 125;
  var SET_ROL = { sol: 'ataque', ancla: 'ataque', chispa: 'ataque', trueno: 'ataque', brisa: 'ataque', fenix: 'ataque', aguila: 'ataque', reynoel: 'ataque', dragon: 'ataque', noel: 'ataque', nieve: 'ataque', roble: 'defensa', luna: 'defensa', pluma: 'defensa', titan: 'defensa', leon: 'defensa', sirnieve: 'defensa', bastion: 'defensa' };
  var BONO_ROL = { ataque: 3, defensa: 3 * 1.15 };
  function rolSet(set) { return SET_ROL[set] || (set ? 'ataque' : ''); }
  var SET_DRAGON = { id: 'dragon', emo: '🐉', es: 'Set Dragón Imperial', en: 'Imperial Dragon Set', temporada: 1, piezas: {
    arma: { id: 'dragon_arma', es: 'Espada Aliento de Dragón', en: 'Dragon Breath Sword', ran: ['Arma', 'Weapon'], atk: 745, asedio: 60, muro: 10 },
    guantes: { id: 'dragon_escudo', es: 'Égida de Escamas Negras', en: 'Black Scale Aegis', ran: ['Escudo', 'Shield'], vida: 848, foeAtk: 20 },
    casco: { id: 'dragon_casco', es: 'Yelmo del Soberano Dracónico', en: 'Helm of the Draconic Sovereign', ran: ['Casco', 'Helmet'], atk: 497, marcha: 25 },
    pechera: { id: 'dragon_armadura', es: 'Coraza de Fuego Eterno', en: 'Eternal Fire Cuirass', ran: ['Armadura', 'Armor'], vida: 707, foeVida: 20, heridos: 8 },
    botas: { id: 'dragon_botas', es: 'Grebas del Vuelo Imperial', en: 'Greaves of Imperial Flight', ran: ['Botas', 'Boots'], atk: 373, velMarcha: 45 },
    amuleto: { id: 'dragon_anillo', es: 'Sello del Trono de Fuego', en: 'Seal of the Fire Throne', ran: ['Anillo', 'Ring'], atk: 455, vida: 519, saqueo: 30, liq: 15 }
  }, bonos: [[2, { vida: 50, marcha: 15 }], [4, { atk: 80, foeAtk: 15 }], [6, { atk: 150, vida: 150, foeVida: 25 }]] };
  var SET_NOEL = { id: 'noel', emo: '🎅', es: 'Juego del Rey Noel', en: 'King Noel Set', temporada: 2, piezas: {
    arma: { id: 'noel_espada', es: 'Espada de la Estrella del Norte', en: 'North Star Sword', ran: ['Espada', 'Sword'], atk: 869, asedio: 70, muro: 12 },
    guantes: { id: 'noel_guantes', es: 'Guanteletes de Oro y Nieve', en: 'Gold and Snow Gauntlets', ran: ['Guantes', 'Gloves'], atk: 248, vida: 990, foeAtk: 23 },
    casco: { id: 'noel_casco', es: 'Yelmo de Astas Reales', en: 'Royal Antler Helm', ran: ['Casco', 'Helmet'], atk: 580, marcha: 29 },
    pechera: { id: 'noel_coraza', es: 'Coraza Escarlata del Rey', en: 'King\'s Scarlet Cuirass', ran: ['Armadura', 'Armor'], atk: 207, vida: 825, foeVida: 23, heridos: 10 },
    botas: { id: 'noel_botas', es: 'Botas del Trineo Veloz', en: 'Swift Sleigh Boots', ran: ['Botas', 'Boots'], atk: 435, velMarcha: 52 },
    amuleto: { id: 'noel_escudo', es: 'Escudo de la Estrella de Oro', en: 'Golden Star Shield', ran: ['Escudo', 'Shield'], atk: 538, vida: 613, saqueo: 35, liq: 18 }
  }, bonos: [[2, { vida: 58, marcha: 18 }], [4, { atk: 95, foeAtk: 18 }], [6, { atk: 175, vida: 175, foeVida: 29 }]] };
  var SET_NIEVE = { id: 'nieve', emo: '❄️', es: 'Juego de la Nieve Eterna', en: 'Eternal Snow Set', temporada: 3, piezas: {
    arma: { id: 'nieve_espada', es: 'Espada del Glaciar Eterno', en: 'Eternal Glacier Sword', ran: ['Espada', 'Sword'], atk: 1002, asedio: 81, muro: 14 },
    guantes: { id: 'nieve_garras', es: 'Garras de Hielo', en: 'Ice Claw Gauntlets', ran: ['Guantes', 'Gloves'], atk: 286, vida: 1140, foeAtk: 27 },
    casco: { id: 'nieve_casco', es: 'Yelmo del Copo Real', en: 'Royal Snowflake Helm', ran: ['Casco', 'Helmet'], atk: 667, marcha: 34 },
    pechera: { id: 'nieve_coraza', es: 'Coraza de Escarcha', en: 'Frost Cuirass', ran: ['Armadura', 'Armor'], atk: 240, vida: 952, foeVida: 27, heridos: 12 },
    botas: { id: 'nieve_botas', es: 'Botas de la Ventisca', en: 'Blizzard Boots', ran: ['Botas', 'Boots'], atk: 501, velMarcha: 60 },
    amuleto: { id: 'nieve_emblema', es: 'Emblema de la Nieve Eterna', en: 'Eternal Snow Emblem', ran: ['Emblema', 'Emblem'], atk: 621, vida: 707, saqueo: 41, liq: 21 }
  }, bonos: [[2, { vida: 67, marcha: 21 }], [4, { atk: 110, foeAtk: 21 }], [6, { atk: 210, vida: 202, foeVida: 34 }]] };
  var SETS_TEMP = { dragon: SET_DRAGON, noel: SET_NOEL, nieve: SET_NIEVE };
  function setTemp(s) { return s && Object.prototype.hasOwnProperty.call(SETS_TEMP, s) ? SETS_TEMP[s] : null; }
  function piezas() { return estado.eqItems || (estado.eqItems = []); }
  function esCab(id) { return typeof id === 'string' && id.indexOf('cb_') === 0; }
  function cab(id) { var l = estado.caballeros || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function multCab(c) { return c && +c.mult > 0 ? +c.mult : 1; }
  function multCabId(id) { return esCab(id) ? multCab(cab(id)) : 1; }
  function setDe(id) { return esCab(id) ? (HEROE[id.slice(3)] ? id.slice(3) : '') : id; }
  function liderOk(id) { return !!id && (esCab(id) ? !!cab(id) : !!(estado.heroes && estado.heroes[id])); }
  function nivelHeroe(id) { if (esCab(id)) { var c = cab(id); return c ? (c.nivel || 1) + 2 * (c.estN || 0) : 0; } var e = estado.heroes[id]; return e ? (e.nivel || 1) : 0; }
  function piezasDe(id) { if (!esCab(id)) return []; /* heroes-v2 (dueño): las armaduras son solo de los caballeros; los héroes nunca suman piezas */ return piezas().filter(function (p) { return p.h === id; }); }
  function factorProgPieza(p) { var P = typeof PROG_EQ !== 'undefined' ? PROG_EQ : null, f = 1; if (!P || !p) return 1;
    if (P.estrellas && P.estrellas.activo && p.est > 0) f *= 1 + Math.min(P.estrellas.max, p.est) * P.estrellas.cada;
    if (P.emblemas && P.emblemas.activo && Array.isArray(p.emb)) f *= 1 + Math.min(P.emblemas.max, p.emb.length) * P.emblemas.cada;
    if (P.colecciones && P.colecciones.activo && p.col && P.colecciones.lista[p.col]) f *= P.colecciones.lista[p.col].mult || 1;
    return f; }
  function multiplicadoresHeroe(id, modo) {
    var r = { atk: 0, vida: 0, foeAtk: 0, foeVida: 0, heridos: 0, combate: 0, piezas: 0, set: 0, asedio: 0, muro: 0, marcha: 0, velMarcha: 0, saqueo: 0, liq: 0, dragon: 0, noel: 0, nieve: 0 };
    if (!liderOk(id)) return r; var sid = setDe(id); /* v10.69: también caballeros */
    r.combate = nivelHeroe(id) * 3; r.atk += r.combate * 0.5; r.vida += r.combate * 0.25;
    var pz = piezasDe(id); r.piezas = pz.length;
    pz.forEach(function (p) { var sube = (1 + 0.1 * ((p.n || 1) - 1)) * factorProgPieza(p); /* v11.03: progreso futuro (apagado = ×1) */
      var st = setTemp(p.s); if (st && st.piezas[p.t]) { var dg = st.piezas[p.t]; r.atk += (dg.atk || 0) * sube; r.vida += (dg.vida || 0) * sube; r.foeAtk += dg.foeAtk || 0; r.foeVida += dg.foeVida || 0; r.asedio += dg.asedio || 0; r.muro += dg.muro || 0; r.marcha += dg.marcha || 0; r.velMarcha += dg.velMarcha || 0; r.saqueo += dg.saqueo || 0; r.liq += dg.liq || 0; r.heridos += (dg.heridos || 0) / 100; r[st.id] = (r[st.id] || 0) + 1; return; } /* v11.47: Set Dragón y Juego del Rey Noel */
      var e = EQ_KOC[p.r] || EQ_KOC.comun, suyo = (p.s && p.s === sid) ? 1.15 : 1; /* v10.46: su propio juego da un 15 % más */ r.atk += e.pct * sube * suyo; r.vida += e.pct * sube * suyo; r.foeAtk += e.foe; r.foeVida += e.foe; });
    var deSet = pz.filter(function (p) { return p.s === sid; }).length; r.set = deSet;
    if (deSet >= 2) r.vida += 15;
    if (deSet >= 4) r.atk += 25;
    if (deSet >= 6) { r.foeAtk += 15; r.foeVida += 15; r.heridos += 0.1; }
    Object.keys(SETS_TEMP).forEach(function (s) { SETS_TEMP[s].bonos.forEach(function (b) { if ((r[s] || 0) >= b[0]) for (var k in b[1]) r[k] += b[1][k]; }); }); // v7.84: bonos de conjunto 2/4/6 (v11.47: de cada set especial)
    var cuentaRol = { ataque: 0, defensa: 0 }; pz.forEach(function (p) { if (!p.s || (p.s !== sid && !setTemp(p.s))) return; /* v10.46: el bono de rol solo en su héroe */ var ro = rolSet(p.s), sb = 1 + 0.1 * ((p.n || 1) - 1); cuentaRol[ro]++; if (ro === 'ataque' && modo !== 'def') r.atk += BONO_ROL.ataque * sb; else if (ro === 'defensa' && modo === 'def') { r.vida += BONO_ROL.defensa * sb; r.foeAtk += BONO_ROL.defensa * sb * 0.5; } }); /* v8.49 */
    if (cuentaRol.ataque >= 6 && modo !== 'def') r.atk += 10; if (cuentaRol.defensa >= 6 && modo === 'def') { r.vida += 11.5; r.foeAtk += 5.75; } r.rolA = cuentaRol.ataque; r.rolD = cuentaRol.defensa;
    var muC = multCabId(id); if (muC !== 1) { r.atk *= muC; r.vida *= muC; r.combate *= muC; r.marcha *= muC; } /* v10.77: el caballero más nuevo pega y aguanta más */
    /* v13.59 (dueño: «un caballero de defensa, un caballero bueno de ataque»): PAPEL del caballero. Defensa: ×1,5 vida y protección al defender, ½ ataque al atacar.
       Ataque: ×1,5 ataque al atacar, ½ vida y protección al defender. Sin papel: como siempre. El juez usa esta misma cuenta (caballeros/calculo.js). */
    var rolC = esCab(id) && cab(id) ? cab(id).rol : null;
    if (rolC === 'def') { if (modo === 'def') { r.vida *= 1.5; r.foeAtk *= 1.5; } else r.atk *= 0.5; }
    else if (rolC === 'atk') { if (modo === 'def') { r.vida *= 0.5; r.foeAtk *= 0.5; } else r.atk *= 1.5; }
    return r;
  }
  function sumarComandantes(m, lista, modo) { lista.forEach(function (x, i) { var mx = multiplicadoresHeroe(x, modo), pe = i === 0 ? 0.5 : 0.25; m.atk += mx.atk * pe; m.vida += mx.vida * pe; m.foeAtk += mx.foeAtk * pe; m.foeVida += mx.foeVida * pe; m.combate = Math.max(m.combate, mx.combate); }); return m; }
  return { multiplicadoresHeroe: multiplicadoresHeroe, sumarComandantes: sumarComandantes, liderOk: liderOk, esCab: esCab, HEROE: HEROE, ESTELAR_MAX: ESTELAR_MAX };
}
module.exports = { crear: crear };
