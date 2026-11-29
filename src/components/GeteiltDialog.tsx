import { useMemo, useState } from 'react';
import { aufgabenTitel, zeilenFuerEinkauf } from '../domain/einstieg';
import { parseUtterance, type ShoppingDraft } from '../domain/voice';
import type { AppState } from '../domain/types';
import { addShoppingItems, addTask } from '../storage/store';
import { Modal } from './Modal';

type Geteilt = { titel: string; text: string; url: string };

/**
 * Was aus einer anderen App hereingeteilt wurde – eine Notiz mit der
 * Einkaufsliste, ein Link auf ein Rezept, eine Nachricht mit einem Termin.
 *
 * Der Planer rät nicht, wohin es gehört, sondern fragt mit einem Tipp: Die
 * falsche Wahl hieße hier fünf Einkäufe, die man wieder löschen muss.
 */
export function GeteiltDialog({
  geteilt,
  state,
  today,
  displayName,
  onClose,
  onFertig,
}: {
  geteilt: Geteilt;
  state: AppState;
  today: string;
  displayName: string | null;
  onClose: () => void;
  onFertig: (wohin: 'einkauf' | 'aufgabe') => void;
}) {
  const zeilen = useMemo(() => zeilenFuerEinkauf(geteilt.text || geteilt.titel), [geteilt]);
  const [titel, setTitel] = useState(() => aufgabenTitel(geteilt));

  const posten: ShoppingDraft[] = useMemo(
    () =>
      zeilen.flatMap((zeile) => {
        const p = parseUtterance(zeile, today, 'shopping');
        return p?.kind === 'shopping'
          ? p.items
          : [{ name: zeile, quantity: null, unit: '', estimatedCents: null }];
      }),
    [zeilen, today],
  );

  const aufDieListe = () => {
    addShoppingItems(posten.map((p) => ({ ...p, createdBy: displayName })));
    onFertig('einkauf');
  };

  const alsAufgabe = () => {
    const kontext =
      state.contexts.find((c) => /privat/i.test(c.name))?.id ?? state.contexts[0]?.id ?? '';
    const notiz = [geteilt.text && geteilt.text !== titel ? geteilt.text : '', geteilt.url]
      .filter(Boolean)
      .join('\n');
    addTask({ title: titel.trim() || 'Geteilt', notes: notiz, contextId: kontext });
    onFertig('aufgabe');
  };

  return (
    <Modal
      title="Geteilt"
      onClose={onClose}
      footer={
        <div className="button-row">
          <button className="btn ghost" onClick={onClose}>
            Verwerfen
          </button>
        </div>
      }
    >
      <div className="geteilt">
        {(geteilt.text || geteilt.titel) && (
          <pre className="geteilt-text">{geteilt.text || geteilt.titel}</pre>
        )}
        {geteilt.url && (
          <p className="muted small geteilt-url">
            <a href={geteilt.url} target="_blank" rel="noreferrer">
              {geteilt.url}
            </a>
          </p>
        )}

        {posten.length > 0 && (
          <section className="geteilt-wahl">
            <button className="btn primary" onClick={aufDieListe}>
              Auf die Einkaufsliste
            </button>
            <span className="muted small">
              {posten.length === 1 ? '1 Position' : `${posten.length} Positionen`}:{' '}
              {posten
                .slice(0, 4)
                .map((p) => p.name)
                .join(', ')}
              {posten.length > 4 && ' …'}
            </span>
          </section>
        )}

        <section className="geteilt-wahl">
          <label className="field">
            <span>Aufgabe</span>
            <input value={titel} onChange={(e) => setTitel(e.target.value)} aria-label="Titel der Aufgabe" />
          </label>
          <button className="btn" onClick={alsAufgabe} disabled={!titel.trim()}>
            Als Aufgabe anlegen
          </button>
          <span className="muted small">Text und Link kommen in die Notiz.</span>
        </section>
      </div>
    </Modal>
  );
}
