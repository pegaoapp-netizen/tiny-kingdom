/* Brother Kingdom · ALEMÁN (Deutsch) — v13.67, pedido del dueño (un jugador de Alemania: «no me traduce el juego al alemán»).
 * Cómo funciona: cuando el jugador elige «Deutsch», el juego trabaja en inglés por dentro (así lo que aún no está traducido
 * sale en inglés, no en español) y este archivo cambia en pantalla cada texto inglés que tenga su traducción en DE.
 * Se traduce por partes: parte 1 = menús, botones, edificios, tropas y recursos. Para traducir más, solo hay que
 * agregar líneas 'English': 'Deutsch' a la lista DE (el texto inglés exacto que sale en el juego).
 * No toca los mensajes del chat, los nombres de los jugadores ni lo que se escribe en las cajas de texto. */
(function () {
  'use strict';
  var DE = {
    /* --- barra de abajo y menús --- */
    'Campaign': 'Kampagne', 'Heroes': 'Helden', 'Inventory': 'Inventar', 'Buildings': 'Gebäude', 'Shop': 'Laden', 'Alliance': 'Allianz', 'World': 'Welt',
    'Wave': 'Welle', 'Castle': 'Burg', 'TROOPS': 'TRUPPEN', 'SUMMON': 'BESCHWÖREN', 'Play!': 'Spielen!', 'Continue game': 'Spiel fortsetzen', 'New game': 'Neues Spiel',
    'The Ogre Boss is coming!': 'Der Oger-Boss kommt!', 'Wave cleared!': 'Welle geschafft!', 'Victory!': 'Sieg!', 'Keep playing (endless waves)': 'Weiterspielen (endlose Wellen)',
    'The castle has fallen': 'Die Burg ist gefallen', 'Try again': 'Nochmal versuchen', 'Build': 'Bauen', 'Troops': 'Truppen', 'Summon': 'Beschwören', 'Settings': 'Einstellungen',
    'Upgrade': 'Verbessern', 'Level': 'Stufe', 'Max level': 'Höchststufe', 'Train': 'Ausbilden', 'Training': 'Ausbildung', 'Nobody in training.': 'Niemand in Ausbildung.',
    'Not enough coins.': 'Nicht genug Gold.', 'Not enough gems.': 'Nicht genug Edelsteine.', 'Building...': 'Wird gebaut...', 'Pick a glowing plot': 'Wähle ein leuchtendes Feld',
    'Cancel': 'Abbrechen', 'Health': 'Leben', 'Damage': 'Schaden', 'Range': 'Reichweite', 'Makes': 'Erzeugt', 'Capacity': 'Kapazität', 'Trains faster': 'Bildet schneller aus',
    'Train without limit': 'Ohne Limit ausbilden', 'Summon 3 random troops': '3 zufällige Truppen beschwören', 'Sound': 'Ton', 'Music': 'Musik', 'Language': 'Sprache', 'Speed': 'Tempo',
    'Testing tool (owner only)': 'Testwerkzeug (nur Besitzer)', 'Delete save and start over': 'Spielstand löschen und neu beginnen', 'Game saved': 'Spiel gespeichert',
    'Username': 'Benutzername', 'Password': 'Passwort', 'Repeat password': 'Passwort wiederholen', 'Sign in': 'Anmelden', 'Create new account': 'Neues Konto erstellen',
    'I have an account': 'Ich habe ein Konto', 'Play without account': 'Ohne Konto spielen', 'Tasks to level up': 'Aufgaben zum Aufsteigen', '🔒 Finish the tasks to upgrade': '🔒 Erledige die Aufgaben zum Verbessern',
    'Materials to level up': 'Materialien zum Aufsteigen', '⚔️ ON': '⚔️ AN', '⚔️ OFF': '⚔️ AUS', 'Troops defend': 'Truppen verteidigen', '🔬 Research': '🔬 Forschung',
    'Mailbox': 'Postfach', '📬 Mailbox': '📬 Postfach', 'You have no new messages.': 'Du hast keine neuen Nachrichten.', 'Read': 'Gelesen', 'Older versions': 'Ältere Versionen',
    'Resources': 'Rohstoffe', 'Speed-ups': 'Beschleuniger', 'Income': 'Einkommen', 'Gear': 'Ausrüstung', 'Other': 'Sonstiges', 'Nothing here yet.': 'Hier ist noch nichts.',
    'Not equipped': 'Nicht ausgerüstet', 'What you have stored right now.': 'Was du gerade gelagert hast.', '🌀 Use portal': '🌀 Portal benutzen', 'Terrain': 'Gelände', 'Coordinates': 'Koordinaten',
    'Occupied by': 'Besetzt von', 'Free': 'Frei', '🌀 Relocate': '🌀 Umziehen', '🚩 Occupy': '🚩 Besetzen', 'Your kingdom': 'Dein Königreich', 'Barbarian village': 'Barbarendorf',
    'Carts': 'Karren', 'Carts at max level': 'Karren auf Höchststufe', 'Build a Market to train carts.': 'Baue einen Markt, um Karren auszubilden.', '🛒 Collect': '🛒 Einsammeln',
    'Nothing to collect here yet.': 'Hier gibt es noch nichts einzusammeln.', 'Alliance requests': 'Allianz-Anfragen', '🛡️ Troops to defend': '🛡️ Truppen zur Verteidigung', '⚔️ Troops to attack': '⚔️ Truppen zum Angriff',
    '📦 Ask for resources': '📦 Rohstoffe anfragen', 'Amount': 'Menge', '📣 Ask': '📣 Anfragen', 'Your request': 'Deine Anfrage', 'Nobody has donated yet.': 'Noch hat niemand gespendet.',
    '✅ Request complete!': '✅ Anfrage erfüllt!', 'Remove': 'Entfernen', 'Send troops': 'Truppen schicken', 'Donate': 'Spenden', 'to defend': 'zur Verteidigung', 'to attack': 'zum Angriff',
    'No requests right now.': 'Gerade keine Anfragen.', 'troops': 'Truppen', 'Sign out': 'Abmelden', 'Loading...': 'Lädt...', 'Saved to the cloud ☁️': 'In der Cloud gespeichert ☁️',
    'Signed in as': 'Angemeldet als', 'Sign in or create account': 'Anmelden oder Konto erstellen', 'Wrong username or password.': 'Falscher Benutzername oder Passwort.',
    'Too many tries. Wait a bit.': 'Zu viele Versuche. Warte kurz.', 'Something went wrong. Try again.': 'Etwas ist schiefgelaufen. Versuch es nochmal.', 'Passwords do not match.': 'Die Passwörter stimmen nicht überein.',
    'Infinite gems': 'Unendlich Edelsteine', 'gold': 'Gold', 'food': 'Nahrung', 'wood': 'Holz', 'stone': 'Stein', 'iron': 'Eisen', 'gems': 'Edelsteine', 'Runic amethyst': 'Runen-Amethyst',
    'Costs': 'Kosten', 'Infinite resources': 'Unendlich Rohstoffe', '🚧 A Barricade was broken!': '🚧 Eine Barrikade wurde zerstört!', 'wooden': 'aus Holz', 'Your troop': 'Deine Truppe', 'Enemy': 'Feind',
    'Hero: heals slowly over time': 'Held: heilt langsam mit der Zeit', 'Hungry: hits weaker': 'Hungrig: schlägt schwächer', 'Armor': 'Rüstung', 'Upgrade armor': 'Rüstung verbessern',
    'Defense': 'Verteidigung', 'Coming:': 'Bald:', 'Waves won': 'Gewonnene Wellen', 'Daily chest': 'Tägliche Truhe', 'Your items': 'Deine Gegenstände', 'Use': 'Benutzen', 'Open': 'Öffnen', 'Buy': 'Kaufen',
    'Recruit hero': 'Held anwerben', '🎁 Free today': '🎁 Heute gratis', 'TEAM': 'TEAM', '➕ Add to team': '➕ Zum Team hinzufügen', '➖ Remove from team': '➖ Aus dem Team entfernen',
    'Level up': 'Aufsteigen', '⭐ Raise star': '⭐ Stern erhöhen', 'Shards': 'Splitter', 'Power': 'Macht', '🔒 Get it by recruiting': '🔒 Durch Anwerben erhalten',
    'Common': 'Gewöhnlich', 'Rare': 'Selten', 'Legendary': 'Legendär', 'Mythic': 'Mythisch', 'Infantry': 'Infanterie', 'Archer': 'Bogenschütze', 'Magic': 'Magie', 'Guardian': 'Wächter',
    '⬅ Back': '⬅ Zurück', 'Back': 'Zurück', 'Result': 'Ergebnis', '★ Max stars': '★ Maximale Sterne', '📣 Reinforcements': '📣 Verstärkung', '📣 Ask for reinforcements': '📣 Verstärkung anfordern',
    'Remove request': 'Anfrage entfernen', 'Asking for help': 'Bittet um Hilfe', '🛡️ Reinforce': '🛡️ Verstärken', 'Reinforcements in your kingdom': 'Verstärkung in deinem Königreich',
    'Your reinforcements sent': 'Deine gesendete Verstärkung', 'Send back': 'Zurückschicken', 'Call back': 'Zurückrufen', '🛡️ Send reinforcements': '🛡️ Verstärkung schicken',
    'Wait until the wave ends.': 'Warte, bis die Welle vorbei ist.', 'Choose at least one troop.': 'Wähle mindestens eine Truppe.', 'Your troops are coming home.': 'Deine Truppen kehren heim.',
    'No reinforcements yet.': 'Noch keine Verstärkung.', 'Enter': 'Betreten', '🏰 Welcome to your city!': '🏰 Willkommen in deiner Stadt!', '🛡️ Armor': '🛡️ Rüstung', 'Max': 'Max',
    'Finish now': 'Jetzt fertigstellen', '💎 Done!': '💎 Fertig!', 'Raise a star to continue': 'Erhöhe einen Stern, um weiterzumachen', 'Weapon': 'Waffe', 'Helmet': 'Helm', 'Chestplate': 'Brustpanzer',
    'Gloves': 'Handschuhe', 'Shield': 'Schild', 'Boots': 'Stiefel', 'Amulet': 'Amulett', 'of iron': 'aus Eisen', 'of silver': 'aus Silber', 'of the sun': 'der Sonne', 'mythic': 'mythisch',
    '⚡ Quick equip': '⚡ Schnell ausrüsten', 'Unequip all': 'Alles ablegen', 'Empty': 'Leer', 'Equip': 'Ausrüsten', 'Melt': 'Einschmelzen', 'Cooldown': 'Abklingzeit',
    'No free pieces to equip.': 'Keine freien Teile zum Ausrüsten.', '⚡ Gear equipped': '⚡ Ausrüstung angelegt',
    /* --- chat --- */
    'Chat': 'Chat', 'Global': 'Global', 'Guild': 'Gilde', 'Private': 'Privat', 'Write a message…': 'Schreib eine Nachricht…', 'Send': 'Senden', 'Join a guild to talk with it.': 'Tritt einer Gilde bei, um mit ihr zu reden.',
    'No messages yet. Say hi!': 'Noch keine Nachrichten. Sag Hallo!', 'Block': 'Blockieren', 'Unblock': 'Entsperren', 'Report': 'Melden', 'Delete': 'Löschen', 'You': 'Du', 'Translate': 'Übersetzen', 'See original': 'Original ansehen',
    /* --- mundo, ataques y defensa --- */
    'Move my kingdom here': 'Mein Königreich hierher verlegen', 'You cannot move during a wave.': 'Während einer Welle kannst du nicht umziehen.', 'Move your kingdom?': 'Königreich verlegen?',
    'You see the attacker strength': 'Du siehst die Stärke des Angreifers', 'What do you want to do?': 'Was möchtest du tun?', 'Defend': 'Verteidigen', 'Use portal': 'Portal benutzen',
    'Tap to defend your city': 'Tippe, um deine Stadt zu verteidigen', 'Watch': 'Beobachten', 'Watch post': 'Wachposten', 'Incoming attacks': 'Ankommende Angriffe', 'Your marches': 'Deine Märsche',
    'All quiet for now.': 'Im Moment ist alles ruhig.', 'Speed up': 'Beschleunigen', '✅ Done!': '✅ Fertig!', 'Speed up training': 'Ausbildung beschleunigen', 'Trade': 'Handeln', 'Forge': 'Schmiede',
    'Market square': 'Marktplatz', 'Trade resources': 'Rohstoffe handeln', 'You give': 'Du gibst', 'You get': 'Du bekommst', 'Send to your guild': 'An deine Gilde senden', 'To': 'An', '📦 Send': '📦 Senden',
    'Join a guild to send resources.': 'Tritt einer Gilde bei, um Rohstoffe zu senden.', 'Nobody else is in your guild.': 'Sonst ist niemand in deiner Gilde.', 'Choose what to send.': 'Wähle, was du senden willst.',
    'Weapons': 'Waffen', 'Build a Forge to make weapons.': 'Baue eine Schmiede, um Waffen herzustellen.', 'Plains': 'Ebene', 'Forest': 'Wald', 'Hill': 'Hügel', 'Lake': 'See', 'Mountain': 'Berg',
    'Guardians': 'Wächter', 'Abandon': 'Aufgeben', 'Attack and take it': 'Angreifen und einnehmen', 'Conquer': 'Erobern', 'The guardians held.': 'Die Wächter haben gehalten.', 'Attack the camp': 'Das Lager angreifen',
    'The goblins held.': 'Die Goblins haben gehalten.', 'Demolish': 'Abreißen', 'Yes, demolish': 'Ja, abreißen', 'Collect': 'Einsammeln', 'Free field': 'Freies Feld', 'Free plot': 'Freier Bauplatz',
    'No free fields.': 'Keine freien Felder.', 'Collect all': 'Alles einsammeln', 'Skip': 'Überspringen', 'Back to map': 'Zurück zur Karte', 'Defeat': 'Niederlage', 'Attack': 'Angriff', 'Attack!': 'Angriff!',
    /* --- héroes --- */
    'Attributes': 'Eigenschaften', 'Skills': 'Fähigkeiten', 'Talent': 'Talent', 'Extra damage': 'Zusatzschaden', 'Duration': 'Dauer', 'Jumps': 'Sprünge', 'Splash': 'Flächenschaden', 'Per arrow': 'Pro Pfeil',
    'Radius': 'Radius', 'Damage taken': 'Erlittener Schaden', 'Stun': 'Betäubung', 'Heal': 'Heilung', 'Hero damage': 'Heldenschaden', 'Hero health': 'Heldenleben', 'Strong arm': 'Starker Arm',
    'The hero hits harder.': 'Der Held schlägt härter zu.', 'Sharp eye': 'Scharfes Auge', 'More damage and more range.': 'Mehr Schaden und mehr Reichweite.', 'Quick mind': 'Schneller Geist',
    'Their power recharges faster.': 'Ihre Kraft lädt schneller auf.', 'Rock skin': 'Felsenhaut', 'The hero lasts much longer.': 'Der Held hält viel länger durch.', 'Books': 'Bücher', 'Stars': 'Sterne',
    'Raise': 'Erhöhen', 'Get more': 'Mehr holen', 'Go': 'Los', 'Claim': 'Abholen', 'Claim!': 'Abholen!', 'Daily offer': 'Tagesangebot', 'Exchange': 'Tauschen', 'Recruit': 'Anwerben', 'Waves': 'Wellen',
    'Rewards every day in the Chest': 'Jeden Tag Belohnungen in der Truhe', 'Experience books': 'Erfahrungsbücher', 'Details': 'Details', 'Finish': 'Fertigstellen', 'Research': 'Forschung',
    'Rank': 'Rang', 'Finish training': 'Ausbildung fertigstellen', 'Growth': 'Wachstum', 'Economy': 'Wirtschaft', 'Battle': 'Kampf', 'Now': 'Jetzt', 'Next': 'Nächste',
    'Build an Academy to research.': 'Baue eine Akademie, um zu forschen.', '📜 Open research': '📜 Forschung öffnen', 'World map': 'Weltkarte', 'Loading the map...': 'Karte wird geladen...',
    'Your crew': 'Deine Crew', 'Other kingdoms': 'Andere Königreiche', 'Barbarians': 'Barbaren', 'No crew': 'Keine Crew', 'Create crew': 'Crew gründen', 'Crew name (3 to 24)': 'Crew-Name (3 bis 24)',
    'Tag (2 to 4 letters)': 'Kürzel (2 bis 4 Buchstaben)', 'Create': 'Erstellen', 'Crews to join': 'Crews zum Beitreten', 'Join': 'Beitreten', 'Leave crew': 'Crew verlassen', 'Leader': 'Anführer',
    'See on map': 'Auf der Karte ansehen', 'That tag is taken. Pick another.': 'Dieses Kürzel ist vergeben. Wähle ein anderes.', 'You left the crew.': 'Du hast die Crew verlassen.',
    'That crew no longer exists.': 'Diese Crew gibt es nicht mehr.', 'Beds': 'Betten', '💚 To the infirmary': '💚 Ins Lazarett', '⚔️ Attack': '⚔️ Angriff', '⚔️ Attack with all my troops!': '⚔️ Mit allen Truppen angreifen!',
    'Your army': 'Deine Armee', 'Their defense (approx.)': 'Ihre Verteidigung (ca.)', 'Loot if you win (up to)': 'Beute bei Sieg (bis zu)', '😀 Easy': '😀 Leicht', '😐 Even': '😐 Ausgeglichen', '😬 Hard': '😬 Schwer',
    'You need an account to attack.': 'Du brauchst ein Konto, um anzugreifen.', '⚔️ Battle in progress!': '⚔️ Kampf läuft!', 'Attack report': 'Angriffsbericht', '🛡️ Your defense held!': '🛡️ Deine Verteidigung hat gehalten!',
    'You got a 30-minute protection.': 'Du hast 30 Minuten Schutz bekommen.', 'Got it': 'Verstanden', 'Graphics quality': 'Grafikqualität', 'High': 'Hoch', 'Low (faster)': 'Niedrig (schneller)',
    '🏰 Upgrade castle': '🏰 Burg verbessern', 'Gate towers': 'Tortürme', 'Lv': 'St.', 'Lv ': 'St. ', 'Extra castle health': 'Zusätzliches Burgleben', 'You do not have a Wall yet.': 'Du hast noch keine Mauer.',
    'What is Power?': 'Was ist Macht?', 'the last one!': 'die letzte!', 'PAUSED': 'PAUSE', 'Tap ▶ to continue': 'Tippe ▶ zum Weitermachen', 'enemies': 'Feinde', 'Time': 'Zeit',
    'Delete my account': 'Mein Konto löschen', 'Delete forever': 'Für immer löschen', 'Your account was deleted.': 'Dein Konto wurde gelöscht.', 'Privacy': 'Datenschutz', "What's new!": 'Neuigkeiten!',
    "Let's play!": 'Los gehts!', 'Account': 'Konto', 'Your email': 'Deine E-Mail', 'Guest player': 'Gastspieler', 'ON': 'AN', 'OFF': 'AUS', 'Graphics': 'Grafik', 'Quality': 'Qualität',
    'Low': 'Niedrig', 'Medium': 'Mittel', 'Day and night': 'Tag und Nacht', 'Day': 'Tag', 'Night': 'Nacht', 'Weather': 'Wetter', 'Rain': 'Regen', 'Snow': 'Schnee', 'Off': 'Aus', 'Server': 'Server',
    'Change': 'Ändern', 'Restart the game': 'Spiel neu starten', 'Restart': 'Neu starten', 'Your name': 'Dein Name', 'Backup': 'Sicherung', 'Restore': 'Wiederherstellen', 'OK': 'OK', 'Close': 'Schließen',
    'Lucky': 'Glück', 'Premium Lucky': 'Premium-Glück', 'Open 1': '1 öffnen', 'Open 9': '9 öffnen', 'Open 50': '50 öffnen', 'You won!': 'Gewonnen!', 'New board': 'Neues Brett',
    'Tap to see everything': 'Tippe, um alles zu sehen', 'Not enough tokens.': 'Nicht genug Chips.', 'Quests': 'Aufgaben', 'Quest complete': 'Aufgabe erfüllt', 'Recommended': 'Empfohlen',
    /* --- edificios --- */
    'Farm': 'Bauernhof', 'Sawmill': 'Sägewerk', 'Gold mine': 'Goldmine', 'Quarry': 'Steinbruch', 'Barracks': 'Kaserne', 'Stable': 'Stall', 'Archery range': 'Schießstand', 'Keep': 'Turm',
    'Academy': 'Akademie', 'Infirmary': 'Lazarett', 'Warehouse': 'Lagerhaus', 'Market': 'Markt', 'Watchtower': 'Wachturm', 'Cottage': 'Hütte', 'Embassy': 'Botschaft', 'Rally point': 'Sammelplatz',
    'Knights Hall': 'Ritterhalle', 'Heroes Fortress': 'Heldenfestung', 'Wall': 'Mauer', 'Gallery': 'Galerie', 'Smithy': 'Schmiede',
    /* --- tropas --- */
    'Swordsman': 'Schwertkämpfer', 'Cavalry': 'Kavallerie', 'Paladin Hero': 'Paladin-Held', 'Scout': 'Späher', 'Militia': 'Miliz', 'Light rider': 'Leichter Reiter', 'Heavy cavalry': 'Schwere Kavallerie',
    'Crossbowman': 'Armbrustschütze', 'Longbowman': 'Langbogenschütze', 'Elite Marksman': 'Elite-Schütze', 'Ballista': 'Balliste', 'Battering ram': 'Rammbock', 'Catapult': 'Katapult', 'Siege tower': 'Belagerungsturm',
    'Royal Sentinel': 'Königlicher Wächter', 'Crimson Oracle': 'Purpurnes Orakel', 'Silent Shade': 'Stiller Schatten', 'Dawn Archers': 'Morgenrot-Bogenschützen', 'Night Darts': 'Nachtpfeile', 'Iron Chariot': 'Eiserner Streitwagen',
    'Breach Tower': 'Breschturm', 'Royal Flamethrower': 'Königlicher Flammenwerfer', 'Blade Chariot': 'Klingenwagen', 'Shield Wall': 'Schildwall', 'Ember Trebuchet': 'Glut-Tribok', 'Abyss Paladin': 'Abgrund-Paladin',
    'Abyss Warrior': 'Abgrund-Krieger', 'Siege Dragon': 'Belagerungsdrache', 'Cart': 'Karren',
    /* --- recursos --- */
    'Gold': 'Gold', 'Food': 'Nahrung', 'Wood': 'Holz', 'Stone': 'Stein', 'Iron': 'Eisen', 'Gems': 'Edelsteine', 'More': 'Mehr', 'Population': 'Bevölkerung', 'Profile': 'Profil'
  };
  window.TK_DE_TEXTOS = DE;

  function activo() { return !!window.TK_DE; }
  var NO = { INPUT: 1, TEXTAREA: 1, SCRIPT: 1, STYLE: 1, SELECT: 1, OPTION: 1, CANVAS: 1 };
  /* los mensajes del chat y los nombres de jugadores no se tocan */
  function prohibido(el) { for (var i = 0; el && i < 6; i++, el = el.parentElement) { if (NO[el.tagName] || (el.classList && (el.classList.contains('chat-t') || el.classList.contains('chat-quien') || el.classList.contains('chat-escribir'))) || (el.hasAttribute && el.hasAttribute('data-no-trad'))) return true; } return false; }
  var BORDE = /^([^A-Za-zÀ-ÿ]*)([\s\S]*?)([\s.!:…?]*)$/;
  function traducir(s) {
    if (!s) return null;
    var t = s.trim(); if (!t || t.length > 400) return null; /* v13.68: hasta 400 letras (descripciones) */
    if (DE[t]) return s.replace(t, function () { return DE[t]; });
    var m = BORDE.exec(t); if (!m || !m[2]) return null;
    var nucleo = m[2], fin = m[3], r = null;
    if (DE[nucleo + fin]) r = m[1] + DE[nucleo + fin];
    else if (DE[nucleo]) r = m[1] + DE[nucleo] + fin;
    else { var pt = patron(nucleo); if (pt) r = m[1] + pt + fin; }
    return r === null ? null : s.replace(t, function () { return r; });
  }
  /* v13.68: frases con números o nombres dentro («Star Emblem (🌟5)», «Phoenix portrait»…): TK_DE_PATRONES = [[/inglés (.+)/, 'deutsch $1'], …] */
  function patron(x) {
    var P = window.TK_DE_PATRONES || [];
    for (var i = 0; i < P.length; i++) { var mm = P[i][0].exec(x); if (mm) return P[i][1].replace(/\$(\d)/g, function (_, d) { var v = mm[+d] || ''; return DE[v] || v; }); }
    return null;
  }
  function nodo(n) {
    if (n.nodeType === 3) { if (!n.parentElement || prohibido(n.parentElement)) return; var r = traducir(n.nodeValue); if (r !== null && r !== n.nodeValue) n.nodeValue = r; return; }
    if (n.nodeType !== 1 || NO[n.tagName] || prohibido(n)) {
      if (n.nodeType === 1 && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') && n.placeholder) { var p = traducir(n.placeholder); if (p) n.placeholder = p; }
      return;
    }
    if (n.title) { var tt = traducir(n.title); if (tt) n.title = tt; }
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), x;
    while ((x = w.nextNode())) {
      if (x.nodeType === 1) { if (x.title) { var t2 = traducir(x.title); if (t2) x.title = t2; } if ((x.tagName === 'INPUT' || x.tagName === 'TEXTAREA') && x.placeholder) { var p2 = traducir(x.placeholder); if (p2) x.placeholder = p2; } continue; }
      if (x.parentElement && !prohibido(x.parentElement)) { var r2 = traducir(x.nodeValue); if (r2 !== null && r2 !== x.nodeValue) x.nodeValue = r2; }
    }
  }
  var obs = null;
  function encender() {
    if (!document.body) return;
    nodo(document.body);
    if (obs) return;
    obs = new MutationObserver(function (ms) {
      if (!activo()) return;
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'characterData') nodo(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) nodo(m.addedNodes[j]);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function apagar() { if (obs) { obs.disconnect(); obs = null; } }
  window.TkAleman = { poner: function (si) { window.TK_DE = !!si; if (si) encender(); else apagar(); }, traducir: traducir };
  try { var p = JSON.parse(localStorage.getItem('tinykingdom_pref') || '{}'); if (p.de && p.idioma === 'en') window.TK_DE = true; } catch (e) {}
  if (window.TK_DE) { if (document.body) encender(); else document.addEventListener('DOMContentLoaded', encender); }
})();
