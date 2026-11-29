import type { Block, Series, Task } from '../domain/types';

/*
 * Was die App-Hülle und ihre Teile gemeinsam kennen: welche Ansicht offen ist,
 * welcher Dialog, und die Reiter der Navigation.
 */

export type View = 'day' | 'week' | 'todo' | 'shopping' | 'vacation' | 'settings';

export type Dialog =
  | { kind: 'task'; task: Task | null }
  /*
   * `date` ist die Ausnahme, nicht die Regel: Normalerweise gilt der Tag, den
   * die App gerade zeigt. In Woche und Monat tippt man aber auf einen anderen
   * Tag als den betrachteten – und ohne diese Angabe landete der Termin am
   * falschen Datum.
   */
  | { kind: 'block'; block: Block | null; startMin: number; date?: string }
  | { kind: 'series'; series: Series | null }
  | { kind: 'help' }
  | null;

export const TABS: Array<[View, string, string]> = [
  ['day', 'Tag', '📅'],
  ['week', 'Woche', '🗓️'],
  ['todo', 'Liste', '📋'],
  ['shopping', 'Einkauf', '🛒'],
  ['vacation', 'Urlaub', '🌴'],
  ['settings', 'Mehr', '⚙️'],
];

/** Karteikarten im Reiter „Woche“. */
export type WeekPane = 'woche' | 'monat' | 'bilanz';
/** Karteikarten im Reiter „Liste“. */
export type TodoPane = 'offen' | 'serien' | 'bucket';
