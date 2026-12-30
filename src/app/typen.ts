import { SYMBOLE } from '../domain/symbole';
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
  ['day', 'Tag', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'],
  ['week', 'Woche', SYMBOLE.kalender],
  ['todo', 'Liste', 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'],
  ['shopping', 'Einkauf', 'M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01'],
  ['vacation', 'Urlaub', 'M3 20h18M12 20V9M12 9C9 5 5 6 4 9c3-1 5-1 8 0M12 9c3-4 7-3 8 0-3-1-5-1-8 0'],
  ['settings', 'Mehr', 'M5 12h.01M12 12h.01M19 12h.01'],
];

/** Am Handy stehen unten nur vier Reiter; Einkauf und Urlaub liegen unter „Mehr“. */
export const UNTER_MEHR: View[] = ['shopping', 'vacation'];
export const HANDY_TABS = TABS.filter(([key]) => !UNTER_MEHR.includes(key));

/** Karteikarten im Reiter „Woche“. */
export type WeekPane = 'woche' | 'monat' | 'bilanz';
/** Karteikarten im Reiter „Liste“. */
export type TodoPane = 'offen' | 'serien' | 'bucket';
