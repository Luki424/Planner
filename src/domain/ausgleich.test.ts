import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { salden, zahlungen, type Ausgleich } from './ausgleich';
import type { Expense, Member } from './types';

const L = { id: 'l', name: 'Luki' } as Member;
const S = { id: 's', name: 'Svenja' } as Member;

const ausgabe = (cents: number, memberIds: string[]) =>
  ({ id: String(Math.random()), cents, memberIds }) as unknown as Expense;

const ausgleich = (vonId: string, anId: string, cents: number) =>
  ({ id: 'a', date: '2026-11-29', vonId, anId, cents, createdAt: '' }) as Ausgleich;

describe('Ausgleich', () => {
  it('wer allein bezahlt, bekommt die Hälfte zurück', () => {
    const s = salden([ausgabe(4000, ['l'])], [L, S], []);
    assert.deepEqual([...s], [['l', 2000], ['s', -2000]]);
    assert.deepEqual(zahlungen(s), [{ vonId: 's', anId: 'l', cents: 2000 }]);
  });

  it('Ausgaben beider heben sich auf', () => {
    const s = salden([ausgabe(4000, ['l']), ausgabe(3000, ['s'])], [L, S], []);
    assert.deepEqual(zahlungen(s), [{ vonId: 's', anId: 'l', cents: 500 }]);
  });

  it('gemeinsame Kasse und gemeinsam Bezahltes ändern nichts', () => {
    const s = salden([ausgabe(5000, []), ausgabe(5000, ['l', 's'])], [L, S], []);
    assert.deepEqual(zahlungen(s), []);
  });

  it('ein Ausgleich bringt beide auf null', () => {
    const s = salden([ausgabe(4000, ['l'])], [L, S], [ausgleich('s', 'l', 2000)]);
    assert.deepEqual(zahlungen(s), []);
  });

  it('teilt Cent-genau und verliert nichts', () => {
    const D = { id: 'd', name: 'Dritte' } as Member;
    const s = salden([ausgabe(1000, ['l'])], [L, S, D], []);
    const summe = [...s.values()].reduce((a, b) => a + b, 0);
    assert.equal(summe, 0);
    assert.equal(zahlungen(s).reduce((a, z) => a + z.cents, 0), s.get('l'));
  });

  it('übergeht unbekannte Personen und rechnet allein nichts', () => {
    assert.deepEqual(zahlungen(salden([ausgabe(1000, ['x'])], [L, S], [])), []);
    assert.deepEqual(zahlungen(salden([ausgabe(1000, ['l'])], [L], [])), []);
  });
});
