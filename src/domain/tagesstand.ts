import type { Block, Task } from './types';

export type Naechster = {
  titel: string;
  startMin: number;
  endeMin: number;
  /** Minuten bis zum Beginn; 0, wenn der Termin läuft; null an anderen Tagen. */
  inMin: number | null;
};

/**
 * Der nächste offene Termin mit Uhrzeit. Heute zählt, was noch nicht vorbei
 * ist; an anderen Tagen der erste offene. Erledigtes bleibt außen vor.
 */
export function naechsterTermin(
  bloecke: Block[],
  aufgaben: Task[],
  jetztMin: number,
  istHeute: boolean,
): Naechster | null {
  const offen = bloecke
    .filter((b) => !b.allDay)
    .map((b) => ({ b, t: b.taskId ? aufgaben.find((t) => t.id === b.taskId) : undefined }))
    .filter(({ b, t }) => t?.status !== 'done' && (!istHeute || b.startMin + b.durationMin > jetztMin))
    .sort((x, y) => x.b.startMin - y.b.startMin);
  const erster = offen[0];
  if (!erster) return null;
  const { b, t } = erster;
  return {
    titel: t?.title ?? b.title ?? 'Termin',
    startMin: b.startMin,
    endeMin: b.startMin + b.durationMin,
    inMin: istHeute ? Math.max(0, b.startMin - jetztMin) : null,
  };
}
