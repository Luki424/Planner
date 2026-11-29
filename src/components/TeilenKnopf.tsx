import { useEffect, useState } from 'react';
import { teileText, type TeilenErgebnis } from '../domain/teilen';

const MELDUNG: Partial<Record<TeilenErgebnis, string>> = {
  kopiert: 'Kopiert – jetzt im Messenger einfügen.',
  fehler: 'Teilen ging nicht. Der Browser hat es nicht erlaubt.',
};

/** Ein kleiner „Teilen"-Knopf für Listen, mit kurzer Rückmeldung. */
export function TeilenKnopf({ titel, text }: { titel: string; text: string }) {
  const [meldung, setMeldung] = useState<string | null>(null);

  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), 3000);
    return () => clearTimeout(t);
  }, [meldung]);

  if (!text) return null;
  return (
    <span className="teilen-knopf">
      <button
        className="btn ghost tiny"
        onClick={async () => setMeldung(MELDUNG[await teileText(titel, text)] ?? null)}
      >
        Als Text teilen
      </button>
      {meldung && (
        <span className="muted small" role="status">
          {meldung}
        </span>
      )}
    </span>
  );
}
