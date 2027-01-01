import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { Fehlergrenze, Fehlerstreifen } from './components/Fehlerfang';
import { Speicherwarnung } from './components/Speicherwarnung';
import { bitteUmDauerhaft } from './storage/dauerhaft';
import { readConfig } from './sync/config';
import { raeumeSchreibstau } from './sync/schreibstau';
import './styles.css';

/*
 * Gleich beim Start um dauerhaften Speicher bitten.
 *
 * Ohne diese Bitte ist die Ablage „best effort": Der Browser darf sie räumen,
 * sobald der Platz auf dem Gerät knapp wird – ohne Rückfrage. Genau so sind
 * hier zweimal Anmeldung, Firebase-Verbindung und alle gerätelokalen
 * Einstellungen verschwunden, ohne dass die App etwas gelöscht hätte.
 *
 * Chrome gewährt es einer installierten App meist stillschweigend, Firefox
 * fragt nach, Safari kennt die Frage nicht. Eine Ablehnung ist kein Fehler und
 * bleibt hier folgenlos – in den Einstellungen steht, woran man ist, und dort
 * lässt es sich erneut versuchen.
 */
void bitteUmDauerhaft();

const wurzel = document.getElementById('root')!;

const starten = () => createRoot(wurzel).render(
  <StrictMode>
    {/*
      Der Streifen steht außerhalb der Grenze: Fällt die Anwendung beim
      Zeichnen aus, soll er trotzdem noch da sein können – und ein Fehler beim
      Bedienen darf umgekehrt nicht die ganze Ansicht abräumen.
    */}
    <Fehlerstreifen />
    <Speicherwarnung />
    <Fehlergrenze>
      <App />
    </Fehlergrenze>
  </StrictMode>,
);

/*
 * Vor dem ersten Zugriff von Firestore: einen Schreibstau abbauen (siehe
 * `sync/schreibstau.ts`). Ohne Stau kostet das nur einen Blick in die Ablage.
 *
 * Ist ein Stau nachgewiesen und lässt er sich gerade nicht abbauen (anderer
 * Tab, Frist abgelaufen), bleibt der Planer stehen und versucht es erneut.
 * Ließe man Firestore jetzt starten, nähme es die alten Stapel und schickte
 * sie hinaus – das Tageskontingent wäre wieder in Minuten weg.
 */
const projekt = readConfig()?.projectId;
let stauBekannt = false;
let fehlversuche = 0;
const warten = (ms: number) => new Promise<void>((fertig) => setTimeout(fertig, ms));

async function aufraeumenUndStarten() {
  while (projekt) {
    try {
      await raeumeSchreibstau(projekt, () => {
        stauBekannt = true;
        wurzel.textContent =
          'Der Abgleich wird aufgeräumt. Das kann einige Minuten dauern. Bitte diesen Tab so lange offen lassen.';
      });
      break;
    } catch (fehler) {
      console.error('Schreibstau nicht abgebaut', fehler);
      fehlversuche += 1;
      if (fehlversuche >= 12) {
        /*
         * Rund eine Minute ohne Erfolg (gleich ob ein Stau nachgewiesen ist
         * oder das Lesen schon scheitert): Die Seite bleibt gesperrt – sonst
         * schickte Firestore den alten Stau beim Start doch noch hinaus.
         */
        wurzel.textContent =
          'Der Abgleich konnte nicht aufgeräumt werden. Der Planer bleibt deshalb gesperrt. Bitte die Seite neu laden und andere Planer-Tabs schließen.';
        return;
      }
      wurzel.textContent = stauBekannt
        ? 'Der Abgleich wird noch aufgeräumt. Bitte andere Planer-Tabs schließen und diesen Tab offen lassen – es geht gleich weiter.'
        : 'Der Speicher des Planers antwortet gerade nicht. Bitte diesen Tab offen lassen – es geht gleich weiter.';
      await warten(5_000);
    }
  }
  starten();
}

void aufraeumenUndStarten();
