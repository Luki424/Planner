import type { AppState } from './types';

/**
 * Was jemand zuletzt an einem Eintrag getan hat – für den Hinweis, was der
 * andere seit dem letzten Blick geändert hat.
 *
 * „Neu" allein reichte nicht: In Rezensionen zu Cozi wird immer wieder
 * gewünscht, auch zu sehen, *wer* *was* geändert hat. Verschiebt Svenja den
 * Arzttermin auf 11 Uhr, soll Luki das erfahren, ohne den Tag abzusuchen.
 *
 * Gemerkt wird nur die letzte Änderung je Eintrag, kein Verlauf: Für „da hat
 * sich was getan" genügt das, und ein Verlauf wüchse ohne Ende.
 */
export type Aenderungsart = 'erledigt' | 'verschoben' | 'geaendert' | 'gekauft';

export type Aenderung = {
  von: string | null;
  /** ISO-Zeitpunkt */
  am: string;
  was: Aenderungsart;
};

export type GeaendertVonPerson = {
  name: string;
  erledigt: number;
  gekauft: number;
  verschoben: number;
  geaendert: number;
  /** Wohin ein Tipp führt: der früheste betroffene Tag, sonst die Liste. */
  ersterTag: string | null;
};

type MitAenderung = {
  geaendert?: Aenderung;
  createdBy?: string | null;
  createdAt?: string;
};

export function geaendertVomAnderen(
  state: AppState,
  ich: string | null,
  seit: string | null,
): GeaendertVonPerson[] {
  if (!ich || !seit) return [];
  const eigen = ich.trim().toLocaleLowerCase('de');
  const nachName = new Map<string, GeaendertVonPerson>();

  const zaehle = (e: MitAenderung, tag: string | null) => {
    const a = e.geaendert;
    const name = a?.von?.trim();
    if (!a || !name || a.am <= seit) return;
    if (name.toLocaleLowerCase('de') === eigen) return;
    /*
     * Hat dieselbe Person den Eintrag seit dem Stichtag auch angelegt, steht
     * er schon unter „neu" – zweimal gezählt sähe es nach mehr aus, als es ist.
     */
    if (
      e.createdAt &&
      e.createdAt > seit &&
      e.createdBy?.trim().toLocaleLowerCase('de') === name.toLocaleLowerCase('de')
    )
      return;
    let p = nachName.get(name);
    if (!p) {
      p = { name, erledigt: 0, gekauft: 0, verschoben: 0, geaendert: 0, ersterTag: null };
      nachName.set(name, p);
    }
    p[a.was] += 1;
    if (tag && (!p.ersterTag || tag < p.ersterTag)) p.ersterTag = tag;
  };

  for (const item of state.shopping) zaehle(item, null);
  for (const task of state.tasks) {
    const block = state.blocks.find((b) => b.taskId === task.id);
    zaehle(task, block?.date ?? null);
  }
  // Aufgabenblöcke zählen über ihre Aufgabe; hier nur feste Termine.
  for (const block of state.blocks) if (!block.taskId) zaehle(block, block.date);

  return [...nachName.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/**
 * Was ein Eintrag beim Speichern mitbekommt. Ohne Anmeldung gibt es keinen
 * anderen, dem man etwas melden könnte – dann bleibt das Feld weg.
 */
export function aenderung(von: string | null, was: Aenderungsart): { geaendert?: Aenderung } {
  return von ? { geaendert: { von, am: new Date().toISOString(), was } } : {};
}

/** Ändert ein Patch überhaupt etwas? Ein Speichern ohne Änderung soll nichts melden. */
export function aendertEtwas<T extends object>(alt: T, patch: Partial<T>): boolean {
  return Object.entries(patch).some(
    ([k, v]) => JSON.stringify((alt as Record<string, unknown>)[k] ?? null) !== JSON.stringify(v ?? null),
  );
}
