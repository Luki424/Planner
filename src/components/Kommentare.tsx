import { useState } from 'react';
import { KOMMENTAR_MAX, sortiert } from '../domain/kommentare';
import {
  addKommentar,
  deleteKommentar,
  useStore,
  type KommentarZiel,
} from '../storage/store';
import { wer } from '../storage/zustand/kern';

function wannText(am: string): string {
  const d = new Date(am);
  const heute = new Date();
  const uhr = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (d.toDateString() === heute.toDateString()) return uhr;
  return `${d.getDate()}.${d.getMonth() + 1}. ${uhr}`;
}

/**
 * Das Gespräch an einer Aufgabe oder einem Termin.
 *
 * Liest den Eintrag selbst aus dem Speicher statt aus dem Dialog: Der Dialog
 * hält einen Stand von beim Öffnen, Kommentare sollen aber sofort erscheinen
 * – auch die, die der andere gerade schreibt.
 *
 * Löschen darf jeder nur seine eigenen; was der andere gesagt hat, bleibt.
 */
export function Kommentare({ ziel }: { ziel: KommentarZiel }) {
  // Wer angemeldet ist, weiß der Speicher; ohne Anmeldung ist alles „eigen".
  const ich = wer;
  const kommentare = useStore((s) =>
    ziel.sammlung === 'tasks'
      ? s.tasks.find((t) => t.id === ziel.id)?.kommentare
      : s.blocks.find((b) => b.id === ziel.id)?.kommentare,
  );
  const [entwurf, setEntwurf] = useState('');
  const liste = sortiert(kommentare);

  const senden = () => {
    if (addKommentar(ziel, entwurf)) setEntwurf('');
  };

  return (
    <section className="kommentare" aria-label="Kommentare">
      <h4>Kommentare{liste.length > 0 && ` (${liste.length})`}</h4>
      {liste.length > 0 && (
        <ul className="kommentar-liste">
          {liste.map((k) => {
            const eigen = !k.von || (ich !== null && k.von === ich);
            return (
              <li key={k.id} className={eigen ? 'eigen' : ''}>
                <div className="kommentar-kopf">
                  <strong>{k.von ?? 'Ohne Namen'}</strong>
                  <span className="muted small">{wannText(k.am)}</span>
                  {eigen && (
                    <button
                      type="button"
                      className="btn tiny ghost"
                      onClick={() => deleteKommentar(ziel, k.id)}
                      aria-label="Kommentar löschen"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <p>{k.text}</p>
              </li>
            );
          })}
        </ul>
      )}
      {/*
        Kein <form>: Der Kommentar steht in einem Dialog, dessen Formular beim
        Absenden speichert und schließt. Enter schickt hier nur den Kommentar.
      */}
      <div className="kommentar-neu">
        <input
          value={entwurf}
          onChange={(e) => setEntwurf(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              senden();
            }
          }}
          maxLength={KOMMENTAR_MAX}
          placeholder={liste.length ? 'Antworten …' : 'z. B. „Ich hol die Kinder"'}
          aria-label="Neuer Kommentar"
        />
        <button type="button" className="btn" onClick={senden} disabled={!entwurf.trim()}>
          Senden
        </button>
      </div>
    </section>
  );
}
