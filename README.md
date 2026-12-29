# Elektrische Antriebe & Aktorik: Animationen zur Vorlesung

Interaktive Website zur Vorlesung von Prof. Dr.-Ing. Frank Bender, DHBW Stuttgart. Benennungen, Farben und Zahlenbeispiele folgen Skript und Übungen. Aufbau und Gestaltung entsprechen den Robotik-Seiten (MobileRobotSim, BraccioRobotSim, RobotikLabor).

## Starten

Online: https://papillon220.github.io/Aktorik-Applets/

Offline: `index.html` im Browser öffnen. Es ist keine Installation und keine Internetverbindung nötig.

## Beispiele

| Kapitel | Beispiel | Direktlink | Übung |
|---|---|---|---|
| 1. Grundlagen | Lorentzkraft, Rechte-Hand-Regel, Induktion, Reluktanz | `#kraftwirkungen` | |
| | Zahnradgetriebe & Gewindeantrieb | `#getriebe` | 1.2 |
| 2. Elektrische Antriebstechnik | Gleichstrommotor: Kommutierung, Drehmomentverlauf | `#gleichstrommotor` | |
| | DC-Motor: Simulation, Arbeitsbereiche, Feldschwächung | `#gleichstrommotor-simulation` | 1.3, 3.1 |
| | Vier-Quadranten-Steller / Vollbrücke | `#vollbruecke` | 3.2 |
| | Schrittmotor: Voll-, Halb-, Mikroschritt | `#schrittmotor` | 2.1, 3.3, 3.4 |
| | Synchronmotor: Stellungen, Ruhelagen, Drehmoment | `#synchronmotor` | 2.2 |
| | Synchronmotor: Zeigerdarstellung | `#synchronmotor-zeiger` | 2.3 |
| | BLDC / EC-Motor | `#bldc` | |
| | Asynchronmotor: Typenschild | `#asynchronmotor` | 2.4 |
| | Elektromagnetische Direktantriebe | `#direktantriebe` | 2.5 |
| | Feldorientierte Regelung | `#feldorientierte-regelung` | 3.5 |
| 3. Fluidtechnik | Hydraulikschaltplan lesen: Vorschubachse, Hubtisch, Fahrantrieb | `#hydraulikschaltplan` | |
| | Axialkolbeneinheit in Schrägscheibenbauart | `#axialkolbeneinheit` | 4.1 |
| | Lastabhängige und lastkompensierte Schaltung | `#load-sensing` | |
| | Ventile: Benennung und Funktion | `#ventile` | |
| 4. Unkonventionelle Aktoren | Piezoaktor: Längs-/Quereffekt, Stapelaktor | `#piezoaktor` | 5.1, 5.2 |
| | Formgedächtnislegierung | `#formgedaechtnis` | 5.3 |

## Links in den Vorlesungsfolien

1. Reiter **Folien-Links** öffnen, beim Beispiel **Bild kopieren** und in die Folie einfügen. Alternativ das PNG aus `bildlinks/` einfügen.
2. **Link kopieren**, in PowerPoint Rechtsklick auf das Bild → *Link* → Adresse einfügen.

Links für Folien immer aus der Online-Version kopieren. Der Link gilt für die Adresse, unter der die Seite gerade geöffnet ist; aus der lokal geöffneten Seite funktioniert er nur auf diesem Rechner.

Einstellungen lassen sich mitgeben: im Beispiel einstellen und dort **Link kopieren** wählen. Ergebnis ist zum Beispiel `index.html#ventile?v=dbv&pe=100` oder `index.html#schrittmotor?mode=mikro`. Mit `index.html?theme=light#bldc` startet die Seite in der hellen Darstellung.

## Bedienung in der Vorlesung

| Taste | Wirkung |
|---|---|
| Leertaste | Start / Pause |
| → | Einzelschritt |
| R | Zurücksetzen |
| F | Vollbild |

Die Animationen starten mit Tempo 0,50×. Angegebene Geschwindigkeiten und Zeitlupen-Maßstäbe gelten bei 1,00×. Das Grundtempo steht in `js/core.js` (`EA.TEMPO`).

## Dateien

| Pfad | Inhalt |
|---|---|
| `index.html`, `css/style.css` | Seitengerüst und Gestaltung |
| `js/core.js` | Bedienelemente, Zeichenfunktionen, Formelsatz, Diagramme |
| `js/hand3d.js` | Räumliche Hand für die Rechte-Hand-Regel |
| `js/pumpe3d.js` | Räumliches Modell der Axialkolbeneinheit (WebGL ohne Bibliothek; ohne WebGL erscheint das Schnittbild) |
| `js/main.js` | Reiter, Direktlinks, Übersicht, Folien-Links, Versionsnummer |
| `js/k1-…` bis `js/k4-…` | Beispiele nach Kapiteln |
| `js/k3-schaltplaene.js` | Hydraulikschaltplan: Hubtisch und Fahrantrieb |
| `bildlinks/` | fertige Bilder für die Folien |
| `tools/bildlinks.mjs` | erzeugt die Bilder neu: `node tools/bildlinks.mjs` |

## Neues Beispiel ergänzen

In einer Kapiteldatei `EA.add({ id, kap, kurz, titel, ctl, init, step, draw, … })` aufrufen. Der Kopf von `js/core.js` beschreibt alle Felder. Reiter, Kachel, Direktlink und Bild-Link entstehen automatisch. Danach die Bilder neu erzeugen und in `js/main.js` die Version erhöhen (zweite Stelle je Änderung).

## Annahmen

Werte, die weder Skript noch Übung vorgeben, sind angenommen und im jeweiligen Beispiel genannt. Dazu gehören Ankerinduktivität und Trägheitsmoment des DC-Motors, das Kippmoment des Asynchronmotors, Drücke und Volumenströme der Ventile und die Umwandlungstemperaturen der Formgedächtnislegierung. Die Hydraulikschaltpläne sind neu gezeichnet: Vorschubachse nach H. Bernstein, Fahrantrieb nach der Vorlesung, Hubtisch als eigenes Beispiel. Das Schaubild des BLDC-Motors ist im Aufbau an die Animation von Nanotec angelehnt und neu gezeichnet.
