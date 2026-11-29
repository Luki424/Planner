import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hatInhalt, heuteUeberblick } from './heute';
import type { AppState } from './types';

const HEUTE = '2026-08-05';

function planer(teil: Partial<Record<keyof AppState, unknown>> = {}): AppState {
  return {
    version: 1,
    contexts: [],
    taskLists: [],
    tasks: [],
    blocks: [],
    series: [],
    shopping: [],
    members: [],
    absences: [],
    leaveYears: [],
    anniversaries: [],
    trips: [],
    tripItems: [],
    recipes: [],
    recipeIngredients: [],
    meals: [],
    expenses: [],
    recurringExpenses: [],
    receipts: [],
    trash: [],
    places: [],
    bucket: [],
    settings: {} as AppState['settings'],
    ...teil,
  } as AppState;
}

const block = (id: string, startMin: number, extra: Record<string, unknown> = {}) => ({
  id,
  date: HEUTE,
  startMin,
  durationMin: 60,
  allDay: false,
  taskId: null,
  title: `Termin ${id}`,
  contextId: 'c',
  ...extra,
});

describe('heuteUeberblick', () => {
  it('ordnet Ganztägiges vor die Termine und findet den nächsten', () => {
    const u = heuteUeberblick(
      planer({
        blocks: [
          block('b2', 14 * 60),
          block('b1', 9 * 60),
          block('g', 0, { allDay: true, title: 'Kita zu' }),
          block('anderer', 9 * 60, { date: '2026-08-06' }),
        ],
      }),
      HEUTE,
      11 * 60,
    );
    assert.deepEqual(
      u.termine.map((t) => [t.titel, t.zeit, t.vorbei]),
      [
        ['Kita zu', null, false],
        ['Termin b1', '09:00', true],
        ['Termin b2', '14:00', false],
      ],
    );
    assert.equal(u.naechster?.titel, 'Termin b2');
  });

  it('nimmt den Titel der Aufgabe und lässt erledigte Aufgabenblöcke weg', () => {
    const u = heuteUeberblick(
      planer({
        tasks: [
          { id: 't1', title: 'Steuer', status: 'open', dueDate: null },
          { id: 't2', title: 'Fertig', status: 'done', dueDate: null },
        ],
        blocks: [block('b1', 600, { taskId: 't1', title: '' }), block('b2', 700, { taskId: 't2' })],
      }),
      HEUTE,
      0,
    );
    assert.deepEqual(
      u.termine.map((t) => t.titel),
      ['Steuer'],
    );
  });

  it('zählt heute Fälliges und Überfälliges getrennt', () => {
    const u = heuteUeberblick(
      planer({
        tasks: [
          { id: 'a', status: 'open', dueDate: HEUTE },
          { id: 'b', status: 'open', dueDate: '2026-08-01' },
          { id: 'c', status: 'done', dueDate: '2026-08-01' },
          { id: 'd', status: 'open', dueDate: '2026-08-09' },
          { id: 'e', status: 'open', dueDate: null },
        ],
      }),
      HEUTE,
      0,
    );
    assert.equal(u.heuteFaellig, 1);
    assert.equal(u.ueberfaellig, 1);
  });

  it('sammelt Essen, Abwesenheiten und offene Einkäufe', () => {
    const u = heuteUeberblick(
      planer({
        meals: [
          { id: 'm2', date: HEUTE, slot: 'abend', recipeId: null, title: 'Pizza' },
          { id: 'm1', date: HEUTE, slot: 'mittag', recipeId: 'r', title: '' },
          { id: 'm3', date: '2026-08-06', slot: 'mittag', recipeId: null, title: 'Morgen' },
        ],
        recipes: [{ id: 'r', title: 'Linsensuppe' }],
        members: [{ id: 's', name: 'Svenja' }],
        absences: [{ id: 'x', memberId: 's', kind: 'urlaub', startDate: '2026-08-03', endDate: HEUTE }],
        shopping: [{ done: false }, { done: true }, { done: false }],
      }),
      HEUTE,
      0,
    );
    assert.deepEqual(u.essen, [
      { slot: 'Mittag', titel: 'Linsensuppe' },
      { slot: 'Abend', titel: 'Pizza' },
    ]);
    assert.deepEqual(u.abwesend, ['Svenja (Urlaub)']);
    assert.equal(u.einkaufOffen, 2);
  });

  it('kündigt Jahrestage im Vorlauf an', () => {
    const u = heuteUeberblick(
      planer({
        anniversaries: [
          { id: 'a', title: 'Mama', kind: 'geburtstag', month: 8, day: 7, sinceYear: null, leadDays: 3 },
          { id: 'b', title: 'Oma', kind: 'geburtstag', month: 8, day: 5, sinceYear: 1946, leadDays: 0 },
        ],
      }),
      HEUTE,
      0,
    );
    assert.deepEqual(
      u.jahrestage.map((j) => j.text),
      ['Oma wird 80', 'Mama hat Geburtstag (übermorgen)'],
    );
  });

  it('ein leerer Tag hat keinen Inhalt', () => {
    assert.equal(hatInhalt(heuteUeberblick(planer(), HEUTE, 0)), false);
  });
});
