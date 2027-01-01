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
 * Scheitert es oder arbeitet ein anderer Tab damit, startet der Planer wie
 * gewohnt, und der nächste Start versucht es wieder.
 */
const projekt = readConfig()?.projectId;
void (projekt
  ? raeumeSchreibstau(projekt, () => {
      wurzel.textContent =
        'Der Abgleich wird aufgeräumt. Das kann bis zu 2 Minuten dauern. Bitte diesen Tab so lange offen lassen.';
    })
  : Promise.resolve(null)
)
  .catch((fehler) => console.error('Schreibstau nicht abgebaut', fehler))
  .finally(starten);
