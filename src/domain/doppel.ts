import type { Block } from './types';

/**
 * Doppelt eingelesene Kalendertermine finden.
 *
 * Beim Einlesen erkennt der Planer einen Termin an seiner Kennung wieder.
 * Das trägt nur, solange das Gerät beim Einlesen alles kennt, was schon da
 * ist. Liest es ein, bevor der Haushalt den letzten Stand heruntergeladen
 * hat – gleich nach dem Öffnen, oder auf einem Gerät, das eine Weile nicht
 * online war –, sieht es die Einträge der Vorwoche nicht und legt sie neu
 * an. Und was früher aus einer anderen Quelle kam (eine Ausgabe aus Outlook,
 * ein Abo), trägt eine andere Kennung und wird gar nicht wiedererkannt.
 *
 * Als doppelt gilt deshalb ein eingelesener Block, wenn ein anderer
 *  - dieselbe Termin-Kennung trägt, oder
 *  - am selben Tag zur selben Zeit mit demselben Titel steht – gleich, aus
 *    welchem Kalender er kam, und auch, wenn er von Hand angelegt wurde.
 *
 * Zwei eigene Einträge (ohne Kennung) untereinander fasst das nie an: Wer
 * zweimal dasselbe einträgt, wird seinen Grund haben.
 *
 * **Welcher bleibt, ist auf jedem Gerät derselbe.** Räumen zwei Geräte
 * gleichzeitig auf und wählt jedes einen anderen zum Behalten, löschen sie
 * zusammen beide. Deshalb entscheidet nichts, was je Gerät anders sein kann
 * (Reihenfolge, Uhrzeit), sondern nur der Block selbst: zuerst der, an dem
 * eine Aufgabe hängt, dann ein eigener vor einem eingelesenen, sonst die
 * kleinere Block-Kennung.
 */
export function doppelteTermine(bloecke: Block[]): Block[] {
  const sortiert = [...bloecke].sort(vorzug);
  const weg = new Set<string>();
  const nachKennung = new Set<string>();
  const nachInhalt = new Set<string>();

  for (const b of sortiert) {
    const inhalt = inhaltsSchluessel(b);
    if (b.icsUid && (nachKennung.has(b.icsUid) || nachInhalt.has(inhalt))) {
      weg.add(b.id);
      continue;
    }
    if (b.icsUid) nachKennung.add(b.icsUid);
    nachInhalt.add(inhalt);
  }
  return bloecke.filter((b) => weg.has(b.id));
}

/** Woran ein Termin inhaltlich zu erkennen ist: Tag, Zeit, Titel. */
export function inhaltsSchluessel(t: {
  title: string;
  date: string;
  startMin: number | null;
  allDay?: boolean;
}): string {
  const zeit = t.allDay || t.startMin === null ? 'ganztags' : String(t.startMin);
  return [t.date, zeit, titel(t.title)].join('|');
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
  if (Boolean(a.icsUid) !== Boolean(b.icsUid)) return a.icsUid ? 1 : -1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
