# Prüfungen im Browser

Was sich nur im Browser zeigt, lässt sich nur im Browser prüfen: Tastatur auf
dem Handy, Platz in der Ablage, Fokus in einem Dialog, Kontrast einer Fläche.
Die Einheitentests (`npm test`) sehen davon nichts.

Diese Skripte liefen bisher in einem Kratzverzeichnis außerhalb des Projekts –
und waren nach einem Zurücksetzen des Containers weg, samt der Beweise, die
darin steckten. Deshalb liegen sie jetzt hier.

## Laufen lassen

Erst einen Entwicklungsserver starten:

```
npm run dev -- --port 5178
```

Dann ein Skript:

```
node pruefungen/speicher-voll.mjs
```

| Skript | prüft |
| --- | --- |
| `rundgang.mjs` | jede Ansicht und Unteransicht, zwei Handygrößen und Rechner, hell und dunkel: Überlauf, abgeschnittener oder überlaufender Text, überdeckte Knöpfe, Schrift unter 12 px, Fehler in der Konsole |
| `heute-karte.mjs` | Heute-Karte am kleinen Handy (360 px): „Gelesen" überdeckt keinen Hinweis, die Karte ist oben nicht abgeschnitten, das Rad scrollt bis zum Ende, und ein Tipp auf „Als Nächstes" trifft den Link (nicht „Gelesen") und öffnet den Tag – mit langem Titel zu jeder Uhrzeit |
| `karten.mjs` | was der Rundgang gefunden hat, als einzelne Zusicherungen |
| `zeitachse.mjs` | dass die Zeitachse bei „jetzt" bzw. beim ersten Termin aufgeht, auch an Tagen mit Ganztägigem |
| `kalender-einlesen.mjs` | Kalender einlesen über Datei und über eingefügten Text |
| `speicher-voll.mjs` | die Warnung, wenn der Browser nichts mehr speichert |
| `notspur.mjs` | dass die letzte Änderung beim Wegwischen auch mit vielen Belegen gerettet wird, samt Bildern |
| `abgleich.mjs` | verschobene und entfallene Termine beim erneuten Einlesen |
| `grossansicht.mjs` | Großansicht am Handy (was verschwindet, was bleibt, Höhe der Zeitachse, Titel im Monat) und die aufklappbaren Abschnitte unter Mehr |
| `doppelte.mjs` | doppelt eingelesene Termine aufräumen, und dass erneutes Einlesen keine neuen anlegt |
| `gleichzeitig.mts` | zwei Geräte ändern denselben Eintrag bzw. das Preisgedächtnis gleichzeitig – braucht den Firestore-Emulator, läuft daher nicht in der CI (Aufruf im Kopf der Datei) |

`testdaten.mjs` hält den gemeinsamen Planer mit vollen Daten. Leere Ansichten
zeigen keine Darstellungsfehler; die meisten, die der Rundgang fand, sah man erst
mit einem Titel wie „Angebot für die Ladetechnik der Wohnmobilsparte
überarbeiten und abstimmen".

Der Rundgang prüft sich zuerst selbst: Er baut fünf Fehler absichtlich in die
Seite ein und bricht ab, wenn er einen davon nicht findet. Ein Rundgang mit
„Keine Befunde" ist nur etwas wert, wenn feststeht, dass er Befunde überhaupt
sehen kann.

Zwei Umgebungsvariablen, falls es hakt:

| | |
| --- | --- |
| `PLANER_URL` | andere Adresse als `http://localhost:5178/` |
| `PLAYWRIGHT_PACKAGE` | Pfad zum Playwright-Paket, wenn es nicht im Projekt liegt |
| `PLAYWRIGHT_CHROMIUM` | Pfad zu einem Chromium, wenn unter `/opt/pw-browsers` keines liegt |

Playwright ist **keine** Abhängigkeit des Projekts: Der Browser wiegt mehrere
hundert Megabyte, und wer den Planer nur bauen will, braucht ihn nicht.

## In der CI

Der Workflow „Prüfen und veröffentlichen" hat einen eigenen Job **Prüfungen im
Browser**. Er holt Playwright nur für den Lauf (`npm install --no-save`),
startet den Entwicklungsserver auf 5178 und lässt jedes Skript in diesem Ordner
laufen (außer `testdaten.mjs`) – auch dann weiter, wenn eines fällt. Die
Zusammenfassung des Laufs zeigt jede Prüfung mit Ergebnis und Dauer; fällt
eine, liegen Protokolle und Bildschirmfotos als Artefakt `pruefungen` am Lauf.

Ein neues Skript hier läuft also automatisch mit. Es muss nur bei einem Fehler
mit einem Code ungleich 0 enden.

Der Job läuft bei Pull Requests und auf `main`, hält das Veröffentlichen aber
nicht auf: Der Deploy hängt nur an „Prüfen und bauen". Von Hand laufen lassen
lohnt sich trotzdem – vor allem gegen den alten Stand (siehe unten), das kann
die CI nicht.

## Die Regel

**Jede Prüfung muss gegen den alten Stand fallen.** Eine Prüfung, die auch
ohne die Änderung grün ist, prüft nichts – sie bestätigt nur, dass das
Programm läuft. Deshalb steht in jedem Skript, welcher Fehler es ausgelöst
hat, und deshalb wird vor dem Einchecken einmal mit dem alten Code gelaufen.

Ebenso wichtig: **in beide Richtungen prüfen.** `speicher-voll.mjs` prüft
nicht nur, dass die Warnung bei vollem Speicher erscheint, sondern auch, dass
sie bei freiem Speicher *nicht* erscheint. Eine Warnung, die immer da ist, ist
keine Warnung.
