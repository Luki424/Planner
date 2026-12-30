import { Icon } from '../app/Icon';
import { SYMBOLE } from '../domain/symbole';
import { useEffect, useMemo, useState } from 'react';
import { formatDateLong } from '../domain/dates';
import { hatInhalt, heuteUeberblick } from '../domain/heute';
import type { AppState } from '../domain/types';

/** An welchem Tag die Karte auf diesem Gerät zuletzt weggetippt wurde. */
const GELESEN_KEY = 'planner:heuteGelesen';

function gelesenAm(): string | null {
  try {
    return localStorage.getItem(GELESEN_KEY);
  } catch {
    return null;
  }
}

function merken(tag: string) {
  try {
    localStorage.setItem(GELESEN_KEY, tag);
  } catch {
    // Ohne Gedächtnis kommt die Karte beim nächsten Öffnen eben wieder.
  }
}

export type HeuteZiel =
  | { view: 'day' }
  | { view: 'todo' }
  | { view: 'shopping'; karte: 'liste' | 'essen' };

function jetztMin(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * „Heute" – einmal am Tag, beim ersten Öffnen, oben über jeder Ansicht.
 *
 * Gelesen wird je Gerät: Wer morgens am Handy draufgeschaut hat, hat es am
 * Laptop nicht gesehen. Nach „Gelesen" kommt sie erst am nächsten Tag
 * wieder. Steht nichts an, erscheint sie gar nicht.
 */
export function HeuteKarte({
  state,
  today,
  onOpen,
  ohneTermine = false,
}: {
  state: AppState;
  today: string;
  onOpen: (ziel: HeuteZiel) => void;
  /** Im Reiter „Tag“ stehen die Termine schon darunter. */
  ohneTermine?: boolean;
}) {
  const [gelesen, setGelesen] = useState<string | null>(gelesenAm);
  // Minütlich neu, damit „als Nächstes" nicht an einem vergangenen Termin hängt.
  const [minute, setMinute] = useState(jetztMin);
  useEffect(() => {
    const t = window.setInterval(() => setMinute(jetztMin()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const u = useMemo(() => heuteUeberblick(state, today, minute), [state, today, minute]);

  if (gelesen === today || !hatInhalt(u)) return null;
  const nurTermine =
    u.abwesend.length + u.jahrestage.length + u.essen.length === 0 &&
    u.heuteFaellig + u.ueberfaellig + u.einkaufOffen === 0;
  if (ohneTermine && nurTermine) return null;

  const weg = () => {
    merken(today);
    setGelesen(today);
  };
  const oeffne = (ziel: HeuteZiel) => {
    weg();
    onOpen(ziel);
  };

  const offeneTermine = u.termine.filter((t) => !t.vorbei);
  const aufgaben = u.heuteFaellig + u.ueberfaellig;

  return (
    <section className="heute-karte" aria-label="Heute">
      <header className="heute-kopf">
        <h2>Heute</h2>
        <span className="muted small">{formatDateLong(today)}</span>
      </header>
      <ul className="heute-zeilen">
        {u.abwesend.length > 0 && (
          <li>
            <span className="heute-icon" aria-hidden>
              <Icon d={SYMBOLE.palme} />
            </span>
            <span>Nicht da: {u.abwesend.join(', ')}</span>
          </li>
        )}
        {u.jahrestage.map((j) => (
          <li key={j.text}>
            <span className="heute-icon" aria-hidden>
              <Icon d={j.icon} />
            </span>
            <span>{j.text}</span>
          </li>
        ))}
        {!ohneTermine && u.termine.length > 0 && (
          <li>
            <span className="heute-icon" aria-hidden>
              <Icon d={SYMBOLE.kalender} />
            </span>
            <button className="link" onClick={() => oeffne({ view: 'day' })}>
              {offeneTermine.length === 0
                ? 'Alle Termine sind vorbei'
                : u.naechster
                  ? `Als Nächstes ${u.naechster.zeit}: ${u.naechster.titel}`
                  : offeneTermine.map((t) => t.titel).join(', ')}
              {offeneTermine.length > 1 && ` · ${offeneTermine.length} Termine`}
            </button>
          </li>
        )}
        {aufgaben > 0 && (
          <li>
            <span className="heute-icon" aria-hidden>
              <Icon d={SYMBOLE.haken} />
            </span>
            <button className="link" onClick={() => oeffne({ view: 'todo' })}>
              {u.heuteFaellig > 0 &&
                `${u.heuteFaellig} ${u.heuteFaellig === 1 ? 'Aufgabe' : 'Aufgaben'} fällig`}
              {u.heuteFaellig > 0 && u.ueberfaellig > 0 && ', '}
              {u.ueberfaellig > 0 && `${u.ueberfaellig} überfällig`}
            </button>
          </li>
        )}
        {u.essen.length > 0 && (
          <li>
            <span className="heute-icon" aria-hidden>
              <Icon d={SYMBOLE.besteck} />
            </span>
            <button className="link" onClick={() => oeffne({ view: 'shopping', karte: 'essen' })}>
              {u.essen.map((e) => `${e.slot}: ${e.titel}`).join(' · ')}
            </button>
          </li>
        )}
        {u.einkaufOffen > 0 && (
          <li>
            <span className="heute-icon" aria-hidden>
              <Icon d={SYMBOLE.korb} />
            </span>
            <button className="link" onClick={() => oeffne({ view: 'shopping', karte: 'liste' })}>
              {u.einkaufOffen} {u.einkaufOffen === 1 ? 'Sache' : 'Sachen'} auf der Einkaufsliste
            </button>
          </li>
        )}
      </ul>
      <button className="btn ghost tiny heute-weg" onClick={weg}>
        Gelesen
      </button>
    </section>
  );
}
