import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fortschritt, geordnet, zeilen } from './teilaufgaben';

const t = (id: string, done: boolean, createdAt: string) => ({ id, text: id, done, createdAt });

describe('Teilaufgaben', () => {
  it('ordnet nach Anlage', () => {
    const alle = { b: t('b', false, '2026-01-02'), a: t('a', true, '2026-01-01'), c: t('c', false, '2026-01-02') };
    assert.deepEqual(
      geordnet(alle).map((x) => x.id),
      ['a', 'b', 'c'],
    );
  });

  it('zählt den Fortschritt', () => {
    assert.equal(fortschritt(undefined), null);
    assert.equal(fortschritt({}), null);
    assert.deepEqual(fortschritt({ a: t('a', true, '1'), b: t('b', false, '2') }), { erledigt: 1, gesamt: 2 });
  });

  it('macht aus eingefügten Zeilen einzelne Punkte', () => {
    assert.deepEqual(zeilen('- Kartons\n\n• Nachsendeauftrag\n[ ] Zähler'), ['Kartons', 'Nachsendeauftrag', 'Zähler']);
  });
});
