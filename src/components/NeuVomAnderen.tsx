import { useEffect, useState } from 'react';
import { geaendertVomAnderen } from '../domain/geaendert';
import { neueKommentare } from '../domain/kommentare';
import { anzahlText, neuVomAnderen, seitText, type NeuVonPerson } from '../domain/neuVomAnderen';
import type { AppState } from '../domain/types';

/** Wann auf diesem Gerät zuletzt „Gesehen" getippt wurde. */
const GESEHEN_KEY = 'planner:neuGesehen';

function gespeichert(): string | null {
  try {
    return localStorage.getItem(GESEHEN_KEY);
  } catch {
    return null;
  }
}

function merken(wann: string) {
  try {
    localStorage.setItem(GESEHEN_KEY, wann);
  } catch {
    // Ohne Gedächtnis kommt der Hinweis eben beim nächsten Start wieder.
  }
}

export type NeuZiel = { view: 'shopping' | 'todo' } | { view: 'day'; date: string };

/**
 * „Svenja hat seit gestern 18:40 eingetragen: 3 Einkäufe · 1 Termin".
 *
 * Steht oben über jeder Ansicht, bis man ihn wegtippt. Der Stichtag liegt
 * auf dem Gerät und nicht im Haushalt: Was Luki am Handy gesehen hat, hat
 * er am Laptop noch nicht gesehen – und für Svenja gilt ohnehin ein anderer.
 *
 * Beim allerersten Start gibt es keinen Stichtag. Dann beginnt die Zählung
 * jetzt, statt mit allem, was je eingetragen wurde.
 */
export function NeuVomAnderen({
  state,
  ich,
  onOpen,
}: {
  state: AppState;
  ich: string | null;
  onOpen: (ziel: NeuZiel) => void;
}) {
  const [seit, setSeit] = useState<string | null>(gespeichert);

  useEffect(() => {
    if (!ich || seit) return;
    const jetzt = new Date().toISOString();
    merken(jetzt);
    setSeit(jetzt);
  }, [ich, seit]);

  const eintraege = neuVomAnderen(state, ich, seit);
  const kommentare = neueKommentare(state, ich, seit);
  // Wer nur kommentiert hat, soll trotzdem eine Zeile bekommen.
  const personen: Array<NeuVonPerson & { kommentare: typeof kommentare }> = eintraege.map((p) => ({
    ...p,
    kommentare: [],
  }));
  for (const k of kommentare) {
    let p = personen.find((x) => x.name.toLocaleLowerCase('de') === k.von.toLocaleLowerCase('de'));
    if (!p) {
      p = { name: k.von, einkaeufe: 0, aufgaben: 0, termine: 0, ersterTermin: null, kommentare: [] };
      personen.push(p);
    }
    p.kommentare.push(k);
  }
  const geaendert = geaendertVomAnderen(state, ich, seit);
  if (!seit || personen.length + geaendert.length === 0) return null;

  const gesehen = () => {
    const jetzt = new Date().toISOString();
    merken(jetzt);
    setSeit(jetzt);
  };

  return (
    <div className="neu-hinweis" role="status">
      <div className="neu-hinweis-text">
        {personen.map((p) => {
          const teile: Array<{ text: string; ziel: NeuZiel }> = [];
          const einkaeufe = anzahlText(p.einkaeufe, 'Einkauf', 'Einkäufe');
          if (einkaeufe) teile.push({ text: einkaeufe, ziel: { view: 'shopping' } });
          const termine = anzahlText(p.termine, 'Termin', 'Termine');
          if (termine && p.ersterTermin)
            teile.push({ text: termine, ziel: { view: 'day', date: p.ersterTermin } });
          const aufgaben = anzahlText(p.aufgaben, 'Aufgabe', 'Aufgaben');
          if (aufgaben) teile.push({ text: aufgaben, ziel: { view: 'todo' } });
          const kommentiert = anzahlText(p.kommentare.length, 'Kommentar', 'Kommentare');
          if (kommentiert) teile.push({ text: kommentiert, ziel: p.kommentare[0].ziel });
          return (
            <p key={p.name}>
              <strong>{p.name}</strong> hat {seitText(seit, new Date())} eingetragen:{' '}
              {teile.map((t, i) => (
                <span key={t.text}>
                  {i > 0 && ' · '}
                  <button className="link" onClick={() => onOpen(t.ziel)}>
                    {t.text}
                  </button>
                </span>
              ))}
            </p>
          );
        })}
        {geaendert.map((p) => {
          const teile: Array<{ text: string; ziel: NeuZiel }> = [];
          const tag: NeuZiel = p.ersterTag ? { view: 'day', date: p.ersterTag } : { view: 'todo' };
          if (p.gekauft) teile.push({ text: `${p.gekauft} gekauft`, ziel: { view: 'shopping' } });
          if (p.erledigt) teile.push({ text: `${p.erledigt} erledigt`, ziel: { view: 'todo' } });
          if (p.verschoben)
            teile.push({
              text: `${anzahlText(p.verschoben, 'Termin', 'Termine')} verschoben`,
              ziel: tag,
            });
          if (p.geaendert) teile.push({ text: `${p.geaendert} geändert`, ziel: tag });
          return (
            <p key={`g-${p.name}`}>
              <strong>{p.name}</strong> {seitText(seit, new Date())}:{' '}
              {teile.map((t, i) => (
                <span key={t.text}>
                  {i > 0 && ' · '}
                  <button className="link" onClick={() => onOpen(t.ziel)}>
                    {t.text}
                  </button>
                </span>
              ))}
            </p>
          );
        })}
      </div>
      <button className="btn ghost tiny" onClick={gesehen}>
        Gesehen
      </button>
    </div>
  );
}
