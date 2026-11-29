import type { AppState, ID } from './types';

/**
 * Kommentare an Aufgaben und festen Terminen – „Ich hol die Kinder, du
 * bringst sie", „Tisch ist auf 19 Uhr reserviert".
 *
 * Vorbild ist der Chat im Termin bei TimeTree und die Kommentare bei
 * Todoist: Die Abstimmung bleibt beim Termin, statt im Messenger zu
 * versinken, wo man sie drei Tage später nicht mehr findet.
 *
 * Gespeichert nach Kennung statt als Liste: So schreibt der Abgleich jeden
 * Kommentar als eigenes Feld, und wenn beide gleichzeitig etwas sagen, geht
 * keiner verloren.
 */
export type Kommentar = {
  id: ID;
  text: string;
  /** Anzeigename; null, wenn ohne Anmeldung geschrieben. */
  von: string | null;
  /** ISO-Zeitpunkt */
  am: string;
};

export type Kommentare = Record<string, Kommentar>;

/** Älteste zuerst – wie in einem Gespräch. */
export function sortiert(k: Kommentare | undefined): Kommentar[] {
  return Object.values(k ?? {}).sort((a, b) => (a.am < b.am ? -1 : a.am > b.am ? 1 : 0));
}

export function anzahl(k: Kommentare | undefined): number {
  return k ? Object.keys(k).length : 0;
}

/** Längere Kommentare kappen – es ist ein Zettel am Termin, kein Brief. */
export const KOMMENTAR_MAX = 500;

export type NeuerKommentar = {
  von: string;
  ziel: { view: 'todo' } | { view: 'day'; date: string };
};

/**
 * Kommentare anderer seit dem Stichtag, für den Hinweis „neu vom anderen".
 * Ein Kommentar an einer Aufgabe, die im Tagesplan steht, führt in den Tag.
 */
export function neueKommentare(
  state: AppState,
  ich: string | null,
  seit: string | null,
): NeuerKommentar[] {
  if (!ich || !seit) return [];
  const eigen = ich.trim().toLocaleLowerCase('de');
  const fremd = (k: Kommentar) =>
    k.am > seit && !!k.von?.trim() && k.von.trim().toLocaleLowerCase('de') !== eigen;

  const ergebnis: NeuerKommentar[] = [];
  for (const t of state.tasks) {
    for (const k of sortiert(t.kommentare).filter(fremd)) {
      const block = state.blocks.find((b) => b.taskId === t.id);
      ergebnis.push({
        von: k.von!.trim(),
        ziel: block ? { view: 'day', date: block.date } : { view: 'todo' },
      });
    }
  }
  for (const b of state.blocks) {
    for (const k of sortiert(b.kommentare).filter(fremd)) {
      ergebnis.push({ von: k.von!.trim(), ziel: { view: 'day', date: b.date } });
    }
  }
  return ergebnis;
}
