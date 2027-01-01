# Werkstattbuch

Hier steht, was beim Bauen des Planers auffiel: gemeldete Fehler, was
nachgemessen wurde, was verworfen wurde und warum es jetzt so ist, wie es
ist. Für die Bedienung reicht die [README](./README.md); dieses Buch ist für
den, der verstehen will, warum eine Stelle so gebaut ist, bevor er sie
ändert.

Die meisten Abschnitte nennen einen Prüflauf aus [`pruefungen/`](./pruefungen/).
„Gegen den alten Stand gehalten" heißt: Der Lauf wurde gegen die Fassung vor
der Änderung gestartet und hat den Fehler dort gefunden.

## Gestaltung

### Das System dahinter

**Vorher waren es 21 Schriftgrößen** zwischen 9,5 und 34 px, **25 Abstände**
mit 7, 9, 11, 13, 17 und 23 px dicht nebeneinander und **neun Radien**. Jeder
Wert für sich war begründet; zusammen lag nichts auf einer Linie, und jeder
neue Baustein brachte den nächsten Zwischenwert mit.

### Wärme, nachgemessen

Die Neutraltöne galten von Anfang an als „warm". Nachgemessen stimmte das nur
zur Hälfte: Ein Farbwinkel sagt, in welcher Familie ein Ton liegt, und die
Grundtöne lagen bei **67 bis 83 Grad** – das ist Oliv, nicht Sand. Am
deutlichsten im Dunkelmodus, wo alle vier Flächen dort lagen. Einzeln fällt so
etwas nicht auf; zusammen sieht es aus, als sei der Bildschirm schmutzig.

Jetzt liegen alle Grundtöne zwischen **30 und 40 Grad**, in der Familie von
Hafer, Sand und Umbra:

|                | vorher                    | jetzt                      |
| -------------- | ------------------------- | -------------------------- |
| Grund, hell    | `#f4f1e9` (44°)           | `#f1eae0` (35°)            |
| Karte, hell    | `#fffefa` – fast Weiß     | `#fcfaf6` – gebrochen weiß |
| Schrift, hell  | `#23241e` (70°, oliv)     | `#2a231c` (30°, Umbra)     |
| Grund, dunkel  | `#171814` (75°, oliv)     | `#17130f` (30°, Nachtbraun)|
| Karte, dunkel  | `#1f211b` (80°)           | `#201b15` (33°)            |

Reines Weiß als Kartenfläche ist dabei mitgegangen: Neben einem warmen Grund
wirkt es wie ein Loch. Die Signalfarben sind eine Spur dunkler, weil der neue
Grund dunkler ist – ohne Nachziehen wäre der Abstand zur Schrift kleiner
geworden. Warnung (**3,35:1**) und Erledigt (**4,08:1**) lagen vorher unter der
Grenze von 4,5:1 und liegen jetzt darüber.

Der Prüflauf *Gestaltung* rechnet den Farbwinkel jedes Grundtons nach und
schlägt an, wenn einer die warme Familie verlässt. Gegen die alten Werte
gehalten meldet er sie alle sechs.

### Tiefe

Ein Schlagschatten ist im Dunkelmodus kaum sichtbar – der Grund ist schon
dunkel. Deshalb trägt die Fläche die Tiefe. Karten bekommen zusätzlich ein
`--lift`, das in beiden Modi dasselbe meint und Verschiedenes tut: am Tag ein
sehr flacher, warm getönter Schatten, nachts eine hauchdünne Lichtkante oben.

Zwei Stellen entlastet das sichtbar:

- **Die Stundenlinien im Tagesplan** liegen jetzt auf der leisen Linienfarbe.
  Vorher hatten die zehn Striche eines Vormittags dieselbe Stärke wie der Rahmen
  einer Karte – man sah zuerst das Raster und dann erst den Tag.
- **Ein leerer Wochentag tritt zurück**, statt als große weiße Karte mit dem
  Wort „frei" dazustehen. Bei einer ruhigen Woche gingen die beiden Tage, um die
  es ging, zwischen fünf gleich schweren Kästen unter. Der Rahmen bleibt – man
  muss ja etwas darauf ziehen können –, nur leiser.

**Karten tragen eine Kante statt drei Signale.** Aufgaben hatten Rahmen,
farbige Kante und eigene Fläche zugleich; alle drei sagten dasselbe. Geblieben
ist die farbige Kante für den Bereich – und seit einer Runde die Fläche selbst:
Ein Bildschirm voller Karten mit je drei farbigen Pixeln am Rand sieht grau
aus, obwohl das Programm sechs Farben kennt. Zwölf Prozent Bereichsfarbe im
Grund sind wenig genug, dass die Schrift ihren Abstand behält, und genug, dass
man beruflich von privat auf einen Blick unterscheidet. Gewählte Filter sind
aus demselben Grund gefüllt statt nur umrandet: Bei vier Schaltern
nebeneinander war die Randfarbe allein eine Nuance, keine Aussage.

**Inhalt zuerst, Handlung darunter.** In der 344 px breiten Poolkarte blieben
dem Titel neben Griff, Häkchen und „Einplanen" nur 149 px – „Steuererklärung"
brach mitten im Wort. Über zwei Zeilen sind es 254 px.

### Warum manche Tage dunkler waren

Gefragt worden nach einem Blick in die Monatsansicht: „Manche Tage werden
dunkler dargestellt, was ist der Grund?" Zwei Dinge waren es, beide gewollt –
Tage aus dem Nachbarmonat wurden abgeblendet, Wochenenden liegen eine Fläche
höher. Beim Nachmessen kamen zwei Dinge heraus, die nicht gewollt waren.

**Die beiden Signale hoben sich gegenseitig auf.** 45 Prozent von
`--bg-elev-2` ergeben im Dunkelmodus genau `--bg-elev`. Ein Samstag im
Nachbarmonat sah damit aus wie ein gewöhnlicher Dienstag des laufenden Monats –
die Aussage „gehört nicht zu diesem Monat" verschwand für zwei Zellen je Monat
vollständig. Im Hellmodus trat das nicht auf, weshalb es nur auffiel, wer
nachts plant.

**Die Abblendung nahm die Schrift mit.** Nachgerechnet:

| Text in einer Nachbarmonat-Zelle | dunkel | hell |
| --- | --- | --- |
| Tageszahl | 3,79 : 1 | 2,54 : 1 |
| Eintragstitel | 3,63 : 1 | – |
| Uhrzeit davor | 2,16 : 1 | – |

Überall sonst hält sich die App an 4,5 : 1.

Jetzt trägt die Fläche das Zurücktreten: Ein Randtag liegt auf dem Grund der
Seite, wie ein leerer Wochentag in der Wochenansicht. Die Schrift bleibt bei
voller Deckkraft, nur gedämpft. Dieselbe Abblendung stand am Handy auf den
leeren Wochentagen – dort war das Datum, also der Knopf zum Öffnen des Tages,
bei 3,22 : 1. Auch weg.

Der Prüflauf *Monatsansicht* misst seither die Fläche so, wie sie wirklich auf
dem Schirm landet, und verlangt, dass sich alle vier Zellarten unterscheiden.

### Kontrast

Nachgemessen und behoben:

- Gedämpfter Text auf erhöhten Karten kam im Hellmodus auf **4,21:1** und lag
  damit unter der Grenze von 4,5:1. Betroffen war die Meta-Zeile jeder
  Aufgabe.
- Weiße Schrift auf der Akzentfläche kam im **Dunkelmodus** auf **3,04:1** –
  dort ist der Akzent aufgehellt, damit er sich vom dunklen Grund abhebt, und
  genau das macht Weiß darauf schlecht lesbar. `--on-accent` ist deshalb hell
  im Hellmodus und dunkel im Dunkelmodus.

Der Prüflauf *Gestaltung* misst alles drei bei jedem Durchgang: Schriftgrößen
gegen die Skala, Kontrast jedes sichtbaren Textes gegen die Fläche, auf der er
tatsächlich liegt, und den Farbwinkel jedes Grundtons gegen die warme Familie.

**Er rechnet Deckkraft mit.** Das tat er jahrelang nicht – er las die vollen
Farbwerte und übersah, dass ein `opacity` darüber Schrift *und* Fläche
abblendet. Genau dort saßen die Randtage der Monatsansicht mit 2,54 : 1,
während hier „alles grün" stand. Ein Blindfleck im Messgerät ist schlimmer als
eine fehlende Messung: Er erzeugt Vertrauen, das nicht gedeckt ist. Ausgenommen
bleiben nur `:disabled`-Elemente – ein blasser Knopf sagt „geht gerade nicht",
und WCAG 1.4.3 nimmt inaktive Bedienelemente ausdrücklich aus.

**Und die Monatsansicht wird überhaupt erst geprüft.** Sie ist keine eigene
Lasche, sondern eine Karteikarte im Wochenreiter, und fiel deshalb durch das
Raster dieser Prüfung.

**Und er prüft sich selbst.** Als die Karten die Bereichsfarbe auf die Fläche
bekamen, meldete er Kontraste von **1,35:1** an Stellen, die in Wahrheit über
9:1 lagen. Der Fehler lag im Messgerät: Sobald ein `color-mix()` im Spiel ist,
gibt der Browser `color(srgb 0.83 0.83 0.84)` zurück statt `rgb(212, 213,
215)` – dieselbe Farbe, von 0 bis 1 gezählt statt von 0 bis 255. Wer das nicht
unterscheidet, hält 0,83 für Schwarz. Ein Prüfgerät, das falschen Alarm
schlägt, ist so schädlich wie eines, das schweigt: Beim nächsten Mal glaubt man
ihm nicht. Seither rechnet der Lauf zuerst Schwarz auf Weiß in beiden
Schreibweisen nach und muss auf 21:1 kommen, bevor er irgendetwas anderes
behauptet.

## Am Handy

### Die Daumen-Messung

Der Durchlauf, der am Pixel 7 prüft, ob jedes Bedienelement mit dem Daumen
zu treffen ist (siehe [README](./README.md#am-handy)). Beim Bau dieser Messung sind mir drei Fehler *in der Messung* unterlaufen,
die alle dasselbe Muster hatten – sie war zu nachsichtig und deshalb grün:

| Fehler | Wirkung |
| --- | --- |
| Treffer auf Elternelemente gelten lassen | fast alles bestand, auch 38-px-Knöpfe |
| in die Ecken gemessen | runde Ecken haben dort keine Fläche – 44 × 44 galt als zu klein |
| Verdecktes mitgemessen | was hinter der Navigationsleiste liegt, ist nicht kaputt, sondern scrollbar |

Der erste Lauf fand 44 zu kleine Bedienelemente und drei Knöpfe außerhalb
des Bildes – „Alles zurücksetzen" endete bei 474 von 412 Pixeln. Behoben
sind unter anderem:

- Kopfzeile und Blätterpfeile von 38 auf 44 px
- das Häkchen im Einkauf – der meistbenutzte Knopf der App – von 21 auf 28 px sichtbar, 40 px Fläche
- der Farbtupfer am Bereich, der in der engen Zeile auf 14 px zusammengedrückt wurde
- „Hinzufügen" und „Alles zurücksetzen", die aus dem Bild liefen
- die Jetzt-Marke im Tagesplan, die auf der Stundenmarke lag: Ist es gerade neun, standen „09:00" und „09:00" übereinander

### Gleichzeitige Termine auf dem Handy

Dasselbe Problem, eine Ebene tiefer. Laufen auf der Zeitachse drei Termine
gleichzeitig, teilen sie sich die Breite. Auf einem Pixel 7 stand dann:

> **Z…**  **T…**  **Elte…**

Ein Kalender, der nicht sagt, um welchen Termin es geht, beantwortet die
einzige Frage nicht, wegen der man ihn aufmacht.

Nachgemessen war der Block 99 px breit. Davon gingen **45 px an Rand und
Ziehgriff**, für den Titel blieben 54. „Zahnarzt" braucht 76, „Elternabend"
103, „Team-Besprechung" 161. Dazu kam die Zeitangabe: „09:00–10:00 · 1 h"
brach in einem so schmalen Block auf drei Zeilen um und war **56 px hoch, bei
einer Blockhöhe von 78** – sie hat den Titel verdrängt, den sie erklären
sollte.

Vier Änderungen, alle nur am Handy – am Rechner bleibt selbst bei vier Spalten
jeder Titel vollständig lesbar:

| | |
| --- | --- |
| Der Titel bricht um | statt abgeschnitten zu werden |
| Wie viele Zeilen, wird gerechnet | aus der Blockhöhe, nicht geraten |
| Die Zeitangabe nennt nur den Anfang | „ab 09:00"; das Ende steht an der Achse |
| Der Ziehgriff schrumpft, ab drei Spalten weicht er | 30 px von 99 waren ein Drittel des Blocks |

Das Ergebnis, gemessen:

| | vorher | jetzt |
| --- | --- | --- |
| 2 gleichzeitig | „Team-Bespr…" | beide vollständig |
| 3 gleichzeitig, 1 h | keiner vollständig | zwei von drei |
| 3 gleichzeitig, 2 h | keiner vollständig | alle drei |
| 4 gleichzeitig | keiner vollständig | drei von vier |

Die gerechnete Zeilenzahl ist der Grund für Zeile drei: derselbe Titel,
dieselbe Spaltenbreite, nur zwei Stunden statt einer – und was vorher fehlte,
steht vollständig da. Mit einer festen Zwei bliebe „Team-Besprechung"
abgeschnitten, obwohl darunter leerer Block ist.

**Was bleibt:** Ein langes Wort in einer 80 px schmalen Spalte passt in einer
Stunde nicht, auch umgebrochen nicht. `hyphens: auto` steht im Stylesheet und
hilft dort, wo der Browser ein deutsches Trennwörterbuch mitbringt – der
Prüfbrowser hier hat keines, verlassen kann man sich darauf also nicht. Der
volle Titel steht immer im Termin selbst, ein Tipp entfernt.

Der Prüflauf *Gleichzeitiges* misst das nach. Gegen den alten Stand gehalten
meldet er sieben Fehler; die beiden Prüfungen für den Rechner bleiben dabei
grün, weil dort nie etwas kaputt war.

### Die Jahrestage am Handy

Gemeldet als „die Ansicht bei den Geburtstagen ist nicht schön". Nachgesehen
auf einem Pixel 7 war sie nicht unschön, sondern kaputt:

- Der Titel brach **wortweise** um: „TÜV / am / Auto", „Mama / wird / 64".
- Die Personen-Schalter lagen **über** dem Text.
- Das Auswahlfeld für die Ankündigung ragte aus dem Bild.
- Und im Formular darunter war das Feld, in das man den Namen tippt,
  **27 Pixel breit**.

Zwei Ursachen, beide dieselbe Regel:

**`min-width: 0` auf `.field`.** In einer umbrechenden Reihe heißt das:
schrumpfen statt umbrechen – ein Kasten mit `min-width: 0` wird lieber beliebig
schmal, als in die nächste Zeile zu gehen. Jetzt `min(100%, 140px)`: eine
Untergrenze, die sich zurücknimmt, wo der Kasten selbst schmaler ist. Schmale
Felder wie „Tag" behalten ihre 108 px, sonst bläht es die Dialoge am Rechner
auf.

**Fünf Dinge in einer Flex-Reihe.** Symbol, Anlass, wen es betrifft, wann
angekündigt wird, Löschen – auf 412 px. Die Zeile ist jetzt ein Raster mit
benannten Feldern: am Rechner eine Reihe, am Handy drei. Ein Raster kann
umsortieren, wo eine Flex-Reihe nur quetschen kann.

Der Prüflauf *Jahrestage* misst seither, ob der Titel die Breite der Karte
bekommt – nicht, ob er in eine Zeile passt. Das ist der Unterschied: Ein
wirklich langer Anlass *darf* umbrechen, falsch ist erst, wenn er mehr Zeilen
braucht als nötig. Verglichen wird gegen einen Zwilling in voller Kartenbreite.
Gegen den alten Stand gehalten: **237 px statt 53**, und das Namensfeld
**27 px statt 147**.

### Aus Woche und Monat heraus anlegen

Der Dialog nahm sein Datum bisher aus der App, nicht vom angetippten Tag. Ohne
Weitergabe wäre alles am *betrachteten* Tag gelandet – und zwar unbemerkt.
Genau darauf zielt die erste Zusicherung des Prüflaufs: Angetippt wird der
Donnerstag, während die App auf dem Mittwoch steht.

Drei Dinge sind beim Bauen schiefgegangen, alle drei hat der Prüflauf gemeldet:

- **Der freie Streifen im Monat verschluckte die Zellenmitte.** Mit `flex: 1`
  nahm er den ganzen Rest der Zelle – ein Tipp auf den Tag legte einen Termin
  an, statt ihn zu öffnen. Jetzt sitzt er unten.
- **Ein Vergleich auf `e.target === e.currentTarget` war zu eng.** Er ließ nur
  die nackte Zellenfläche gelten, und in einer Zelle mit Einträgen traf man die
  fast nie. Jetzt öffnet alles außer den Knöpfen darin.
- **Am Handy passt in eine flache leere Tageskarte kein Tippziel von 44 px.**
  Sie wüchse von 72 auf 100 Pixel, und bei sieben Tagen untereinander ist das
  eine Zeile Woche weniger je Bildschirm. Also trägt dort die Karte selbst den
  Tipp – die Fläche ist ohnehin da. Das Datum bleibt davon ausgenommen, sonst
  wäre die Karte eine Falle.

### Ein Rundgang durch alle Ansichten

Auf die Bitte „prüfe alles nochmal" hin gibt es einen festen Rundgang
(`pruefungen/rundgang.mjs`): jede Ansicht und jede Unteransicht, auf einem
Pixel 7, einem kleinen Android und am Rechner, hell und dunkel, mit vollen
Daten. Gemessen werden Überlauf, abgeschnittener und überlaufender Text,
überdeckte Knöpfe, Schrift unter 12 px und Fehler in der Konsole. Bevor er
misst, baut er fünf Fehler absichtlich ein und bricht ab, wenn er einen davon
übersieht.

Sein erster Lauf meldete 217 Überdeckungen, und fast alle waren falsch:
Einträge, die in einer scrollenden Liste unter der Navigationsleiste liegen,
sind dort abgeschnitten und verdecken nichts. Erst danach war die Messung
brauchbar. Was sie und der Blick auf die Bildschirmfotos dann fanden:

| | vorher | jetzt |
| --- | --- | --- |
| Aufgabenkarte am Handy | 89 px für den Titel, „Steuererkl / ärung" | Personen und „Einplanen" in einer zweiten Zeile, rund 190 px |
| Feste Kosten | 27 px für „Miete", Text lief über den Betrag | Betrag und Knöpfe darunter |
| Einzelne Ausgaben (kleines Android) | Angaben liefen über | ebenso |
| Termin über 4½ Stunden | einzeilig „… Workshop "Batte…" | so viele Zeilen, wie der Block hoch ist |
| Zeitachse an Tagen mit Bereitschaft | ging immer bei 06:00 auf | heute bei „jetzt", sonst beim ersten Termin mit Uhrzeit |
| Häkchen im Pool | Rahmen 1,03 : 1, unsichtbar | 4,7 : 1 |
| Einkaufsliste | „1.5 kg", Artikel klebten oben | „1,5 kg", mittig |
| Zahlwörter | „1 Zutaten", „1 Termine übernommen", „1 Einträge" | Einzahl bei eins |
| Kalender | drei Knöpfe als Treppe | bündig untereinander |
| Bucketlist | kurz nach Mitternacht abgehakt galt als Vortag | Ortszeit |
| Filterleiste | „Svenja" hart abgeschnitten | Rand blendet aus – man sieht, dass es weitergeht |

Die Zeitachse hatte dabei den Fehler, der am meisten störte: Ganztägiges wird
mit Beginn 0:00 gespeichert und galt damit als „frühester Termin". Ein Tag mit
Bereitschaft ging deshalb immer bei sechs Uhr auf, und seit die
Bereitschaften aus Outlook hereinkommen, ist das jeder zweite Tag.

Die Treppe unter *Kalender* kam aus einer allgemeinen Regel: Am Handy rückte
in einer Knopfreihe *jeder* Knopf außer dem ersten nach rechts. Gemeint war
das für Paare wie „Abbrechen | Speichern". Jetzt rückt nur der letzte.

`pruefungen/karten.mjs` und `pruefungen/zeitachse.mjs` halten die Funde als
einzelne Zusicherungen fest. Gegen den alten Stand fallen alle neun.

### Wohin die Höhe geht

Gemeldet nach dem Umstieg auf die Handy-Ansicht: alles zu groß, man sieht nicht
mehr alles. Nachgemessen auf einem Pixel 7 in der Tagesansicht: Von 839 Zeilen
gingen **535 an Leisten – 64 Prozent**, für den Tagesplan blieben 304. Die
Unterleiste allein brauchte 286 Zeilen in fünf Reihen: Mikrofon, Datum,
Bereichsfilter, Personenfilter, Auslastung.

Zwei Dinge wurden dabei gemessen und **verworfen**:

- **Mikrofon und Datumszeile in eine Reihe**: brauchen zusammen 475 px,
  verfügbar sind 380.
- **Die Schrift verkleinern**: Sie ist am Handy gar nicht größer. Von allen
  Textelementen sind genau zwei 13,5 statt 12 px – es liegt nicht an der
  Schrift, sondern an Leisten und Abständen.

Geblieben ist: Die beiden Filterreihen werden zu **einer seitlich schiebbaren
Reihe**. Filter ändert man selten, der angeschnittene Rand zeigt, dass es
weitergeht. Dazu kleinere Abstände *zwischen* den Bedienelementen – die
Tippziele selbst bleiben bei 44 px, darüber wacht der Prüflauf *Handy-Maße*.

| Ansicht | Inhalt vorher | jetzt |
| --- | --- | --- |
| Tag | 304 px (36 %) | 388 px (46 %) |
| Woche | 389 px | 469 px |

**Zweiter Durchgang: sichtbar kleiner, antippbar gleich groß.** Die Rückmeldung
darauf lautete „etwas zu groß dargestellt" – nachgemessen war der gewöhnliche
Knopf 52 px hoch, das Mikrofon ebenso. Die 44 px gelten aber für die
*Trefferfläche*, nicht für das, was man sieht. Ein aufgesetztes `::after`
streckt die Fläche über den sichtbaren Rand hinaus; `elementFromPoint` liefert
dort weiterhin den Knopf, und *Handy-Maße* bemerkt keinen Unterschied.

Gestreckt wird nur senkrecht: Waagerecht stehen die Knöpfe dicht nebeneinander,
und sich überlappende Trefferflächen wären genau das Vertippen, gegen das die
44 px gedacht sind.

| | sichtbar vorher | jetzt | antippbar |
| --- | --- | --- | --- |
| Knopf | 52 px | 44 px | 48 px |
| Filterschalter | 44 px | 38 px | 44 px |
| Karteikarte | 47 px | 40 px | 46 px |

Damit sind es in der Tagesansicht **427 px** für den Plan statt der
ursprünglichen 304 – 40 Prozent mehr, ohne dass ein Tippziel kleiner geworden
wäre.

Der Prüflauf *Breiten* musste dafür zweimal nachgeschärft werden, und beide
Male war er vorher grün, ohne etwas zu prüfen:

1. Er legte **keine Personen an** – mit nur zwei Bereichsschaltern passt der
   Streifen überall hinein. In einem Haushalt mit zwei Personen hätte er
   Fehlalarm geschlagen.
2. Die Ausnahme für schiebbare Reihen war **zu weit gefasst**. Laut
   Spezifikation bekommt ein Kasten mit `overflow-y: auto` automatisch auch
   `overflow-x: auto` – nachgemessen ist das bei `.timeline-scroll` der Fall.
   Die Ausnahme hätte damit den gesamten Tagesplan von der Randprüfung
   ausgenommen. Verlangt wird jetzt, dass der Kasten wirklich seitwärts zu
   schieben ist.

Dazu die Gegenprüfung, dass alle vier Filterschalter im Streifen erreichbar
bleiben – eine Ausnahme von der Randprüfung ohne diese zweite Messung wäre eine
Einladung, Bedienelemente unerreichbar zu machen.

### Was aus dem Bild lief

Gemeldet als Foto vom Handy: Die Synchron-Anzeige stand mitten im Wort
abgeschnitten am rechten Rand, Themenschalter und „?" fehlten ganz.

Nachgemessen brauchte die Rechner-Kopfleiste **1110 px** – Marke, sechs
Reiter, Suche, Synchron-Anzeige, Themenschalter und Hilfe nebeneinander, ohne
jede Möglichkeit zu schrumpfen. Betroffen war damit **jede Breite zwischen 861
und 1110 px**, also der gesamte Bereich, in dem das Rechner-Layout überhaupt
greift, bevor ein üblicher Bildschirm anfängt. Über Monate niemandem
aufgefallen, weil immer nur bei 1440 px und am Handy geprüft wurde.

Der neue Prüflauf *Breiten* geht deshalb nicht eine Breite durch, sondern zwölf
zwischen 320 und 1440 px, und in jeder vier Ansichten. Er prüft zweierlei:
dass sich die Seite nicht seitwärts schieben lässt, und dass kein einzelnes
Element über den Rand ragt – das zweite braucht es, weil ein Element mit
`overflow: hidden` darüber die Seite nicht breiter macht, sein Inhalt aber
trotzdem verschwindet.

Gegen den alten Stand gehalten meldet er **14 Fehler**, darunter zwei, nach
denen niemand gesucht hatte:

- Bei **360 px** – einer sehr verbreiteten Android-Breite – lief der
  „?"-Knopf über den rechten Rand.
- Bei **320 px** ragten zusätzlich die Datumszeile und der Mikrofonknopf
  hinaus.

Behoben durch Umbruch statt fester Zahlen: Kopfleiste, Datumszeile und
Kartenkopf dürfen umbrechen. So kann bei keiner Breite etwas überlaufen, auch
nicht bei einer, an die niemand gedacht hat.

**Dazu die Aussparungen des Geräts.** `viewport-fit=cover` lässt die Seite
unter Statusleiste und Navigationsleiste laufen; nur die untere Leiste hat das
bisher berücksichtigt. Kopfleiste, Datumszeile und Inhalt rechnen jetzt
`env(safe-area-inset-*)` mit ein – auf einem Bildschirm ohne Aussparungen ist
der Wert null.

Und die Farbe der Systemleiste stand noch auf `#0f1115`, einem kalten
Blaugrau aus einer Palette von vor zwei Runden. Sie wird an drei Stellen von
Hand gepflegt – `index.html`, das Skript darin und `manifest.webmanifest` –
und ist damit die erste, die beim Umfärben vergessen wird. Genau das war
passiert.

### Die Heute-Karte verdeckt nichts mehr

Der Lauf zur Veröffentlichung am 1.1.2027 wurde rot. Der Rundgang meldete auf
kleinem Android (360 px, dunkel):

    überdecken sich: button.link „Als Nächstes 14:00: CHARGE | RSM2 Worksh" ↔ button.btn „Gelesen"

Das Bildschirmfoto zeigte mehr: Der Anfang der Karte fehlte („… in 12 Tagen)"),
und der Knopf lag mitten auf dem Termin-Link. Drei Ursachen:

- Der Knopf stand absolut in der Ecke (`.heute-weg`). Im alten Aufbau reservierte
  die Kopfzeile „Heute" mit `padding-right: 88px` den Platz; im LukAI-Look (#83)
  ist die Kopfzeile ausgeblendet, die Hinweisliste nimmt die volle Breite. Bei
  einem langen „Als Nächstes …" lief sie unter dem Knopf hindurch. Jetzt ist der
  Knopf ein eigenes Flex-Element rechts und die Hinweise hören davor auf.
- Am Handy ist die Karte auf 28 vh begrenzt und scrollbar (`.app.compact`). Der
  Inhalt stand mit `align-items: center` mittig; war er höher als die Karte,
  ragte er oben und unten gleich weit heraus – oben 62 px, nicht einmal zu
  scrollen. Jetzt beginnt der Inhalt am Handy oben.
- Ein langes, untrennbares Wort in einem Hinweis ohne Link
  („Firmengründungsjubiläum") lief aus seinem Kasten unter den Knopf
  (7 × 22 px), ohne dass sich die Zeilenkästen überlappten. Jetzt bricht jede
  Zeile der Karte um (`overflow-wrap: anywhere`).

**Der erste Fix war selbst ein Fehler.** `.heute-weg` wurde zuerst auf
`position: static` gestellt. Damit verlor das `::after` des Knopfs – die am
Handy gestreckte Trefferfläche aus `10-handy.css` („42 sieht man, 48 trifft
man") – seinen Bezug und lag über der ganzen Karte: 332 × 211 statt 71 × 48 px.
Ein Tipp auf „Als Nächstes" löste „Gelesen" aus und blieb in der Woche. Die
unabhängige Prüfung fand es; die Rechteck-Messung der neuen Prüfung hatte es
übersehen. Seitdem steht dort `position: relative; inset: auto`, und
`pruefungen/heute-karte.mjs` fragt `elementFromPoint`, tippt wirklich auf den
Link und scrollt mit dem Rad.

Warum es so spät auffiel: Die Überdeckung mit dem Link gibt es nur, wenn der
nächste Termin einen langen Titel hat – morgens steht dort „Oberderdingen
Christoph Wacker", dann war der Lauf grün. Der abgeschnittene Anfang war auch
morgens schon da (36 px), fiel aber keinem Check auf: Der Rundgang sucht
Abschneiden nur an Kästen mit `overflow: hidden` oder `clip` – nicht an einer
scrollbaren Karte (`overflow-y: auto`).

`pruefungen/heute-karte.mjs` hält alles fest und nimmt dafür alle heutigen
Termine mit Uhrzeit weg; es bleibt einer von jetzt bis Mitternacht mit langem
Titel – „Als Nächstes" zu jeder Uhrzeit, die Uhr steht dabei. Gegen den alten
Stand (#84) fallen drei Zusicherungen (Überdeckung, Text unter dem Knopf,
abgeschnittener Anfang bei 169 statt 262,6 px), gegen den ersten Fix
(57638c9) ebenfalls drei (Trefferfläche, echter Tipp, langes Wort).

## Fehler und Speicher

### Ein Fehler, der nicht stumm bleibt

Gemeldet als „ich kann keinen Termin erfassen": antippen, und nichts passiert.
Nachgesehen hatte die App **an keiner Stelle einen Fehlerfang** – weder eine
Error Boundary noch einen globalen Handler. Wirft etwas in einem Klick-Handler
eine Ausnahme, schreibt der Browser sie in die Konsole, und die Oberfläche tut
so, als wäre nichts gewesen. Auf einem Handy sieht niemand eine Konsole.

Ein Fehler, den man nicht sieht, ist schlimmer als einer, der stört: Man sucht
ihn bei sich, versucht es dreimal und hält am Ende das Programm für kaputt,
ohne je zu erfahren, woran es lag.

| | vorher | jetzt |
| --- | --- | --- |
| Fehler beim Bedienen | Konsole, sonst nichts | Streifen oben mit der Meldung |
| Fehler beim Zeichnen | weißer Bildschirm | lesbare Seite mit „Neu laden" |
| Meldung mitnehmen | – | „Meldung kopieren" |

Der Streifen verschwindet **nicht** von selbst: Was dort steht, ist der einzige
Anhaltspunkt, und ein Hinweis, der nach drei Sekunden weg ist, hilft niemandem,
der gerade das Handy aus der Tasche holt.

Der Prüflauf *Fehlerfang* löst beide Wege echt aus – eine Ausnahme im Handler,
ein abgewiesenes Versprechen, und einen Zeichenfehler über verbogene Daten
(ein Termin, dessen Titel ein Objekt statt eines Textes ist). Gegen den Stand
ohne Fehlerfang gehalten wartet er vergeblich auf den Streifen: Genau das ist
der Zustand, aus dem die Meldung kam.

### Das Feld, das unter dem Finger wegging

Nachgeschoben kam die genaue Beobachtung: „Ich kann keine Aufgabe erstellen,
weil das Texteingabefenster immer nach sehr kurzer Zeit nach dem Anklicken
wieder verschwindet." Das ist keine Ausnahme, die stumm bleibt – das ist ein
Fokussprung. Im Browser mitgeschrieben, zwei Geräte im selben Haushalt:

```
+148 ms  Fokus in das Titelfeld    (Tastatur geht auf)
+331 ms  Fokus weg aus dem Titelfeld
+332 ms  Fokus auf ✕ Schließen     (Tastatur geht zu)
```

Zwei Ursachen, beide im Dialograhmen:

**Der Fokus wurde bei jedem Neuzeichnen neu gesetzt.** Der Effekt hing an
`onClose` – und das ist in `App.tsx` ein `onClose={() => setDialog(null)}`,
also bei jedem Neuzeichnen eine andere Funktion. Damit lief der Effekt wieder,
und mit ihm das `focus()`. Neu gezeichnet wird laufend: Es genügt, dass Svenja
auf ihrem Gerät etwas einträgt, der Abgleich bringt es herein. Wer gerade
tippt, verliert das Feld unter dem Finger.

**Gefasst wurde ohnehin das Falsche.** Gesucht war das erste
`input, textarea, select, button` im Dialog. In der Reihenfolge des Dokuments
ist das nicht das Titelfeld, sondern das ✕ in der Kopfzeile. Am Handy heißt
„Fokus auf einem Knopf": Tastatur zu.

| | vorher | jetzt |
| --- | --- | --- |
| beim Öffnen | ✕ in der Kopfzeile | erstes Feld – am Handy der Dialog selbst |
| bei jedem Neuzeichnen | Fokus neu gesetzt | einmal beim Öffnen, danach nie |
| Hintergrund schließt | bei `mousedown` | erst wenn Drücken *und* Loslassen dort liegen |

Der letzte Punkt gehört dazu: `mousedown` ist am Handy kein echtes Ereignis,
sondern eines, das der Browser nach dem Loslassen nachreicht – auf die Stelle,
die dann dort liegt. Geht dazwischen die Tastatur auf, verschiebt sich alles,
und der Tipp aufs Feld landet daneben: Dialog zu, Eingetipptes weg.
`pointerdown`/`pointerup` kommen zur richtigen Zeit auf dem richtigen Ziel an.

Am Handy fasst der Dialog **kein** Feld, sondern sich selbst. Eine Tastatur,
die ungefragt aufgeht, verdeckt die halbe Maske; der Fokus liegt trotzdem im
Dialog, und damit stimmen Escape und Vorlesehilfe weiterhin.

Der Prüflauf *Dialoge* hält das fest: Fokus beim Öffnen, Fokus nach einem
erzwungenen Neuzeichnen, und das Wischen vom Rand in den Dialog hinein. Gegen
den alten Stand gehalten fallen fünf seiner Zusicherungen – darunter die
gemeldete.

### Wenn der Speicher voll ist

Beim Einlesen eines Kalenders erschien die Meldung **„Zu wenig Speicher für
vorherige Operation."** Die naheliegende Lesart war: Die Ablage ist voll. Dem
nachzugehen, förderte einen echten Fehler zutage – nur nicht den, der die
Meldung ausgelöst hatte. Am Gerät nachgemessen stand dort hinterher:
*3,2 MB von 10,7 GB belegt, dauerhaft gespeichert, 474 kB eigene Daten.* Voll
war nichts. Die Meldung hatte einen anderen Grund; dieser Abschnitt
beschreibt, was beim Nachsehen auffiel und für sich genommen falsch war.

Wenn ein Schreibvorgang scheiterte, machte die Speicherschicht daraus etwas
Schlimmeres als den Fehlschlag selbst:

```
IndexedDB schlägt fehl  →  dauerhaft auf localStorage umstellen
localStorage schlägt fehl →  dauerhaft auf Arbeitsspeicher umstellen
Arbeitsspeicher          →  nichts mehr sagen
```

Beide Herabstufungen waren bei diesem Grund falsch. **Ist der Platz knapp,
hilft localStorage nicht** – es fasst ein Vielfaches weniger als IndexedDB.
Und der Wechsel galt für den Rest der Sitzung: Aus einem vorübergehenden
Engpass wurde ein endgültiger Verlust, stumm. Die Oberfläche sah dabei aus wie
immer – Termine standen im Plan, Häkchen blieben gesetzt, und nichts deutete
darauf hin, dass all das beim nächsten Öffnen weg sein würde.

Das ist derselbe Fehler wie [beim Sync](#ein-sync-fehler-den-man-sieht), nur
eine Etage tiefer. **Ein Speichern, das stumm scheitert, ist schlimmer als
eines, das stört.**

| | vorher | jetzt |
| --- | --- | --- |
| Schreibfehler | Herabstufung auf kleinere Ablage | IndexedDB bleibt; wird Platz frei, kommt der nächste Schreibvorgang von selbst an |
| danach | still weiter wie vorher | Streifen oben: „Dein Stand wird gerade nicht gespeichert" |
| Meldung des Browsers | Konsole | im Streifen, zum Mitnehmen |
| abgebrochene Transaktion | Versprechen blieb offen | `onabort` wird abgefangen |

Der Streifen hat **kein „Schließen"**. Ein Hinweis, den man wegtippen kann,
ist nach dem ersten Mal nicht mehr da – und genau dann wird weiter
eingetragen. Er geht von selbst, sobald wieder geschrieben werden kann.

Die Zahlen darin stehen als *Messung*, nicht als Begründung. Sie unterscheiden
zwei Fälle, die sich sonst gleich anfühlen: Ist „belegt" fast so groß wie
„erlaubt", ist die Ablage des Planers voll. Steht dort wenig von viel, liegt es
nicht an der Menge – dann ist auf dem Gerät selbst kein Platz mehr, oder der
Browser sperrt die Ablage.

#### Wo das Fass voll ist

Ob die Ablage voll ist und wenn ja, womit, konnte die App bis dahin nicht
sagen – und ohne diese Antwort ist „schaff Platz" ein Ratschlag ohne Adresse.
Genau diese Aufstellung hat im Anlassfall gezeigt, dass es nicht am Platz lag. Unter *Mehr → Daten* steht
deshalb jetzt die Aufstellung, größter Posten zuerst – etwa so (Beispiel):

```
Belegbilder (23)              8,4 MB
Papierkorb                    3,1 MB
Persönliches Bild             287 kB
Termine, Aufgaben, Listen      64 kB
```

Die unangenehme Zeile ist der **Papierkorb**. Ein gelöschter Beleg wandert
*mitsamt Bild* dorthin – wer Belege löscht, um Platz zu schaffen, gewinnt
zunächst also gar nichts. Das steht jetzt an der Zeile, und *Papierkorb leeren*
gibt den Platz sofort frei. *Belegbilder entfernen* geht bewusst **nicht** über
den Papierkorb: Wer dort tippt, hätte sonst sein Speicherproblem nicht gelöst,
sondern nur verschoben. Die Ausgaben bleiben gebucht; nur die Fotos zum
Nachschauen sind weg, und das steht vorher da.

Geprüft wird das im Browser (`pruefungen/speicher-voll.mjs`), in beide
Richtungen: Schreiben scheitert → der Streifen steht da; Schreiben geht → er
steht nicht da. Eine Warnung, die immer da ist, ist keine Warnung. Gegen den
alten Stand gehalten fallen drei seiner fünf Zusicherungen.

#### Die Notspur beim Schließen

IndexedDB schreibt asynchron. Wird der Tab weggewischt, während das Sichern
noch läuft, ist die letzte Änderung weg. Dafür legt die App beim Ausblenden
zusätzlich einen synchronen Spiegel in localStorage ab.

Dieser Spiegel war der *ganze* Stand – samt Belegbildern, je bis zu einem
halben Megabyte. localStorage fasst fünf bis zehn Megabyte. Ab einer Handvoll
Belege scheiterte das Schreiben, der Fehler wurde geschluckt, und die Notspur
tat nichts mehr. Bemerkt hat das niemand, weil sie nur in dem einen Augenblick
gebraucht wird, in dem man nicht hinsieht.

| | vorher | jetzt |
| --- | --- | --- |
| Inhalt des Spiegels | ganzer Stand mit Bildern | Stand ohne Bilder (Belege, Papierkorb, persönliches Bild) – wenige kB |
| beim Laden | Spiegel *ersetzt* die Ablage | Spiegel gewinnt, die Bilder kommen aus der Ablage dazu |
| danach | Spiegel bleibt liegen, bis zufällig etwas geändert wird | zusammengeführter Stand wird gleich regulär abgelegt, Spiegel ist weg |
| Spiegel passt nicht | älterer Spiegel bleibt liegen und gewinnt beim nächsten Start | älterer Spiegel wird entfernt |

Bilder ändern sich praktisch nie in der letzten Viertelsekunde vor dem
Schließen; was sich ändert, sind Häkchen, Titel und Zeiten. Ein Bild wird über
die Beleg-Id gesucht, auch im Papierkorb – wer gerade einen Beleg gelöscht
hat, findet ihn dort samt Bild. Nur ein Beleg, der in genau dieser Spanne
*angelegt* wurde, hat sein Bild nie in der Ablage gehabt; er fällt weg, die
Ausgabe bleibt gebucht.

Geprüft wird das im Browser (`pruefungen/notspur.mjs`) mit 20 Belegen à ½ MB:
Aufgabe anlegen, IndexedDB kommt nicht mehr zum Schreiben, neu öffnen – die
Aufgabe ist da, alle Bilder auch. Gegen den alten Stand fällt die Aufgabe weg.
Die Logik selbst steht in `src/domain/notspur.ts` und hat eigene
Einheitentests.

### Ein Sync-Fehler, den man sieht

Die Synchron-Anzeige in der Kopfleiste schrumpft am Handy auf einen Punkt
zusammen, und die Erklärung stand nur im `title` – auf einem Touchgerät gibt es
kein Schweben, also gab es dort keine Erklärung.

Das ist der teuerste stille Zustand dieser App. Schlägt das Hochladen fehl,
bleibt ein neuer Termin vorerst nur auf dem Gerät – und beim nächsten Stand vom
Server ist er weg. Wer das nicht sieht, sucht den Fehler bei sich und legt den
Termin dreimal an.

Jetzt steht bei einem Fehler ein Streifen über der ganzen Breite, mit
Klartext und mit dem Satz, auf den es ankommt: *Was du jetzt anlegst, liegt
vorerst nur auf diesem Gerät.*

### Warum zweimal alles weg war

Zweimal waren Anmeldung, Firebase-Verbindung und alle gerätelokalen
Einstellungen verschwunden. Nachgesehen: **Die App löscht nichts.** Kein
`deleteDatabase`, kein `localStorage.clear`, und die Speicherschicht weicht bei
einem Fehler aus, statt zu verwerfen.

Die Ursache lag in einer Voreinstellung des Browsers. Eine Ablage ist
standardmäßig **„best effort"**: Wird der Platz auf dem Gerät knapp, darf der
Browser sie räumen – ohne Rückfrage, ohne Hinweis. Für eine Seite, die man
einmal besucht hat, ist das richtig. Für einen Planer, in dem ein Haushalt
seine Termine führt, ist es stiller Datenverlust.

`navigator.storage.persist()` hebt das auf. Die App hat nie danach gefragt.
Jetzt fragt sie beim Start, und in *Mehr → Daten* steht, woran man ist – auch
wenn die Antwort „nein" lautet. Wo der Browser die Frage gar nicht kennt
(Safari), wird nichts behauptet.

**Was besonders weh tat: die Firebase-Verbindung.** Steckt sie nicht im Build,
liegt sie nur in der Ablage dieses Browsers – und ohne sie kommt man nicht
einmal an die Anmeldung heran, um die Daten zurückzuholen. Sie ist die
Voraussetzung für alles andere. In den Einstellungen steht das jetzt dabei,
samt dem Weg, es ein für alle Mal zu beheben: die Werte im Projekt unter
*Settings → Variables* hinterlegen, dann stehen sie in jedem Build.

Der Prüflauf *Speicherdauer* stellt die Antwort des Browsers nach und prüft
beide Richtungen – dass gebeten wird, dass der Zustand sichtbar ist, und dass
eine Ablehnung nicht beschönigt wird. Ein stiller Verlust ist schlimm; einer,
den die App als „alles in Ordnung" ausgibt, ist schlimmer.

## Anmeldung

### Passwort vergessen

Ob Firebase die Mail wirklich verschickt, kann kein Prüflauf hier feststellen –
dafür bräuchte es ein echtes Projekt. Prüfbar ist der Weg dorthin: Der Lauf
*Passwort-Weg* fängt die Anfrage an Google ab und liest nach, dass sie als
`PASSWORD_RESET` für die eingetragene Adresse rausgeht. Das ist mehr wert als
ein Klick ins Leere.

## Assistent

### Die Blase

**Das brauchte zwei Anläufe.** Zuerst 45 % Deckkraft, voll erst beim
*Berühren mit der Maus* – auf einem Handy gibt es das nicht, dort blieb sie
dauerhaft blass. Die Prüfung maß den Zustand beim Berühren und war deshalb
grün; sie misst jetzt den Ruhezustand. Dann 88 %, weiterhin zu zurückhaltend.
Jetzt voll deckend, mit Wort statt nur Symbol.

## Spracheingabe

### Was am Handy nicht funktionierte

| Was | Warum |
| --- | --- |
| Der Satz brach mittendrin ab | Die Erkennung endet bei der ersten Atempause – aus „Zahnarzttermin am Dienstag … um zehn" wurde nur der erste Teil. |
| Eine Aufnahme sah kaputt aus | Am Handy meldet die Erkennung ständig `no-speech`; jede Pause reicht. Das wurde als Fehler angezeigt. |
| Das Diktat riss ab | Android beendet die Sitzung gern von sich aus, mitten im Satz. |
| Der Knopf wurde übersehen | Ein rundes Feld mit einem Symbol darin liest sich als Verzierung, nicht als Knopf. |
| **Der Knopf tat gar nichts** | `start()` lief ins Leere: kein `onstart`, kein `onerror`, kein geworfener Fehler. Genau so verhält sich Chrome, wenn der Planer vom Startbildschirm als App läuft und niemand nach dem Mikrofon gefragt hat. |
| **Der Satz war zu sehen und kam trotzdem nicht an** | Android markiert beim Beenden nicht immer ein Endergebnis. Gewertet wurde nur Endgültiges – das Gesprochene war weg. |
| **Das Mikrofon ging an, es kam nichts** | Der Versuch, den abgebrochenen Satz mit `continuous` zu lösen. Chrome auf Android kennt das Merkmal, tut damit aber nichts Sinnvolles: Die Sitzung startet und liefert nie ein Ergebnis. Am Bildschirm fiel das nicht auf. |

Den langen Satz trägt deshalb die **Neustart-Schleife**, nicht der
Dauerbetrieb: Die Erkennung endet nach jedem Satzteil von selbst, das Gehörte
wird gesammelt, und solange niemand gestoppt hat, geht es weiter – bis zu
zwölfmal, wobei jedes verstandene Wort den Zähler zurücksetzt. Eine Mechanik
statt zweier, und sie funktioniert überall gleich.

Beendet wird über eine **Stille-Uhr**: zweieinhalb Sekunden nach dem letzten
Wort, sieben Sekunden vor dem ersten – das Antippen, Ansetzen und Überlegen
kostet mehr als zweieinhalb. `no-speech` und `aborted` gelten nicht als
Fehler.

Der Knopf ist ein gefüllter Balken mit Beschriftung: **🎤 Diktieren**, beim
Aufnehmen rot und **■ Fertig**.

#### Sehen, ob es geklappt hat

Das Rückmeldefeld war zu unscheinbar – gemeldet als *„läuft, aber ist nur
ganz klein unten sichtbar"*. Drei Dinge waren daran falsch:

1. **Zu klein und zu blass.** Das Gehörte stand abgeblendet und in derselben
   Größe wie jede Fußnote. Jetzt in Lesegröße und voller Farbe; das Ergebnis
   („2 l Milch · 1× Brot · 3,00 €") sticht heraus, denn das ist die Antwort
   auf die Frage, wegen der man hinschaut.
2. **„Übernehmen" ragte aus dem Bildschirm** – ausgerechnet der Knopf, auf
   den es ankommt. Die Knopfreihe bricht jetzt um.
3. **Im Zoom war es gar nicht zu sehen.** `position: fixed` hängt am
   *Layout*-Viewport. Wer am Handy hineinzoomt, sieht einen kleineren
   Ausschnitt, der wandert – das feste Feld bleibt, wo es war, und liegt
   dann außerhalb. Gemessen: Feld bei y 676–763, sichtbar war 0–419.

Deshalb richten sich das Diktierfeld **und** der Rückgängig-Streifen jetzt
an [`visualViewport`](./src/hooks/useVisualViewport.ts) aus, dem tatsächlich
sichtbaren Ausschnitt. Ungezoomt bleiben sie über der Navigationsleiste; im
Zoom rücken sie an den unteren Rand des Sichtbaren, wo von der Leiste ohnehin
nichts zu sehen ist.

Ein Ausgleich für den Zoomfaktor wäre falsch: Wer hineingezoomt hat, will
alles größer sehen, die Rückmeldung eingeschlossen.

#### Wenn nichts passiert

Stilles Versagen ist der schlimmste Fall: Der Benutzer sieht einen Knopf, der
nichts tut, und hat nichts in der Hand. Deshalb gibt es drei Vorkehrungen:

1. **Kein Fehler wird mehr verschluckt.** Ein geworfener Fehler beim Start
   stand vorher in einem leeren `catch`.
2. **Eine Frist.** Bestätigt der Browser die Aufnahme nicht binnen
   zweieinhalb Sekunden, gilt sie als nicht angesprungen.
3. **Die Erlaubnis wird ausdrücklich geholt.** In beiden Fällen fragt der
   Planer über `getUserMedia` selbst nach dem Mikrofon – die Frage erscheint
   dort zuverlässig, wo die Spracherkennung sie verschweigt – gibt den Ton
   sofort wieder frei und startet einen zweiten Anlauf. Genau einmal: bleibt
   es auch danach still, steht eine Meldung da statt eines stummen Knopfes.
4. **Eine Aufnahme ohne Ergebnis endet nicht stumm.** Lief das Mikrofon und
   kam trotzdem nichts an, steht das da – samt Vermutung, woran es liegt.

## Kalender

### Wenn die Datei nicht ankommt

Am Handy ist die Dateiauswahl der unzuverlässige Teil der Kette. Eine `.ics`
aus einer anderen App kam beim Planer gar nicht an – Android zeigte nur eine
graue Blase am unteren Rand („Zu wenig Speicher für vorherige Operation"),
und der Planer erfuhr davon nichts. Der Speicher war dabei nicht voll
(nachgemessen: 3,2 MB von 10,7 GB); die Meldung kommt aus Android, nicht aus
dem Planer, und was Android dort genau stört, lässt sich von der Seite aus
nicht sehen.

Deshalb gibt es den Weg ohne Datei: **Text einfügen.** Den Inhalt der
Kalenderdatei kopieren, einfügen, *Lesen* – dahinter steht derselbe Importeur
mit derselben Vorschau und derselben Doppelerkennung.

Dazu zwei Stellen im Planer selbst, an denen ein zweiter Versuch stumm ins
Leere lief:

| | vorher | jetzt |
| --- | --- | --- |
| nach einem Fehlschlag | Datei blieb im Auswahlfeld; dieselbe Datei erneut wählen löste keine Änderung aus – es passierte nichts | Feld wird sofort geleert, jeder Versuch kommt an |
| Dateifilter | nur `text/calendar` – eine .ics, die eine andere App als `application/octet-stream` gespeichert hat, ist am Handy ausgegraut | weit gefasst; ob es ein Kalender ist, prüft der Inhalt |

`pruefungen/kalender-einlesen.mjs` hält alle drei fest; gegen den alten Stand
fallen drei seiner acht Zusicherungen.

### Verschoben und entfallen

`pruefungen/abgleich.mjs` stellt den 21.10. nach: zwei verschobene, ein
entfallener, ein eigener und ein vergangener Termin, dazu Abwählen und der
kurze Text ohne Zusage. Gegen den alten Stand fallen neun Zusicherungen.

## Schreibstau in der Firestore-Ablage

Die Rückkopplung vor #82 endete nicht mit dem Update. Firestore hebt jeden
unbestätigten Schreibvorgang in IndexedDB auf, und „Quota exceeded“ gilt dem SDK
als vorübergehend: Nichts wird verworfen, nichts abgelehnt. Auf dem Rechner lagen
noch am 1.1.2027 1,8 Millionen Stapel – vier Termine vom 26.12., abwechselnd
gelöscht und neu gesetzt. Nach jedem Zurücksetzen gingen davon rund 40.000 hinaus
(20.000 Schreib-, 20.000 Löschvorgänge), dann war der Tag vorbei.

`src/sync/schreibstau.ts` räumt das beim Start auf, bevor Firestore die Ablage
öffnet: Verworfen wird nur, was ein späteres Setzen oder Löschen desselben
Dokuments ohnehin überschreibt. Echte, noch offene Änderungen bleiben.

**Merke:** Bei „Kontingent weg, am Server nichts zu sehen“ zuerst auf jedem Gerät
die Größe der Firestore-Ablage ansehen. Löschen eines fehlenden und erneutes
Setzen eines gleichen Dokuments hinterlassen dort keine Spur.

## Bilanz

### Balken ohne Fläche

Ein Detail, das eine Weile falsch war: Die Balken sind `<span>`. Als
inline-Element verpufft `height: 100 %` – sie waren da, ohne da zu sein. Ein
Browserdurchlauf misst jetzt nach, dass der Balken wirklich Fläche hat.
