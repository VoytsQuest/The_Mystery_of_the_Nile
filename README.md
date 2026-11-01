# Das Geheimnis des Nils

Interaktives 2D-Lernabenteuer über das Alte Ägypten für die 5. Klasse.
Technik: **Phaser 3.90**, JavaScript (ES-Module), **Vite**, Daten in JSON.

> Stand: **Version 1.1** – Ukrainisch, Sprachauswahl beim Start, VoytsQuest-Logo-Intro

## Starten (Entwicklung)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

```bash
npm install
npm run dev
```

Dann im Browser `http://localhost:5173` öffnen.
Auf einem iPad im selben WLAN: die im Terminal angezeigte „Network“-Adresse öffnen.

Produktionsversion bauen (Ordner `dist/`, mit relativen Pfaden für GitHub Pages):

```bash
npm run build
npm run preview
```

### Hilfreiche URL-Schalter
| Schalter | Wirkung |
|---|---|
| `?debug` | zeigt alle Kollisionsflächen (grüne/blaue Rahmen) |
| `?canvas` | erzwingt den Canvas-Renderer (sehr alte Geräte) |

## Version 1.1: Ukrainisch, Sprachauswahl und Logo-Intro

**Ablauf beim Start:** 1. Sprachauswahl (Deutsch · English · Українська) → 2. VoytsQuest-Logo-Intro (5,6 s, mit leisem Klang, antippen oder Leertaste überspringt) → 3. Hauptmenü. Das Spiel lädt währenddessen im Hintergrund. Die zuletzt gewählte Sprache ist vorausgewählt. In den Einstellungen lässt sich die Sprache jederzeit wechseln (dann startet das Spiel ohne Auswahl und Intro direkt neu, Spielstände bleiben erhalten).

**Ukrainisch.** Alle Texte sind übersetzt (`public/data/i18n/uk.json`, ≈ 1 980 Einträge, Aufbau wie `en.json`). Namen und Begriffe in üblicher ukrainischer Schreibweise (z. B. Хеопс, Ра, Тот, Таверет, номи, феллахи, дебен, шадуф). Cinzel und Alegreya enthalten keine kyrillischen Buchstaben; deshalb werden **Alegreya** und **Alegreya SC** (kyrillischer Ausschnitt, SIL Open Font License) unter denselben Schriftnamen ergänzt (`src/systems/Fonts.js`). **Bitte von einer ukrainischsprachigen Lehrkraft gegenlesen lassen.**

**Logo-Intro.** `public/assets/intro/voytsquest-intro.webm` und `.mp4` (1280 × 720, 30 fps): Die Bleistiftskizze des Logos zeichnet sich von der Mitte aus, der Kompass leuchtet golden auf, der Slogan schreibt sich, ein Glanz läuft über den Schriftzug, dann Abblende ins Dunkle des Spiels. Klang selbst erzeugt (Papierrauschen und Glocken) – keine fremden Aufnahmen.

**Neue wiederverwendbare Bausteine** (für weitere VoytsQuest-Lernspiele):
- `src/components/language-picker/LanguagePicker.js` – `await pickLanguage({ languages, current })`
- `src/components/brand-intro/BrandIntro.js` – `await playBrandIntro({ sources, skipLabel })`
Beide bringen ihr Aussehen selbst mit und übernehmen Farben/Schriften aus den CSS-Variablen des Spiels.

**Testhilfe:** `?start=direct` in der Adresse überspringt Sprachauswahl und Intro (zuletzt gewählte Sprache).

## Veröffentlichen auf GitHub Pages (Phase 11)

Das Spiel wird auf GitHub automatisch gebaut und veröffentlicht. Die Datei `.github/workflows/deploy.yml` erledigt das bei jedem Hochladen auf den Branch `main`: Sie installiert Phaser und Vite, baut das Spiel (`npm run build`) und stellt den Ordner `dist/` online. Kosten entstehen keine.

### Einmalig einrichten

1. Auf [github.com](https://github.com) anmelden und oben rechts **„+“ → „New repository“** wählen.
   Name z. B. `das-geheimnis-des-nils`, Sichtbarkeit **Public** (GitHub Pages ist bei kostenlosen Konten nur für öffentliche Repositories verfügbar). Kein README anlegen lassen.
2. Den Projektordner hochladen – einer der zwei Wege:
   - **GitHub Desktop (empfohlen, keine Dateigrenzen):** „File → Add local repository“ → Projektordner wählen → „create a repository“ → „Publish repository“ (Haken bei „Keep this code private“ entfernen).
   - **Im Browser:** Im neuen Repository „uploading an existing file“ anklicken und den **Inhalt** des Projektordners hineinziehen (nicht den Ordner selbst). GitHub nimmt höchstens 100 Dateien auf einmal an – deshalb in mehreren Runden hochladen, z. B. zuerst alles außer `public/`, dann `public/assets/…` in Teilen. Die Ordnerstruktur bleibt beim Hineinziehen erhalten. Der versteckte Ordner `.github` muss mit hoch (unter macOS im Finder mit ⌘ + ⇧ + . sichtbar machen). Klappt das nicht, im Repository „Add file → Create new file“ wählen, als Namen `.github/workflows/deploy.yml` eintippen und den Inhalt der Datei hineinkopieren.
3. Im Repository **Settings → Pages** öffnen und bei **„Source“** die Option **„GitHub Actions“** wählen.
4. Unter **Actions** erscheint der Lauf „Auf GitHub Pages veröffentlichen“. Nach 1–2 Minuten ist er grün. Falls er vor Schritt 3 schon gestartet war: den Lauf öffnen und „Re-run all jobs“ klicken.
5. Das Spiel ist dann erreichbar unter
   **`https://<github-name>.github.io/<repository-name>/`**
   (der Link steht auch unter Settings → Pages).

### Später etwas ändern
Geänderte Dateien einfach erneut hochladen (bzw. in GitHub Desktop „Commit“ + „Push“). Die Seite wird automatisch neu gebaut. Spielstände der Kinder bleiben erhalten, weil sie im Browser gespeichert sind und an der Adresse hängen – die Adresse sollte sich deshalb nicht mehr ändern (Repository nicht umbenennen).

### Hinweise
- Alle Pfade sind relativ (`base: './'` in `vite.config.js`), das Spiel läuft also unter jedem Repository-Namen.
- `public/.nojekyll` verhindert, dass GitHub Dateien aussortiert.
- Läuft „Spiel bauen“ rot: den Lauf öffnen, die rote Zeile ansehen und mir die Meldung schicken.
- Die Seite ist öffentlich. Sie enthält keine Kontodaten und sendet nichts an Server; Spielstände und Bestenliste bleiben auf dem jeweiligen Gerät.

## Nachtrag vor Phase 11: Erkundungsmodus, Englisch, Footer

**Erkundungsmodus.** Nach „Neues Abenteuer“ → Speicherplatz wählt man die Spielart:
- **Abenteuer** – wie bisher: Stationen werden nacheinander freigeschaltet, es gibt Punkte, Goldmünzen, Bestenliste und am Ende die Urkunde.
- **Erkundungsmodus** – alle 16 Stationen und das Steintor der Pyramide sind sofort offen. Es gibt **keine Punkte, keine Münzen, keinen Eintrag in der Bestenliste und keine Urkunde**. Gelöste Stationen werden trotzdem abgehakt. Oben rechts steht „Erkundungsmodus“ statt des Punktezählers; in der Speicherplatz-Liste steht der Modus statt der Punkte. Gut geeignet zum Wiederholen einzelner Themen im Unterricht.

**Englisch.** In den Einstellungen gibt es „Sprache / Language“ (Deutsch ↔ English). Nach dem Wechsel startet das Spiel neu, Spielstände bleiben erhalten.
- Alle Texte stehen weiter deutsch im Code und in den JSON-Daten. Die englischen Texte liegen in **`public/data/i18n/en.json`** als Liste „deutscher Text → englischer Text“ (≈ 1 930 Einträge). Platzhalter wie `{0}` oder `{name}` müssen erhalten bleiben.
- `src/systems/I18n.js` übersetzt beim Start alle JSON-Daten und alle Bildschirmtexte. Fehlt eine Übersetzung, erscheint einfach der deutsche Text.
- Historische Namen stehen in der üblichen englischen Schreibweise (Khufu = Cheops, Khafre = Chephren, Menkaure = Mykerinos, Ra = Re, Thoth = Thot, Taweret = Toeris, Deshret = Descheret, Herodotus = Herodot, Nakht = Nacht).
- **Nicht übersetzt** sind Beschriftungen, die fest in Bildern stehen (z. B. die gemalte Übersichtskarte im Hintergrund von Menü und Figurenwahl).
- **Zur Prüfung:** Die englischen Texte bitte – wie die deutschen – von einer Lehrkraft gegenlesen lassen.
- Testhilfe: Setzt man vor dem Start `window.__I18N_AUDIT = true`, meldet die Konsole jeden deutschen Bildschirmtext ohne Übersetzung (`[i18n-miss]`).

**VoytsQuest-Footer.** Wiederverwendbare Komponente in `src/components/brand-footer/` (`BrandFooter.js` + `brand-footer.css`). Einbindung in einem anderen Spiel:

```js
import { mountBrandFooter } from './components/brand-footer/BrandFooter.js';
mountBrandFooter({ gameSelector: '#game' }); // optional: brand, slogan, year, rights
```

Farben und Schrift übernimmt der Footer aus den CSS-Variablen `--game-bg`, `--game-text`, `--game-accent`, `--game-font-display`, `--game-font-body`. Er sitzt unter dem Spielfeld (das Spielfeld wird um seine Höhe kleiner), überdeckt also nie Inhalte oder Knöpfe; auf flachen Bildschirmen (Handy quer) wird er einzeilig.

**Level 3 „Verwaltung“.** Der Hintergrund hatte rechts eine durchsichtige Stelle, durch die die Spielwelt (Schiff, halbe Person) zu sehen war. Sie ist jetzt mit einem sandigen Hof gefüllt; zusätzlich liegt unter jedem Stationshintergrund eine dunkle, deckende Fläche.

## Nachtrag zu Phase 10: Musik und Speichern

**Zwei neue Musikstücke.** Die Musik besteht jetzt aus vier Stücken (`musik-nil-1` bis `musik-nil-4`), die nacheinander laufen. Die neuen Lieder wurden für alle Browser (auch Safari/iPad) in AAC (`.m4a`) und Ogg Vorbis (`.ogg`) umgewandelt.

**Speicherfunktion.**
- **Drei Speicherplätze**: Bei „Neues Abenteuer“ wählt man einen Platz (belegte Plätze werden erst nach Rückfrage überschrieben), bei „Spiel fortsetzen“ den Spielstand, mit dem man weiterspielen möchte. So können mehrere Kinder an einem Tablet spielen. Ältere Spielstände liegen automatisch auf Platz 1.
- **„Spiel speichern“** im Pausemenü (ESC oder Zahnrad) speichert sofort und bestätigt mit Platz und Uhrzeit. Zusätzlich wird weiterhin automatisch gespeichert.
- **„Als Datei sichern“** (Pausemenü und Speicherplatz-Auswahl) lädt den Spielstand als `.json`-Datei herunter. Mit **„Datei laden“** lässt er sich auf einem anderen Gerät oder Browser in einen beliebigen Platz übernehmen – praktisch, wenn Tablets in der Schule gewechselt werden. Fremde oder kaputte Dateien werden abgelehnt.
- Kann ein Browser nicht dauerhaft speichern (z. B. privates Surfen), weist „Spiel speichern“ darauf hin und empfiehlt die Datei-Sicherung.
- Einzelne Plätze lassen sich in der Auswahl löschen (✕, mit Rückfrage).

## Qualitätsprüfung (Phase 10)

### Was geprüft wurde
| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Daten | alle JSON-Dateien gültig; jede Quizfrage mit gültiger Lösung, Tipp und Erklärung; 5 Fragen pro Station; Auswahlaufgaben (richtige Anzahl), Paare, Reihenfolgen, Aussagen vollständig | ohne Befund |
| Verweise | alle Dialoge, Dialogknoten, Figuren-Grafiken, Bildkarten, Symbole und Hieroglyphen vorhanden; keine fehlenden oder verwaisten Dateien | ohne Befund |
| Code | Syntaxprüfung aller 72 Module; keine Debug-Ausgaben oder offenen TODOs | ohne Befund |
| Texte | 1571 Spieltexte auf doppelte Leerzeichen, falsche Anführungszeichen, Wortdopplungen u. Ä. geprüft | ohne Befund |
| Durchspielen | alle 16 Stationen und das Finale automatisch durchgespielt – jeweils mit absichtlich falschen Antworten (Tipps erscheinen, Punkte sinken, nichts blockiert) | bestanden |
| Abbrechen | jede Station zweimal hintereinander gestartet und mit ESC → „Verlassen“ abgebrochen; Welt läuft danach weiter, die Station lässt sich neu starten; ebenso das Labyrinth | bestanden (nach Fehlerbehebung) |
| Spielstand | neuer Spielstand; Fortsetzen nach Hauptmenü; alter Spielstand (Version 1) wird übernommen; beschädigter oder unbekannter Spielstand führt nicht zum Absturz; ohne localStorage (privates Surfen) spielbar | bestanden |
| Menü & Oberfläche | Anleitung, Bestenliste, Einstellungen, Pause, Aufgabenbuch (B), Inventar (I), Karte (M), Tierbuch (T), Figurenwahl mit Namenseingabe | bestanden |
| Tablet | Touch-Emulation: Joystick, Antippen, Ziehen, Wischen (Rampe), Labyrinth; Hochformat zeigt den Hinweis „Bitte drehe dein Tablet ins Querformat“ | bestanden |
| Urkunde | „Als Bild speichern“ liefert ein PNG (Canvas und WebGL) | bestanden |
| Leistung | Laden bis zum Menü ca. 3 s (lokal); 282 Texturen, ca. 16 Megapixel Grafikspeicher; Musik lädt im Hintergrund | unauffällig |

### In Phase 10 behobene Fehler
1. **Station 1 ließ sich nach einem Abbruch beim zweiten Mal nicht mehr verlassen** (ESC reagierte nicht) – Zustand wird jetzt bei jedem Start zurückgesetzt. Vorsorglich ebenso im Labyrinth, bei Senet, im Wissensduell und beim Schaduf.
2. **Ausblenden konnte hängen bleiben**, wenn man direkt nach dem Start einer Szene abbrach (Phaser ignoriert ein Ausblenden, solange noch eingeblendet wird). Neuer gemeinsamer Baustein `src/ui/Fade.js` mit Sicherheitsnetz, verwendet in allen Szenenwechseln.
3. **Namensfeld überdeckte den „Los!“-Knopf** in der Figurenwahl – das Feld wird jetzt korrekt zentriert.
4. **Anleitung** ergänzt: Tierbuch (T) und Hinweis auf das Finale.
5. **Entscheidungsfragen** (Stationen 9–16, Rätseltore, Duell) lassen sich jetzt auch mit den Zifferntasten 1–4 beantworten.

### Bekannte Grenzen
- Getestet wurde automatisiert in Chromium (Desktop und Touch-Emulation). Ein Test auf einem echten iPad mit Safari steht noch aus – bitte vor dem Einsatz in der Klasse einmal durchspielen.
- `npm run build` (Vite) konnte in der Entwicklungsumgebung nicht ausgeführt werden (kein Zugriff auf das npm-Verzeichnis). Der Build läuft in Phase 11 automatisch über GitHub Actions.
- Figuren der Stationen, Gebäude und Kulissen sind vorläufige, selbst gezeichnete Grafiken (siehe „Grafiken – was noch benötigt wird“).
- Die Hieroglyphen in der Welt sind Schmuck und ergeben keinen Text.

## Was Phase 9 enthielt – das Finale

Sobald alle 16 Stationen gelöst sind, zeigt das Ziel (und der Zielpfeil) zur **großen Pyramide von Giseh**. Dort steht ein **Steintor**: Vorher bleibt es verschlossen („Nur wer alle 16 Wissensfragmente besitzt …“), danach öffnet es sich.

1. **Das Labyrinth der Pyramide** (`LabyrinthScene`, `MazePainter`)
   - Nebi begleitet die Spielfigur. Steuerung mit Pfeiltasten/WASD oder Joystick (Tablet).
   - Das Labyrinth wird aus einem festen Startwert erzeugt (für alle gleich, genau ein Weg). Wände mit Hieroglyphen-Fries und Fackeln, ein warmer Lichtkreis um die Figur.
   - **Vier Rätseltore** (Sonne, Anch, Horusauge, Falke) liegen sicher auf dem Weg. Jedes stellt eine Frage aus den Wissensprüfungen der Stationen 1–4, 5–8, 9–12, 13–16 – ohne Zeitdruck, mit Tipps.
   - **Tipp-Knopf**: Leuchtende Spuren zeigen die nächsten Schritte zum nächsten Tor. In Sackgassen liegen Goldmünzen.
2. **Das Wissensduell mit Imi** (`MumienScene`)
   - Imi ist ein freundlicher, verschlafener Mumienwächter – bewusst niedlich und nicht gruselig.
   - Acht Fragen aus allen Stationen; Lämpchen zeigen, wer richtig lag. Es gibt **keine Niederlage**: Auch wenn Imi knapp vorne liegt, bekommt das Kind die Schriftrolle.
3. **Die Urkunde** (`UrkundeScene`)
   - Name, Figur, Ehrentitel (nach dem Anteil der beim ersten Versuch richtigen Antworten), Punkte, Münzen, entdeckte Tiere, Platz in der Bestenliste, Datum, Siegel.
   - Knopf **„Als Bild speichern“** (PNG zum Ausdrucken).

Belohnung beim ersten Abschluss: 1000 Punkte und 50 Goldmünzen, die **Schriftrolle** im Inventar, Eintrag in der Bestenliste. Danach bietet das Steintor „Noch einmal ins Labyrinth“ und „Meine Urkunde ansehen“ an, und Nebi bedankt sich.

## Was Phase 8 enthielt

| Station | Figur in der Welt | Kulisse | Minispiele |
|---|---|---|---|
| 13 Hieroglyphen – mit Bildzeichen schreiben | Tempelschreiber Kenna (Schrifttempel) | Tempelwand voller Hieroglyphen-Spalten | **Bildzeichen aus dem Alltag**: Arm, Brot, Wasser (Fluss/Teich), Sonne zuordnen · **Leserichtung**: 3 Zeilen/Spalten auf Papyrus (die Zeichen schauen zum Anfang) · **Die Schriften der Ägypter** ordnen · **Stimmt das?** |
| 14 Die Schreiber und die Entschlüsselung | Schulmeister Bak (Schreiberschule) | Klassenraum mit Lerntafel und Matten | **Der Schreiberkasten**: 5 von 8 · **Das Diktat**: 3 Runden Zeichen merken und abschreiben („Noch einmal ansehen“ jederzeit möglich) · **Der Stein von Rosetta**: drei Schriften auf den Stein ziehen · **Stimmt das?** |
| 15 Wissenschaft im alten Ägypten | Sternkundiger Senu (Haus der Gelehrten) | Hof mit Sonnenuhr und Wasseruhr, dann Sternenhimmel | **Zahlenbaukasten**: 23, 314 und 1205 mit Strich, Bogen, Schnörkel und Lotusblume legen · **Zahlen lesen** · **Kalender und Elle** (Rechenfragen) · **Stimmt das?** unter dem Sternenhimmel |
| 16 Medizin und Magie | Heiler Sabu (Haus des Heilers) | Behandlungsraum mit Heilmittelregal | **Wer behandelt wen?** (Chirurg, Zahnarzt, Augenarzt) · **Heilmittel aus Pflanzen**: 4 von 8 · **Stimmt das?** · **Schützende Amulette** zuordnen |

### Hieroglyphen in der Spielwelt
- Die bereitgestellte Hieroglyphen-Grafik wurde in **51 einzelne Zeichen** zerlegt (`public/assets/hieroglyphen/`, freigestellt).
- `src/world/Hieroglyphs.js` setzt sie in **senkrechte Spalten von oben nach unten**; alle Zeichen einer Spalte schauen in dieselbe Richtung (zum Spaltenanfang). Links vom Eingang schauen sie nach rechts, rechts davon nach links – spiegelbildlich wie an echten Tempeln.
- Verziert werden **Tempel** (Pylone), **Königspalast** (Säulen), **Obelisken** und **Säulenhallen** sowie die **Säulen im Thronsaal des Pharaos** (Station 2) und die Wände der Stationen 13–15. Wohnhäuser bleiben schlicht: Laut Buch waren Hieroglyphen heilige Zeichen für Tempel- und Grabinschriften.
- Die Zeichenfolgen sind **Schmuck und kein echter ägyptischer Text**.

Weitere Verbesserungen: lange Stationstitel verbreitern die Kopfzeile, die Reihenfolge-Aufgabe wählt bei wenig Platz automatisch die kompakte Liste, Zuordnungsziele werden mittig angeordnet.

## Was Phase 7 enthielt

| Station | Figur in der Welt | Kulisse | Minispiele |
|---|---|---|---|
| 9 Der Tauschhandel und die Steuerlast | Händlerin Meret (Marktplatz) | Markt mit Ständen und großer Balkenwaage | **Der große Markt**: 3 Tauschrunden auf der Waage (Werte in Deben, die Waage neigt sich sichtbar) · **Schat und Deben**: 2 Rechenfragen · **Die Steuerlast**: 3 Rechenbeispiele (Fischer, Bauer, Händler) · **Stimmt das?** |
| 10 Familie und Kinder | Mutter Nefret mit Baby (Wohnviertel) | Innenhof mit Ofen und Webrahmen, Licht wechselt von Morgen bis Abend | **Ein Tag im Alten Ägypten**: 7 Entscheidungen im Tagesablauf (Baby tragen, Ziegen hüten, Namen, Hochzeit, Mitgift, Geburt) · **Stimmt das?** |
| 11 Spiel und Spaß für Groß und Klein | Bata (Spielplatz) | Spielplatz am Teich mit Schattendach | **Batas Spielzeugkiste**: 4 von 6 · **Senet**: spielbares Brett mit 30 Feldern gegen Bata, Wurfstäbe statt Würfel, Glücks- und Wasserfeld, „Noch einmal spielen“ · **Stimmt das?** (Schlangenspiel, Hund und Schakal, Ziegenspiel, Wasserspiele, Ringen) |
| 12 Die Pyramiden von Giseh | Baumeister Seneb (bei den Pyramiden) | Giseh mit drei Pyramiden und Sphinx, Baustelle mit Rampe | **Was wird gebraucht?**: 5 von 8 Bildkarten · **Steine transportieren**: Schlitten mit „Ziehen!“ oder Wischen die Rampe hinaufziehen, 3 Blöcke setzen · **Im Inneren**: 5 Kammern und Gänge im Querschnitt finden · **Stimmt das?** |

- Jede Station endet wie bisher mit einer Wissensprüfung (5 Fragen) und der Belohnung; danach wird die nächste Station freigeschaltet.
- Neuer Baustein `choiceSeries` in `src/minigames/Parts.js`: Entscheidungs- und Rechenfragen mit Antwortkarten (Zeilenumbruch, Hinweis bei Fehlern, kein Zeitdruck).
- Neue gezeichnete Symbole in `Icons.js` (Waren, Spielzeug), neue Kulissen in `Backdrops.js`, vier neue vorläufige Figuren in `public/assets/npc/` (haendlerin, mutter, spielkind, baumeister).
- Die Bildkarten von Station 12 stammen aus der Referenzgrafik „Pyramidenbau“ (`public/assets/station12/`).
- Senet ist ein Glücksspiel gegen den Computer. Auch wer verliert, bekommt Punkte und kann weitergehen oder noch einmal spielen.

## Was Phase 6 enthielt

| Station | Figur in der Welt | Kulisse | Minispiele |
|---|---|---|---|
| 5 Die ägyptische Gesellschaft | Priester Hapu (Dorfplatz) | Dorf mit Brunnen, Tempel, Markt | **Gesellschaftspyramide**: 9 Personen auf 4 nummerierte Stufen ziehen · **Stimmt das?**: 5 Aussagen über Aufstieg, Landbesitz, Diener und Sklaven |
| 6 Ackerbau und Viehzucht | Bäuerin Tia (Bauernhof) | Felder am Nil mit Schaduf | **Pflanzen**: 4 von 8 (Kartoffel, Mais, Tomate, Kakao stammen aus Amerika) · **Schaduf**: mit dem Hebelbaum Wasser schöpfen, die Felder werden grün · **Ernte**: 5 Arbeitsschritte ordnen |
| 7 Fischfang | Fischer Pepi (Fischerhafen) | Weiter Blick auf den Nil | **Fischen im Nil**: Papyrusboot steuern (Pfeiltasten oder Antippen), Netz auswerfen, Nilpferd und Krokodil ausweichen – 8 Fische · **Fangmethoden** zuordnen · **Haltbar machen** ordnen |
| 8 Die Jagd und ägyptischer Wein | Weinbäuerin Henut (Weinberg) | Weingarten mit Kelter, dann Papyrussumpf | **Vom Weinberg zum Krug**: 7 Schritte ordnen · **Tiere im Sumpf**: 6 versteckte Tiere finden (mit Steckbrief) · **Die Jagd**: Tiere nach Wüste und Sumpf sortieren |

Neue Bausteine in `src/minigames/Parts.js`: `dropSort` (Einsortieren per Ziehen/Antippen in beliebige Bereiche), `trueFalse` (Stimmt das?) und eine kompakte Reihenfolge für 5–7 Schritte. Gezeichnete Bildsymbole (Pflanzen, Fanggeräte) in `src/minigames/Icons.js`.

## Was Phase 5 enthielt

Jede Station hat eine eigene Kulisse, eine Figur in der Welt, zwei Minispiel-Teile, eine Wissensprüfung (5 Fragen) und die Belohnung. Ansprechen der Figur oder Antippen des Stationssymbols startet das Level.

| Station | Figur in der Welt | Kulisse | Minispiele |
|---|---|---|---|
| 2 Der Pharao als Gottkönig | Wesir (Königspalast, Theben) | Thronsaal mit Pharao, Fächern, Wachen | **Symbole der Macht**: 4 von 9 Bildkarten wählen · **Die Kronen**: weiße, rote, Doppel- und blaue Krone ihrer Bedeutung zuordnen |
| 3 Eine perfekt organisierte Verwaltung | Schreiber Hori (Verwaltungshaus) | Schreibstube mit Schriftrollen-Regalen | **Wer macht was?** (2 Runden): Aufgaben auf Pharao, Wesir, Schreiber, Soldat **ziehen** (oder antippen) · **Wer gibt wem Befehle?**: Rangfolge ordnen |
| 4 Eine mächtige Armee | Hauptmann Nacht (Militärlager) | Übungsplatz vor einer Grenzfestung | **Die Ausrüstung**: 4 von 8 Bildkarten wählen · **Bogenschießen**: 5 Pfeile auf eine bewegte Zielscheibe (Leertaste, Knopf oder Antippen) |

- Bildkarten und Porträts stammen aus den Referenzgrafiken der Level 2–4; Kronen, Kulissen und Figuren sind vorläufige, selbst gezeichnete Grafiken.
- Bei Fehlern erklärt die Figur in einer Sprechblase, warum etwas nicht passt; richtige Treffer bleiben stehen.
- Figuren in der Welt sagen, wenn ihre Station noch gesperrt ist, und bieten nach dem Abschluss das Wiederholen an.
- Technik: gemeinsame Grundlage `src/minigames/StationScene.js` und wiederverwendbare Bausteine `src/minigames/Parts.js` (Auswahl, Paare, Ziehen/Zuordnen, Reihenfolge) – damit lassen sich die Stationen 5–16 schnell und einheitlich bauen. Inhalte stehen in `public/data/minigames/pharao.json`, `verwaltung.json`, `armee.json`.

## Was Phase 4 enthielt

### Level 1 – Ägypten, ein Geschenk des Nils
- **Bauer Ipi** (NPC) steht an Station 1. Ansprechen → „Ja, ich helfe dir!“ startet die Station (auch über das Stationssymbol möglich).
- **Minispiel „Die Nilflut“** (eigene Szene, `src/minigames/NilfloodScene.js`, Inhalte in `public/data/minigames/nilflut.json`):
  1. Drei Bilder (aus der Referenzgrafik von Level 1) in die richtige Reihenfolge bringen: vor / während / nach der Flut
  2. Mit dem **Monatsregler** (Juli bis Juni) den richtigen Zeitpunkt wählen: Dämme öffnen (Juli–September), säen (Oktober–Februar), ernten (März–Juni). Der Nil steigt und fällt sichtbar mit dem gewählten Monat.
  3. Falsche Zeitpunkte werden erklärt, ab dem 2. Fehlversuch gibt es einen Tipp. Kein Zeitdruck.
- **Die Landschaft verändert sich sichtbar**: trocken und rissig → überflutet (Wasser strömt durch die Schleuse) → dunkler Schlamm (Rinder pflügen) → grüne Saat → reifes Getreide → abgeerntet mit Garben
- **Lernfragen** (5 Fragen nach Buch S. 8–9), Rückmeldung, **Wissensfragment 1**, Münzen, Punkte, **Freischaltung von Station 2**
- Wiederholen jederzeit möglich (ohne zweite Belohnung)

### Tierwelt
- **22 Tierarten, 72 Tiere** aus der bereitgestellten Tiergrafik, verteilt nach Lebensraum: Löwen, Hyänen, Oryx, Gazellen, Strauße, Skorpione und Geier in der Wüste; Krokodile, Reiher, Warane und Frösche am Ufer; Nilpferde im Wasser; Wildschweine und Python im Sumpf; Esel und Geckos bei den Dörfern; ein Elefant bei Elephantine
- Tiere laufen umher, scheue Tiere (Gazelle, Oryx, Strauß, Schakal, Wildschwein) flüchten vor der Spielfigur, Nilpferde schwimmen halb untergetaucht. Tiere haben keine Kollision und blockieren nie einen Weg.
- **Beobachten** (E oder antippen) öffnet einen Steckbrief; jede neue Art bringt 25 Punkte und 1 Münze
- **Tierbuch** (T oder im Aufgabenbuch): alle 22 Arten, unbekannte als Schattenbild

## Was Phase 3 enthielt

1. **Goldmünzen und Punkte**: Münzen liegen entlang der Wege (50 Stück), dazu 8 versteckte Fundstücke (Papyrusrollen, Udjat-Amulett, Schlüssel). Anzeige oben rechts.
   - Punkte: Münze 10 · Fundstück 50 · Antwort im 1. Versuch 100 / 2. Versuch 50 / später 20 · Station geschafft 500
   - Münzen: Münze 1 · Antwort im 1. Versuch 5 · Station geschafft 25
2. **Bestenliste** (Top 10, im Hauptmenü und im Pausemenü), ein Eintrag pro Abenteuer, nur auf diesem Gerät gespeichert
3. **Hintergrundmusik**: die beiden bereitgestellten Stücke laufen abwechselnd (AAC für Safari/iPad, OGG für andere Browser). Sie werden im Hintergrund nachgeladen; der Ton startet nach der ersten Berührung bzw. dem ersten Klick (Browser-Regel). Einstellbar: Musik an/aus, Lautstärke leise/mittel/laut, Geräusche an/aus
4. **Geräusche** (selbst erzeugt, lizenzfrei): Münze, Fund, richtig, falsch, Erfolg, Klick, Seite
5. **Aufgabenbuch** (B): aktuelle Mission mit Wegbeschreibung, alle 16 Missionen mit Status, Wissensfragmente, Münzen und Punkte
6. **Inventar** (I): Gegenstände und Wissensfragmente mit Beschreibung
7. **Stationsablauf**: Station ansehen → *Station beginnen* → Dialog → Wissensprüfung → Belohnung (Wissensfragment, Münzen, Punkte) → nächste Station wird freigeschaltet. Erledigte Stationen lassen sich wiederholen (ohne zweite Belohnung)
8. **Station 1** hat bereits eine Wissensprüfung mit 4 Fragen aus Kapitel 1 – damit ist die ganze Kette testbar. Bauer, Nilflut-Minispiel und Landschaftswechsel folgen in Phase 4
9. Spielstand **Version 2** – alte Spielstände werden automatisch übernommen

Stationsinhalte stehen in `public/data/station-content.json` (Schritte `dialogue`, `quiz`, `reward`; ab Phase 4 kommen Minispiele hinzu).

## Was Phase 2 enthielt

1. Große, zusammenhängende Karte (4000 × 6000 Pixel): Nil von Süden nach Norden mit Katarakt, Nildelta mit zwei Armen, Mittelmeer, Libysche und Arabische Wüste, Oase, Gebirge am Rand
2. Alle 16 Lernstationen in Buchreihenfolge, jede mit eigenem Ort (Palast, Militärlager, Markt, Pyramiden von Gizeh mit Sphinx, Schrifttempel …) und Stationssymbol
3. Wegenetz zwischen allen Stationen; sechs **Fähren** über Nil und Delta-Arme (im Alten Ägypten gab es keine Brücken über den Nil)
4. Stationen werden beim Näherkommen **entdeckt**; Infofenster zu jeder Station (Status: gesperrt / freigeschaltet / abgeschlossen)
5. **Weltkarte** (M) aus der echten Spielwelt mit eigener Position und **Schnellreise** zu entdeckten Stationen
6. Goldener **Zielpfeil** am Bildschirmrand zum nächsten Ziel; Anzeige oben links zeigt Station oder Region (Ost-/Westufer, Delta, Wüste, Ober-/Unterägypten)
7. Ortsnamen aus der Buchkarte: Gizeh, Memphis, Theben, Elephantine (Assuan)
8. Spielstand speichert zusätzlich die entdeckten Stationen

Technik: Boden, Kollision und Bepflanzung werden beim Laden einmal berechnet (`src/world/WorldBuilder.js`). Der Boden wird in halber Auflösung gemalt, damit Tablets genug Speicher haben (`terrainScale` in der Kartendatei).

## Was Phase 1 enthielt

1. Animiertes Hauptmenü (Neues Abenteuer, Spiel fortsetzen, Anleitung, Einstellungen)
2. Charakterauswahl mit 8 Figuren (aus der Referenzgrafik freigestellt) und Namenseingabe
3. Testgebiet „Am Nilufer“: Dorf, Tempel, Obelisken, Felder mit Nilschlamm und Kanälen, Nil mit Steg, Wüste
4. Steuerbare Figur (WASD/Pfeiltasten oder Touch-Joystick), Kamera folgt
5. Kollisionen mit Häusern, Palmen, Felsen und dem Nil; der Steg ist begehbar
6. NPC „Nebi, der alte Schreiber“ mit verzweigtem Dialog und Wiederholungsfrage
7. Dialogfenster im ägyptischen Stil (Namensschild, Schreibeffekt, Antwortknöpfe)
8. Automatische lokale Speicherung (Figur, Name, Position, Dialog-Merker), versioniert
9. Pause, Einstellungen, Kartenvorschau und Inventar-Platzhalter

## Steuerung

| Aktion | Computer | Tablet |
|---|---|---|
| Laufen | W A S D / Pfeiltasten | Joystick links unten |
| Sprechen / Benutzen | E (oder Figur anklicken) | Sprechblasen-Knopf |
| Dialog weiter | Leertaste / Klick | Textfenster antippen |
| Antwort wählen | 1–4 oder ↑↓ + Leertaste | Antwort antippen |
| Inventar · Karte | I · M | Knöpfe oben rechts |
| Pause | ESC | Zahnrad |

## Projektstruktur

```
index.html                 Einstieg
vite.config.js             base: './' für GitHub Pages
public/
  assets/characters/       8 freigestellte Spielfiguren (PNG)
  assets/npc/              Figuren der Stationen als SVG (VORLÄUFIGE GRAFIKEN)
  assets/world/            Palme, Häuser, Tempel, Obelisk, Felsen, Papyrus, Boot … (SVG, vorläufig)
  assets/ui/               karte-referenz.jpg (Menühintergrund, Kartenvorschau)
  assets/fonts/            Cinzel, Cinzel Decorative, Alegreya (SIL OFL)
  data/characters.json     Figuren
  data/dialogues/*.json    Dialoge (Knoten mit next / choices / setFlag)
  data/maps/aegypten.json  große Karte: Flüsse, Stationen, Wege, Fähren, Felder, Objekte, Ortsnamen
  data/stations.json       die 16 Lernstationen (Titel, Ort, Symbol, Phase, Weg-Tipp)
  data/station-content.json Ablauf der Stationen (Dialog, Quiz, Belohnung)
  data/items.json          Gegenstände
  data/animals.json        Tierarten, Steckbriefe, Lebensräume
  data/minigames/          Minispiel-Inhalte je Station (nilflut.json … pyramiden.json)
  assets/animals/          22 Tiere (aus der bereitgestellten Grafik freigestellt)
  assets/station1/         Zustandsbilder aus der Referenzgrafik von Level 1
  assets/station2-4/       Bildkarten und Porträts aus den Referenzgrafiken von Level 2–4
  assets/station12/        Bildkarten aus der Referenzgrafik „Pyramidenbau“
  assets/hieroglyphen/     51 freigestellte Hieroglyphen aus der bereitgestellten Grafik
  assets/audio/            4 Musikstücke (vom Projekt bereitgestellt, als .m4a und .ogg) und Geräusche (selbst erzeugt)
src/
  main.js                  Phaser-Konfiguration
  config/constants.js      Größen, Farben, Schriften
  scenes/                  Boot, Menü, Charakterauswahl, Welt, UI, Urkunde
  systems/                 SaveManager, Settings, InputController, DialogueManager, EventBus
  ui/                      Button, Modal, DialogBox, VirtualJoystick, Toast, UiTextures
  world/                   RiverSystem, TerrainPainter, CollisionMask, Scatter, Ferry,
                           StationMarker, WorldBuilder, WorldObjects, Ambient, Hieroglyphs (Inschriften)
  entities/                Player, Npc
  minigames/               NilfloodScene (Level 1), PharaoScene, VerwaltungScene, ArmeeScene (Level 2–4),
                           GesellschaftScene, AckerbauScene, FischfangScene, WeinScene (Level 5–8),
                           MarktScene, FamilieScene, SenetScene, PyramidenScene (Level 9–12),
                           HieroglyphenScene, SchreiberScene, WissenschaftScene, MedizinScene (Level 13–16),
                           LabyrinthScene, MazePainter, MumienScene (Finale), Icons,
                           StationScene (Grundlage), Parts (Minispiel-Bausteine), Backdrops (Kulissen)
```

## Grafiken – was noch benötigt wird

Die Referenzbilder sind fertige Szenen und lassen sich nicht direkt als Spiellevel nutzen.
Verwendet wurden:
- **Charakterbogen** → die 8 Figuren wurden freigestellt und als Einzelbilder gespeichert.
- **Illustrierte Karte** → Hintergrund im Hauptmenü und Kartenvorschau.
- **Level-Szenen 1–5** → Stil-Vorlage für Oberfläche (Pergament, Namensschild, Symbole).

Vorläufig selbst gezeichnet (SVG, austauschbar unter gleichem Dateinamen): Weltobjekte und der alte Schreiber.

Für eine noch hochwertigere Version wären hilfreich:
1. **Laufzyklen** je Figur als Spritesheet (4 Richtungen × ca. 4–6 Bilder, transparenter Hintergrund).
   Derzeit wird das Laufen durch Wippen/Neigen/Spiegeln simuliert (`Player.setDirection` ist dafür vorbereitet).
2. **NPC-Figuren** (alter Schreiber, Bauer, Wesir, Soldat, Baumeister) einzeln auf transparentem Grund.
3. **Einzelobjekte** im Stil der Referenzen (Palme, Lehmhaus, Tempel, Boot …) auf transparentem Grund.
4. Weitere Musikstücke können in `src/systems/AudioManager.js` (Liste `TRACKS`) und `src/scenes/AudioScene.js` ergänzt werden.

## Fachliche Hinweise zur Prüfung

- Dialoginhalte stammen aus Kapitel 1 der Buchvorlage (Kemet/Descheret, Fließrichtung, Nilschlamm).
- „Nebi“ und die verschwundene Schriftrolle sind **erfundene Handlung**.
- **Finale**: Nebi, Imi, das Labyrinth und die Schriftrolle sind **erfundene Handlung**. Die echte Cheops-Pyramide hat kein Labyrinth und keinen Mumienwächter. Die Torfragen und Duellfragen stammen aus den geprüften Wissensprüfungen der Stationen.
- **Station 13–16** (Buch S. 108–115): Tempelschreiber Kenna, Schulmeister Bak, Sternkundiger Senu und Heiler Sabu sind erfundene Figuren.
- Station 13: Das Buch erklärt die Leserichtung am Schilfrohr. Im Spiel lautet die Regel „Menschen und Tiere schauen zum Anfang der Zeile“ – das ist dieselbe Regel, nur an anderen Zeichen erklärt (bitte prüfen). Das Zeichen für „Sonne“ ist in der Grafik eine rote Scheibe (im Buch ein Kreis mit Punkt).
- Station 14: Die Diktat-Zeichenfolgen sind Übungsreihen ohne Bedeutung. Die Hinweise zu Füller, Bleistift und Radiergummi sind allgemeines Wissen und stehen nicht im Buch.
- Station 15: Die Zahlzeichen (Strich, Bogen, Schnörkel, Lotusblume) sind nach der Abbildung im Buch selbst gezeichnet. Die Rechenbeispiele 23, 1205, 132 und 2041 sind ausgedacht, 314 stammt aus dem Buch. Die Sonnenuhr-Beschreibung im Buch („bis Mittag längere Schatten“) wurde bewusst nicht abgefragt, weil sie missverständlich ist.
- Station 16: Kartoffel und Kakao als falsche Heilpflanzen (aus Amerika) wie bei Station 6.
- **Hieroglyphen in der Welt** sind Schmuck ohne Textbedeutung.
- **Station 9–12** (Buch S. 56–57, 68–71, 94–95): Händlerin Meret, Mutter Nefret, das Kind Bata und Baumeister Seneb sind erfundene Figuren.
- Station 9: Das Tauschbeispiel Haus = 2 Tücher + Bett (10 Deben) und die Umrechnung 1 Deben = 12 Schat = 90 g Gold stammen aus dem Buch. Die Warenwerte in Tauschrunde 2 und 3 sowie alle Steuer-Anteile in den Rechenaufgaben (jeder 5. Fisch, 10 von 30 Säcken, jeder 4. Krug) sind **ausgedachte Beispielzahlen** und im Spiel so gekennzeichnet.
- Station 10: Der Tagesablauf ist eine erzählerische Klammer; die Inhalte jeder Entscheidung stehen im Buch.
- Station 11: Die **Senet-Regeln sind für das Spiel festgelegt** (3 Figuren je Spieler, 4 Wurfstäbe, Feld 15 und 26 Glück, Feld 27 Wasser, Tauschen beim Treffen). Das Spiel sagt ausdrücklich, dass die echten Regeln unbekannt sind. Die Symbole auf den Feldern sind frei gestaltet. „Fahrrad vor gut 200 Jahren erfunden“ ist eine Zusatzinformation.
- Station 12: Das Buch beschreibt den **Bau** der Pyramiden nicht. Ergänzt und **bitte prüfen**: die Werkzeugauswahl (Steinblöcke, Holzschlitten, Seile, Rampe, Lot richtig; Säge, Kupfernägel falsch), der Transport auf Schlitten über eine Rampe (im Spiel als Vermutung der Forschung formuliert) und die Aussage, dass nach heutigem Wissen keine Sklaven, sondern versorgte Arbeiter und Bauern im Frondienst die Pyramiden bauten. Die Referenzgrafik nennt „Wasserwaage“, zeigt aber ein Lot – im Spiel heißt die Karte „Lot“; die Karte „Ochsen“ wurde weggelassen, weil die Zuordnung strittig wäre. Der Querschnitt ist vereinfacht nach der Schemazeichnung des Buches.
- **Station 5–8** (Buch S. 38–45): Priester Hapu, Bäuerin Tia, Fischer Pepi und Weinbäuerin Henut sind erfundene Figuren. Frauen als Bäuerin und Weinbäuerin sind eine erzählerische Entscheidung.
- Station 5: Die Pyramide ist eine **vereinfachte Darstellung**. Die Stufen sind bewusst nur nummeriert. Die Reihenfolge folgt dem Buch: Pharao – Adlige – Schreiber, Priester, Handwerker – Fellachen, Diener, Sklaven. Diener und Sklaven werden ausdrücklich unterschieden.
- Station 6: Die vier falschen Pflanzen (Kartoffel, Mais, Tomate, Kakao) stammen aus Amerika – das steht nicht im Buch, ist aber gesichert.
- Station 8: Die Zuordnung Wüste/Sumpf folgt S. 44; „Antilope“ steht für Oryx und Gazelle.
- **Station 2–4** (Buch S. 20–27): Wesir ohne Namen; **Schreiber Hori** und **Hauptmann Nacht** sind erfundene Figuren.
- Station 2: Die Referenzgrafik zeigt eine „Krone“ – im Spiel heißt die Karte richtig **Nemes-Kopftuch**; Krummstab und Geißel heißen nicht „Zepter“. Die Kronen-Zuordnung folgt S. 21.
- Station 4: Der **Helm** gilt als falsch, weil ägyptische Fußsoldaten meist ohne Helm kämpften (nicht im Buch, bitte prüfen). Das **Sichelschwert** (Chepesch) gilt als richtig; laut Buch kämpften die Soldaten lange vor allem mit Axt und Lanze.
- **Bauer Ipi** ist eine erfundene Figur. Die Fachinhalte im Minispiel stammen aus dem Buch (S. 8–9, 40–41): Nilschwelle ab Juli, Wasser geht ab Oktober zurück, Aussaat bis zum Frühjahr, Ernte von Mitte März bis Ende Juni, Hapy, Herodot.
- Zusätzlich (nicht im Buch, bitte prüfen): die Jahreszeiten-Namen **Achet, Peret, Schemu**; die Monatsgrenzen im Spiel sind vereinfacht (Flut Juli–September, Aussaat Oktober–Februar, Ernte März–Juni).
- **Tier-Steckbriefe** sind zusätzliche Informationen und sollten fachlich geprüft werden (u. a. Sachmet, Sobek, Taweret, Nechbet, Heket, Selket, Benu, Uräus-Kobra). Elefanten lebten zur Zeit der Pharaonen kaum noch in Ägypten – darauf weist der Steckbrief hin; die Tiergrafik-Schlange wird als „Python“ geführt.
- **Goldmünzen** sind eine reine Spielbelohnung: Münzen gab es in Ägypten erst sehr spät; vorher wurde getauscht (Thema von Station 9). Darauf weist auch die Anleitung hin.
- Das **Udjat-Auge** als Schutzamulett ist historisch belegt.
- Über den Nil führen **Fähren statt Brücken** – Brücken über den Nil gab es im Alten Ägypten nicht.
- Station 2 trägt **Krummstab und Geißel** als Symbol (statt einer Krone wie in der Referenzkarte).
- Alexandria und der Leuchtturm aus der Referenzkarte fehlen bewusst: Sie entstanden erst nach 331 v. Chr.
- Die Karte ist nicht maßstabsgetreu; die Stationsorte sind spielerisch verteilt.
- Die Boote haben bewusst **rechteckige Segel** (altägyptisch); dreieckige Segel wie in den Referenzbildern sind spätere Feluken.
- Schreiberinnen und Jägerinnen sind im Alten Ägypten kaum belegt – die Figurenwahl ist eine erzählerische Entscheidung.

## Speicherstand

`localStorage`, drei Speicherplätze: `geheimnis-des-nils.spielstand` (Platz 1), `….spielstand.2`, `….spielstand.3`; der zuletzt benutzte Platz steht in `geheimnis-des-nils.speicherplatz`. Feld `version` (aktuell 2; Spielstände der Version 1 werden automatisch umgewandelt).
Gespeichert werden u. a. Position, freigeschaltete und abgeschlossene Stationen, Inventar, Münzen, Punkte, Stationsergebnisse und beobachtete Tiere. Export/Import als JSON-Datei (Kennzeichen `"spiel": "Das Geheimnis des Nils"`).
Löschen über die Speicherplatz-Auswahl (✕) oder *Einstellungen → Spielstand löschen*.

## Lizenzen
Phaser: MIT. Schriften: SIL Open Font License (Dateien in `public/assets/fonts/`). Musik: vom Projektinhaber bereitgestellt. Kyrillische Schriften: Alegreya / Alegreya SC (SIL Open Font License, `public/assets/fonts/OFL-Alegreya*.txt`). VoytsQuest-Logo und Intro: Eigentum von VoytsQuest. © 2026 VoytsQuest.
