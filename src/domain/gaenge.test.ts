import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { gangFuer, merkeGang, nachGaengen, ratGang } from './gaenge';
import type { ShoppingItem } from './types';

const posten = (name: string, createdAt = '2026-01-01T00:00:00Z'): ShoppingItem => ({
  id: name,
  name,
  quantity: null,
  unit: '',
  estimatedCents: null,
  done: false,
  note: '',
  createdAt,
  doneAt: null,
  createdBy: null,
});

describe('ratGang', () => {
  const faelle: [string, string][] = [
    ['Milch', 'kuehl'],
    ['Vollmilch', 'kuehl'],
    ['Bananen', 'obst'],
    ['Äpfel', 'obst'],
    ['Brötchen', 'brot'],
    ['Hackfleisch', 'fleisch'],
    ['Hähnchenbrust', 'fleisch'],
    ['Tomatenmark', 'vorrat'],
    ['Tomaten', 'obst'],
    ['Reis', 'vorrat'],
    ['Eis', 'tiefkuehl'],
    ['Eier', 'kuehl'],
    ['Butterkeks', 'fruehstueck'],
    ['Butter', 'kuehl'],
    ['Apfelsaft', 'getraenke'],
    ['Klopapier', 'drogerie'],
    ['TK-Spinat', 'tiefkuehl'],
    ['Spinat', 'obst'],
    ['Weinessig', 'vorrat'],
    ['Rote Bete', 'obst'],
    ['Geschenkpapier', 'sonstiges'],
    ['', 'sonstiges'],
  ];
  for (const [name, gang] of faelle) {
    it(`${name || '(leer)'} → ${gang}`, () => assert.equal(ratGang(name), gang));
  }
});

describe('Gang-Gedächtnis', () => {
  it('gemerkter Gang schlägt den geratenen', () => {
    const g = merkeGang({}, 'Hafermilch', 'getraenke');
    assert.equal(gangFuer('hafermilch', g), 'getraenke');
    assert.equal(gangFuer('Milch', g), 'kuehl');
  });

  it('merkt nichts, was ohnehin erraten würde, und räumt solche Einträge weg', () => {
    const leer = {};
    assert.equal(merkeGang(leer, 'Milch', 'kuehl'), leer);
    const g = merkeGang({}, 'Milch', 'getraenke');
    assert.deepEqual(merkeGang(g, 'Milch', 'kuehl'), {});
  });

  it('gibt bei unveränderter Wahl dasselbe Objekt zurück', () => {
    const g = merkeGang({}, 'Milch', 'getraenke');
    assert.equal(merkeGang(g, 'milch', 'getraenke'), g);
  });

  it('übergeht Unbekanntes im Gedächtnis', () => {
    assert.equal(gangFuer('Milch', { milch: 'quatsch' as never }), 'kuehl');
  });
});

describe('nachGaengen', () => {
  it('gruppiert in Ladenreihenfolge und lässt leere Gänge weg', () => {
    const gruppen = nachGaengen(
      [posten('Klopapier'), posten('Milch'), posten('Bananen'), posten('Joghurt')],
      {},
    );
    assert.deepEqual(
      gruppen.map((g) => [g.gang.id, g.items.map((i) => i.name)]),
      [
        ['obst', ['Bananen']],
        ['kuehl', ['Milch', 'Joghurt']],
        ['drogerie', ['Klopapier']],
      ],
    );
  });
});
