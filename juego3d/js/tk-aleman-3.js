/* Brother Kingdom · ALEMÁN parte 3 (v13.69): los textos cortos que más salen (torneos, alianza, marchas, tienda, informes, correo).
 * Se suma a la lista de js/tk-aleman.js. Mismo formato: 'English': 'Deutsch'. */
(function () {
  'use strict';
  var DE = window.TK_DE_TEXTOS; if (!DE) return;
  var M = {
    'You have not launched it in the game yet. If you add it, the winner gets it before anyone else.': 'Noch nicht im Spiel veröffentlicht. Wenn du es hinzufügst, bekommt es der Gewinner vor allen anderen.',
    'Crystals, materials and everything not sold in the shop: tap one and pick how many': 'Kristalle, Materialien und alles, was es nicht im Laden gibt: antippen und Menge wählen', 'Castle and buildings': 'Burg und Gebäude', 'Special troops': 'Spezialtruppen', 'Emblems': 'Embleme', 'Seals': 'Siegel', 'Chests and more': 'Truhen und mehr', 'Other amount (max 5000)': 'Andere Menge (max. 5000)',
    'Saved to your account.': 'In deinem Konto gespeichert.', 'This time graphics are set to ': 'Dieses Mal ist die Grafik auf ', ' because the game closed twice. Your choice is still saved.': ', weil das Spiel zweimal geschlossen wurde. Deine Auswahl bleibt gespeichert.',
    'Chat rules': 'Chatregeln', 'Never share your password or account details. The game team will never ask for them.': 'Gib niemals dein Passwort oder deine Kontodaten weiter. Das Spielteam wird dich nie danach fragen.', 'Respect everyone: no insults, no spam and no links.': 'Respektiere alle: keine Beleidigungen, kein Spam und keine Links.', 'Is someone bothering you? Tap their name to report or block them.': 'Stört dich jemand? Tippe auf den Namen, um ihn zu melden oder zu blockieren.', 'To talk in private, type @Name and your message.': 'Für ein privates Gespräch schreibe @Name und deine Nachricht.',
    'Change prizes': 'Preise ändern', 'Resources for the winner: tap one and pick how much': 'Ressourcen für den Sieger: antippen und Menge wählen', 'All 4': 'Alle 4', 'How much of each?': 'Wie viel von jeder?', 'How much? ': 'Wie viel? ', 'Other: millions (max 50)': 'Andere: Millionen (max. 50)', 'Who wins the resources and the special prizes?': 'Wer gewinnt die Ressourcen und Sonderpreise?', 'Looking for special tournaments…': 'Suche Sonderturniere…', 'Save prizes': 'Preise speichern', 'Back without changes': 'Zurück ohne Änderung', 'Prizes changed.': 'Preise geändert.', 'You need at least 1 point. The prize arrives when you log in next week.': 'Du brauchst mindestens 1 Punkt. Der Preis kommt, wenn du dich nächste Woche anmeldest.',
    'March': 'Marsch', 'Owned:': 'Besitz:', 'None': 'Keine', 'You have': 'Du hast', 'Lvl.': 'St.', 'Your strength': 'Deine Stärke', 'All': 'Alle', 'Place': 'Platz', 'Neutral': 'Neutral', 'Hostile': 'Feindlich',
    'Diplomacy': 'Diplomatie', 'Victory': 'Sieg', 'View': 'Ansehen', 'Name': 'Name', 'Kills': 'Abschüsse', 'Recall': 'Zurückrufen', 'Done': 'Fertig', 'Compensation': 'Entschädigung', 'Search': 'Suchen',
    'Members': 'Mitglieder', 'Reinforce': 'Verstärken', 'You have:': 'Du hast:', 'you have': 'du hast', 'Hero': 'Held', 'Wheel tokens': 'Radchips', 'Accept': 'Annehmen', 'Loading…': 'Lädt…',
    'Transport': 'Transport', 'Returning': 'Kehrt zurück', 'Ranking': 'Rangliste', 'Support': 'Hilfe', 'defeat': 'Niederlage', 'Your power': 'Deine Macht', 'Friendly': 'Freundlich', 'Type': 'Art',
    'Save': 'Speichern', 'Your level': 'Deine Stufe', 'and': 'und', 'Choose troops': 'Truppen wählen', 'Your points': 'Deine Punkte', 'Weekly tournament': 'Wochenturnier', 'Village': 'Dorf',
    'Send Resources': 'Rohstoffe senden', 'Next level': 'Nächste Stufe', 'Happiness': 'Zufriedenheit', 'Could not send': 'Senden fehlgeschlagen', 'Lucky tokens': 'Glückschips', 'Could not save': 'Speichern fehlgeschlagen',
    'Castle level': 'Burgstufe', 'In progress': 'Läuft', 'Fighting': 'Kämpft', 'Attacking': 'Greift an', 'per hour': 'pro Stunde', 'Losses': 'Verluste', 'Mail': 'Post', 'victory': 'Sieg',
    'Chancellor': 'Kanzler', 'League': 'Liga', 'Send message': 'Nachricht senden', 'Post': 'Posten', 'Requires:': 'Benötigt:', 'requests': 'Anfragen', 'Queue': 'Warteschlange', 'Your gems:': 'Deine Edelsteine:',
    'Tournament': 'Turnier', 'Ends in': 'Endet in', 'Your points:': 'Deine Punkte:', 'Points': 'Punkte', 'No one has points yet. Be the first!': 'Noch hat niemand Punkte. Sei der Erste!', 'tokens': 'Chips',
    'no place yet': 'noch kein Platz', 'Standings': 'Tabelle', 'Season': 'Saison', 'Alliances': 'Allianzen', 'Tournaments': 'Turniere', 'Your place:': 'Dein Platz:', 'You have no heroes yet.': 'Du hast noch keine Helden.',
    'Marching': 'Marschiert', 'Shards of': 'Splitter von', 'cavalry': 'Kavallerie', 'Dismiss': 'Entlassen', 'Star level': 'Sternstufe', 'has': 'hat', 'level': 'Stufe', 'Missing:': 'Fehlt:', 'max level': 'Höchststufe',
    'Hero level': 'Heldenstufe', 'Medals of': 'Medaillen von', 'Combat': 'Kampf', 'Fortress': 'Festung', 'Brother Kingdom': 'Brother Kingdom', 'You have no': 'Du hast keine', 'free': 'gratis', 'Their defense': 'Ihre Verteidigung',
    'Edit': 'Bearbeiten', 'each': 'je', 'Kingdom': 'Königreich', 'Player name': 'Spielername', 'Supply Wagons': 'Versorgungswagen', 'Nobody found with that name.': 'Niemand mit diesem Namen gefunden.', 'Recycle': 'Recyceln',
    'Claimed': 'Abgeholt', 'Correction of a mistake': 'Korrektur eines Fehlers', 'The name must be 3 to 20 letters.': 'Der Name muss 3 bis 20 Buchstaben haben.', 'Your name is now': 'Dein Name ist jetzt',
    'Could not change the name.': 'Name konnte nicht geändert werden.', 'to your realm': 'in dein Reich', 'sometimes': 'manchmal', 'Production': 'Produktion', 'Ask the alliance for help': 'Die Allianz um Hilfe bitten',
    'Claim all': 'Alles abholen', 'Could not load. Check your internet.': 'Laden fehlgeschlagen. Prüfe dein Internet.', 'Refresh': 'Aktualisieren', 'Beasts': 'Bestien', 'Barbarian villages': 'Barbarendörfer',
    'towers': 'Türme', 'Troop': 'Truppe', 'Fought': 'Gekämpft', 'Battle of': 'Schlacht von', 'rounds': 'Runden', 'Your troops': 'Deine Truppen', 'Dead:': 'Tot:', 'Allied': 'Verbündet', 'Produces': 'Produziert',
    'Found village': 'Dorf gründen', 'Recall troops': 'Truppen zurückrufen', 'Castle lv': 'Burg St.', 'You are here': 'Du bist hier', 'May give': 'Kann geben', 'Defeat against': 'Niederlage gegen', 'Expedition': 'Expedition',
    'Activity': 'Aktivität', 'Coordinate off the map': 'Koordinate außerhalb der Karte', 'coming home': 'auf dem Heimweg', 'Barbarian warriors': 'Barbarenkrieger', 'Possible loot': 'Mögliche Beute',
    'You were removed from the alliance': 'Du wurdest aus der Allianz entfernt', 'Not enough alliance points.': 'Nicht genug Allianzpunkte.', 'Requirements': 'Voraussetzungen', 'Gifts': 'Geschenke', 'Name or tag': 'Name oder Kürzel',
    'Reports': 'Berichte', 'Battle ·': 'Kampf ·', 'Power:': 'Macht:', 'Loot box': 'Beutekiste', 'Gift': 'Geschenk', 'tiles': 'Felder', 'Bonuses': 'Boni', 'Total power': 'Gesamtmacht', 'Talents': 'Talente',
    'Request sent': 'Anfrage gesendet', 'Found': 'Gründen', 'Owned': 'Besitz', 'Buy & use': 'Kaufen & benutzen', 'finished!': 'fertig!', 'Yes, cancel': 'Ja, abbrechen', 'Not worn': 'Nicht getragen', 'Worn by': 'Getragen von',
    'In battle:': 'Im Kampf:', 'Max forge level': 'Höchste Schmiedestufe', 'Success:': 'Erfolg:', 'Blessing': 'Segen', 'back': 'zurück', 'Returning home': 'Auf dem Heimweg', 'Wounded:': 'Verwundet:',
    'Kingdom defense': 'Reichsverteidigung', 'My kingdom': 'Mein Königreich', 'Hero armor piece': 'Heldenrüstungsteil', 'Mythic hero': 'Mythischer Held', 'place': 'Platz', 'See prizes': 'Preise ansehen',
    'Last update:': 'Letzte Aktualisierung:', 'Power up': 'Stärken', 'Locked': 'Gesperrt', 'You need': 'Du brauchst', 'How to earn points': 'So bekommst du Punkte', 'Required': 'Benötigt', 'Tasks missing': 'Fehlende Aufgaben',
    'people': 'Leute', 'Main Village': 'Hauptdorf', 'My villages': 'Meine Dörfer', 'Station Troops': 'Truppen stationieren', 'Found another village first.': 'Gründe zuerst ein weiteres Dorf.',
    'Not enough free carts for that load.': 'Nicht genug freie Karren für diese Ladung.', 'Free:': 'Frei:', 'My troops': 'Meine Truppen', 'Summoning Altar': 'Beschwörungsaltar', 'Elite Summon': 'Elite-Beschwörung',
    'Train troops': 'Truppen ausbilden', 'infantry': 'Infanterie', 'Load': 'Ladung', 'Upgrading...': 'Wird verbessert...', 'Build now': 'Jetzt bauen', 'You have reached the max level': 'Du hast die Höchststufe erreicht',
    'Returning home · report in Mail': 'Auf dem Heimweg · Bericht in der Post', 'Posts': 'Ämter', 'Promotions': 'Aktionen', 'Experience': 'Erfahrung', 'Previous': 'Vorherige', 'Info': 'Info', 'Guides': 'Leitfäden',
    'Hero ascension': 'Heldenaufstieg', 'Mastery': 'Meisterschaft', 'Set': 'Set', 'medals': 'Medaillen', 'Runic amethyst:': 'Runen-Amethyst:', 'Wall Lv': 'Mauer St.', 'No knight': 'Kein Ritter', 'Rally point lv': 'Sammelplatz St.',
    'marches:': 'Märsche:', 'No hero': 'Kein Held', 'Carts carry the loot: you can take up to': 'Karren tragen die Beute: Du kannst bis zu', 'Sending': 'Wird gesendet', 'You can take up to': 'Du kannst bis zu',
    'Your defense': 'Deine Verteidigung', 'You reached VIP': 'Du hast VIP erreicht', 'Weekend event': 'Wochenend-Event', 'King': 'König', 'Copy': 'Kopieren', 'No alliance': 'Keine Allianz', 'Gift a player': 'Einem Spieler schenken',
    'Piece': 'Teil', 'Gems and resources': 'Edelsteine und Rohstoffe', 'Message (optional)': 'Nachricht (optional)', 'Searching…': 'Suche…', 'Answer': 'Antwort', 'Write a bit more.': 'Schreib etwas mehr.',
    'Thinking…': 'Denkt nach…', 'Prize given': 'Preis vergeben', 'Support answered you': 'Der Support hat dir geantwortet', 'Answer:': 'Antwort:', 'EXP per hero': 'EP pro Held', 'Kingdom EXP': 'Reichs-EP',
    'Royal Welcome Chest': 'Königliche Willkommenstruhe', 'My items': 'Meine Gegenstände', 'Take back': 'Zurücknehmen', 'Player name or ID': 'Spielername oder ID', 'Message': 'Nachricht', 'Search and choose the player.': 'Suche und wähle den Spieler.',
    'keys': 'Schlüssel', 'You have no producing fields.': 'Du hast keine produzierenden Felder.', 'free:': 'frei:', 'points': 'Punkte', 'Your next': 'Dein nächstes', 'Global chat messages will stand out.': 'Deine Nachrichten im globalen Chat fallen auf.',
    'to your army': 'zu deiner Armee', 'common': 'gewöhnlich', 'rare': 'selten', 'legendary': 'legendär', 'Misc.': 'Sonstiges', 'Chests': 'Truhen', 'System': 'System', 'Liquidation Points': 'Liquidationspunkte',
    'New': 'Neu', 'Report No.': 'Bericht Nr.', 'Clear': 'Leeren', 'Downgrade': 'Herabstufen', 'Prizes by place': 'Preise nach Platz', 'Build a Barracks first.': 'Baue zuerst eine Kaserne.', 'Recall march': 'Marsch zurückrufen',
    'Almost there.': 'Fast geschafft.', 'Could not speed up. Try again.': 'Beschleunigen fehlgeschlagen. Versuch es nochmal.', 'No active marches.': 'Keine aktiven Märsche.', 'Request closed': 'Anfrage geschlossen',
    'received': 'erhalten', 'Request completed!': 'Anfrage erfüllt!', 'Rally': 'Sammeln', 'the Campaign opens at level': 'die Kampagne öffnet auf Stufe', 'field plots': 'Feldplätze', 'The protection bubble ends': 'Die Schutzblase endet',
    'Congratulations!': 'Glückwunsch!', 'Unlocked': 'Freigeschaltet', 'Daily quest': 'Tagesaufgabe', 'Reward:': 'Belohnung:', 'You finished every quest!': 'Du hast alle Aufgaben erledigt!',
    'New ones every day. Next in': 'Jeden Tag neue. Nächste in', 'Cancelled': 'Abgebrochen', 'Arrives in': 'Ankunft in', 'Report in Mail': 'Bericht in der Post', 'Attacked': 'Angegriffen',
    'Could not refresh. Check your internet.': 'Aktualisieren fehlgeschlagen. Prüfe dein Internet.', 'War': 'Krieg', 'My city': 'Meine Stadt', 'Your alliance territory': 'Gebiet deiner Allianz', 'Defense Set': 'Verteidigungs-Set',
    'Attack Set': 'Angriffs-Set', 'Wall towers and defenses': 'Mauertürme und Verteidigung', 'Standing:': 'Stehend:', 'condition': 'Zustand', 'Repairing…': 'Wird repariert…', 'Repair': 'Reparieren',
    'Defenses repaired.': 'Verteidigung repariert.', 'Repairing the towers:': 'Türme werden repariert:', 'Lost': 'Verloren', 'Left': 'Übrig', 'Your hero earned': 'Dein Held hat erhalten', 'Your hero and gear:': 'Dein Held und Ausrüstung:',
    'attack': 'Angriff', 'life': 'Leben', 'to the foe': 'gegen den Feind', 'set pieces:': 'Set-Teile:', 'Attacker': 'Angreifer', 'Your defenders': 'Deine Verteidiger', 'Defender': 'Verteidiger',
    'Wounded to the Infirmary:': 'Verwundete ins Lazarett:', 'Yours': 'Deins', 'Unoccupied': 'Unbesetzt', 'Conquer it to gather': 'Erobere es, um zu sammeln', 'Teleport here': 'Hierher teleportieren', 'portals': 'Portale',
    'Held by': 'Gehalten von', 'You have no portals: it costs': 'Du hast keine Portale: Es kostet', 'Mine': 'Mine', 'Mill': 'Mühle', 'Fishery': 'Fischerei', 'Rare loot!': 'Seltene Beute!', 'Your village': 'Dein Dorf',
    'Go to this village': 'Zu diesem Dorf gehen', 'Station troops': 'Truppen stationieren', 'Wild beast': 'Wildes Tier', 'Loot': 'Beute', 'books, speed-ups and gear': 'Bücher, Beschleuniger und Ausrüstung',
    'Recommended power': 'Empfohlene Macht', 'Rewards': 'Belohnungen', 'arriving in': 'Ankunft in', 'Your troops set out!': 'Deine Truppen sind aufgebrochen!', 'They arrive in': 'Sie kommen an in',
    /* barra de arriba, ajustes y botones del juego que salen en todas partes */
    'Players': 'Spieler', 'Refresh numbers': 'Zahlen aktualisieren', 'Restart game': 'Spiel neu starten', 'Playing now': 'Spielen gerade', 'Total kingdoms': 'Königreiche gesamt', 'Played today (24 h)': 'Heute gespielt (24 h)',
    'This week (7 days)': 'Diese Woche (7 Tage)', 'Profile portrait': 'Profilbild', 'Free today: ': 'Heute gratis: ', 'Buy 1 token': '1 Chip kaufen', 'Buy 9 tokens': '9 Chips kaufen', 'Buy 6 tokens': '6 Chips kaufen', 'Buy 54 tokens': '54 Chips kaufen',
    'Use a lucky token and try your fortune!': 'Benutze einen Glückschip und versuch dein Glück!', 'Use more tokens and win better prizes, sailor!': 'Benutze mehr Chips und gewinne bessere Preise, Matrose!', 'Captain Coral': 'Kapitänin Koralle',
    'Stone guard': 'Steinwache', 'Titan heart': 'Titanenherz', 'Moat fog': 'Grabennebel', 'Shield crack': 'Schildriss', 'Now: ': 'Jetzt: ', /* v13.74 */ '. It comes in tournament prizes.': '. Gibt es als Turnierpreis.',
    'Different ones add up (up to +200% HP); using the same one again extends the time. They work even when you are offline.': 'Verschiedene addieren sich (bis +200 % LP); derselbe noch einmal verlängert die Zeit. Sie wirken auch, wenn du offline bist.',
    'Iron bastion': 'Eisenbastion', 'Living wall': 'Lebende Mauer', 'Eternal fortress': 'Ewige Festung', 'Defense boosts': 'Verteidigungs-Boosts', /* v13.72 */
    'Only the strongest active one counts. They work even when you are offline.': 'Nur der stärkste aktive zählt. Sie wirken auch, wenn du offline bist.',
    'You choose: tap a closed chest to open it.': 'Du wählst: Tippe auf eine geschlossene Truhe, um sie zu öffnen.', 'Win one of these rare prizes!': 'Gewinne einen dieser seltenen Preise!', 'Monthly rewards': 'Monatsbelohnungen'
  };
  for (var k in M) DE[k] = M[k];
  window.TK_DE_PATRONES = (window.TK_DE_PATRONES || []).concat([
    [/^Tap the chest you want to open! Each costs\s(\d+)\stokens?\.$/, 'Tippe auf die Truhe, die du öffnen willst! Jede kostet $1 Chips.'],
    [/^Ends in (.+)$/, 'Endet in $1'], [/^Arrives in (.+)$/, 'Ankunft in $1'], [/^Your place: (.+)$/, 'Dein Platz: $1'], [/^Your points: (.+)$/, 'Deine Punkte: $1'],
    [/^Lv\. ?(\d+)$/, 'St. $1'], [/^Lvl\. ?(\d+)$/, 'St. $1'], [/^Power: (.+)$/, 'Macht: $1'], [/^Free: (.+)$/, 'Frei: $1'], [/^Requires: (.+)$/, 'Benötigt: $1'], [/^Missing: (.+)$/, 'Fehlt: $1']
  ]);
  if (window.TK_DE && window.TkAleman) TkAleman.poner(true);
})();
