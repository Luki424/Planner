import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naechsterTermin } from './tagesstand';
import type { Block, Task } from './types';

const block = (p: object) => ({ id: 'b', durationMin: 60, title: 'X', ...p }) as unknown as Block;
const bloecke = [
  block({ startMin: 480, title: 'Vorbei' }),
  block({ startMin: 720, title: 'Mittag' }),
  block({ startMin: 0, allDay: true, title: 'Ganztags' }),
  block({ startMin: 600, taskId: 't', title: '' }),
];
const offen = [{ id: 't', title: 'Runde', status: 'open' }] as unknown as Task[];

test('heute zählt der nächste, noch nicht beendete Termin', () => {
  const n = naechsterTermin(bloecke, offen, 570, true);
  assert.deepEqual([n?.titel, n?.inMin, n?.endeMin], ['Runde', 30, 660]);
});

test('ein laufender Termin steht mit 0 Minuten da', () => {
  assert.equal(naechsterTermin(bloecke, offen, 630, true)?.inMin, 0);
});

test('Erledigtes wird übersprungen', () => {
  const fertig = [{ id: 't', title: 'Runde', status: 'done' }] as unknown as Task[];
  assert.equal(naechsterTermin(bloecke, fertig, 570, true)?.titel, 'Mittag');
});

test('an anderen Tagen der erste, ohne Countdown; ohne Termine nichts', () => {
  const n = naechsterTermin(bloecke, offen, 1000, false);
  assert.deepEqual([n?.titel, n?.inMin], ['Vorbei', null]);
  assert.equal(naechsterTermin(bloecke, offen, 1400, true), null);
});
