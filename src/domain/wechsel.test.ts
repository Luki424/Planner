import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addDays } from './dates';
import { faelligkeitNummer, seriesOccursOn, zustaendigAm } from './recurrence';
import type { RecurrencePattern, Series } from './types';

const serie = (pattern: RecurrencePattern, startDate: string, extra: Partial<Series> = {}): Series => ({
  id: 's',
  title: 'Müll',
  notes: '',
  contextId: 'c',
  estimateMin: 15,
  pattern,
  startDate,
  endDate: null,
  autoScheduleMin: null,
  active: true,
  skipped: [],
  memberIds: ['l', 's'],
  ...extra,
});

/** Zählt von Hand nach: die Fälligkeiten bis zu jedem Tag, über ein Jahr. */
function pruefeGegenAbzaehlen(s: Series) {
  let n = 0;
  for (let d = s.startDate, i = 0; i < 400; d = addDays(d, 1), i += 1) {
    if (!seriesOccursOn(s, d)) continue;
    assert.equal(faelligkeitNummer(s, d), n, `am ${d}`);
    n += 1;
  }
  assert.ok(n > 3);
}

describe('faelligkeitNummer', () => {
  it('täglich und alle drei Tage', () => {
    pruefeGegenAbzaehlen(serie({ type: 'daily', interval: 1 }, '2026-01-07'));
    pruefeGegenAbzaehlen(serie({ type: 'daily', interval: 3 }, '2026-01-07'));
  });

  it('wöchentlich, auch mit Start mitten in der Woche und alle zwei Wochen', () => {
    pruefeGegenAbzaehlen(serie({ type: 'weekly', interval: 1, weekdays: [0, 3] }, '2026-01-08'));
    pruefeGegenAbzaehlen(serie({ type: 'weekly', interval: 2, weekdays: [1, 4, 6] }, '2026-01-06'));
  });

  it('monatlich, auch wenn der Start nach dem Tag liegt und am 31.', () => {
    pruefeGegenAbzaehlen(serie({ type: 'monthly', day: 5 }, '2026-01-10'));
    pruefeGegenAbzaehlen(serie({ type: 'monthly', day: 31 }, '2026-01-01'));
  });
});

describe('zustaendigAm', () => {
  const s = serie({ type: 'weekly', interval: 1, weekdays: [0] }, '2026-01-05', { wechsel: true });

  it('wechselt reihum', () => {
    assert.deepEqual(zustaendigAm(s, '2026-01-05'), ['l']);
    assert.deepEqual(zustaendigAm(s, '2026-01-12'), ['s']);
    assert.deepEqual(zustaendigAm(s, '2026-01-19'), ['l']);
  });

  it('ein übersprungener Termin verschiebt die Reihe nicht', () => {
    const mitPause = { ...s, skipped: ['2026-01-12'] };
    assert.deepEqual(zustaendigAm(mitPause, '2026-01-19'), ['l']);
  });

  it('ohne Wechsel oder mit nur einer Person alle', () => {
    assert.deepEqual(zustaendigAm({ ...s, wechsel: false }, '2026-01-12'), ['l', 's']);
    assert.deepEqual(zustaendigAm({ ...s, memberIds: ['l'] }, '2026-01-12'), ['l']);
  });
});
