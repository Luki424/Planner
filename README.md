# Tagesplaner

Ein Planungswerkzeug für den privaten und beruflichen Tag, gedacht für zwei
Personen mit einem gemeinsamen Haushalt. Aufgaben sammeln sich in einem Pool und
werden von dort als Zeitblöcke in den Tag gezogen – so zeigt der Plan nicht nur,
*was* ansteht, sondern auch, *ob es überhaupt in den Tag passt*. Dazu eine
gemeinsame Einkaufsliste mit Kostenschätzung und Spracheingabe für unterwegs.

Ausgelegt auf das Handy: alle Bedienelemente sind fingertauglich, das Ziehen läuft
über Pointer-Events statt über die HTML5-Drag-API.

Die Farbwelt ist aus einem Foto abgeleitet – Laubgrün im Schatten, warmes
Sonnenlicht, heller Kiesweg. Die Neutraltöne liegen deshalb in der Familie von
Hafer, Sand und Umbra statt bei Blaugrau oder Oliv, und der Akzent ist ein
gedämpftes Grün, das sich weder mit den Signalfarben noch mit den Bereichsfarben
verwechseln lässt. Wie warm sie wirklich sind, wird nachgerechnet: siehe
[Werkstattbuch](./WERKSTATTBUCH.md#wärme-nachgemessen).

## Inhalt

- **Loslegen:** [Starten](#starten) · [Ansichten](#ansichten) · [Am Handy](#am-handy) · [Schnellzugriffe und Teilen](#schnellzugriffe-und-teilen) · [Tastatur](#tastatur)
- **Planen:** [Heute](#heute) · [Suchen](#suchen) · [Assistent](#assistent) · [Erinnerungen](#erinnerungen) · [Zu erledigen](#zu-erledigen) · [Bucketlist](#bucketlist) · [Monat](#monat) · [Kalenderwoche](#kalenderwoche) · [Bilanz](#bilanz--wo-geht-die-zeit-hin) · [Ganztägig](#ganztägig) · [Jahrestage](#geburtstage-und-jahrestage) · [Wer macht was](#wer-macht-was) · [Kommentare](#kommentare) · [Urlaub](#urlaub)
- **Haushalt:** [Einkauf und Richtwerte](#richtwerte-für-preise) · [Gänge im Laden](#gänge-im-laden) · [Haushaltskasse](#haushaltskasse) · [Essensplan](#essensplan) · [Wo seid ihr](#wo-seid-ihr)
- **Termine von außen:** [Kalender](#kalender) · [Spracheingabe](#spracheingabe)
- **Daten:** [Papierkorb](#papierkorb) · [Gemeinsame Nutzung](#gemeinsame-nutzung) · [Wenn etwas schiefgeht](#wenn-etwas-schiefgeht) · [Ohne Netz](#ohne-netz)
- **Aussehen:** [Gestaltung](#gestaltung) · [Hell oder dunkel](#hell-oder-dunkel) · [Euer Bild](#euer-bild)
- **Technik:** [Veröffentlichen](#veröffentlichen) · [Aufbau](#aufbau) · [Emulatoren](#entwicklung-gegen-die-emulatoren) · [Bekannte Grenzen](#bekannte-grenzen)

Warum etwas so gebaut ist, welche Fehler gemeldet und wie sie gefunden
wurden, steht im [Werkstattbuch](./WERKSTATTBUCH.md).

## Starten

```bash
npm install
npm run dev            # Entwicklungsserver
npm test               # Einheitentests (Sprache, Preise, Feiertage, Urlaub,
                       #                 Kalender, Essen, Kasse, Erscheinungsbild)
npm run build          # Produktions-Build nach dist/
npm run build:single   # alles in einer einzelnen HTML-Datei
```

## Ansichten

**Tag** – Zeitachse mit 15-Minuten-Raster. Aufgaben zieht man am Griff (⠿) aus
dem Pool auf die Achse oder tippt „Einplanen", dann sucht der Planer die nächste
freie Lücke. Blöcke lassen sich verschieben und am unteren Rand in der Dauer
ziehen; überlappende Blöcke stehen nebeneinander – am Handy mit eigenen Regeln,
siehe [Am Handy](#am-handy). Feste
Termine (Meetings, Arzt) sind ein eigener Blocktyp, schraffiert dargestellt.
Ganztägiges steht in einem Streifen über der Achse, siehe unten.

**Liste** – Drei Karteikarten: *Zu erledigen*, *Wiederkehrend* und die
*Bucketlist*. Letztere ist ausdrücklich **keine** Aufgabenliste, siehe unten.

**Woche** – Zwei Karteikarten. *Woche* zeigt sieben Spalten mit
Auslastungsbalken je Tag, Blöcke per Ziehen zwischen Tagen verschiebbar. Am
Handy stehen die Tage untereinander, Titel und Uhrzeit größer als in den
schmalen Spalten am Bildschirm; ein Tag ohne Termine bleibt flach, statt eine
volle Karte für das Wort „frei" zu verbrauchen.

Sind Personen angelegt, zeigt jeder Tageskopf die Auslastung je Person statt
einer Gesamtsumme. *Monat* siehe unten – beides in einem Reiter, weil es
dieselbe Frage in zwei Auflösungen ist.

**Kein Aufgabenpool daneben.** Er belegte 370 der 1440 Pixel, und was blieb,
teilten sich sieben Spalten: für den Titel eines Termins waren es am Ende
75 Pixel. „Zahnarzttermin Dr. Berger" ist darin bei keiner Schriftgröße
lesbar – kleinere Schrift half nicht, sie machte es schlimmer. Ohne den Pool
sind es 134 Pixel.

Er ist aber nicht weg, sondern **ausklappbar über der Woche**: als Streifen,
in dem die Karten nebeneinander stehen. So bleibt das Ziehen einer Aufgabe
auf einen Wochentag möglich, ohne dass die Spalten wieder schmal werden – er
kostet nur Höhe, und die auch nur, solange er offen ist. Standardmäßig zu;
die Wahl bleibt auf dem Gerät. Im Monat gibt es ihn nicht, dort fehlt die
Ablagefläche.

Die Spaltenhöhe richtet sich nach dem vollsten Tag. Vorher verteilten die
sieben Spalten die ganze Resthöhe unter sich, und fünf leere Tage standen als
330 Pixel hohe Kästen da.

**Einkauf** – Positionen mit Menge, Einheit und geschätztem Preis. Oben steht die
Summe der offenen Positionen, daneben wie viele noch keinen Preis haben.
Abgehaktes wandert in den Bereich „Im Wagen", damit im Laden sichtbar bleibt, was
schon eingesammelt ist und was das bisher kostet.

Die Liste merkt sich Preise: Wer „Milch" tippt, bekommt den zuletzt bezahlten
Preis vorgeschlagen und übernimmt ihn, ohne ihn erneut einzugeben. Für alles,
was ihr noch nie gekauft habt, springt ein **Richtwert** ein – siehe unten. Vorschläge
zeigen verwandte Artikel samt Preis; was schon offen auf der Liste steht, wird
nicht erneut angeboten. Das Gedächtnis überlebt das Aufräumen nach dem Einkauf
und gilt für beide im Haushalt – wer den Preis einmal einträgt, hat ihn für
beide hinterlegt.

**Urlaub** – Urlaubskonto und Reiseplanung, siehe unten.

**Liste** – Zwei Karteikarten. *Zu erledigen* ist die Aufgabenliste ohne
Zeitachse: eintippen, abhaken, in Listen sortieren. *Wiederkehrend* führt die
Serien – täglich, wöchentlich an bestimmten Wochentagen oder monatlich, jeweils
mit Intervall („alle zwei Wochen"). Serien erzeugen ihre Aufgaben erst, wenn der
jeweilige Tag betrachtet wird; ein gelöschter Serientermin kommt nicht wieder.
Beides in einer Ansicht, weil eine Serie nichts anderes ist als eine Aufgabe,
die wiederkommt.

**Mehr** – Personen, Bereiche, Tageszeiten, Kapazität, geteilte Nutzung,
Export/Import.

## Heute

Beim ersten Öffnen des Tages steht oben eine Karte: wer nicht da ist,
Geburtstage und Jahrestage, der nächste Termin, fällige Aufgaben, was es zu
essen gibt und wie viel auf der Einkaufsliste steht. Jede Zeile führt
dorthin, wo sie herkommt.

| Fall | Verhalten |
| --- | --- |
| *Gelesen* oder eine Zeile angetippt | die Karte ist weg bis morgen – **je Gerät**: Wer am Handy draufgeschaut hat, sieht sie am Laptop trotzdem |
| Nichts steht an | keine Karte; eine leere wäre nur ein Hindernis |
| Termine schon vorbei | zählen nicht mehr mit, „als Nächstes" rückt minütlich weiter |
| Erledigte Aufgabe im Tagesplan | taucht nicht auf |

Vorbild ist die Tagesagenda, die Cozi morgens per Mail verschickt. Eine Mail
geht ohne Server nicht – die Karte beim Öffnen ist das, was davon ehrlich
machbar ist.

## Suchen

Ein Knopf in der Kopfzeile, die Taste `/`, und über allem liegt ein Feld.
Gesucht wird in **Terminen, Aufgaben, Einkäufen, Jahrestagen, Reisen,
Ausgaben und Rezepten** gleichzeitig – in Titeln und Notizen.

Kein eigener Reiter: Suchen ist kein Ort, an dem man sich aufhält, sondern
ein Weg irgendwo hin. Der Deckel geht auf, man tippt, man landet – und die
Ansicht darunter ist noch die, aus der man kam.

| Fall | Verhalten |
| --- | --- |
| Ein Buchstabe | wird nicht gesucht – er träfe alles |
| Mehrere Wörter | müssen **alle** vorkommen; „zahnarzt berger" findet den einen Termin, nicht jeden Zahnarzt und jeden Berger |
| Umlaute, Groß/klein | egal: „kuechen" findet „Küchenrolle" |
| Wortmitte | zählt: wer „arzt" sucht, findet den Zahnarzt – aber „Arzttermin" steht davor |
| Reihenfolge | Wortanfang vor Wortmitte, Titel vor Notiz, Nahes vor Fernem, Offenes vor Erledigtem |
| Ein Treffer | führt dorthin, wo er steht: auf seinen Tag, in die Liste, auf die richtige Karteikarte |
| Tastatur | `/` öffnet, ↑↓ blättert, Enter öffnet, Esc schließt |

Warum die Reihenfolge so viel Aufmerksamkeit bekommt: Ein Treffer, den man
sucht, steht selten allein da. Nach dem Einlesen eines Arbeitskalenders
liegen dreihundert Termine im Jahr – „Besprechung" trifft dann vierzig davon,
und nur die Sortierung entscheidet, ob die Suche etwas taugt.

Eine Sammlung fehlt bewusst: **Belege.** Auf einem Foto steht kein
durchsuchbarer Text, und die Ausgabe daneben ist ohnehin auffindbar.

## Assistent

Eine Blase am unteren Rand, Taste `k`, oder ein Zuruf: ein Chat, der euren
Plan kennt. *„Was steht Donnerstag an?"*, *„Wie viel haben wir diesen Monat
für Lebensmittel ausgegeben?"* – oder gleich *„Zahnarzt am Dienstag um
zehn"*.

Zwei Entscheidungen tragen das Ganze, und beide gehören erklärt.

### Der Schlüssel bleibt auf dem Gerät

Der Planer ist eine reine Browser-Seite auf einer **öffentlichen** Adresse;
einen Server, der einen Schlüssel für alle verwahren könnte, gibt es nicht.
Ein eingebauter Schlüssel wäre für jeden benutzbar, der die Seite aufruft –
auf eure Rechnung.

Also gehört der Zugang euch: unter *Mehr → Assistent* trägt ihn jeder einmal
auf seinem Gerät ein. Er liegt im Gerätespeicher und ausdrücklich **nicht** im
abgeglichenen Zustand, sonst stünde er in der gemeinsamen Datenbank. Der
Preis ist die doppelte Eingabe; die Alternative wäre ein Schlüssel, der
herumliegt.

Unterstützt sind Anthropic (Claude) und OpenAI. Die Kosten laufen über euer
Konto beim jeweiligen Anbieter.

### Geändert wird erst nach einem Fingertipp

Der Assistent darf lesen und vorschlagen – eintragen darf er nichts von
selbst. Was er tun würde, steht als Satz da: *„Termin am 11.8. um 10:00
(45 min): Zahnarzt Dr. Berger"*, daneben *Übernehmen*. Ein Missverständnis
ist damit eine Rückfrage und kein falscher Termin.

Vorschläge werden vorher geprüft. Kommt statt eines Datums *„nächsten
Dienstag"* zurück oder eine Uhrzeit, die keine ist, wird der Vorschlag gar
nicht erst angeboten – lieber nichts als etwas, das nach dem Bestätigen
anders aussieht als angekündigt.

| Fall | Verhalten |
| --- | --- |
| Was er anlegen kann | Termin, Aufgabe, Einkauf, Ausgabe – mehr Werkzeuge gibt es nicht |
| Ohne Schlüssel | steht da, was fehlt und wo man ihn einträgt, statt eines Feldes, das nichts tut |
| Abgelehnter Schlüssel | wird auf Deutsch gemeldet, nicht als „401" |
| Gespräch | überlebt das Schließen des Deckels, nicht den Neustart; *Neu* räumt es weg |
| Zweimal übernehmen | geht nicht – nach dem Tippen steht dort „eingetragen ✓" |
| Tastatur | `k` öffnet, Enter schickt, Umschalt+Enter macht eine neue Zeile, Esc schließt |
| Freihändig | 🎤 antippen und sprechen – oder „Hey Planer“ rufen, wenn eingeschaltet |

### Sprachsteuerung

Der Assistent lässt sich freihändig bedienen – gedacht fürs Kochen, fürs
Auto, für ein Kind auf dem Arm.

**Fragen.** Ein Mikrofon neben dem Eingabefeld. Antippen, sprechen, kurz
still sein – die Frage geht von selbst hinaus. Bewusst ohne zweiten
Fingertipp: Ein Diktat, das man anschließend noch bestätigen muss, wäre nur
ein umständliches Eingabefeld. Der Fingertipp bleibt dort, wo er hingehört –
beim *Eintragen*. Fragen ändert nichts.

Was gehört wird, steht währenddessen in Lesegröße über der Eingabe. Dieselbe
Lehre wie beim Diktat im Tagesplan: Wer nicht sieht, ob etwas ankommt,
spricht lauter statt weiter.

**Antworten.** Werden vorgelesen. Der Lautsprecher oben im Fenster schaltet
das um – die Lage entscheidet, im Auto ja, im Wartezimmer nicht, und dafür
geht niemand ins Menü. Die Vorschläge werden mitgesprochen: „Ich kann zwei
Sachen eintragen", ohne zu sagen welche, wäre die Hälfte einer Antwort. An
jeder Antwort steht außerdem ein kleiner Lautsprecher zum Nachhören.

Lange Antworten werden in Sätze zerlegt, bevor sie gesprochen werden – Chrome
bricht eine Äußerung sonst nach etwa fünfzehn Sekunden mitten im Wort ab.

**Aufwecken.** Ist *„Auf ‚Hey Planer‘ hören"* eingeschaltet, öffnet ein Zuruf
den Assistenten. Wurde gleich mitgefragt – „Hey Planer, was steht Donnerstag
an" –, geht die Frage sofort hinaus; kam nur der Ruf, geht das Mikrofon an.

Das ist **standardmäßig aus**, und zwar mit Absicht:

| Punkt | Was gilt |
| --- | --- |
| Reichweite | nur solange der Planer offen und sichtbar ist – im Hintergrund hört nichts zu, das kann eine Internetseite nicht |
| Akku | das Mikrofon bleibt offen, der Browser zeigt es an |
| Ton | Chrome schickt ihn zur Auswertung an Google – beim Diktat auch, hier eben dauernd |
| Fehlalarm | das Weckwort springt nur am Satzanfang an; „ein guter Planer" weckt nichts |

Verhörer sind eingeplant: „Planner", „Plana", „Planet" gelten mit. Lieber ein
paar Schreibweisen zu viel als ein Weckwort, das bei jedem Dritten nicht
anspringt.

### Die Blase

Der Assistent liegt als Blase unten rechts – über allen Ansichten, auch über
Dialogen. Am Handy voll deckend und beschriftet: der auffälligste Knopf auf
dem Schirm.

**Beim Schreiben meldet sie sich.** Sobald irgendwo ein Eingabefeld den Fokus
hat, tritt sie hervor und zeigt ihre Beschriftung – auch am Handy, wo sonst
nur das Symbol steht. Wer tippt, ist gerade dabei, etwas einzutragen, und
genau das kann sie abnehmen.

Sie hängt am *sichtbaren* Ausschnitt, nicht am Layout: Geht die Tastatur auf,
rückt sie darüber statt dahinter. Ohne Tastatur bleibt sie über der
Navigationsleiste, sonst träfe man beim Tippen auf „Mehr" die Blase.

Hört der Planer gerade auf sein Weckwort, steht ein Ohr daneben. Ein Mikrofon,
das läuft, ohne dass man es sieht, wäre das Gegenteil von dem, was diese App
sein soll.

### Was den Haushalt verlässt

Beim Fragen geht ein Ausschnitt mit, und zwar als lesbarer Text und nicht als
Datenabzug:

- Termine der **nächsten zwei Wochen** (Datum, Zeit, Titel, Bereich)
- offene Aufgaben und die offene Einkaufsliste
- Ausgaben **nur als Summe je Kategorie** für den laufenden Monat
- Tageskapazität und die verplante Zeit dieser Woche

Nicht dabei: Notizen, Belege, Fotos, einzelne Buchungen, Urlaubs- und
Gesundheitsdaten, die Kalenderhistorie. Wer wann was gekauft hat, ist ein
Kontoauszug – der bleibt hier.

## Erinnerungen

*„In 10 Minuten: Zahnarzt Dr. Berger (10:00)"* – ein Streifen unten am Bild,
und wenn erlaubt zusätzlich als Systemmeldung.

**Die Grenze zuerst, weil sie alles Weitere bestimmt: Es gibt keinen
Server.** Der Planer ist eine Seite im Browser, kein Dienst. Erinnert werden
kann deshalb nur, solange er **offen** ist. Liegt er im Hintergrund und ist
die Benachrichtigung erlaubt, kommt sie als Systemmeldung; ist die App
geschlossen, kommt nichts, und daran lässt sich ohne Server nichts ändern.

Das ist wenig. Es wird hier trotzdem nicht schöngeredet: Eine Erinnerung,
die verspricht, auch bei geschlossener App zu kommen, bemerkt man als Lüge
erst am verpassten Termin.

| Fall | Verhalten |
| --- | --- |
| Vorlauf | aus, 5, 10, 15, 30 min oder 1 Stunde – gilt **nur auf diesem Gerät**, ihr stellt es jeder für euch ein |
| Erlaubnis | wird beim Einschalten erfragt, nicht beim Laden – ungefragt zu fragen klickt man weg, ohne zu lesen |
| Zu spät geöffnet | ein Termin, der vor bis zu fünf Minuten begann, wird noch gemeldet: besser spät als „verpasst" |
| Weggetippt | bleibt weg, auch über das Neuladen hinweg – am Handy wird dauernd neu geladen |
| Tageswechsel | der Merkzettel fängt von vorn an, sonst bliebe ein Serientermin für immer stumm |
| Ganztägiges | bleibt außen vor – ohne Uhrzeit wäre „in 15 Minuten" erfunden; dafür gibt es die Jahrestage mit eigener Vorwarnung |

### In den Handy-Kalender

Am Termin steht ein Knopf **„In den Handy-Kalender"**. Er gibt genau diesen
Termin an den Kalender des Geräts ab – mit Uhrzeit, Bereich, Zuständigen
und **mit einer Weckzeit**.

Das ist die ehrliche Antwort auf die Grenze oben: Der Planer kann nur
erinnern, solange er offen ist. Ein Handy-Kalender kann es immer. Statt eine
Zusage zu verwalten, die wir nicht halten können, geben wir den Termin
dorthin ab, wo das Wecken zuverlässig funktioniert.

| Fall | Verhalten |
| --- | --- |
| Am Handy | über den Teilen-Dialog von Android – der Kalender steht dort direkt zur Auswahl |
| Sonst | als `.ics` in die Downloads; ein Tipp darauf öffnet den Kalender |
| Weckzeit | derselbe Vorlauf wie im Planer; steht der auf „aus", trotzdem 15 Minuten – wer einen Termin abgibt, will erinnert werden |
| Zweimal abgegeben | legt drüben kein Doppel an: Die Kennung bleibt dieselbe |
| Neuer Termin | hat den Knopf noch nicht – erst speichern, dann abgeben |

Es wird gesagt, welcher Weg genommen wurde. Ein Teilen-Dialog, der aufgeht
und wieder zugeht, und eine Datei, die still in den Downloads landet, sehen
sonst beide aus wie „nichts passiert".

## Zu erledigen

Die Aufgabenliste zeigt **dieselben Aufgaben wie der Pool** neben dem
Tagesplan, nur in voller Breite und ohne Zeitachse daneben. Bewusst keine
zweite Sammlung: Es soll genau einen Ort geben, an dem eine Aufgabe steht.
Wer eine Erledigung doch einplanen will, tippt *Einplanen* oder zieht sie am
Griff in den Tag – neu eintippen muss man nichts.

Eingetippt wird ohne alles: kein Datum, keine Dauer. Ein Datum ist eine
Aussage über Dringlichkeit, sein Fehlen keine – deshalb steht Undatiertes
unten, nicht hinten.

| Fall | Verhalten |
| --- | --- |
| Listen („Haus", „Garten") | freiwillige Gruppierung; die Bereiche daneben sagen weiterhin, ob etwas beruflich oder privat ist |
| Heute oder früher fällig | steht in einem eigenen Block ganz oben – und dann **nicht** noch einmal in seiner Gruppe |
| Überfällig | rot umrandet |
| Erledigtes | verschwindet; ein Häkchen blendet es wieder ein, zuletzt Abgehaktes zuerst |
| Leere Liste | bleibt sichtbar, damit klar ist, wohin das Nächste gehört |
| Liste gelöscht | ihre Aufgaben bleiben und stehen dann ohne Liste |
| Eingeplante Aufgabe | steht im Tagesplan, nicht mehr auf der Liste – sonst hakte man sie zweimal ab |

Am Handy fehlt die Listenauswahl in der Zeile; dort ändert man sie über den
Aufgabendialog.


### Teilaufgaben

Im Aufgabendialog steht eine kleine Checkliste: „Umzug vorbereiten" mit
Kartons, Nachsendeauftrag, Zählerständen. Hinter dem Titel steht dann der
Stand, etwa „☑ 1/3" – in der Liste, im Pool und im Tagesplan.

| Fall | Verhalten |
| --- | --- |
| Punkt hinzufügen | eintippen, Enter |
| Liste einfügen | mehrere Zeilen werden zu mehreren Punkten, Striche und Kästchen fallen weg |
| Abhaken | gilt sofort, ohne „Speichern", und beim anderen auch |
| Beide haken gleichzeitig ab | beide Häkchen bleiben – jeder Punkt wird einzeln abgeglichen |
| Neue Aufgabe | die Punkte werden mit „Speichern" angelegt |
| Alle Punkte abgehakt | die Aufgabe selbst bleibt offen; abhaken ist eure Entscheidung |
| Tiefer verschachteln, eigene Dauer | gibt es nicht – was eingeplant werden will, ist eine eigene Aufgabe |

## Bucketlist

Was ihr noch zusammen erleben wollt. Der Unterschied zur Aufgabenliste ist
keine Kleinigkeit, sondern der ganze Punkt: **Eine Aufgabe drückt, ein Wunsch
nicht.**

Daraus folgt alles:

| | Aufgabe | Bucketlist |
| --- | --- | --- |
| Termin | Frist, Dauer, Bereich | höchstens ein Wunschjahr |
| Ein Jahr, das vorbei ist | überfällig | „war für 2025 gedacht" |
| Abhaken | räumt auf | ist der Ertrag |
| Erledigtes | verschwindet | bleibt stehen, mit Monat und Jahr |

„Nordlichter sehen" darf sieben Jahre dort stehen, ohne dass etwas rot wird.
Und die untere Hälfte der Liste – das Geschaffte – ist nach ein paar Jahren
der Grund, warum man so eine Liste überhaupt führt; deshalb wird dort nichts
weggeräumt.

Sortiert wird: Offenes zuerst, davon das nähere Wunschjahr oben, ohne Jahr
zuletzt. Geschafftes darunter, das Jüngste oben.

Sie liegt als dritte Karteikarte unter *Liste* und nicht als eigener Reiter:
Die untere Leiste trägt schon sechs Einträge, ein siebter macht sie auf einem
Handy unbrauchbar.

## Monat

Die Wochenansicht beantwortet „was steht diese Woche an", der Monat
beantwortet „wann haben wir mal nichts vor". Deshalb steht hier die Dichte im
Vordergrund und nicht der einzelne Termin.

| Fall | Verhalten |
| --- | --- |
| Raster | immer volle Wochen ab Montag; der Rand ragt in die Nachbarmonate und tritt zurück |
| Zeilen | vier bis sechs, je nach Monat – ein Februar, der montags beginnt, kommt mit vier aus |
| Blättern | ‹ und › springen einen Monat, `←`/`→` ebenso |
| 31. Januar plus ein Monat | wird auf den 28. Februar gekappt, nicht auf den 3. März |
| Feld | Tagesziffer, Feiertag, Jahrestagssymbol, Abwesenheiten, bis zu vier Einträge, Auslastungsbalken |
| Mehr als vier | „+3" am Ende des Feldes |
| Ganztägiges | steht vor den Uhrzeiten und ausgefüllt statt nur farbig umrandet |
| Klick auf einen Tag | öffnet ihn in der Tagesansicht |
| Kalenderwoche | steht als schmale Spalte am Zeilenanfang; ein Klick öffnet die Woche |
| Am Handy | ein Feld ist rund 50 px breit; statt Text bleibt je Eintrag ein farbiger Strich |

Der Aufgabenpool steht in der Monatsansicht nicht daneben: dort geht es ums
Überblicken, nicht ums Verteilen, und das Raster kann die Breite gebrauchen.

Das Gekappte beim Blättern ist Absicht. Naiv gerechnet wäre der 31. Januar
plus ein Monat der 3. März – man überspränge den Februar. Der Preis dafür:
vom gekappten 28. Februar aus weiterzublättern führt auf den 28. März, nicht
zurück auf den 31.

## Aus Woche und Monat heraus anlegen

Eine Regel für beide Ansichten, und es ist die, die jeder gewohnte Kalender
benutzt:

> **Das Datum öffnet den Tag. Eine freie Stelle legt dort einen Termin an.**

Beides kommt ohne Schweben aus – auf einem Handy gibt es das nicht.

| | Woche | Monat |
| --- | --- | --- |
| Tag öffnen | das Datum im Kopf | die Tagesziffer, oder die Zelle |
| Termin anlegen | „frei" bzw. der Streifen unter den Terminen | der Fußstreifen der Zelle |
| am Handy | die ganze Tageskarte | der Fußstreifen |

## Gänge im Laden

Die offene Einkaufsliste steht nach Gängen sortiert da – Obst & Gemüse,
Brot, Kühlregal, Fleisch, Nudeln & Konserven, Frühstück & Süßes, Getränke,
Drogerie, zuletzt Tiefkühl, damit nichts antaut. So läuft man einmal durch
den Laden statt hin und her.

| Fall | Verhalten |
| --- | --- |
| Neuer Artikel | der Gang wird aus dem Namen erraten: „Vollmilch" endet auf „milch", also Kühlregal; „Butterkeks" ist ein Keks, keine Butter |
| Falsch geraten | am Eintrag antippen, Gang wählen. Das gilt dann **für diesen Artikel**, auch beim nächsten Einkauf und für beide im Haushalt – gemerkt wie der Preis |
| Nichts passt | landet unter „Sonstiges" |
| Lieber wie eingetippt | der Knopf *Nach Gängen* schaltet die Sortierung ab – **nur auf diesem Gerät** |
| Im Wagen | bleibt ungeteilt; dort sucht man nichts mehr |

## Liste als Text teilen

In der Einkaufsliste und in der Packliste einer Reise steht *Als Text teilen*.
Am Handy öffnet sich das Teilen-Menü (WhatsApp, SMS, Notizen), am Rechner
landet der Text in der Zwischenablage. Gedacht für alle, die den Planer nicht
haben: „Bring bitte auf dem Rückweg mit …".

Die Einkaufsliste enthält nur Offenes, mit Menge und Notiz. Die Packliste
zeigt Offenes mit ☐ zuerst und Gepacktes mit ☑ danach.

## Richtwerte für Preise

Das Preisgedächtnis kennt nur, was ihr schon einmal gekauft habt. Beim ersten
„Butter" stand die Liste ohne Summe da. Für rund sechzig alltägliche Dinge
liegt deshalb ein Richtwert bei, jeweils mit der Menge, auf die er sich
bezieht – ein Preis ohne Menge ist keine Auskunft.

| Fall | Verhalten |
| --- | --- |
| Beim Tippen | *„Richtwert 2,29 € für 250 g"* unter dem Eingabefeld |
| In der Zeile | **ca. 2,29 €**, gestrichelt unterstrichen statt nur blass – wer im Laden abgleicht, muss wissen, welche Posten geraten sind |
| In der Summe | zählt mit; darunter steht *„davon 3,58 € geschätzt"* |
| Eigener Preis | gewinnt immer; der Richtwert verschwindet für diesen Artikel |
| Beim Bearbeiten | steht der Richtwert schon im Feld – bestätigen ist ein Fingertipp |
| Unbekannter Artikel | bleibt „Preis?"; geraten wird nicht |

**Ein Richtwert wandert nie ins Preisgedächtnis.** Dort steht ausschließlich,
was tatsächlich bezahlt wurde. Sonst wäre eine Schätzung beim nächsten Mal
nicht mehr von einem echten Preis zu unterscheiden – sie schriebe sich selbst
fest.

Gefunden wird der Artikel auch in „2 Liter Bio Milch": Zahl, Einheit und
„Bio" sagen nichts darüber, *was* gekauft wird. Zusammensetzungen treffen
über ihr Grundwort, und das steht im Deutschen hinten – „Kaffeesahne" ist
Sahne, „Salatgurke" ist Gurke. Umgekehrt gilt das ausdrücklich nicht:
**„Milchreis" ist Reis, nicht Milch.**

### Woher die Zahlen stammen

Es sind **Schätzwerte für deutsche Supermärkte, keine amtliche Statistik.**
Stand August 2026.

Geplant waren die Durchschnittspreise des Statistischen Bundesamtes. Die
ließen sich aus der Entwicklungsumgebung nicht abrufen – deren Netzfreigabe
lässt nur GitHub zu. Zahlen mit einer Quelle zu beschriften, aus der sie
nicht stammen, wäre schlimmer als gar keine Quelle; also steht in der App und
in `RICHTWERT_QUELLE` das, was es ist. Ein Einheitentest hält fest, dass dort
keine amtliche Quelle behauptet wird.

Praktisch fällt das wenig ins Gewicht: Der Richtwert gilt nur, solange ihr
den Artikel noch nie gekauft habt. Nach ein paar Einkäufen stehen überall
eure eigenen Preise – und die sind genauer als jeder Durchschnitt.

Wer die amtlichen Zahlen einsetzen will, tauscht die Tabelle in
[`src/domain/reference.ts`](./src/domain/reference.ts) aus; sie steht als ein
Block beieinander, samt `RICHTWERT_STAND` und `RICHTWERT_QUELLE`.

## Kalenderwoche

Über den sieben Spalten steht die Woche in einer Zeile: **KW 32 · 2 Termine ·
3 h verplant · 5 % · am meisten Mi · frei: Mo Di Fr Sa So.**

Die Spalten zeigen jeden Termin einzeln, beantworten aber nicht die Frage,
mit der man auf eine Woche schaut: Ist zu viel drin, und wo ist noch Luft?
Deshalb steht dort das Ergebnis, nicht das Rohmaterial.

| Angabe | Bedeutung |
| --- | --- |
| Termine | nur die mit Uhrzeit; Ganztägiges wird eigens genannt |
| verplant | Summe der Woche, ohne Ganztägiges – dieselbe Regel wie in Tag und Monat |
| Prozent | gegen die Tageskapazität mal sieben, nicht gegen einen einzelnen Tag |
| voll | Tage über der Tageskapazität, rot ausgezeichnet |
| am meisten | nur, wenn überhaupt etwas ansteht – „am meisten Montag mit null Minuten" wäre keine Auskunft |
| frei | Tage ganz ohne Eintrag, **anklickbar**: von dort aus wird geplant |

Gerechnet wird mit denselben Blöcken, die darunter stehen – also nach Bereich
und Person gefiltert. Sonst stünde oben eine Zahl, die sich unten nicht
nachzählen lässt.

Im Monat trägt jede Zeile ihre Kalenderwoche in einer eigenen schmalen Spalte
vorn. Ohne sie lässt sich ein Termin nicht einordnen, sobald jemand von
„KW 34" spricht – und das tut ein Arbeitskalender ständig.

## Bilanz – wo geht die Zeit hin

Dritte Karteikarte im Wochenreiter. Der Tagesplan beantwortet „passt das noch
rein", die Woche „ist zu viel drin"; hier steht die Frage, die man sich erst
nach ein paar Monaten stellt: *wohin* geht sie eigentlich, und geht sie bei
beiden gleichmäßig hin?

Zeitraum wahlweise die letzten vier Wochen, drei Monate oder ein Jahr.

| Angabe | Bedeutung |
| --- | --- |
| verplant / je Woche / Termine | die Größenordnung zuerst |
| Nach Bereich | Anteil an der verplanten Zeit |
| Nach Person | ein gemeinsamer Termin zählt bei **beiden voll** – die Frage ist, wie viel bei wem ansteht, nicht wie man eine Stunde aufteilt |
| Über die Woche verteilt | sieben Säulen; der vollste Wochentag ist hervorgehoben |
| Darunter | vollster Tag, Tage über der Kapazität, ganz freie Tage |

**Gerechnet wird mit Geplantem, nicht mit Gelebtem.** Der Planer weiß nicht,
ob ein Termin stattgefunden hat – er weiß, was vorgesehen war. Das steht auch
unter der Auswertung, sonst liest man die Zahlen als Nachweis. Ganztägiges
bleibt außen vor, es belegt keine Stunden; genannt wird es trotzdem.

Termine ohne Zuordnung tauchen in der Personenaufteilung nicht auf. Sie
gelten für alle – jemandem zuzuschlagen wäre erfunden, und die Aussage hinge
daran, wie fleißig jemand Häkchen setzt.

## Ganztägig

Fortbildung, Umzug, Kita geschlossen: Dinge, die keine Uhrzeit haben, sondern
den Tag. In der Dauerauswahl steht dafür **ganztägig** – im Pool, im
Aufgabendialog und bei den Serien; feste Termine haben ein eigenes Häkchen.

| Fall | Verhalten |
| --- | --- |
| Anzeige | in einem Streifen **über** der Zeitachse, nicht auf ihr |
| Auslastung | zählt **nicht** mit – siehe unten |
| Freie Lücke suchen | wird übersprungen; Ganztägiges belegt keine Uhrzeit |
| Woche | eigenes Band über den Zeitblöcken |
| Auf die Achse gezogen | wird dadurch zu einem Termin mit Uhrzeit |
| Zurückgeschaltet | bekommt 09:00–10:00 als Vorgabe, nicht 00:00–00:00 |
| Kalenderausgabe | geht als `DTSTART;VALUE=DATE` hinaus, ohne Uhrzeit und Zeitzone |
| Kalendereinlesen | landet im Streifen; mehrtägiges bekommt je Tag einen Eintrag |
| Mehrtägiges entfernen | jeder Tag trägt eine Kennung, damit „Eingelesene entfernen" alle erwischt |

Ganztägig ist ein eigenes Feld, kein Sonderwert in der Dauer – sonst rechnete
früher oder später jemand mit der Zahl weiter. Die gewählte Dauer bleibt dabei
stehen: schaltet man zurück, steht wieder da, was vorher gewählt war. Solange
der Eintrag ganztägig ist, zählt sie nirgends mit.

**Zur Auslastung:** zuerst belegte ein ganztägiger Eintrag die volle
Tageskapazität – der Gedanke war, dass ein Tag mit Fortbildung nicht leer
aussehen soll. In der Benutzung war das falsch: „Kita geschlossen" oder ein
Geburtstag machen den Tag nicht voll, färbten den Balken aber rot. Die
Auslastung beantwortet, wie viel *Zeit* verplant ist; dass etwas Ganztägiges
ansteht, zeigt der Streifen darüber.

## Geburtstage und Jahrestage

Unter **Mehr** stehen die Daten, die sich jedes Jahr wiederholen: Geburtstage,
der Hochzeitstag, der TÜV. Sie sind bewusst **keine Serien**. Eine Serie
erzeugt Aufgaben – mit Dauer, Häkchen und Platz im Aufgabenpool. Ein Geburtstag
ist aber nichts, was man erledigt; er wird angekündigt, nicht abgehakt.

| Fall | Verhalten |
| --- | --- |
| Vorlauf | 0 bis 30 Tage; ab dann steht der Termin im Tagesplan von *heute* |
| Anderer Tag als heute | zeigt nur, was an ihm selbst ist – keine Ankündigungen |
| Woche | markiert den Tag selbst mit Symbol und Namen |
| Mit Jahrgang | „Mama wird 60", beim Jahrestag „zum 5. Mal" |
| Ohne Jahrgang | „Mama hat Geburtstag" – es wird nichts gezählt |
| Anfangsjahr selbst | zählt noch nicht mit; im Geburtsjahr wird niemand null |
| 29. Februar | in normalen Jahren am **1. März**, nicht am 28. Februar |

Der 1. März ist Absicht: einen Tag zu früh zu gratulieren wäre schlechter als
einen Tag später, und dort beginnt das neue Lebensjahr.

Der Vorlauf ist der eigentliche Zweck. Ein Geburtstag, den man am Morgen des
Tages erfährt, nützt wenig – eine Woche vorher reicht noch für ein Geschenk.

## Wer macht was

Aufgaben, Termine und Serien lassen sich Personen zuordnen – einer oder beiden.
Farbige Kürzel stehen am Eintrag, in der Leiste filtert je ein Schalter pro
Person.

Drei Regeln, die das Verhalten bestimmen:

- **Ohne Zuordnung heißt „noch offen", nicht „niemand".** Solche Einträge
  bleiben bei jedem Filter sichtbar – sonst verschwände gerade das aus dem
  Blick, worüber man sich noch einigen muss.
- **Ein eingeplanter Block erbt die Zuordnung seiner Aufgabe.** Nur feste
  Termine führen eine eigene; sonst könnten Aufgabe und Block auseinanderlaufen.
- **Eine gelöschte Person nimmt ihre Arbeit nicht mit.** Ihre Aufgaben und
  Termine bleiben stehen und gelten wieder als offen. Nur ihre Abwesenheiten
  und ihr Urlaubskonto verschwinden mit ihr.

Ein geteilter Termin zählt bei beiden voll in die Auslastung: Die Zeit ist bei
beiden weg.


### Hausarbeit im Wechsel

Eine Serie mit zwei Zuständigen lässt sich auf **im Wechsel** stellen:
Müll rausbringen diese Woche Lukas, nächste Svenja. Jede Fälligkeit bekommt
dann genau eine Person, reihum in der Reihenfolge, in der ihr gewählt habt.

| Fall | Verhalten |
| --- | --- |
| Wer dran ist | ergibt sich aus dem Kalender, nicht aus dem, was schon erzeugt wurde – beide Geräte kommen auf dieselbe Person |
| Termin übersprungen | die Reihe läuft weiter, als hätte er stattgefunden; sonst wäre zweimal hintereinander dieselbe dran |
| Mehrmals pro Woche (Mo und Do) | gewechselt wird bei jeder Fälligkeit |
| Einschalten oder Personen ändern | gilt ab heute, auch für schon erzeugte offene Aufgaben |
| Unter *Wiederkehrend* | „🔁 im Wechsel · als Nächstes Svenja (Di.)" und wer in den letzten acht Wochen wie oft erledigt hat |

## Kommentare

An jeder Aufgabe und jedem festen Termin lässt sich etwas dazuschreiben:
„Ich hol die Kinder, du bringst sie", „Tisch ist auf 19 Uhr reserviert".
Die Abstimmung bleibt so beim Termin, statt im Messenger zu versinken.

| Fall | Verhalten |
| --- | --- |
| Wo | unten im Dialog der Aufgabe bzw. des Termins; Enter schickt ab |
| Aufgabe im Tagesplan | Kommentare hängen an der Aufgabe, wie die Notizen – im Tag und in der Liste dieselben |
| Am Eintrag | „💬 2" hinter dem Titel, im Tag wie in der Liste |
| Vom anderen | erscheint im Hinweis oben („Svenja hat … eingetragen: 1 Kommentar") und führt zum Eintrag |
| Löschen | nur die eigenen; was der andere gesagt hat, bleibt |
| Beide schreiben gleichzeitig | beide Kommentare kommen an – jeder wird einzeln abgeglichen |
| Neue Aufgabe | erst speichern, dann kommentieren |

## Haushaltskasse

Die dritte Karteikarte der Einkaufsansicht. Sie ist keine Buchhaltung, sondern
die Antwort auf zwei Fragen: wohin geht das Geld, und stimmen die Schätzungen
auf der Einkaufsliste?

Im Wagen stehen zwei Wege nebeneinander: *Als Ausgabe buchen* – der Betrag ist
mit der Schätzung vorbelegt und lässt sich auf das ändern, was der Bon sagt –
und *Nur entfernen*, das wie bisher still aufräumt.

Jede Ausgabe hält beides fest: was gerechnet war und was bezahlt wurde. Erst
dieser Unterschied macht die Schätzungen mit der Zeit besser.

| Fall | Verhalten |
| --- | --- |
| Monatssumme | mit Abweichung gegenüber der Schätzung, in Euro und Prozent |
| Ausgabe ohne Schätzung (Tanken) | zählt in die Summe, nicht in den Vergleich – sonst sähe jede Liste zu niedrig aus |
| Gemeinsam getragene Ausgabe | wird auf die Beteiligten **geteilt**; die Anteile ergeben zusammen den Betrag |
| Ausgabe ohne Zuordnung | zählt als gemeinsam |
| Verlauf | sechs Monate; ein Klick auf einen Monat öffnet ihn |

### Ausgleich

Wer hat mehr ausgelegt? Unter den Ausgaben steht, wer wem wie viel gibt –
„Svenja gibt Lukas 36,05 €" – und daneben *Erledigt*, wenn das Geld geflossen
ist. Gerechnet wird über alle einzeln erfassten Ausgaben, nicht nur über den
gezeigten Monat.

| Fall | Verhalten |
| --- | --- |
| Eine Person hat bezahlt | sie bekommt den Anteil der anderen zurück; jede Ausgabe gilt für alle gleich |
| Beide stehen als Zahler da | jeder hat seine Hälfte bezahlt – nichts offen |
| Niemand angegeben | aus der gemeinsamen Kasse, zählt nicht |
| Feste Kosten (Miete, Strom) | zählen nicht – die sind meist per Dauerauftrag geregelt und würden den Ausgleich jeden Monat um Hunderte Euro verschieben |
| *Erledigt* getippt | als Zahlung festgehalten; versehentlich? Unter *Bisherige Ausgleiche* zurücknehmen |
| Nur eine Person angelegt | kein Ausgleich |

### Belege

Zu jeder Ausgabe lässt sich der Bon fotografieren – beim Buchen des Wagens
oder später über den Kameraknopf in der Ausgabenzeile. Man fotografiert nicht
immer im Laden, sondern manchmal erst abends aus der Jackentasche.

| Fall | Verhalten |
| --- | --- |
| Aufnehmen | am Handy öffnet sich die Rückkamera, nicht der Dateibrowser |
| In der Zeile | ein Daumennagel; antippen öffnet den Beleg formatfüllend |
| Je Ausgabe | genau ein Beleg – ein zweiter ersetzt den ersten. Wer zwei Bons hat, hat zwei Einkäufe |
| Ausgabe gelöscht | der Beleg geht mit |
| Beleg gelöscht | die Ausgabe bleibt |
| Größe | längste Kante 1800 px, höchstens 500 kB |

**Der Bon wird nicht gelesen.** Den Betrag trägt man von Hand ein; der Beleg
ist zum *Nachschauen* da – was war im Einkauf, und stimmt die Summe.
Zeichenerkennung im Browser ist bei Kassenbons unzuverlässig, und ein Dienst
im Netz kommt nicht in Frage: Dessen Schlüssel müsste in eine öffentlich
einsehbare Seite, wo ihn jeder benutzen könnte.

Die Auflösung ist höher angesetzt als beim persönlichen Foto und die
Kompression beginnt sanfter – auf einem Kassenbon steht Kleingedrucktes, und
bei Text fällt jede Stufe sofort auf. Die 500 kB sind kein Zierwert: Ein
Firestore-Dokument fasst 1 MB, und als Base64 wächst das Bild um ein Drittel.

Belege liegen in einer eigenen Sammlung, nicht im Ausgabendokument. Sonst
schriebe jede Korrektur am Betrag das ganze Bild neu durch die Leitung.

### Feste Kosten

Miete, Strom, Versicherungen, Abos. Einmal eingetragen, zählen sie in jedem
Monat mit — ohne sie zeigte die Übersicht nur die Einkäufe und damit den
kleineren Teil. Die Summenzeile weist getrennt aus, was fest ist und worauf ihr
Einfluss habt.

Feste Posten werden **gerechnet, nicht gespeichert**: Es kann kein Monat
fehlen, nur weil ihn niemand geöffnet hat, und für Jahre in der Zukunft
entstehen keine Karteileichen.

| Fall | Verhalten |
| --- | --- |
| Rhythmus | monatlich, vierteljährlich, jährlich – gezählt wird ab dem Startmonat, nicht ab Quartalsende |
| Betrag ändert sich | *Betrag ändern* beendet den alten Posten und beginnt einen neuen; frühere Monate behalten den alten Betrag |
| Gekündigt | zählt im Kündigungsmonat noch, danach nicht mehr |
| Angezeigt wird | was im gewählten Monat gilt – eine Erhöhung ab Oktober taucht im August nicht auf, wird aber angekündigt |
| Jahressumme | hochgerechnet aus dem, was im gewählten Monat gilt |
| Schätzungsvergleich | bleibt unberührt – feste Posten tragen keine Schätzung |

Bei der Zeit ist es umgekehrt: Ein Termin, den sich beide teilen, zählt bei
beiden **voll** – die Stunde ist bei beiden weg. Ein geteilter Betrag wird
dagegen aufgeteilt.

## Essensplan

In der Einkaufsansicht liegt neben der Liste die Karteikarte *Essensplan*:
sieben Tage mit je einem Platz für Mittag und Abend. Beides an einer Stelle,
weil das eine das andere füllt.

Ein Gericht hält seine Zutaten und die Zahl der Portionen, für die sie gelten.
Beim Einplanen wird umgerechnet: ein Rezept für 2 Personen, für 4 eingeplant,
braucht die doppelte Menge.

*Zutaten auf die Einkaufsliste* fasst zusammen, was die geplanten Gerichte
brauchen. Der Nutzen liegt genau hier: Wer vier Gerichte plant, will nicht
viermal „Zwiebeln" auf der Liste haben, sondern einmal die Summe.

| Fall | Verhalten |
| --- | --- |
| Dieselbe Zutat in mehreren Gerichten | wird zusammengezählt, die Herkunft steht dabei |
| Gleiche Zutat, andere Einheit | bleibt getrennt – „500 g Mehl" und „2 Packungen Mehl" lassen sich nicht addieren |
| Zutat ohne Menge | bleibt ohne Menge – „etwas Petersilie" zweimal ergibt keine Zahl |
| Vorräte (Salz, Öl) | werden ausgelassen und gezählt; auf Wunsch kommen sie mit |
| Bekannter Preis | wird aus dem Preisgedächtnis übernommen |
| Steht schon offen auf der Liste | wird markiert; *Nur was fehlt* überspringt es |
| „Reste", „Essen gehen" | lässt sich frei eintragen, liefert keine Zutaten |

Ein gelöschtes Gericht reißt keine Lücke in den Plan: Die geplanten Mahlzeiten
behalten den Namen als Freitext. An dem Tag wurde ja etwas gekocht.

### Rezept einfügen

Unter den Gerichten steht *Rezept einfügen …*: Auf einer Rezeptseite Titel
und Zutaten markieren, kopieren, hier einfügen. Der Planer erkennt Namen,
Portionen und Zutaten und zeigt sie vor dem Übernehmen an. Eine Zeile
antippen nimmt sie heraus.

Erkannt werden „200 g Mehl", „200g Mehl", „1/2 TL Salz", „½ Zwiebel",
„1-2 Knoblauchzehen" (die obere Zahl), „3 Eier (Größe M)", „Speck, gewürfelt"
und Menge und Zutat in zwei Zeilen untereinander. Steht im Text „Zutaten" und
„Zubereitung", zählt nur, was dazwischen steht. Fehlt die Überschrift, nur
Zeilen, die mit einer Menge beginnen. Salz, Pfeffer, Öl, Brühe und ähnliches
werden als Vorrat markiert und landen nicht von selbst auf der Einkaufsliste.

Einen Link direkt abrufen kann der Planer nicht: Der Browser verbietet einer
Seite, fremde Seiten zu lesen, und einen eigenen Server gibt es nicht.
Kopieren und Einfügen geht ohne Netz und kostet nichts.

## Kalender

Unter *Mehr → Kalender* lässt sich eine `.ics`-Datei einlesen – so wandert der
berufliche Kalender einmal herüber, statt Termine zweimal zu pflegen. Vor dem
Übernehmen zeigt eine Vorschau, was gefunden wurde und was nicht.

Bewusst dateibasiert statt als Abo-Adresse: kein weiteres Konto, keine laufende
Verbindung, nichts, das im Hintergrund mitliest.

Gelesen werden die letzten 30 Tage und das kommende Jahr. Ein Arbeitskalender
reicht sonst Jahre zurück.

| Fall | Verhalten |
| --- | --- |
| Termin mit Uhrzeit | wird ein Block im Tagesplan |
| Ganztägiger Eintrag | landet im Streifen über der Zeitachse und zählt nicht in die Auslastung – ein Geburtstag soll den Tag nicht als ausgebucht zeigen |
| Serie (täglich, wöchentlich, monatlich, jährlich) | wird in einzelne Termine aufgelöst, samt Intervall, Anzahl, Enddatum und ausgenommenen Tagen |
| Serie mit `BYSETPOS`, `BYMONTHDAY` u.ä. | wird **nicht** geraten, sondern in der Vorschau gemeldet |
| Zeit in UTC oder mit Zeitzone | wird in Ortszeit umgerechnet, Sommerzeit eingeschlossen |
| Derselbe Kalender ein zweites Mal | nur Neues kommt dazu; Doppel erkennt der Planer an der Kennung aus der Datei |

Umgekehrt gibt *Eigene Termine ausgeben* den eigenen Plan als `.ics` aus – zum
Einlesen in den Handy-Kalender. Zeiten stehen dort als Ortszeit ohne
Zonenangabe: der Planer führt Termine als Wanduhrzeit, nicht als Zeitpunkt auf
der Weltkugel.

*Eingelesene entfernen* nimmt alles wieder heraus, was aus einer Datei stammt –
eigene Einträge bleiben unberührt.

### Wenn die Datei nicht ankommt

Am Handy ist die Dateiauswahl der unzuverlässige Teil. Kommt eine `.ics` aus
einer anderen App nicht an, gibt es den Weg ohne Datei: **Text einfügen.**
Den Inhalt der Kalenderdatei kopieren, einfügen, *Lesen* – dahinter steht
derselbe Importeur mit derselben Vorschau und derselben Doppelerkennung.

Die Dateiauswahl ist weit gefasst (auch `application/octet-stream`), ob es
ein Kalender ist, prüft der Inhalt. Nach einem Fehlschlag wird das Feld
geleert, sodass dieselbe Datei gleich noch einmal gewählt werden kann.

### Abonnieren statt einlesen

Outlook und andere Kalender lassen sich als Adresse veröffentlichen. Ist eine
hinterlegt, versucht der Planer **einmal die Woche**, sie selbst zu holen –
beim Öffnen, wenn seit dem letzten Mal sieben Tage vergangen sind. Im
Hintergrund läuft nichts; einen Server, der zwischendurch etwas täte, gibt es
nicht.

**Ob das überhaupt geht, entscheidet der Kalenderanbieter, nicht der Planer.**
Ein Browser darf eine fremde Adresse nur lesen, wenn deren Server das
ausdrücklich erlaubt – Outlook tut das in der Regel nicht. Das Abo ist
deshalb ein *Versuch mit ehrlichem Ausgang* und kein Versprechen: Die
Einschränkung steht über dem Eingabefeld, nicht als Fußnote danach, und der
Weg über die Datei bleibt daneben stehen.

| Fall | Verhalten |
| --- | --- |
| `webcal://` | wird zu `https://` – Outlook und Apple geben die Adresse gern so heraus |
| Unbrauchbare Adresse | wird sofort abgewiesen, nicht erst nach einer Woche |
| Browser darf nicht | steht als Satz da, samt Verantwortlichem: „Das entscheidet der Anbieter des Kalenders" |
| Anmeldeseite statt Kalender | wird als solche erkannt – sonst stünde dort „nichts Neues" und niemand wüsste, warum |
| 404, 403, 5xx | jeweils in einem Satz, nicht als Zahl |
| Zweiter Lauf | legt nichts doppelt an; Doppel erkennt der Import an der Kennung |
| Nach einem Fehlschlag | wird in derselben Sitzung nicht erneut versucht – von Hand jederzeit |

Warum die Fehlermeldungen so viel Aufmerksamkeit bekommen: **Ein Abgleich,
der stumm scheitert, ist schlimmer als keiner.** Man verlässt sich darauf und
merkt es am verpassten Termin.

Die Adresse liegt bei den Einstellungen und wird damit im Haushalt geteilt –
anders als der Schlüssel des Assistenten. Der Unterschied ist Absicht: Ein
API-Schlüssel kostet Geld, diese Adresse führt nur zu Terminen, die im Planer
ohnehin beide sehen.

### Aus Outlook, Woche für Woche

Der Arbeitskalender liegt in Outlook, der Tagesplan hier – und zweimal pflegen
will das niemand. Für den Weg von dort nach hier gibt es deshalb neben der
Datei und dem Abo einen dritten: Einmal die Woche werden die Termine der
nächsten sechs Wochen gelesen und als `.ics` bereitgelegt, die unter *Mehr →
Kalender* mit einem Tipp hereinkommt – mit Vorschau davor, mit Bereichswahl,
und ohne Doppel beim zweiten Mal.

**Warum eine Datei und nicht direkt in den Planer?** Weil der Planer seine
Daten im Browser und im Haushalt führt, nicht auf einem Server. Von außen
kommt niemand hinein; das ist Absicht und bleibt so. Was von außen geht, ist
eine Datei vorzubereiten – der letzte Schritt bleibt ein Tipp, und davor steht
die Vorschau.

Die Umwandlung steht in `src/domain/outlook.ts`, das Skript dazu in
`scripts/outlook-to-ics.ts`:

```
npx tsx scripts/outlook-to-ics.ts termine.json arbeitskalender.ics
```

Drei Entscheidungen, die man nicht sofort sieht:

| | |
| --- | --- |
| Uhrzeit | wird als **Wanduhrzeit** übernommen. Outlook gibt Ortszeit *und* Zone heraus; eine Umrechnung von Ortszeit in Ortszeit ist entweder nichts oder – beim Wechsel auf Sommerzeit – ein Fehler |
| Ganztägiges über mehrere Tage | wird **je Tag ein Eintrag**. Outlook schreibt eine Bereitschaft von Mittwoch 00:00 bis Samstag 00:00 als einen Termin; der Planer legt ganztägige Einträge je Tag ab, und mit einer gemeinsamen Kennung fielen zwei von drei als Doppel durch |
| Kennung | entsteht aus **Betreff und Beginn**, nicht aus Outlooks interner Nummer |

Der letzte Punkt war der unangenehme. Mit Outlooks Nummer behielte ein
verschobener Termin seine Kennung und damit stillschweigend die alte Uhrzeit;
man sähe die Verschiebung nie. Mit Betreff und Beginn erscheint er zur neuen
Zeit. **Sichtbar falsch ist besser als unsichtbar falsch.** Dafür stand bis
zum Abgleich (unten) der alte Block daneben und musste von Hand weg.

#### Verschoben und entfallen

Schon in der zweiten Woche kam es so: Gefahrgutversand von Mittwoch auf
Donnerstag, das Meeting mit TBB auf den Montag darauf, der KI-Austausch eine
Woche nach hinten. Im Planer standen danach beide Fassungen.

Beim Einlesen gleicht der Planer jetzt ab. In der Vorschau steht, was sich
seit dem letzten Mal bewegt hat:

```
Verschoben
☑ Gefahrgutversand per DPD    Mi 21.10. 09:00 → Do 22.10. 10:00
☑ Meeting TBB-BVD             Mi 21.10. 10:00 → Mo 26.10. 10:00
Nicht mehr im Kalender
☑ Ausschreibung               Do 22.10. 15:00
```

Angehakte alte Einträge werden beim Übernehmen entfernt, alle zusammen in
*einen* Papierkorb-Eintrag. Lag der Abgleich daneben, holt ein Tipp alles
zurück, und wer vorher abwählt, behält den Eintrag.

**Woraus sich das schließen lässt, und woraus nicht.** Dass ein Termin „nicht
mehr da" ist, sagt nur eine Datei, die einen Zeitraum *vollständig* enthält.
Ein kurzer Text mit nur den neuen Einträgen sagt über alles andere nichts –
mit ihm hielte der Abgleich jeden Kick-Off, der darin fehlt, für entfallen.
Deshalb gleicht der Planer nur ab, wenn die Datei das ausdrücklich zusagt:

```
X-TAGESPLANER-VOLLSTAENDIG:20261021/20261202
```

Die Zeile schreibt `scripts/outlook-to-ics.ts` mit `--von`/`--bis` – genau
den Zeitraum, den die Kalenderabfrage abgedeckt hat. Fremde Kalender überlesen
`X-`-Zeilen nach dem Standard. Ohne die Zeile legt der Planer wie bisher nur
Neues an.

Dazu zwei Grenzen, die den Abgleich vorsichtig halten:

| | |
| --- | --- |
| nur im Zeitraum der Datei | ein Kick-Off von letzter Woche fehlt in der neuen Datei, weil er vorbei ist, nicht weil er entfallen wäre |
| nur Termine derselben Herkunft | eigene Termine und solche aus anderen Kalendern fasst er nicht an; die Kennung endet auf ihre Quelle (`…@outlook.bvd`) |

Verschoben heißt: gleicher Titel, neue Zeit. Unter mehreren gleich benannten
paart er den zeitlich nächsten, und jeder neue Termin ersetzt höchstens einen
alten. Ganztägiges paart nur mit Ganztägigem.

Der Beschreibungstext bleibt draußen. Outlook schleppt dort ganze
E-Mail-Verläufe mit, abgeschnitten nach ein paar hundert Zeichen; als Notiz an
jedem Block wäre das Lärm, und der Teams-Link, der darin interessant wäre, ist
meist mitten in der Adresse abgeschnitten. Der **Ort** kommt mit – ohne
„Riedacker 5, Sinsheim" sagt ein Termin nicht, wo man hin muss. Dafür schreibt
die Ausgabe jetzt auch `LOCATION`, was sie vorher nicht tat.

Die Zusicherung, auf die es ankommt, ist der **Rundlauf**: Was aus Outlook
kommt, geht durch die eigene Ausgabe und wieder durch den eigenen Importeur und
muss dort dasselbe sein – Komma im Betreff, Umlaut, Termin über Mitternacht,
Bereitschaft über drei Tage. Eine Prüfung, die nur die Zwischenstufe ansieht,
ist grün, während die Datei im Planer nicht lesbar ist.

### Privates und Berufliches auseinandersortieren

Ein eingelesener Kalender ist fast immer *einer* von beidem: ein
Arbeitskalender mit ein paar privaten Terminen darin, oder umgekehrt. Deshalb
entscheidet der Planer nicht, wohin die Masse geht – das steht beim Import
unter *Bereich*. Erkannt werden nur die Ausnahmen.

Beim Übernehmen ist *Privates automatisch heraussortieren* eingeschaltet.
Termine, die eindeutig privat sind, gehen dann in den Bereich unter *Privates
nach* (vorbelegt mit dem Bereich, der „privat" heißt), alles andere in den
gewählten Bereich. Wie viele das jeweils sind, steht **vor** dem Übernehmen
da – eine Einschätzung, die man erst am Ergebnis prüfen kann, ist keine Hilfe.

Erkannt wird an Stichwörtern in Titel und Ort: Zahnarzt, Geburtstag,
Standesamt, Kreuzfahrt, Werkstatt auf der einen Seite; Besprechung, Jour fixe,
Inventur, Dienstreise auf der anderen. Der Beschreibungstext bleibt bewusst
außen vor – Einladungen aus Outlook schleppen ganze E-Mail-Verläufe mit, darin
findet sich irgendein Wort immer.

Die Leitlinie ist **lieber nichts sagen als falsch raten**. Ein falsch
einsortierter Termin ist schlimmer als ein nicht einsortierter, weil man ihn
nicht dort sucht, wo er liegt. Wer unsicher ist, folgt der Vorgabe. Deshalb
suchen die Stichwörter am Wortanfang statt irgendwo im Text: eine reine
Teilwortsuche machte „Th**oma**s Behringer" privat (wegen „oma") und
„C**oP** KBA" ebenso (wegen „op"). Zusammensetzungen finden trotzdem ihr
Grundwort, weil es im Deutschen hinten steht – „Überraschungs*ausflug*",
„Kinder*geburtstag*", „Zahnarzt*termin*".

Mehrdeutiges steht gar nicht erst in den Listen. „Training" wäre im
Arbeitskalender ein Verkaufstraining, „Termin" sagt nichts, „Update" auch
nicht. An einem echten Arbeitskalender mit 291 Einträgen erkannte die
Zuordnung 12 private Termine – alle richtig, keinen falschen.

### Serien aus Outlook und Exchange

Beide schreiben eine Terminserie **zweimal**: einmal als Regel (`RRULE`) und
zusätzlich jeden geänderten Einzeltermin als eigenen Eintrag – mit derselben
`UID` und einer `RECURRENCE-ID`, die sagt, welchen Termin der Serie er
ersetzt. Wer `RECURRENCE-ID` nicht kennt, zählt beide und hat den Tag doppelt
im Kalender.

Der Import löst das in zwei Durchgängen: erst werden alle Ausnahmen gesammelt,
dann die Serien aufgelöst – Tage, für die ein eigener Eintrag existiert, lässt
die Serie aus. Der ersetzte Termin bekommt die Kennung des Tages, den er
ersetzt (`uid|datum`), damit ein zweiter Import ihn wiedererkennt.

In einem echten Exchange-Export mit 291 Einträgen waren 49 solcher Ausnahmen
enthalten.

## Spracheingabe

Das Mikrofon steht in **Tag, Woche, Liste und Einkauf**. Gesprochenes wird
gedeutet und erst nach Sichtkontrolle übernommen – Spracherkennung verhört
sich zu oft, als dass ein Termin ungeprüft im Kalender landen sollte.

### So funktioniert es am Handy

- **Lange Sätze** trägt eine Neustart-Schleife: Die Erkennung endet nach
  jedem Satzteil von selbst, das Gehörte wird gesammelt, und solange niemand
  stoppt, geht es weiter.
- **Fertig** ist es zweieinhalb Sekunden nach dem letzten Wort (sieben
  Sekunden vor dem ersten) oder mit einem Tipp auf **■ Fertig**.
- **Das Gehörte** steht in Lesegröße über der Navigationsleiste, auch
  hineingezoomt, samt Ergebnis („2 l Milch · 1× Brot · 3,00 €") und
  *Übernehmen*.
- **Springt das Mikrofon nicht an**, fragt der Planer selbst nach der
  Erlaubnis und versucht es einmal neu. Bleibt es still, steht eine Meldung
  da statt eines stummen Knopfes.

Warum es so gebaut ist und was vorher am Handy schiefging, steht im
[Werkstattbuch](./WERKSTATTBUCH.md#spracheingabe).

## Papierkorb

Bis hierher war jedes Löschen sofort und endgültig – und über die
Synchronisation eine Sekunde später auch beim anderen weg. Ein Fehlgriff am
Handy war damit nicht mehr zu retten, und gerade dort passiert er: Das Kreuz
zum Löschen sitzt einen Daumen neben dem Häkchen zum Abhaken.

Deshalb zwei Wege zurück:

1. **Der Streifen.** Direkt nach dem Löschen steht unten *„Einkauf
   „Bohrmaschine" gelöscht – Rückgängig"*, neun Sekunden lang. Er erscheint
   nur auf dem Gerät, auf dem gelöscht wurde; beim anderen wäre er eine
   Meldung über etwas, das dort niemand getan hat.
2. **Der Papierkorb** unter *Mehr*. Er zeigt sich nur, wenn etwas drin liegt –
   man geht nicht in ihn hinein, man sucht ihn im Notfall.

| Fall | Verhalten |
| --- | --- |
| Frist | 30 Tage, dann verschwindet der Eintrag von selbst |
| Aufräumen | beim Laden, nicht im Hintergrund – ein Aufräumen, das niemand angestoßen hat, ist schwer nachzuvollziehen |
| Obergrenze | 100 Einträge, damit der Papierkorb nicht zum zweiten Datenbestand wird |
| Wer zurückholt | jeder von beiden; der Papierkorb wird mit abgeglichen |
| Am Eintrag steht | was es war, wann, von wem, und wie lange es noch bleibt |
| Leeren | fragt nach – es ist der einzige Griff, den der Papierkorb selbst nicht mehr auffängt |

**Was zusammengehört, kommt zusammen zurück.** Eine Ausgabe nimmt ihren Beleg
mit, eine Reise ihre Packliste. Käme nur die Ausgabe zurück, wäre das
Wiederherstellen ein halbes – und niemand bemerkte den fehlenden Beleg, bis
er ihn braucht.

Erfasst sind Aufgaben, Termine, Einkaufspositionen, Ausgaben, Belege,
Jahrestage und Reisen. Nicht erfasst sind Dinge, deren Löschen ohnehin
nachfragt oder nichts vernichtet – etwa ein Bereich, dessen Einträge auf
einen anderen umziehen.

## Gemeinsame Nutzung

Ohne weitere Einrichtung bleiben alle Daten im Browser des jeweiligen Geräts.
Für die geteilte Nutzung zu zweit gibt es eine Anbindung an Firebase:
[**FIREBASE.md**](./FIREBASE.md) beschreibt die Einrichtung Schritt für Schritt
(etwa 15 Minuten, kostenlos).

Kurzfassung: Firebase-Projekt anlegen, E-Mail-Anmeldung aktivieren, Firestore
anlegen, die Regeln aus [`firestore.rules`](./firestore.rules) einspielen,
Konfiguration in den Einstellungen einfügen. Danach legt eine Person einen
Haushalt an und gibt den Code weiter; die andere tritt damit bei.

Jeder Eintrag ist ein eigenes Dokument, und hochgeladen werden nur die Felder,
die sich geändert haben. Hakt eine Person einen Einkauf ab, während die andere
am selben Eintrag die Menge ändert, bleibt beides stehen; nur wer *dasselbe*
Feld ändert, überschreibt den anderen. Im Preisgedächtnis zählt jeder Artikel
einzeln. Löscht eine Person einen Eintrag, den die andere gerade ändert, gewinnt
das Löschen.

Firestore puffert offline – im Laden ohne Empfang lässt sich weiter abhaken.
Jede Änderung geht sofort in diesen Puffer, auch wenn die vorige noch nicht
bestätigt ist. Weist der Server einen
Schreibvorgang zurück, erscheint der rote Streifen, und die App schickt die
Änderung mit wachsendem Abstand (5 Sekunden bis 5 Minuten) erneut, solange sie
offen ist.

### Passwort vergessen

Die Anmeldung steht vor allem anderen: Wer das Passwort nicht mehr weiß, kommt
an keine Einstellung heran, auch nicht an die, die ihm helfen würde.

Deshalb steht unter der Anmeldemaske *Passwort vergessen?*. Zwei Entscheidungen
darin sind nicht selbstverständlich:

- **Ohne Adresse passiert nichts, und es steht dabei, warum.** Ein Knopf, der
  bei leerem Feld weder etwas tut noch etwas sagt, ist schlimmer als keiner.
- **Die Bestätigung verrät nicht, ob es das Konto gibt.** Die Seite ist
  öffentlich; wer fremde Adressen durchprobiert, soll daraus nicht ablesen
  können, wer hier ein Konto hat. Firebases `auth/user-not-found` wird deshalb
  verschluckt und wie ein Erfolg behandelt. Der Preis: Wer sich vertippt,
  wartet auf eine Mail, die nie kommt – darum steht der Hinweis auf die
  Schreibweise direkt in der Bestätigung.

### Was der andere getan hat

Oben über jeder Ansicht steht, was die andere Person seit eurem letzten
Blick getan hat – bis man *Gesehen* tippt. Der Stichtag liegt je Gerät.

> **Svenja** hat seit gestern 18:40 eingetragen: 3 Einkäufe · 1 Termin
> **Svenja** seit gestern 18:40: 4 gekauft · 1 erledigt · 1 Termin verschoben

| Fall | Verhalten |
| --- | --- |
| Neu | Einkäufe, Aufgaben und feste Termine, die sie von Hand angelegt hat |
| Gekauft, erledigt | abgehakt auf der Einkaufsliste bzw. bei den Aufgaben |
| Verschoben | Tag, Uhrzeit oder Dauer eines Termins geändert |
| Geändert | alles andere: Titel, Menge, Zuständigkeit … |
| Angelegt *und* geändert | zählt nur als neu |
| Ein Tipp | führt hin: zur Einkaufsliste, zu den Aufgaben oder auf den frühesten betroffenen Tag |
| Ohne Anmeldung | nichts – es gibt keinen anderen |

Gemerkt wird nur die letzte Änderung je Eintrag, kein Verlauf.

## Wo seid ihr

„Wo bist du gerade?" – der zuletzt gemeldete Standort der anderen Person,
mit dem **Alter** daneben und einem Link auf die Karte.

**Für einen echten Notfall genügt das nicht, und das steht auch so in der
App.** Ein Browser darf den Standort nicht im Hintergrund melden; liegt der
Planer zu, bleibt der letzte Stand stehen und kann Stunden alt sein. Dafür
gibt es die Standortfreigabe des Handys – bei Android in Google Maps, bei
iPhone „Wo ist?". Die läuft im Hintergrund und ist dafür gemacht. Diese
Anzeige beantwortet *„wo bist du gerade"*, nicht *„finde mich im Ernstfall"*.

Drei Regeln tragen den Rest:

1. **Jeder schaltet nur für sich ein.** Die Freigabe liegt auf dem Gerät,
   nicht im Haushalt – niemand kann sie für den anderen setzen. Eine
   Standortfreigabe, die einer für den anderen aktivieren kann, bildet kein
   Vertrauensverhältnis ab, sondern eine Überwachung.
2. **Wer teilt, sieht das durchgehend.** Solange gesendet wird, steht es da.
   Ein Mitlesen, das man vergisst, ist keins mehr.
3. **Kein Verlauf.** Gespeichert wird genau der letzte Stand je Person. Eine
   Spur der letzten Wochen wäre etwas anderes – und sie wäre nicht mehr
   wegzubekommen.

| Fall | Verhalten |
| --- | --- |
| Standard | aus; eine Ortung, in die man hineinrutscht, ist keine Einwilligung |
| Abschalten | nimmt auch den letzten Punkt zurück – sonst wäre „aus" nur „ab jetzt nichts Neues mehr" |
| Im Hintergrund | wird die Ortung abgeschaltet; ein GPS in einem Tab, den niemand ansieht, will man nicht |
| Kleines Zucken | wird nicht gemeldet – erst ab 120 m oder nach 10 Minuten |
| „Ich bin hier" | ein einzelner Standort ohne dauerhafte Freigabe |
| Wer bin ich | wird gewählt, nicht geraten: Ein Fehlgriff hieße, den eigenen Ort unter fremdem Namen zu melden |
| Alter | steht in Lesegröße neben dem Namen – ein Punkt ohne Zeitangabe wird für „jetzt" gehalten |
| Ortung abgelehnt | wird erklärt, samt Ort der Abhilfe |

## Urlaub

**Urlaubskonto je Person.** Jahresanspruch, Übertrag aus dem Vorjahr, genommene
und geplante Tage, Rest. Gezählt werden Arbeitstage: Wochenenden und gesetzliche
Feiertage verbrauchen keinen Urlaub. Krankheit und Gleitzeit lassen sich
eintragen, ohne den Anspruch zu belasten. Wer sich übernimmt, sieht einen
negativen Rest – gedeckelt wird nichts.

**Jahresband.** Zwölf Zeilen, ein Feld je Tag, je Person ein Streifen darin.
Damit steht die eigentliche Frage auf einem Blatt: *wann haben wir gleichzeitig
frei?* Solche Tage bekommen einen Rahmen. Ein Tippen auf einen Tag beginnt einen
Eintrag. Am Handy passt das ganze Jahr ohne seitliches Scrollen auf den Schirm.

**Feiertage** werden berechnet, nicht nachgeschlagen – das läuft offline und ohne
Dienst von außen. Das Bundesland stellst du unter *Mehr → Urlaub* ein
(Voreinstellung: Nordrhein-Westfalen). Ortsabhängige Ausnahmen kennt die
Berechnung nicht: Mariä Himmelfahrt gilt in Bayern nur in überwiegend
katholischen Gemeinden, Fronleichnam zusätzlich in einzelnen Gemeinden Sachsens
und Thüringens. Wer betroffen ist, trägt den Tag als freien Tag ein.

**Reisen.** Zu jedem Urlaub lässt sich eine Reise anlegen, mit Ziel, Zeitraum und
drei Listen: Packliste zum Abhaken, Programm nach Tagen und Budget mit
geschätzten Kosten. Oben steht, wie viel schon gepackt ist und was die Reise
kosten soll.

Urlaub und Tagesplan hängen zusammen: An einem Urlaubstag steht das im
Tagesplan, und die Wochenübersicht zeigt Feiertage und Abwesenheiten je Spalte.

## Am Handy

Der Planer ist fürs Handy gedacht, also wird das auch gemessen statt
behauptet. Ein Durchlauf geht alle sechs Ansichten am Pixel 7 durch und
prüft dreierlei: Ist jedes Bedienelement **mit dem Daumen zu treffen**,
läuft nichts über den rechten Rand, und muss man seitwärts scrollen.

Gemessen wird die **Trefferfläche**, nicht der Kasten: Ein Häkchen darf klein
aussehen, solange ein danebengesetzter Daumen es noch erwischt, und eine
Beschriftung zählt mit – ein Tipp darauf schaltet es ja auch.

**Gleichzeitige Termine** teilen sich auf der Zeitachse die Breite. Am Handy
bricht der Titel dann um, statt abgeschnitten zu werden, die Zeitangabe
nennt nur den Anfang („ab 09:00"), und ab drei Spalten weicht der Ziehgriff.
Der volle Titel steht immer im Termin selbst, ein Tipp entfernt.

**Sichtbar kleiner, antippbar gleich groß.** Manche Bedienelemente sehen
kleiner aus als 44 px, ihre Trefferfläche ist trotzdem mindestens 44 px hoch. Die Filter für
Bereiche und Personen liegen am Handy in einer seitlich schiebbaren Reihe.

## Schnellzugriffe und Teilen

Ist der Planer auf dem Startbildschirm, öffnet ein **langer Druck aufs
App-Symbol** vier Abkürzungen: *Einkaufsliste*, *Neuer Termin* (zur nächsten
Viertelstunde), *Neue Aufgabe* und *Heute*. Man lässt sie auch als eigenes
Symbol auf den Startbildschirm ziehen. Echte Widgets kann eine Web-App nicht
– das hier kommt ihnen am nächsten.

Der Planer steht außerdem im **Teilen-Menü** anderer Apps. Was dort ankommt,
landet nicht stillschweigend irgendwo, sondern in einem Dialog:

| Fall | Verhalten |
| --- | --- |
| Einkaufszettel aus einer Notiz-App | *Auf die Einkaufsliste*: jede Zeile eine Position, Striche, Punkte und Kästchen fallen weg, „2 Liter Milch" wird wie beim Diktieren zerlegt |
| Link (Rezept, Bestellung) | *Als Aufgabe anlegen*: Titel ist vorbelegt und änderbar, Text und Link stehen in der Notiz |
| Link im Text versteckt | Android schickt ihn oft als Text („Schau mal: https://…"); er wird herausgelöst |
| Falsch geteilt | *Verwerfen* – nichts wird angelegt |

Beides braucht den installierten Planer („Zum Startbildschirm hinzufügen")
und Android mit Chrome; iPhone und Safari kennen weder Schnellzugriffe noch
das Teilen an Web-Apps. Nach einer Änderung am Manifest kann es dauern, bis
Android die neuen Einträge zeigt – notfalls den Planer einmal vom
Startbildschirm nehmen und neu hinzufügen.

## Gestaltung

Die Farbwelt stammt aus dem Hochzeitsfoto der Allee – Laubgrün im
Schatten, warmes Sonnenlicht, heller Kiesweg. Darunter liegt ein festes
System, damit neue Bausteine keine Zwischenwerte mitbringen:

| Was | Jetzt |
| --- | --- |
| Abstände | Vierer-Rhythmus, `--sp-1` bis `--sp-8` (4 – 40 px) |
| Schrift | Verhältnis 1,125 um 17 px: 12 · 13,5 · 15 · 17 · 19 · 21,5 · 24 · 30 |
| Untergrenze | 12 px – darunter wird auf einem Handy nichts gelesen, nur erraten |
| Radien | drei Stufen statt neun: 8 · 12 · 16 px |
| Tiefe | über die Fläche (`--bg`, `--bg-elev`, `--bg-elev-2`), nicht über Schlagschatten |
| Schatten | nur noch, was wirklich über allem liegt: Dialog, Sprachfenster, Ziehschatten |
| Trennlinien | `--border-soft`, halbdurchsichtig, innerhalb einer Fläche |

Alle Grundtöne liegen zwischen 30 und 40 Grad Farbwinkel, also bei Hafer,
Sand und Umbra statt bei Oliv. Text hält überall mindestens 4,5 : 1
Kontrast. Karten tragen ihre Bereichsfarbe als Kante und leicht in der
Fläche, damit beruflich und privat auf einen Blick auseinandergehen.

Wie es dazu kam, was gemessen und was verworfen wurde, steht im
[Werkstattbuch](./WERKSTATTBUCH.md#gestaltung).

## Wenn etwas schiefgeht

Ein Fehler, den man nicht sieht, ist schlimmer als einer, der stört. Deshalb
sagt der Planer, wenn etwas nicht klappt, und zwar mit einem Streifen oben,
der nicht von selbst verschwindet.

| Fall | Was man sieht |
| --- | --- |
| Fehler beim Bedienen | Streifen oben mit der Meldung, *Meldung kopieren* zum Mitnehmen |
| Fehler beim Zeichnen | lesbare Seite mit *Neu laden* statt eines weißen Bildschirms |
| Hochladen scheitert | roter Streifen: *Was du jetzt anlegst, liegt vorerst nur auf diesem Gerät.* Die App versucht es von selbst erneut |
| Speichern auf dem Gerät scheitert | *Dein Stand wird gerade nicht gespeichert*, ohne Schließen-Knopf. Er geht von selbst, sobald wieder geschrieben werden kann |

**Speicher.** Unter *Mehr → Daten* steht, was wie viel Platz braucht,
größter Posten zuerst (Belegbilder, Papierkorb, Bild, eigentliche Daten).
Gelöschte Belege liegen samt Bild im Papierkorb; *Papierkorb leeren* gibt
den Platz sofort frei. *Belegbilder entfernen* löscht nur die Fotos, die
Ausgaben bleiben gebucht.

**Dauerhaft speichern.** Beim Start bittet der Planer den Browser, seine
Ablage nicht bei Platzmangel zu räumen. Unter *Mehr → Daten* steht, ob der
Browser zugestimmt hat. Wichtig: Steckt die Firebase-Verbindung nicht im
Build, liegt sie nur in diesem Browser. Am sichersten hinterlegt man die
Werte im Projekt unter *Settings → Variables*, siehe
[Veröffentlichen](#veröffentlichen).

**Beim Schließen** legt die App zusätzlich einen kleinen Spiegel ohne Bilder
in localStorage ab, damit die letzte Änderung nicht verloren geht, wenn der
Tab weggewischt wird.

Die Fehlergeschichten dahinter stehen im
[Werkstattbuch](./WERKSTATTBUCH.md#fehler-und-speicher).

## Hell oder dunkel

Oben rechts schaltet ein Knopf zwischen hell und dunkel um, die Taste
<kbd>h</kbd> tut dasselbe. Unter *Mehr → Erscheinungsbild* gibt es die dritte
Möglichkeit: *Wie das Gerät* – die Voreinstellung. Ein Handy, das abends von
selbst dunkel wird, nimmt den Planer dann mit, und zwar sofort, ohne Neuladen.

Der Knopf zeigt, wohin es geht: bei dunkler Ansicht die Sonne, bei heller den
Mond. Ein Tippen auf *Wie das Gerät* macht daraus eine feste Wahl – wer tippt,
will schließlich jetzt etwas anderes sehen. Zurück zur Systemvorgabe geht es
über die Einstellungen.

**Die Wahl gilt nur auf dem jeweiligen Gerät** und wandert nicht in die
geteilten Daten. Lukas' Handy darf dunkel sein, während Svenjas hell ist – ein
Erscheinungsbild ist nichts, worüber sich ein Haushalt einigen muss.

Damit beim Start nichts aufblitzt, setzt ein kurzes Skript im Kopf der Seite
die Wahl, bevor das erste Pixel gezeichnet wird. Das Programm läuft erst nach
dem Laden an und käme dafür zu spät.

## Euer Bild

Unter *Mehr → Euer Bild* lässt sich ein persönliches Foto wählen. Es erscheint
beim Start des Planers und in den Einstellungen; eine Beschriftung darunter ist
optional.

Das Bild wird beim Übernehmen auf 1400 Pixel Kantenlänge verkleinert und als
JPEG abgelegt, damit es die geteilte Ablage nicht aufbläht – aus mehreren
Megabyte werden typischerweise unter 100 kB. Es liegt bei euren Daten und wird
mit dem Haushalt geteilt.

**Absichtlich nicht im Programmcode:** Dieses Repository ist öffentlich. Ein
fest eingebautes Familienfoto läge damit dauerhaft in der Git-Historie und auf
der veröffentlichten Seite. So gewählt, bleibt es in eurer Ablage.

## Ohne Netz

Die App bringt einen Service Worker mit und läuft deshalb vollständig offline –
im Laden im Keller ebenso wie im Funkloch. Beim ersten Besuch legt der Browser
Programm und Oberfläche dauerhaft ab; danach startet der Planer auch ohne
Verbindung, und Firestore puffert die Daten.

Eine neue Fassung wird nicht im Hintergrund untergeschoben, sondern angekündigt:
Eine Leiste am unteren Rand fragt, ob jetzt geladen werden soll. Mitten im
Einkauf soll sich die Seite nicht selbst neu laden.

Was am Handy zusätzlich hilft: „Zum Startbildschirm hinzufügen" – dann startet
der Planer ohne Browserleiste wie eine eigene App.

## Veröffentlichen

Der Workflow in `.github/workflows/deploy.yml` prüft bei jedem Pull Request und
veröffentlicht bei jedem Push auf `main`. Linter, Tests und Typprüfung laufen
vor dem Bauen; schlägt eines fehl, wird nicht veröffentlicht.

### Einmalig einzurichten

Beides muss von Hand gesetzt werden – ein Workflow kann sich diese Rechte nicht
selbst geben. Zu jedem Punkt steht die Fehlermeldung, an der man ihn erkennt.

**1. Quelle auf GitHub Actions stellen** — *Settings → Pages → Source*.

Ohne diesen Schritt bricht der Lauf im Schritt `configure-pages` ab:

```
Create Pages site failed.
Error: Resource not accessible by integration
```

Eine Pages-Seite anzulegen ist eine Administrator-Aktion am Repository; das
Standard-Token eines Workflows darf das nicht.

**2. `main` als erlaubten Zweig eintragen** — *Settings → Environments →
github-pages → Deployment branches and tags*.

Steht dort ein anderer Zweig – etwa der, auf dem gerade entwickelt wurde, als
Pages eingeschaltet wurde –, wird der Job *Veröffentlichen* abgewiesen, **bevor**
er einen Runner bekommt. Erkennbar daran, dass er nach ein bis zwei Sekunden
ohne jedes Log fehlschlägt; der Grund steht nur unter *Annotations*:

```
Branch "main" is not allowed to deploy to github-pages
due to environment protection rules.
```

## Tastatur

| Taste | Wirkung |
| --- | --- |
| `←` / `→` | Tag bzw. Woche zurück/vor |
| `t` | zu heute springen |
| `d` / `w` / `m` / `l` | Tag / Woche / Monat / Liste |
| `e` / `u` | Einkauf / Urlaub |
| `n` | neue Aufgabe |
| `/` | Suche über alles |
| `k` | Assistent fragen |
| `h` | hell/dunkel umschalten |
| `?` | Kurzhilfe |

## Aufbau

```
src/
  domain/       Fachlogik ohne UI – Datumsrechnung, Wiederholungsmuster,
                Kollisions-Layout, Lückensuche, Sprach-Deutung, Preisgedächtnis,
                Bildaufbereitung, Feiertage, Urlaubsrechnung, Suche,
                Werkzeuge des Assistenten, Weckwort, Vorlesetext,
                Erinnerungen
  storage/      lokale Ablage (IndexedDB), der zentrale Zustand und die
                Einstellungen, die dem Gerät gehören
  sync/         Firebase-Anbindung: Anmeldung, Haushalt, Abgleich
  ai/           Zugang zum Sprachmodell – Schlüssel nur auf dem Gerät
  hooks/        Ziehen und Ablegen, Spracherkennung, Sprachausgabe,
                Weckwort, Medienabfragen, Aktualisierung der App
  components/   Ansichten und Dialoge
firestore.rules Sicherheitsregeln der geteilten Datenbank
```

`domain/` und `storage/` wissen nichts von React. Der Abgleich mit Firebase
vergleicht zwei Zustände und schreibt nur, was sich geändert hat – die
Bedienlogik musste dafür nicht angefasst werden.

### Datenmodell

- **Task** – eine Aufgabe, unabhängig davon ob eingeplant.
- **Block** – ein Zeitfenster. Verweist auf eine Aufgabe *oder* ist ein fester
  Termin. Eine Aufgabe darf mehrere Blöcke haben.
- **Series** – eine Wiederholungsregel, die bei Bedarf Aufgaben erzeugt.
- **ShoppingItem** – Einkaufsposition; Preise als ganze Cent, damit sich
  Rundungsfehler nicht aufsummieren.
- **Context** – ein Bereich wie Beruflich oder Privat.
- **Member** – eine Person im Haushalt, mit eigenem Urlaubsanspruch. Bewusst
  unabhängig von der Anmeldung, damit der Planer auch ohne Synchronisation für
  zwei Personen führen kann.
- **Absence** – ein Zeitraum: Urlaub, Gleitzeit, Krank oder Sonstiges.
- **Trip / TripItem** – eine Reise und ihre Punkte; Packliste, Programm und
  Budget sind dieselbe Sammlung mit unterschiedlichem Zweck.
- **Preisgedächtnis** – liegt in den Einstellungen und wird mitsynchronisiert,
  damit beide dieselben Preise kennen.

## Entwicklung gegen die Emulatoren

Sync und Sicherheitsregeln lassen sich lokal prüfen, ohne ein echtes Projekt:

```bash
npx firebase emulators:start --only auth,firestore --project tagesplaner-dev
VITE_FIREBASE_EMULATOR=127.0.0.1 npm run dev
```

In den Einstellungen genügen dann Platzhalterwerte (`apiKey: demo-key`,
`projectId: tagesplaner-dev`).

## Bekannte Grenzen

- **Firefox kennt keine Spracherkennung.** Alles andere funktioniert dort.
- **Der erste Aufruf braucht Netz.** Danach läuft alles offline.
- **Der Haushalts-Code ist das Geheimnis.** Wer ihn kennt, kann beitreten. Er
  lässt sich nicht ändern – notfalls einen neuen Haushalt anlegen.
- **Bündelgröße** rund 1,07 MB (318 kB komprimiert), überwiegend Firebase. Der
  Service Worker lädt das genau einmal.
- **Kein laufender Abgleich mit Outlook oder Google Kalender.** Termine kommen
  über eine `.ics`-Datei, eingefügten Text, das [Abo](#abonnieren-statt-einlesen)
  (nur wenn der Anbieter den Abruf aus dem Browser erlaubt, Outlook meist
  nicht) oder das [wöchentliche Outlook-Skript](#aus-outlook-woche-für-woche)
  herein. Zurück geht es nur als
  `.ics`-Ausgabe; Änderungen im Planer erreichen Outlook nicht von selbst.
- **Die Zuordnung privat/beruflich kennt nur Stichwörter.** Was mit keinem
  davon gesagt ist, folgt der Vorgabe – das ist gewollt und lässt sich pro
  Termin von Hand ändern.
