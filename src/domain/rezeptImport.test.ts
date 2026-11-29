import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { rezeptAusText, zutatAusZeile } from './rezeptImport';

const z = (zeile: string) => {
  const r = zutatAusZeile(zeile);
  return r && [r.quantity, r.unit, r.name, r.staple];
};

describe('zutatAusZeile', () => {
  it('liest die üblichen Schreibweisen', () => {
    assert.deepEqual(z('200 g Mehl'), [200, 'g', 'Mehl', true]);
    assert.deepEqual(z('200g Butter'), [200, 'g', 'Butter', false]);
    assert.deepEqual(z('1/2 TL Salz'), [0.5, 'TL', 'Salz', true]);
    assert.deepEqual(z('½ Zwiebel'), [0.5, '', 'Zwiebel', false]);
    assert.deepEqual(z('1 ½ EL Olivenöl'), [1.5, 'EL', 'Olivenöl', true]);
    assert.deepEqual(z('1-2 Knoblauchzehen'), [2, '', 'Knoblauchzehen', false]);
    assert.deepEqual(z('3 Eier (Größe M)'), [3, '', 'Eier', false]);
    assert.deepEqual(z('1 Pck. Vanillezucker'), [1, 'Pck.', 'Vanillezucker', true]);
    assert.deepEqual(z('2 Zehen Knoblauch, gehackt'), [2, 'Zehe', 'Knoblauch', false]);
    assert.deepEqual(z('etwas Petersilie'), [null, '', 'Petersilie', false]);
    assert.deepEqual(z('- 400 ml Kokosmilch'), [400, 'ml', 'Kokosmilch', false]);
    assert.deepEqual(z('1,5 l Gemüsebrühe'), [1.5, 'l', 'Gemüsebrühe', true]);
  });

  it('übergeht Leeres und reine Zahlen', () => {
    assert.equal(zutatAusZeile(''), null);
    assert.equal(zutatAusZeile('200'), null);
  });
});

describe('rezeptAusText', () => {
  it('nimmt Titel, Portionen und nur den Zutatenteil', () => {
    const r = rezeptAusText(`Linsencurry mit Spinat
Portionen: 4
Zutaten
200 g rote Linsen
1 Dose Kokosmilch
2 Zehen Knoblauch
Salz
Zubereitung
Die Linsen 10 Minuten kochen.
2 EL davon beiseitestellen.`);
    assert.equal(r.titel, 'Linsencurry mit Spinat');
    assert.equal(r.portionen, 4);
    assert.deepEqual(
      r.zutaten.map((x) => x.name),
      ['Rote Linsen', 'Kokosmilch', 'Knoblauch', 'Salz'],
    );
  });

  it('legt Menge und Zutat aus zwei Zeilen zusammen', () => {
    const r = rezeptAusText('Zutaten für 2 Personen\n250 g\nSpaghetti\n2 EL\nOlivenöl\n1\nZwiebel');
    assert.equal(r.portionen, 2);
    assert.deepEqual(
      r.zutaten.map((x) => [x.quantity, x.unit, x.name]),
      [
        [250, 'g', 'Spaghetti'],
        [2, 'EL', 'Olivenöl'],
        [1, '', 'Zwiebel'],
      ],
    );
  });

  it('ohne Überschrift nur Zeilen mit Menge', () => {
    const r = rezeptAusText('Pfannkuchen\n250 g Mehl\n3 Eier\nAlles verrühren und backen.');
    assert.equal(r.titel, 'Pfannkuchen');
    assert.deepEqual(
      r.zutaten.map((x) => x.name),
      ['Mehl', 'Eier'],
    );
  });
});
