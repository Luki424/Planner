import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { anzahlText, neuVomAnderen, seitText } from './neuVomAnderen';
import type { AppState } from './types';

const SEIT = '2026-11-28T17:00:00.000Z';
const VORHER = '2026-11-28T10:00:00.000Z';
const NACHHER = '2026-11-29T08:00:00.000Z';

function planer(teile: Partial<Pick<AppState, 'shopping' | 'tasks' | 'blocks'>>): AppState {
  return { shopping: [], tasks: [], blocks: [], ...teile } as unknown as AppState;
}

const einkauf = (createdBy: string | null, createdAt: string) =>
  ({ id: Math.random().toString(), name: 'Milch', createdBy, createdAt }) as never;
const aufgabe = (createdBy: string | null | undefined, createdAt: string) =>
  ({ id: Math.random().toString(), title: 'Müll', createdBy, createdAt }) as never;
const termin = (
  createdBy: string | null | undefined,
  createdAt: string | undefined,
  date: string,
  taskId: string | null = null,
) => ({ id: Math.random().toString(), date, taskId, createdBy, createdAt }) as never;

describe('neuVomAnderen', () => {
  it('zählt nur, was der andere nach dem Stichtag eingetragen hat', () => {
    const state = planer({
      shopping: [
        einkauf('Svenja', NACHHER),
        einkauf('Svenja', NACHHER),
        einkauf('Svenja', VORHER),
        einkauf('Luki', NACHHER),
      ],
      tasks: [aufgabe('Svenja', NACHHER), aufgabe(undefined, NACHHER)],
      blocks: [
        termin('Svenja', NACHHER, '2026-12-03'),
        termin('Svenja', NACHHER, '2026-12-01'),
        // Eingeplanter Aufgabenblock: keine neue Sache.
        termin('Svenja', NACHHER, '2026-11-30', 't1'),
        // Älterer Block ohne Zeitstempel.
        termin('Svenja', undefined, '2026-11-30'),
      ],
    });
    assert.deepEqual(neuVomAnderen(state, 'Luki', SEIT), [
      { name: 'Svenja', einkaeufe: 2, aufgaben: 1, termine: 2, ersterTermin: '2026-12-01' },
    ]);
  });

  it('erkennt die eigene Person unabhängig von Groß- und Kleinschreibung', () => {
    const state = planer({ shopping: [einkauf('luki ', NACHHER)] });
    assert.deepEqual(neuVomAnderen(state, 'Luki', SEIT), []);
  });

  it('meldet nichts ohne Anmeldung oder Stichtag', () => {
    const state = planer({ shopping: [einkauf('Svenja', NACHHER)] });
    assert.deepEqual(neuVomAnderen(state, null, SEIT), []);
    assert.deepEqual(neuVomAnderen(state, 'Luki', null), []);
  });

  it('führt mehrere andere getrennt und sortiert', () => {
    const state = planer({
      shopping: [einkauf('Svenja', NACHHER), einkauf('Oma', NACHHER)],
    });
    assert.deepEqual(
      neuVomAnderen(state, 'Luki', SEIT).map((p) => p.name),
      ['Oma', 'Svenja'],
    );
  });
});

describe('anzahlText', () => {
  it('wählt Einzahl und Mehrzahl', () => {
    assert.equal(anzahlText(0, 'Termin', 'Termine'), null);
    assert.equal(anzahlText(1, 'Termin', 'Termine'), '1 Termin');
    assert.equal(anzahlText(3, 'Termin', 'Termine'), '3 Termine');
  });
});

describe('seitText', () => {
  const jetzt = new Date(2026, 10, 29, 12, 0);
  it('nennt bei heute und gestern die Uhrzeit', () => {
    assert.equal(seitText(new Date(2026, 10, 29, 9, 5).toISOString(), jetzt), 'seit heute 9:05');
    assert.equal(
      seitText(new Date(2026, 10, 28, 18, 40).toISOString(), jetzt),
      'seit gestern 18:40',
    );
  });
  it('nennt ältere Tage mit Datum', () => {
    assert.equal(seitText(new Date(2026, 10, 23, 8, 0).toISOString(), jetzt), 'seit Mo., 23.11.');
  });
});
