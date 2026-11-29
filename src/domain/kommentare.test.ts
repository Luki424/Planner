import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { anzahl, neueKommentare, sortiert } from './kommentare';
import type { AppState } from './types';

const k = (id: string, von: string | null, am: string) => ({ id, text: id, von, am });

describe('Kommentare', () => {
  it('sortiert älteste zuerst und zählt', () => {
    const alle = { b: k('b', 'L', '2026-01-02'), a: k('a', 'S', '2026-01-01') };
    assert.deepEqual(
      sortiert(alle).map((x) => x.id),
      ['a', 'b'],
    );
    assert.equal(anzahl(alle), 2);
    assert.equal(anzahl(undefined), 0);
  });

  it('meldet nur fremde Kommentare seit dem Stichtag, mit passendem Ziel', () => {
    const state = {
      tasks: [
        {
          id: 't1',
          kommentare: {
            a: k('a', 'Svenja', '2026-11-29T10:00'),
            b: k('b', 'Luki', '2026-11-29T11:00'),
            c: k('c', 'Svenja', '2026-11-28T10:00'),
          },
        },
        { id: 't2', kommentare: { d: k('d', 'svenja ', '2026-11-29T12:00') } },
      ],
      blocks: [
        { id: 'b1', taskId: 't2', date: '2026-11-30' },
        { id: 'b2', taskId: null, date: '2026-12-01', kommentare: { e: k('e', 'Svenja', '2026-11-29T13:00') } },
      ],
    } as unknown as AppState;
    assert.deepEqual(neueKommentare(state, 'Luki', '2026-11-29T00:00'), [
      { von: 'Svenja', ziel: { view: 'todo' } },
      { von: 'svenja', ziel: { view: 'day', date: '2026-11-30' } },
      { von: 'Svenja', ziel: { view: 'day', date: '2026-12-01' } },
    ]);
    assert.deepEqual(neueKommentare(state, null, '2026-11-29T00:00'), []);
  });
});
