import type { Block } from './types';

/**
 * Doppelt eingelesene Kalendertermine finden.
 *
 * Beim Einlesen erkennt der Planer einen Termin an seiner Kennung wieder.
 * Das trägt nur, solange das Gerät beim Einlesen alles kennt, was schon da
 * ist. Liest es ein, bevor der Haushalt den letzten Stand heruntergeladen
 * hat – gleich nach dem Öffnen, oder auf einem Gerät, das eine Weile nicht
 * online war –, sieht es die Einträge der Vorwoche nicht und legt sie neu
 * an. Sobald der Abgleich nachzieht, stehen sie zweimal da, jedes Mal mit
 * eigener Block-Kennung, aber derselben Termin-Kennung.
 *
 * Als doppelt gilt deshalb ein eingelesener Block, wenn ein anderer
 *  - dieselbe Termin-Kennung trägt, oder
 *  - aus derselben Quelle stammt und am selben Tag zur selben Zeit mit
 *    demselben Titel steht. Das fängt auch Doppel, die über verschiedene
 *    Kennungen hereingekommen sind.
 *
 * Eigene Einträge (ohne Kennung) fasst das nie an.
 *
 * **Welcher bleibt, ist auf jedem Gerät derselbe.** Räumen zwei Geräte
 * gleichzeitig auf und wählt jedes einen anderen zum Behalten, löschen sie
 * zusammen beide. Deshalb entscheidet nichts, was je Gerät anders sein kann
 * (Reihenfolge, Uhrzeit), sondern nur der Block selbst: zuerst der, an dem
 * eine Aufgabe hängt, sonst die kleinere Block-Kennung.
 */
export function doppelteTermine(bloecke: Block[]): Block[] {
  const eingelesen = bloecke.filter((b) => b.icsUid).sort(vorzug);
  const weg = new Set<string>();
  const nachKennung = new Map<string, Block>();
  const nachInhalt = new Map<string, Block>();

  for (const b of eingelesen) {
    const kennung = b.icsUid!;
    const inhalt = inhaltsSchluessel(b);
    if (nachKennung.has(kennung) || nachInhalt.has(inhalt)) {
      weg.add(b.id);
      continue;
    }
    nachKennung.set(kennung, b);
    nachInhalt.set(inhalt, b);
  }
  return bloecke.filter((b) => weg.has(b.id));
}

/** Woran ein eingelesener Termin inhaltlich zu erkennen ist. */
export function inhaltsSchluessel(t: {
  icsUid?: string;
  uid?: string;
  title: string;
  date: string;
  startMin: number | null;
  durationMin: number;
  allDay?: boolean;
}): string {
  const zeit = t.allDay || t.startMin === null ? 'ganztags' : `${t.startMin}+${t.durationMin}`;
  return [quelle(t.icsUid ?? t.uid ?? ''), t.date, zeit, titel(t.title)].join('|');
}

/** „…@outlook.bvd|2026-10-26" oder „…@outlook.bvd#1" → „outlook.bvd". */
export function quelle(uid: string): string {
  const ohneZusatz = uid.split('|')[0].split('#')[0];
  const at = ohneZusatz.lastIndexOf('@');
  return at >= 0 ? ohneZusatz.slice(at + 1).toLowerCase() : '';
}

const titel = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase();

function vorzug(a: Block, b: Block): number {
  if (Boolean(a.taskId) !== Boolean(b.taskId)) return a.taskId ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
