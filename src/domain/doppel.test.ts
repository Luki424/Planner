import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { doppelteTermine, inhaltsSchluessel } from './doppel';
import type { Block } from './types';

const block = (patch: Partial<Block>): Block => ({
  id: 'b1',
  date: '2026-11-30',
  startMin: 11 * 60,
  durationMin: 60,
  taskId: null,
  title: 'Jour fixe',
  notes: '',
  contextId: 'c1',
  memberIds: [],
  ...patch,
});

test('gleiche Termin-Kennung: einer bleibt, die anderen gehen', () => {
  const uid = 'jour-fixe-20261130t1100@beispiel.kal';
  const weg = doppelteTermine([
    block({ id: 'c', icsUid: uid }),
    block({ id: 'a', icsUid: uid }),
    block({ id: 'b', icsUid: uid }),
  ]);
  assert.deepEqual(weg.map((b) => b.id).sort(), ['b', 'c']);
});

test('auch ein verschobenes Doppel mit gleicher Kennung zählt', () => {
  const uid = 'jour-fixe-20261130t1100@beispiel.kal';
  const weg = doppelteTermine([
    block({ id: 'a', icsUid: uid }),
    block({ id: 'b', icsUid: uid, startMin: 12 * 60 }),
  ]);
  assert.deepEqual(
    weg.map((b) => b.id),
    ['b'],
  );
});

test('verschiedene Kennungen, gleicher Inhalt: doppelt – auch aus einer anderen Quelle', () => {
  const weg = doppelteTermine([
    block({ id: 'a', icsUid: 'alt-1@beispiel.kal', title: 'Jour fixe ' }),
    block({ id: 'b', icsUid: 'neu-1@beispiel.kal', title: 'jour  fixe' }),
    block({ id: 'c', icsUid: 'x@anderer.kal', durationMin: 90 }),
  ]);
  assert.deepEqual(weg.map((b) => b.id).sort(), ['b', 'c']);
});

test('ein eingelesener neben einem eigenen gleichen Eintrag: der eingelesene geht', () => {
  const weg = doppelteTermine([
    block({ id: 'a', icsUid: 'zahnarzt-1@beispiel.kal', title: 'Zahnarzt' }),
    block({ id: 'z', title: 'Zahnarzt' }),
  ]);
  assert.deepEqual(
    weg.map((b) => b.id),
    ['a'],
  );
});

test('ganztägig und mit Uhrzeit am selben Tag sind zwei Einträge', () => {
  const weg = doppelteTermine([
    block({ id: 'a', icsUid: 'inventur-20261203@beispiel.kal', allDay: true, startMin: 0 }),
    block({ id: 'b', icsUid: 'inventur-20261203t1000@beispiel.kal', startMin: 600 }),
  ]);
  assert.equal(weg.length, 0);
});

test('eigene Einträge ohne Kennung fasst es nicht an', () => {
  const weg = doppelteTermine([block({ id: 'a' }), block({ id: 'b' })]);
  assert.equal(weg.length, 0);
});

test('behalten wird der Block mit Aufgabe, sonst die kleinste Kennung – unabhängig von der Reihenfolge', () => {
  const uid = 'x@beispiel.kal';
  const mitAufgabe = block({ id: 'z', icsUid: uid, taskId: 't1' });
  const ohne = block({ id: 'a', icsUid: uid });
  assert.deepEqual(
    doppelteTermine([mitAufgabe, ohne]).map((b) => b.id),
    ['a'],
  );
  assert.deepEqual(
    doppelteTermine([ohne, mitAufgabe]).map((b) => b.id),
    ['a'],
  );
});

test('der Schlüssel eines Termins passt zu dem des Blocks, den er ergibt', () => {
  const termin = {
    uid: 'jour-fixe-20261130t1100@beispiel.kal',
    title: 'Jour fixe',
    date: '2026-11-30',
    startMin: 660,
    durationMin: 60,
  };
  assert.equal(
    inhaltsSchluessel(termin),
    inhaltsSchluessel(block({ icsUid: 'andere-kennung@beispiel.kal' })),
  );
});
