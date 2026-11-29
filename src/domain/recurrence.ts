import { daysInMonth, diffDays, parseISODate, startOfWeek, weekdayIndex } from './dates';
import type { RecurrencePattern, Series } from './types';

/** Trifft das Muster auf diesen Tag zu? (Start-/Enddatum werden hier nicht geprüft.) */
export function patternMatches(pattern: RecurrencePattern, date: string, startDate: string): boolean {
  switch (pattern.type) {
    case 'daily': {
      const interval = Math.max(1, pattern.interval);
      const delta = diffDays(date, startDate);
      return delta >= 0 && delta % interval === 0;
    }
    case 'weekly': {
      const interval = Math.max(1, pattern.interval);
      if (!pattern.weekdays.includes(weekdayIndex(date))) return false;
      const weeks = diffDays(startOfWeek(date), startOfWeek(startDate)) / 7;
      return weeks >= 0 && weeks % interval === 0;
    }
    case 'monthly': {
      const d = parseISODate(date);
      const last = daysInMonth(d.getFullYear(), d.getMonth());
      // Der 31. eines Monats fällt in kurzen Monaten auf den letzten Tag.
      const target = Math.min(pattern.day, last);
      return d.getDate() === target;
    }
  }
}

/** Erzeugt die Serie an diesem Tag eine Aufgabe? */
export function seriesOccursOn(series: Series, date: string): boolean {
  if (!series.active) return false;
  if (date < series.startDate) return false;
  if (series.endDate && date > series.endDate) return false;
  if (series.skipped.includes(date)) return false;
  return patternMatches(series.pattern, date, series.startDate);
}

export function describePattern(pattern: RecurrencePattern): string {
  switch (pattern.type) {
    case 'daily':
      return pattern.interval === 1 ? 'täglich' : `alle ${pattern.interval} Tage`;
    case 'weekly': {
      const names = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
      const days = [...pattern.weekdays].sort((a, b) => a - b).map((d) => names[d]);
      const prefix = pattern.interval === 1 ? 'wöchentlich' : `alle ${pattern.interval} Wochen`;
      return days.length ? `${prefix} · ${days.join(', ')}` : prefix;
    }
    case 'monthly':
      return `monatlich am ${pattern.day}.`;
  }
}

/**
 * Die wievielte Fälligkeit ist dieser Tag, von 0 an gezählt?
 *
 * Grundlage für „im Wechsel": Wer dran ist, ergibt sich aus dem Kalender,
 * nicht aus dem, was bisher erzeugt wurde. Ein übersprungener Termin oder
 * eine gelöschte Aufgabe bringen die Reihenfolge deshalb nicht durcheinander,
 * und beide Geräte kommen unabhängig voneinander auf dieselbe Person.
 */
export function faelligkeitNummer(series: Series, date: string): number {
  const p = series.pattern;
  const start = series.startDate;
  if (date < start) return 0;
  switch (p.type) {
    case 'daily':
      return Math.floor(diffDays(date, start) / Math.max(1, p.interval));
    case 'weekly': {
      const interval = Math.max(1, p.interval);
      const tage = [...new Set(p.weekdays)];
      const wochen = diffDays(startOfWeek(date), startOfWeek(start)) / 7;
      const aktiveWochenDavor = Math.ceil(wochen / interval);
      const davorInDerWoche = tage.filter((t) => t < weekdayIndex(date)).length;
      // In der ersten Woche zählen nur Tage ab dem Start.
      const vorDemStart = tage.filter((t) => t < weekdayIndex(start)).length;
      return Math.max(0, aktiveWochenDavor * tage.length + davorInDerWoche - vorDemStart);
    }
    case 'monthly': {
      const a = parseISODate(start);
      const b = parseISODate(date);
      const monate = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
      const imStartmonat = Math.min(p.day, daysInMonth(a.getFullYear(), a.getMonth()));
      // Lag der Start nach dem Tag im Startmonat, fiel dort nichts an.
      return Math.max(0, monate - (a.getDate() > imStartmonat ? 1 : 0));
    }
  }
}

/** Wer an diesem Tag zuständig ist – bei „im Wechsel" eine Person, sonst alle. */
export function zustaendigAm(series: Series, date: string): string[] {
  const ids = series.memberIds ?? [];
  if (!series.wechsel || ids.length < 2) return ids;
  return [ids[faelligkeitNummer(series, date) % ids.length]];
}
