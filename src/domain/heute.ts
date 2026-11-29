import { dueNotices, describeLead, describeOccurrence, KIND_ICONS } from './anniversaries';
import { formatTime } from './dates';
import { mealLabel, SLOTS, SLOT_LABELS } from './meals';
import type { AppState, Block } from './types';

/**
 * „Was steht heute an?" – auf einer Karte, beim ersten Öffnen des Tages.
 *
 * Vorbild ist die tägliche Agenda, die Cozi morgens verschickt und die in
 * Rezensionen immer wieder als Grund für die App genannt wird. Eine Mail
 * kann der Planer ohne Server nicht schicken; dafür steht dasselbe beim
 * ersten Öffnen oben, bevor man in eine Ansicht abtaucht.
 *
 * Reine Funktion: was sie zusammenträgt, lässt sich ohne Oberfläche prüfen.
 */

export type HeuteTermin = { id: string; titel: string; zeit: string | null; vorbei: boolean };

export type HeuteUeberblick = {
  termine: HeuteTermin[];
  /** Der nächste Termin mit Uhrzeit, der noch nicht vorbei ist. */
  naechster: HeuteTermin | null;
  /** Offene Aufgaben, die heute fällig sind (ohne Überfällige). */
  heuteFaellig: number;
  /** Offene Aufgaben, deren Fälligkeit schon vorbei ist. */
  ueberfaellig: number;
  essen: { slot: string; titel: string }[];
  jahrestage: { text: string; icon: string }[];
  /** Wer heute nicht da ist: „Svenja (Urlaub)". */
  abwesend: string[];
  einkaufOffen: number;
};

const ABWESENHEIT: Record<string, string> = {
  urlaub: 'Urlaub',
  gleitzeit: 'Gleitzeit',
  krank: 'krank',
  sonstiges: 'abwesend',
};

function titelVon(state: AppState, b: Block): string {
  if (b.taskId) return state.tasks.find((t) => t.id === b.taskId)?.title ?? b.title;
  return b.title;
}

export function heuteUeberblick(state: AppState, heute: string, jetztMin: number): HeuteUeberblick {
  const erledigt = new Set(state.tasks.filter((t) => t.status === 'done').map((t) => t.id));

  const termine: HeuteTermin[] = state.blocks
    .filter((b) => b.date === heute && !(b.taskId && erledigt.has(b.taskId)))
    // Ganztägiges zuerst, dann nach Uhrzeit – wie auf der Zeitachse.
    .sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || a.startMin - b.startMin)
    .map((b) => ({
      id: b.id,
      titel: titelVon(state, b) || 'Termin',
      zeit: b.allDay ? null : formatTime(b.startMin),
      vorbei: !b.allDay && b.startMin + b.durationMin <= jetztMin,
    }));

  const naechster = termine.find((t) => t.zeit !== null && !t.vorbei) ?? null;

  let heuteFaellig = 0;
  let ueberfaellig = 0;
  for (const t of state.tasks) {
    if (t.status !== 'open' || !t.dueDate) continue;
    if (t.dueDate === heute) heuteFaellig += 1;
    else if (t.dueDate < heute) ueberfaellig += 1;
  }

  const essen = SLOTS.flatMap((slot) =>
    state.meals
      .filter((m) => m.date === heute && m.slot === slot)
      .map((m) => ({ slot: SLOT_LABELS[slot], titel: mealLabel(m, state.recipes) })),
  );

  const jahrestage = dueNotices(state.anniversaries, heute).map((o) => ({
    text:
      o.inDays === 0
        ? describeOccurrence(o)
        : `${describeOccurrence(o)} (${describeLead(o.inDays)})`,
    icon: KIND_ICONS[o.anniversary.kind],
  }));

  const abwesend = state.absences
    .filter((a) => a.startDate <= heute && a.endDate >= heute)
    .map((a) => {
      const name = state.members.find((m) => m.id === a.memberId)?.name;
      return name ? `${name} (${ABWESENHEIT[a.kind] ?? 'abwesend'})` : null;
    })
    .filter((x): x is string => x !== null);

  return {
    termine,
    naechster,
    heuteFaellig,
    ueberfaellig,
    essen,
    jahrestage,
    abwesend,
    einkaufOffen: state.shopping.filter((s) => !s.done).length,
  };
}

/** Gibt es überhaupt etwas zu sagen? Eine leere Karte wäre nur ein Hindernis. */
export function hatInhalt(u: HeuteUeberblick): boolean {
  return (
    u.termine.length > 0 ||
    u.heuteFaellig + u.ueberfaellig > 0 ||
    u.essen.length > 0 ||
    u.jahrestage.length > 0 ||
    u.abwesend.length > 0 ||
    u.einkaufOffen > 0
  );
}
