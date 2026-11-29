import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aufgabenTitel, liesEinstieg, zeilenFuerEinkauf } from './einstieg';

describe('liesEinstieg', () => {
  it('erkennt die Schnellzugriffe', () => {
    assert.deepEqual(liesEinstieg('?zu=einkauf'), { art: 'einkauf' });
    assert.deepEqual(liesEinstieg('?zu=termin'), { art: 'termin' });
    assert.equal(liesEinstieg('?zu=quatsch'), null);
    assert.equal(liesEinstieg(''), null);
  });

  it('liest Geteiltes und löst eine Adresse aus dem Text', () => {
    assert.deepEqual(
      liesEinstieg('?title=&text=' + encodeURIComponent('Schau mal: https://x.de/rezept')),
      { art: 'geteilt', titel: '', text: 'Schau mal:', url: 'https://x.de/rezept' },
    );
  });

  it('lässt eine eigene url stehen', () => {
    const e = liesEinstieg('?title=Kuchen&text=lecker&url=https%3A%2F%2Fa.de');
    assert.deepEqual(e, { art: 'geteilt', titel: 'Kuchen', text: 'lecker', url: 'https://a.de' });
  });

  it('nichts geteilt ist kein Einstieg', () => {
    assert.equal(liesEinstieg('?text=%20'), null);
  });
});

describe('zeilenFuerEinkauf', () => {
  it('entfernt Aufzählungszeichen und Kästchen', () => {
    assert.deepEqual(
      zeilenFuerEinkauf('- Milch\n• Brot\n\n☐ Eier\n[ ] Butter\n[x] Mehl\n1. Zucker\n  2 kg Äpfel  '),
      ['Milch', 'Brot', 'Eier', 'Butter', 'Mehl', 'Zucker', '2 kg Äpfel'],
    );
  });
});

describe('aufgabenTitel', () => {
  it('nimmt Titel, dann erste Zeile, dann die Seite', () => {
    assert.equal(aufgabenTitel({ titel: 'A', text: 'B', url: '' }), 'A');
    assert.equal(aufgabenTitel({ titel: '', text: '\nB\nC', url: '' }), 'B');
    assert.equal(aufgabenTitel({ titel: '', text: '- Milch\n- Brot', url: '' }), 'Milch');
    assert.equal(aufgabenTitel({ titel: '', text: '', url: 'https://www.chefkoch.de/x' }), 'chefkoch.de');
  });
});
