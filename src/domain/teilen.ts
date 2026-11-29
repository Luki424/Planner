import { formatQuantity } from './meals';
import type { ShoppingItem, TripItem } from './types';

/**
 * Listen als Text – für WhatsApp, eine SMS oder den Zettel am Kühlschrank.
 *
 * Nicht jeder, der mit einkauft, hat den Planer. Wer die Oma bittet,
 * auf dem Rückweg etwas mitzubringen, will ihr die Liste schicken können,
 * ohne sie abzutippen. Deshalb schlichter Text mit Spiegelstrichen, der in
 * jedem Messenger gleich aussieht.
 */

function zeile(menge: string, name: string): string {
  return menge ? `– ${menge} ${name}` : `– ${name}`;
}

/** Nur was noch fehlt – Gekauftes interessiert den Empfänger nicht. */
export function einkaufsText(items: ShoppingItem[]): string {
  const offen = items
    .filter((i) => !i.done)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  if (offen.length === 0) return '';
  const zeilen = offen.map((i) => {
    const notiz = i.note.trim() ? ` (${i.note.trim()})` : '';
    return zeile(formatQuantity(i.quantity, i.unit), i.name.trim()) + notiz;
  });
  return ['Einkaufsliste', ...zeilen].join('\n');
}

/**
 * Die Packliste mit Häkchen: Beim Packen zu zweit ist gerade wichtig, was
 * schon im Koffer ist. Offenes zuerst.
 */
export function packlistenText(titel: string, items: TripItem[]): string {
  const pack = items
    .filter((i) => i.kind === 'packliste')
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  if (pack.length === 0) return '';
  const offen = pack.filter((i) => !i.done).map((i) => `☐ ${i.title.trim()}`);
  const fertig = pack.filter((i) => i.done).map((i) => `☑ ${i.title.trim()}`);
  return [`Packliste ${titel.trim()}`.trim(), ...offen, ...fertig].join('\n');
}

export type TeilenErgebnis = 'geteilt' | 'kopiert' | 'abgebrochen' | 'fehler';

/**
 * Teilen-Menü des Handys, wo es eins gibt; sonst in die Zwischenablage.
 * Abbrechen im Teilen-Menü ist kein Fehler und soll auch keiner sein.
 */
export async function teileText(
  titel: string,
  text: string,
  nav: Pick<Navigator, 'share' | 'clipboard'> | undefined = globalThis.navigator,
): Promise<TeilenErgebnis> {
  if (nav?.share) {
    try {
      await nav.share({ title: titel, text });
      return 'geteilt';
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return 'abgebrochen';
      // Manche Browser kennen share, erlauben es aber nicht – dann kopieren.
    }
  }
  try {
    await nav?.clipboard?.writeText(text);
    return nav?.clipboard ? 'kopiert' : 'fehler';
  } catch {
    return 'fehler';
  }
}
