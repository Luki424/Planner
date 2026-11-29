import { useState } from 'react';
import { zeilen, type Teilaufgabe } from '../domain/teilaufgaben';

/**
 * Die Checkliste im Aufgabendialog. Kennt keinen Speicher: Bei einer
 * bestehenden Aufgabe hängt der Dialog sie direkt an den Speicher, bei einer
 * neuen an einen Entwurf, der mit „Speichern" angelegt wird.
 */
export function TeilaufgabenListe({
  liste,
  onAdd,
  onToggle,
  onDelete,
}: {
  liste: Teilaufgabe[];
  onAdd: (texte: string[]) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [entwurf, setEntwurf] = useState('');
  const erledigt = liste.filter((t) => t.done).length;

  const hinzufuegen = () => {
    const texte = zeilen(entwurf);
    if (!texte.length) return;
    onAdd(texte);
    setEntwurf('');
  };

  return (
    <section className="teilaufgaben" aria-label="Teilaufgaben">
      <h4>
        Teilaufgaben
        {liste.length > 0 && (
          <span className="muted small">
            {' '}
            {erledigt}/{liste.length}
          </span>
        )}
      </h4>
      {liste.length > 0 && (
        <ul className="teilaufgaben-liste">
          {liste.map((t) => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <button
                type="button"
                className="check"
                aria-label={t.done ? 'Wieder öffnen' : 'Erledigt'}
                aria-pressed={t.done}
                onClick={() => onToggle(t.id)}
              />
              <span className="teilaufgabe-text">{t.text}</span>
              <button
                type="button"
                className="btn tiny ghost"
                onClick={() => onDelete(t.id)}
                aria-label={`„${t.text}" entfernen`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="teilaufgabe-neu">
        <input
          value={entwurf}
          onChange={(e) => setEntwurf(e.target.value)}
          onPaste={(e) => {
            // Eine eingefügte Liste wird gleich zu mehreren Punkten.
            const text = e.clipboardData.getData('text');
            if (text.includes('\n')) {
              e.preventDefault();
              onAdd(zeilen(text));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              hinzufuegen();
            }
          }}
          placeholder="Punkt hinzufügen"
          aria-label="Neue Teilaufgabe"
        />
        <button type="button" className="btn" onClick={hinzufuegen} disabled={!entwurf.trim()}>
          +
        </button>
      </div>
    </section>
  );
}

