import { today } from '../../domain/dates';
import { blockEnd, findFreeSlot } from '../../domain/scheduling';
import type { AppState, Block, Context, ID, Settings, Task } from '../../domain/types';
import { STATE_VERSION, newId, initialState, set } from './kern';

/* ------------------------------------------------------------- Sonstiges */

export function updateSettings(patch: Partial<Settings>) {
  set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

/** Schiebt offene, nicht erledigte Aufgaben eines Tages auf einen anderen Tag. */
export function rolloverOpenTasks(fromDate: string, toDate: string) {
  set((s) => {
    const openOnDay = s.blocks
      .filter((b) => b.date === fromDate && b.taskId)
      .map((b) => b.taskId!)
      .filter((id) => s.tasks.find((t) => t.id === id)?.status === 'open');
    const moving = new Set(openOnDay);
    const targetBlocks = s.blocks.filter((b) => b.date === toDate);
    const rescheduled: Block[] = [];
    const kept = s.blocks.filter((b) => !(b.date === fromDate && b.taskId && moving.has(b.taskId)));

    for (const taskId of moving) {
      const original = s.blocks.find((b) => b.date === fromDate && b.taskId === taskId)!;
      const start = findFreeSlot(
        [...targetBlocks, ...rescheduled],
        original.durationMin,
        s.settings,
        original.startMin,
      );
      rescheduled.push({ ...original, id: newId(), date: toDate, startMin: start });
    }
    return { ...s, blocks: [...kept, ...rescheduled] };
  });
}

export function replaceState(next: AppState) {
  set(() => ({ ...initialState(), ...next, version: STATE_VERSION }));
}

export function resetState() {
  set(() => initialState());
}

/* ------------------------------------------------------------- Selektoren */

export function tasksForDay(s: AppState, date: string): Task[] {
  const ids = new Set(s.blocks.filter((b) => b.date === date && b.taskId).map((b) => b.taskId!));
  return s.tasks.filter((t) => ids.has(t.id));
}

export function blocksForDay(s: AppState, date: string): Block[] {
  return s.blocks.filter((b) => b.date === date).sort((a, b) => a.startMin - b.startMin);
}

/** Aufgaben ohne Zeitblock – der Pool auf der linken Seite. */
export function backlogTasks(s: AppState): Task[] {
  const scheduled = new Set(s.blocks.filter((b) => b.taskId).map((b) => b.taskId!));
  return s.tasks.filter((t) => t.status === 'open' && !scheduled.has(t.id));
}

export function taskById(s: AppState, id: ID | null): Task | undefined {
  return id ? s.tasks.find((t) => t.id === id) : undefined;
}

export function contextById(s: AppState, id: ID): Context {
  return s.contexts.find((c) => c.id === id) ?? s.contexts[0];
}

/** Tage, an denen ein Block über das Tagesfenster hinausragt – für Hinweise. */
export function overflowingBlocks(s: AppState, date: string): Block[] {
  return s.blocks.filter((b) => b.date === date && blockEnd(b) > s.settings.dayEndMin);
}

export const todayISO = today;
