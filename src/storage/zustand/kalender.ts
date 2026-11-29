import { addDays } from '../../domain/dates';
import { classifyEvent } from '../../domain/classify';
import { inhaltsSchluessel } from '../../domain/doppel';
import type { Block, ID, Task } from '../../domain/types';
import { newId, state, set } from './kern';

/* ------------------------------------------------------------ Kalenderimport */

export type CalendarImport = {
  /** Termine mit Uhrzeit werden Blöcke. */
  events: Array<{
    uid: string;
    title: string;
    date: string;
    startMin: number | null;
    durationMin: number;
    location: string;
    description: string;
    allDay: boolean;
  }>;
  contextId: ID;
  /**
   * Wohin die als privat erkannten Termine gehen. Fehlt der Bereich, landet
   * alles in `contextId` – so wie vor der automatischen Zuordnung.
   */
  privateContextId?: ID | null;
  memberIds: ID[];
};

export type ImportOutcome = { added: number; skipped: number };

/**
 * Übernimmt eingelesene Kalendertermine.
 *
 * Termine mit Uhrzeit werden Blöcke im Tagesplan. Ganztägige Einträge werden
 * Aufgaben mit Fälligkeit statt Blöcke über den ganzen Tag: ein Geburtstag
 * oder eine Messe soll den Tagesplan nicht als ausgebucht erscheinen lassen.
 *
 * Doppel werden über die Kennung aus der Datei erkannt. Wer denselben Kalender
 * ein zweites Mal einliest, bekommt nur das Neue dazu.
 */
export function importCalendar({
  events,
  contextId,
  privateContextId,
  memberIds,
}: CalendarImport): ImportOutcome {
  /*
   * „Unklar" geht bewusst in die gewählte Vorgabe und nicht in einen dritten
   * Topf: ein eingelesener Kalender ist fast immer einer von beidem, und was
   * die Einschätzung nicht sicher weiß, gehört zur Masse.
   */
  const bereichFuer = (event: { title: string; location: string }): ID =>
    privateContextId && classifyEvent(event.title, event.location) === 'privat'
      ? privateContextId
      : contextId;

  const bekannt = new Set<string>();
  for (const b of state.blocks) if (b.icsUid) bekannt.add(b.icsUid);
  for (const t of state.tasks) if (t.icsUid) bekannt.add(t.icsUid);
  /*
   * Zweites Erkennungsmerkmal neben der Kennung: derselbe Titel am selben
   * Tag zur selben Zeit. Kam ein Termin früher unter einer anderen Kennung
   * herein oder wurde er von Hand eingetragen, stünde er sonst zweimal da.
   * Nur gegen das, was schon im Plan steht – zwei gleiche Termine in einer
   * Datei sind zwei Termine.
   */
  const schonDa = new Set(state.blocks.map(inhaltsSchluessel));

  const neueBloecke: Block[] = [];
  // Ganztägige Termine wurden früher zu Aufgaben; seit es ganztägige Einträge
  // gibt, entstehen beim Einlesen nur noch Blöcke.
  const neueAufgaben: Task[] = [];
  let skipped = 0;

  for (const event of events) {
    if (bekannt.has(event.uid) || schonDa.has(inhaltsSchluessel(event))) {
      skipped += 1;
      continue;
    }
    bekannt.add(event.uid);

    const notiz = [event.location, event.description].filter(Boolean).join('\n');

    /*
     * Ganztägige Termine wurden früher zu Aufgaben mit Fälligkeit – ein
     * Notbehelf, solange es nichts Ganztägiges gab. Jetzt landen sie dort,
     * wo sie hingehören: als ganztägiger Eintrag am jeweiligen Tag. Ein
     * mehrtägiger Termin bekommt für jeden Tag einen eigenen.
     */
    if (event.allDay || event.startMin === null) {
      const tage = Math.max(1, Math.ceil(event.durationMin / (24 * 60)));
      for (let i = 0; i < tage; i += 1) {
        neueBloecke.push({
          id: newId(),
          date: addDays(event.date, i),
          startMin: 0,
          durationMin: 0,
          allDay: true,
          taskId: null,
          title: event.title,
          notes: notiz,
          contextId: bereichFuer(event),
          memberIds,
          /*
           * Der erste Tag trägt die Kennung des Termins – daran erkennt ein
           * zweiter Import, dass er schon da ist. Die Folgetage bekommen eine
           * abgeleitete: ohne sie blieben sie beim „Eingelesene entfernen"
           * stehen, weil das nach einer gesetzten Kennung filtert.
           */
          icsUid: i === 0 ? event.uid : `${event.uid}#${i}`,
        });
      }
      continue;
    }

    neueBloecke.push({
      id: newId(),
      date: event.date,
      startMin: event.startMin,
      // Ein Termin, der über Mitternacht reicht, wird am Starttag gekappt –
      // die Zeitachse kennt nur einen Tag.
      durationMin: Math.min(event.durationMin, 24 * 60 - event.startMin),
      taskId: null,
      title: event.title,
      notes: notiz,
      contextId: bereichFuer(event),
      memberIds,
      icsUid: event.uid,
    });
  }

  if (neueBloecke.length || neueAufgaben.length) {
    set((s) => ({
      ...s,
      blocks: [...s.blocks, ...neueBloecke],
      tasks: [...s.tasks, ...neueAufgaben],
    }));
  }
  return { added: neueBloecke.length + neueAufgaben.length, skipped };
}

/** Entfernt alles, was aus einer Kalenderdatei stammt. */
export function removeImportedCalendar(): number {
  const bloecke = state.blocks.filter((b) => b.icsUid).length;
  const aufgaben = state.tasks.filter((t) => t.icsUid).length;
  if (bloecke + aufgaben === 0) return 0;
  set((s) => ({
    ...s,
    blocks: s.blocks.filter((b) => !b.icsUid),
    tasks: s.tasks.filter((t) => !t.icsUid),
  }));
  return bloecke + aufgaben;
}
