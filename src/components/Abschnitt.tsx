import type { ReactNode } from 'react';

/**
 * Ein aufklappbarer Abschnitt unter *Mehr*.
 *
 * Die Seite war eine lange Folge gleich aussehender Kästen – zwölf
 * Überschriften, dazwischen Formulare, und wer den Papierkorb suchte,
 * scrollte an Personen, Orten und Jahrestagen vorbei. Jetzt steht jeder
 * Bereich zugeklappt in einer Zeile: Titel, und rechts daneben das
 * Wichtigste in Kürze („2 Personen", „verbunden", „3 doppelt"). Ein Tipp
 * klappt ihn auf.
 *
 * Gebaut auf `<details>`: Tastatur, Vorlesen und „Suchen auf der Seite"
 * funktionieren damit ohne eigenes Zutun.
 *
 * Die Überschrift des eingebetteten Bereichs (`.settings-group > h3`)
 * blendet das Stylesheet aus – der Titel steht ja schon in der Zeile.
 */
export function Abschnitt({
  id,
  titel,
  kurz,
  warn = false,
  offen,
  umschalten,
  children,
}: {
  id: string;
  titel: string;
  /** Kurzinfo rechts in der Zeile, auch zugeklappt sichtbar. */
  kurz?: ReactNode;
  /** Kurzinfo als Hinweis hervorheben (etwas braucht Aufmerksamkeit). */
  warn?: boolean;
  offen: boolean;
  umschalten: (id: string, offen: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details
      className="abschnitt"
      id={`mehr-${id}`}
      open={offen}
      onToggle={(e) => {
        const jetzt = (e.currentTarget as HTMLDetailsElement).open;
        if (jetzt !== offen) umschalten(id, jetzt);
      }}
    >
      <summary className="abschnitt-kopf">
        <span className="abschnitt-titel">{titel}</span>
        {kurz !== undefined && kurz !== null && kurz !== '' && (
          <span className={`abschnitt-kurz${warn ? ' warn' : ''}`}>{kurz}</span>
        )}
        <span className="abschnitt-pfeil" aria-hidden="true">
          ›
        </span>
      </summary>
      <div className="abschnitt-inhalt">{children}</div>
    </details>
  );
}
