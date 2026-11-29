import { useEffect, useState } from 'react';
import { geaendertVomAnderen } from '../domain/geaendert';
import { anzahlText, neuVomAnderen, seitText } from '../domain/neuVomAnderen';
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

  const personen = neuVomAnderen(state, ich, seit);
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
