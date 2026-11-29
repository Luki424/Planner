import { useMemo, useState } from 'react';
import { salden, zahlungen, type Ausgleich } from '../domain/ausgleich';
import { formatDateShort, today as todayISO } from '../domain/dates';
import { formatEuro } from '../domain/voice';
import type { AppState } from '../domain/types';
import { addAusgleich, deleteAusgleich } from '../storage/store';

/**
 * „Svenja bekommt 23,40 € von Luki" – und ein Knopf, wenn das erledigt ist.
 *
 * Gerechnet wird über alle einzeln erfassten Ausgaben, nicht nur über den
 * angezeigten Monat: Schulden enden nicht am Monatsersten.
 */
export function AusgleichKarte({ state }: { state: AppState }) {
  const [zeigeVerlauf, setZeigeVerlauf] = useState(false);
  const ausgleiche = useMemo(
    () =>
      Object.values(state.settings.ausgleiche ?? {}).sort((a, b) =>
        a.createdAt < b.createdAt ? 1 : -1,
      ),
    [state.settings.ausgleiche],
  );
  const offen = useMemo(
    () => zahlungen(salden(state.expenses, state.members, ausgleiche)),
    [state.expenses, state.members, ausgleiche],
  );

  if (state.members.length < 2) return null;
  const name = (id: string) => state.members.find((m) => m.id === id)?.name ?? '?';

  return (
    <div className="settings-group ausgleich">
      <h3>Ausgleich</h3>
      {offen.length === 0 ? (
        <p className="ausgleich-quitt">Ihr seid quitt.</p>
      ) : (
        <ul className="ausgleich-liste">
          {offen.map((z) => (
            <li key={`${z.vonId}-${z.anId}`}>
              <span>
                <strong>{name(z.vonId)}</strong> gibt <strong>{name(z.anId)}</strong>{' '}
                <span className="ausgleich-betrag">{formatEuro(z.cents)}</span>
              </span>
              <button
                className="btn tiny primary"
                onClick={() => addAusgleich({ ...z, date: todayISO() })}
              >
                Erledigt
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">
        Jede Ausgabe gilt für alle gleich; wer bezahlt hat, bekommt den Anteil der anderen
        zurück. Ohne „wer hat bezahlt" kam das Geld aus der gemeinsamen Kasse und zählt nicht.
        Feste Kosten bleiben außen vor.
      </p>
      {ausgleiche.length > 0 && (
        <>
          <button className="btn ghost tiny" onClick={() => setZeigeVerlauf(!zeigeVerlauf)}>
            {zeigeVerlauf ? 'Bisherige ausblenden' : `Bisherige Ausgleiche (${ausgleiche.length})`}
          </button>
          {zeigeVerlauf && (
            <ul className="ausgleich-liste verlauf">
              {ausgleiche.slice(0, 20).map((a: Ausgleich) => (
                <li key={a.id}>
                  <span className="muted">
                    {formatDateShort(a.date)} · {name(a.vonId)} → {name(a.anId)}{' '}
                    {formatEuro(a.cents)}
                  </span>
                  <button
                    className="btn tiny ghost danger"
                    onClick={() => deleteAusgleich(a.id)}
                    title="Versehentlich erfasst? Dann zurücknehmen."
                  >
                    Zurücknehmen
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
