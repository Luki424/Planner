import type { ID } from './types';

/**
 * Teilaufgaben – eine kleine Checkliste in einer Aufgabe: „Umzug
 * vorbereiten" mit Kartons, Nachsendeauftrag, Zählerstände.
 *
 * Bei Todoist und Any.do eine Grundfunktion; im Planer musste man dafür
 * bisher eigene Aufgaben oder eine eigene Liste anlegen. Bewusst nur eine
 * Ebene tief und ohne eigene Dauer: Was eingeplant werden will, ist eine
 * Aufgabe; eine Teilaufgabe ist ein Häkchen auf dem Weg dorthin.
 *
 * Nach Kennung gespeichert wie die Kommentare, damit gleichzeitiges Abhaken
 * zweier Punkte auf zwei Geräten nicht das eine Häkchen verliert.
 */
export type Teilaufgabe = {
  id: ID;
  text: string;
  done: boolean;
  /** Für die Reihenfolge – in der sie angelegt wurden. */
  createdAt: string;
};

export type Teilaufgaben = Record<string, Teilaufgabe>;

export function geordnet(t: Teilaufgaben | undefined): Teilaufgabe[] {
  return Object.values(t ?? {}).sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1,
  );
}

/** „2/5" – oder null, wenn es keine gibt. */
export function fortschritt(t: Teilaufgaben | undefined): { erledigt: number; gesamt: number } | null {
  const alle = Object.values(t ?? {});
  if (alle.length === 0) return null;
  return { erledigt: alle.filter((x) => x.done).length, gesamt: alle.length };
}

/**
 * Mehrere Zeilen auf einmal: Wer eine Liste aus einer Notiz einfügt, bekommt
 * je Zeile einen Punkt statt eines langen.
 */
export function zeilen(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((z) => z.replace(/^\s*(?:[-*•·]|☐|\[[ xX]?\])\s*/, '').trim())
    .filter(Boolean)
    .map((z) => z.slice(0, 200));
}
