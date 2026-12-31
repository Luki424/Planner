import * as React from 'react';
import type { SyncApi } from '../sync/useSync';
import {
  ausgangBestaetigung,
  beobachteNetz,
  bestaetigungNach,
  browserIstOnline,
  syncAnzeige,
  type Bestaetigung,
} from './abgleichAnzeige';

// Die Tests laufen über tsx ohne die JSX-Automatik des Builds. Dort muss
// React im Modul stehen, sonst bricht das Zeichnen der Anzeige ab.
void React.createElement;

/**
 * Ein Synchronisationsfehler, der zu sehen ist.
 *
 * Der Punkt in der Kopfleiste schrumpft am Handy auf sich selbst zusammen, und
 * die Erklärung steckte nur im `title` – auf einem Touchgerät gibt es kein
 * Schweben, also gibt es dort auch keine Erklärung. Ein stiller Sync-Fehler ist
 * aber der teuerste Zustand, den diese App kennt: Was man anlegt, bleibt
 * womöglich nur auf dem Gerät, und beim nächsten Stand vom Server ist es weg.
 *
 * Deshalb ein Streifen mit Klartext, statt eines roten Punktes. Konto und
 * Haushaltscode stehen hier nicht drin, auch wenn eine Fehlermeldung sie nennt.
 */
export function SyncError({ sync }: { sync: SyncApi }) {
  if (sync.status !== 'error') return null;
  const anzeige = syncAnzeige({
    status: sync.status,
    ausstehend: sync.ausstehend,
    message: sync.message,
    privat: [sync.email, sync.householdId],
  });
  return (
    <div className="sync-error" role="status">
      <strong>Die Synchronisation klemmt.</strong> {anzeige.erklaerung} Was du jetzt anlegst,
      liegt vorerst nur auf diesem Gerät.
    </div>
  );
}

/**
 * Liest nur, ob der Browser sich offline nennt, und ob der Abgleich danach
 * einen neuen Zwischenstand gemeldet hat. Keine Serveranfrage.
 */
function useAbgleichFreigabe(sync: { status: SyncApi['status']; ausstehend: boolean }): {
  online: boolean;
  freigabe: boolean;
} {
  const [online, setOnline] = React.useState(browserIstOnline);
  const [frei, setFrei] = React.useState<Bestaetigung>(() =>
    bestaetigungNach(ausgangBestaetigung(browserIstOnline()), {
      art: 'abgleich',
      status: sync.status,
      ausstehend: sync.ausstehend,
      online: browserIstOnline(),
    }),
  );

  React.useEffect(() => {
    return beobachteNetz(window, (jetzt) => {
      setOnline(jetzt);
      setFrei((alt) => bestaetigungNach(alt, { art: 'netz', online: jetzt }));
    });
  }, []);

  React.useEffect(() => {
    setFrei((alt) =>
      bestaetigungNach(alt, {
        art: 'abgleich',
        status: sync.status,
        ausstehend: sync.ausstehend,
        online,
      }),
    );
  }, [sync.status, sync.ausstehend, online]);

  return { online, freigabe: frei.gruenErlaubt };
}

/** Sieht man auch bei 320 px: Wort und Ton, nicht nur ein farbiger Punkt. */
export function SyncBar({ sync, compact }: { sync: SyncApi; compact: boolean }) {
  const netz = useAbgleichFreigabe(sync);
  const anzeige = syncAnzeige({
    status: sync.status,
    ausstehend: sync.ausstehend,
    message: sync.message,
    online: netz.online,
    freigabe: netz.freigabe,
    privat: [sync.email, sync.householdId],
  });

  return (
    <span
      className={`sync-pill ${anzeige.ton}`}
      role="status"
      // Vorgelesen wird der Zustand. Kein title: der landet sonst als Beschreibung im Zugänglichkeitsbaum, samt Konto.
      aria-label={`${anzeige.text}. ${anzeige.erklaerung}`}
    >
      <span className="sync-dot" aria-hidden="true" />
      <span className="sync-text">{anzeige.text}</span>
      {!compact && sync.status === 'live' && sync.members > 1 && (
        <span className="muted small"> · {sync.members} Personen</span>
      )}
    </span>
  );
}
