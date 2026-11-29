import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aendertEtwas, aenderung, geaendertVomAnderen } from './geaendert';
import type { AppState } from './types';

const SEIT = '2026-11-28T17:00:00.000Z';
const VORHER = '2026-11-28T10:00:00.000Z';
const NACHHER = '2026-11-29T08:00:00.000Z';

const g = (von: string, was: string, am = NACHHER) => ({ geaendert: { von, am, was } });

describe('geaendertVomAnderen', () => {
  it('zählt fremde Änderungen nach Art und nennt den frühesten Tag', () => {
    const state = {
      shopping: [{ id: 's1', ...g('Svenja', 'gekauft') }, { id: 's2', ...g('Svenja', 'gekauft', VORHER) }],
      tasks: [
        { id: 't1', ...g('Svenja', 'erledigt') },
        { id: 't2', ...g('Luki', 'erledigt') },
        { id: 't3', ...g('Svenja', 'geaendert') },
      ],
      blocks: [
        { id: 'b1', taskId: 't3', date: '2026-12-02' },
        { id: 'b2', taskId: null, date: '2026-12-01', ...g('Svenja', 'verschoben') },
      ],
    } as unknown as AppState;
    assert.deepEqual(geaendertVomAnderen(state, 'Luki', SEIT), [
      { name: 'Svenja', erledigt: 1, gekauft: 1, verschoben: 1, geaendert: 1, ersterTag: '2026-12-01' },
    ]);
  });

  it('zählt nicht doppelt, was dieselbe Person seitdem auch angelegt hat', () => {
    const state = {
      shopping: [{ id: 's', createdBy: 'Svenja', createdAt: NACHHER, ...g('Svenja', 'gekauft') }],
      tasks: [],
      blocks: [],
    } as unknown as AppState;
    assert.deepEqual(geaendertVomAnderen(state, 'Luki', SEIT), []);
  });

  it('meldet nichts ohne Anmeldung', () => {
    assert.deepEqual(geaendertVomAnderen({ shopping: [], tasks: [], blocks: [] } as never, null, SEIT), []);
  });
});

describe('Helfer', () => {
  it('ohne Namen keine Änderung', () => {
    assert.deepEqual(aenderung(null, 'erledigt'), {});
    assert.equal(aenderung('Luki', 'erledigt').geaendert?.was, 'erledigt');
  });

  it('erkennt, ob ein Patch etwas ändert', () => {
    assert.equal(aendertEtwas({ a: 1, b: [1] }, { a: 1, b: [1] }), false);
    assert.equal(aendertEtwas({ a: 1 }, { a: 2 }), true);
    assert.equal(aendertEtwas<{ a?: string | null }>({}, { a: null }), false);
  });
});
