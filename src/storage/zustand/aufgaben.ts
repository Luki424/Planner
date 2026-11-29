import { today as todayISO } from '../../domain/dates';
import { aenderung, aendertEtwas } from '../../domain/geaendert';
import { seriesOccursOn, zustaendigAm } from '../../domain/recurrence';
import type { Teilaufgaben } from '../../domain/teilaufgaben';
import { findFreeSlot } from '../../domain/scheduling';
import type { Block, Context, ID, Series, Task, TaskList } from '../../domain/types';
import { newId, state, hydrated, set, byName, inDenPapierkorb, sammle, wer } from './kern';

/* ------------------------------------------------------------------ Aufgaben */

export type NewTaskInput = {
  title: string;
  contextId: ID;
  estimateMin?: number;
  allDay?: boolean;
  notes?: string;
  dueDate?: string | null;
  memberIds?: ID[];
  listId?: ID | null;
  teilaufgaben?: Teilaufgaben;
};

export function addTask(input: NewTaskInput): Task {
  const task: Task = {
    id: newId(),
    title: input.title.trim(),
    notes: input.notes ?? '',
    contextId: input.contextId,
    estimateMin: input.estimateMin ?? 30,
    allDay: Boolean(input.allDay),
    status: 'open',
    createdAt: new Date().toISOString(),
    completedAt: null,
    dueDate: input.dueDate ?? null,
    seriesId: null,
    seriesDate: null,
    memberIds: input.memberIds ?? [],
    listId: input.listId ?? null,
    createdBy: wer,
    ...(input.teilaufgaben && Object.keys(input.teilaufgaben).length
      ? { teilaufgaben: input.teilaufgaben }
      : {}),
  };
  set((s) => ({ ...s, tasks: [...s.tasks, task] }));
  return task;
}

export function updateTask(id: ID, patch: Partial<Task>) {
  set((s) => ({
    ...s,
    tasks: s.tasks.map((t) =>
      t.id === id
        ? { ...t, ...patch, ...(aendertEtwas(t, patch) ? aenderung(wer, 'geaendert') : {}) }
        : t,
    ),
  }));
}

export function toggleTask(id: ID) {
  set((s) => ({
    ...s,
    tasks: s.tasks.map((t) =>
      t.id === id
        ? t.status === 'done'
          ? { ...t, status: 'open', completedAt: null, ...aenderung(wer, 'geaendert') }
          : {
              ...t,
              status: 'done',
              completedAt: new Date().toISOString(),
              ...aenderung(wer, 'erledigt'),
            }
        : t,
    ),
  }));
}

/** Löscht eine Aufgabe samt ihrer Zeitblöcke. Serientermine werden übersprungen statt neu erzeugt. */
export function deleteTask(id: ID) {
  set((s) => {
    const task = s.tasks.find((t) => t.id === id);
    const series =
      task?.seriesId && task.seriesDate
        ? s.series.map((ser) =>
            ser.id === task.seriesId && !ser.skipped.includes(task.seriesDate!)
              ? { ...ser, skipped: [...ser.skipped, task.seriesDate!] }
              : ser,
          )
        : s.series;
    return {
      ...s,
      trash: task
        ? inDenPapierkorb(s, `Aufgabe „${task.title}"`, sammle(s, 'tasks', [task]))
        : s.trash,
      series,
      tasks: s.tasks.filter((t) => t.id !== id),
      blocks: s.blocks.filter((b) => b.taskId !== id),
    };
  });
}

/* ------------------------------------------------------------------- Listen */

export function addTaskList(name: string): TaskList {
  const list: TaskList = {
    id: newId(),
    name: name.trim() || 'Neue Liste',
    order: state.taskLists.length,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, taskLists: [...s.taskLists, list] }));
  return list;
}

export function updateTaskList(id: ID, patch: Partial<TaskList>) {
  set((s) => ({
    ...s,
    taskLists: s.taskLists.map((l) => (l.id === id ? { ...l, ...patch } : l)),
  }));
}

/**
 * Löscht eine Liste. Ihre Aufgaben bleiben und rutschen zu "ohne Liste" –
 * eine Liste ist eine Ordnungshilfe, kein Behälter, dessen Verlust die
 * Arbeit mitnimmt.
 */
export function deleteTaskList(id: ID) {
  set((s) => ({
    ...s,
    taskLists: s.taskLists.filter((l) => l.id !== id),
    tasks: s.tasks.map((t) => (t.listId === id ? { ...t, listId: null } : t)),
  }));
}

/** Verschiebt eine Liste um eine Stelle nach oben oder unten. */
export function moveTaskList(id: ID, delta: number) {
  set((s) => {
    const sorted = [...s.taskLists].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((l) => l.id === id);
    const ziel = index + delta;
    if (index < 0 || ziel < 0 || ziel >= sorted.length) return s;
    const [bewegt] = sorted.splice(index, 1);
    sorted.splice(ziel, 0, bewegt);
    const neu = new Map(sorted.map((l, i) => [l.id, i]));
    return {
      ...s,
      taskLists: s.taskLists.map((l) => ({ ...l, order: neu.get(l.id) ?? l.order })),
    };
  });
}

/* -------------------------------------------------------------------- Blöcke */

/** Plant eine Aufgabe in den Tag ein. Ohne Startzeit wird die erste freie Lücke gesucht. */
export function scheduleTask(
  taskId: ID,
  date: string,
  startMin?: number,
  durationMin?: number,
): Block | null {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return null;

  /*
   * Eine ganztägige Aufgabe bekommt keine Uhrzeit gesucht. Wird sie aber
   * bewusst auf eine Stelle der Zeitachse gezogen (startMin gesetzt), ist
   * das die Ansage, sie doch zu terminieren.
   */
  const ganztags = Boolean(task.allDay) && startMin === undefined;

  const duration = ganztags
    ? 0
    : Math.max(state.settings.slotMin, durationMin ?? (task.estimateMin || 30));
  const dayBlocks = state.blocks.filter((b) => b.date === date);
  const start = ganztags ? 0 : (startMin ?? findFreeSlot(dayBlocks, duration, state.settings));
  const block: Block = {
    id: newId(),
    date,
    startMin: start,
    durationMin: duration,
    allDay: ganztags,
    taskId,
    title: '',
    contextId: task.contextId,
    // Bleibt leer: bei Aufgabenblöcken gilt die Zuordnung der Aufgabe.
    memberIds: [],
  };
  set((s) => ({ ...s, blocks: [...s.blocks, block] }));
  return block;
}

export function addFixedBlock(input: {
  date: string;
  startMin: number;
  durationMin: number;
  title: string;
  contextId: ID;
  allDay?: boolean;
  notes?: string;
  memberIds?: ID[];
}): Block {
  const block: Block = {
    id: newId(),
    date: input.date,
    startMin: input.startMin,
    durationMin: input.durationMin,
    allDay: Boolean(input.allDay),
    taskId: null,
    title: input.title.trim() || 'Termin',
    notes: input.notes ?? '',
    contextId: input.contextId,
    memberIds: input.memberIds ?? [],
    createdAt: new Date().toISOString(),
    createdBy: wer,
  };
  set((s) => ({ ...s, blocks: [...s.blocks, block] }));
  return block;
}

export function updateBlock(id: ID, patch: Partial<Block>) {
  set((s) => ({
    ...s,
    blocks: s.blocks.map((b) => {
      if (b.id !== id) return b;
      if (!aendertEtwas(b, patch)) return { ...b, ...patch };
      const zeit = ['date', 'startMin', 'durationMin', 'allDay'] as const;
      const verschoben = zeit.some((k) => k in patch && patch[k] !== b[k]);
      return { ...b, ...patch, ...aenderung(wer, verschoben ? 'verschoben' : 'geaendert') };
    }),
  }));
}

export function deleteBlock(id: ID) {
  set((s) => {
    const block = s.blocks.find((b) => b.id === id);
    return {
      ...s,
      blocks: s.blocks.filter((b) => b.id !== id),
      trash: block
        ? inDenPapierkorb(s, `Termin „${block.title}"`, sammle(s, 'blocks', [block]))
        : s.trash,
    };
  });
}

/**
 * Nimmt mehrere Termine auf einmal heraus – für den Abgleich mit dem
 * Arbeitskalender.
 *
 * In *einen* Papierkorb-Eintrag, nicht in viele: Wer nach dem Einlesen
 * merkt, dass der Abgleich danebenlag, holt mit einem Tipp alles zurück.
 */
export function entferneBloecke(ids: ID[], label: string): number {
  const weg = new Set(ids);
  const treffer = state.blocks.filter((b) => weg.has(b.id));
  if (treffer.length === 0) return 0;
  set((s) => ({
    ...s,
    blocks: s.blocks.filter((b) => !weg.has(b.id)),
    trash: inDenPapierkorb(s, label, sammle(s, 'blocks', treffer)),
  }));
  return treffer.length;
}

/** Nimmt alle Blöcke einer Aufgabe aus dem Plan – die Aufgabe wandert zurück in den Pool. */
export function unscheduleTask(taskId: ID) {
  set((s) => ({ ...s, blocks: s.blocks.filter((b) => b.taskId !== taskId) }));
}

/* ------------------------------------------------------------------ Kontexte */

export function addContext(name: string, color: string): Context {
  const context: Context = { id: newId(), name: name.trim() || 'Neuer Bereich', color };
  set((s) => ({ ...s, contexts: [...s.contexts, context].sort(byName) }));
  return context;
}

export function updateContext(id: ID, patch: Partial<Context>) {
  set((s) => ({
    ...s,
    contexts: s.contexts.map((c) => (c.id === id ? { ...c, ...patch } : c)).sort(byName),
  }));
}

/** Löscht einen Bereich und schiebt alles Zugehörige in den ersten verbleibenden Bereich. */
export function deleteContext(id: ID) {
  set((s) => {
    if (s.contexts.length <= 1) return s;
    const fallback = s.contexts.find((c) => c.id !== id)!.id;
    return {
      ...s,
      contexts: s.contexts.filter((c) => c.id !== id),
      tasks: s.tasks.map((t) => (t.contextId === id ? { ...t, contextId: fallback } : t)),
      blocks: s.blocks.map((b) => (b.contextId === id ? { ...b, contextId: fallback } : b)),
      series: s.series.map((x) => (x.contextId === id ? { ...x, contextId: fallback } : x)),
    };
  });
}

/* --------------------------------------------------------------------- Serien */

export type NewSeriesInput = Omit<Series, 'id' | 'skipped' | 'active'> &
  Partial<Pick<Series, 'active'>>;

export function addSeries(input: NewSeriesInput): Series {
  const series: Series = { ...input, id: newId(), skipped: [], active: input.active ?? true };
  set((s) => ({ ...s, series: [...s.series, series] }));
  return series;
}

export function updateSeries(id: ID, patch: Partial<Series>) {
  set((s) => {
    const series = s.series.map((x) => (x.id === id ? { ...x, ...patch } : x));
    if (!('memberIds' in patch) && !('wechsel' in patch)) return { ...s, series };
    /*
     * Wer zuständig ist, gilt ab heute neu – auch für die schon erzeugten,
     * noch offenen Aufgaben der kommenden Tage. Sonst stünde nach dem
     * Einschalten von „im Wechsel" die ganze sichtbare Woche noch bei beiden.
     */
    const neu = series.find((x) => x.id === id);
    const heute = todayISO();
    return {
      ...s,
      series,
      tasks: neu
        ? s.tasks.map((t) =>
            t.seriesId === id && t.status === 'open' && t.seriesDate && t.seriesDate >= heute
              ? { ...t, memberIds: zustaendigAm(neu, t.seriesDate) }
              : t,
          )
        : s.tasks,
    };
  });
}

/** Löscht eine Serie. Bereits erzeugte, noch offene Aufgaben verschwinden mit. */
export function deleteSeries(id: ID) {
  set((s) => {
    const orphaned = new Set(
      s.tasks.filter((t) => t.seriesId === id && t.status === 'open').map((t) => t.id),
    );
    return {
      ...s,
      series: s.series.filter((x) => x.id !== id),
      tasks: s.tasks.filter((t) => !orphaned.has(t.id)),
      blocks: s.blocks.filter((b) => !b.taskId || !orphaned.has(b.taskId)),
    };
  });
}

/**
 * Erzeugt für die angegebenen Tage die noch fehlenden Serien-Aufgaben.
 * Idempotent: pro Serie und Tag entsteht höchstens eine Aufgabe.
 */
export function materializeSeries(dates: string[]) {
  if (!hydrated) return;
  const existing = new Set(
    state.tasks.filter((t) => t.seriesId).map((t) => `${t.seriesId}|${t.seriesDate}`),
  );
  const newTasks: Task[] = [];
  const newBlocks: Block[] = [];
  const now = new Date().toISOString();

  for (const series of state.series) {
    for (const date of dates) {
      if (existing.has(`${series.id}|${date}`)) continue;
      if (!seriesOccursOn(series, date)) continue;
      const task: Task = {
        id: newId(),
        title: series.title,
        notes: series.notes,
        contextId: series.contextId,
        estimateMin: series.estimateMin,
        allDay: Boolean(series.allDay),
        status: 'open',
        createdAt: now,
        completedAt: null,
        dueDate: date,
        seriesId: series.id,
        seriesDate: date,
        memberIds: zustaendigAm(series, date),
      };
      newTasks.push(task);
      existing.add(`${series.id}|${date}`);

      // Eine ganztägige Serie wird immer gelegt – eine Uhrzeit hätte sie nicht,
      // auf die man warten müsste.
      if (series.autoScheduleMin !== null || series.allDay) {
        newBlocks.push({
          id: newId(),
          date,
          startMin: series.allDay ? 0 : series.autoScheduleMin!,
          durationMin: series.allDay ? 0 : series.estimateMin,
          allDay: Boolean(series.allDay),
          taskId: task.id,
          title: '',
          contextId: series.contextId,
          memberIds: [],
        });
      }
    }
  }

  if (!newTasks.length) return;
  set((s) => ({ ...s, tasks: [...s.tasks, ...newTasks], blocks: [...s.blocks, ...newBlocks] }));
}

/* ---------------------------------------------------------- Teilaufgaben */

function teilaufgabenAendern(taskId: ID, f: (t: Teilaufgaben) => Teilaufgaben) {
  set((s) => ({
    ...s,
    tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, teilaufgaben: f(t.teilaufgaben ?? {}) } : t)),
  }));
}

/** Eine neue Teilaufgabe; Zeitstempel um i ms versetzt, damit mehrere auf einmal ihre Reihenfolge behalten. */
export function neueTeilaufgabe(text: string, i = 0) {
  const id = newId();
  return { id, text: text.trim(), done: false, createdAt: new Date(Date.now() + i).toISOString() };
}

export function addTeilaufgaben(taskId: ID, texte: string[]) {
  const neu = texte.filter((t) => t.trim()).map((t, i) => neueTeilaufgabe(t, i));
  if (!neu.length) return;
  teilaufgabenAendern(taskId, (alle) => ({
    ...alle,
    ...Object.fromEntries(neu.map((n) => [n.id, n])),
  }));
}

export function toggleTeilaufgabe(taskId: ID, id: ID) {
  teilaufgabenAendern(taskId, (alle) =>
    alle[id] ? { ...alle, [id]: { ...alle[id], done: !alle[id].done } } : alle,
  );
}

export function deleteTeilaufgabe(taskId: ID, id: ID) {
  teilaufgabenAendern(taskId, (alle) => {
    const { [id]: _weg, ...rest } = alle;
    return rest;
  });
}
