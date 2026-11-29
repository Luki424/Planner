import type { AppState } from './types';

/**
 * Was der andere seit dem letzten Blick eingetragen hat.
 *
 * Zählt nur, was jemand von Hand angelegt hat und was es noch gibt:
 * Einkäufe, Aufgaben und feste Termine mit `createdBy`. Serien und
 * eingelesene Kalender tragen keinen Namen und bleiben deshalb außen vor –
 * sonst meldete der Planer jeden Morgen „12 neue Aufgaben", nur weil eine
 * Serie weitergelaufen ist.
 *
 * Die eigene Person erkennt der Hinweis am Anzeigenamen. Wer auf zwei
 * Geräten mit demselben Konto arbeitet, bekommt seine eigenen Einträge also
 * nicht gemeldet.
 */
export type NeuVonPerson = {
  name: string;
  einkaeufe: number;
  aufgaben: number;
  termine: number;
  /** Tag des frühesten neuen Termins – dorthin springt ein Tipp darauf. */
  ersterTermin: string | null;
};

export function neuVomAnderen(
  state: AppState,
  ich: string | null,
  seit: string | null,
): NeuVonPerson[] {
  // Ohne Anmeldung gibt es keinen „anderen", ohne Stichtag nichts zu vergleichen.
  if (!ich || !seit) return [];
  const eigen = ich.trim().toLocaleLowerCase('de');
  const nachName = new Map<string, NeuVonPerson>();

  const zaehle = (
    von: string | null | undefined,
    am: string | undefined,
    art: 'einkaeufe' | 'aufgaben' | 'termine',
  ): NeuVonPerson | null => {
    const name = von?.trim();
    if (!name || !am || am <= seit) return null;
    if (name.toLocaleLowerCase('de') === eigen) return null;
    let eintrag = nachName.get(name);
    if (!eintrag) {
      eintrag = { name, einkaeufe: 0, aufgaben: 0, termine: 0, ersterTermin: null };
      nachName.set(name, eintrag);
    }
    eintrag[art] += 1;
    return eintrag;
  };

  for (const item of state.shopping) zaehle(item.createdBy, item.createdAt, 'einkaeufe');
  for (const task of state.tasks) zaehle(task.createdBy, task.createdAt, 'aufgaben');
  for (const block of state.blocks) {
    // Nur feste Termine: ein eingeplanter Aufgabenblock ist keine neue Sache.
    if (block.taskId) continue;
    const eintrag = zaehle(block.createdBy, block.createdAt, 'termine');
    if (eintrag && (!eintrag.ersterTermin || block.date < eintrag.ersterTermin)) {
      eintrag.ersterTermin = block.date;
    }
  }

  return [...nachName.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** „3 Einkäufe", „1 Termin" – oder null, wenn nichts dazukam. */
export function anzahlText(n: number, einzahl: string, mehrzahl: string): string | null {
  if (n <= 0) return null;
  return `${n} ${n === 1 ? einzahl : mehrzahl}`;
}

/**
 * „seit gestern 18:40", „seit heute 9:05", „seit Mo., 23.11."
 *
 * Bewusst grob: Wer den Hinweis liest, will wissen, ob das neu ist, nicht
 * auf die Minute, wann er zuletzt geschaut hat – außer es war heute oder
 * gestern, dann hilft die Uhrzeit beim Einordnen.
 */
export function seitText(seit: string, jetzt: Date): string {
  const d = new Date(seit);
  const tag = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const tage = Math.round((tag(jetzt) - tag(d)) / 86_400_000);
  const uhr = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (tage <= 0) return `seit heute ${uhr}`;
  if (tage === 1) return `seit gestern ${uhr}`;
  // Eigene Kürzel statt Intl: je nach Laufzeit kommt dort „Mo" oder „Mo.".
  const wochentag = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'][d.getDay()];
  return `seit ${wochentag}, ${d.getDate()}.${d.getMonth() + 1}.`;
}
