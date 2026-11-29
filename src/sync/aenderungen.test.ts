import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SYNCED_COLLECTIONS, type AppState } from '../domain/types';
import { ENTFERNT, feldaenderungen, gleich, schluessel, schreibvorgaenge, wartezeit } from './aenderungen';

function stand(teile: Partial<Record<string, unknown>> = {}): AppState {
  const state = { version: 1, settings: { dayStartMin: 420, priceMemory: {} } } as unknown as AppState;
  for (const name of SYNCED_COLLECTIONS) (state[name] as unknown[]) = [];
  return { ...state, ...teile } as AppState;
}

const milch = { id: 'm', name: 'Milch', quantity: 1, done: false, note: '' };

describe('Was hochgeladen wird', () => {
  it('schreibt bei einem geänderten Eintrag nur das geänderte Feld', () => {
    const vorher = stand({ shopping: [milch] });
    const nachher = stand({ shopping: [{ ...milch, done: true }] });
    assert.deepEqual(schreibvorgaenge(vorher, nachher), [
      { art: 'aendern', sammlung: 'shopping', id: 'm', felder: [{ pfad: ['done'], wert: true }] },
    ]);
  });

  it('legt neue Einträge ganz an und löscht entfernte', () => {
    const brot = { id: 'b', name: 'Brot' };
    const vorher = stand({ shopping: [milch] });
    const nachher = stand({ shopping: [brot] });
    assert.deepEqual(schreibvorgaenge(vorher, nachher), [
      { art: 'anlegen', sammlung: 'shopping', id: 'b', daten: brot },
      { art: 'loeschen', sammlung: 'shopping', id: 'm' },
    ]);
  });

  it('schreibt nichts, wenn ein Eintrag nur neu erzeugt, aber gleich ist', () => {
    const vorher = stand({ shopping: [milch] });
    const nachher = stand({ shopping: [{ ...milch }] });
    assert.deepEqual(schreibvorgaenge(vorher, nachher), []);
  });

  it('schreibt einen neuen Kommentar als eigenes Feld', () => {
    const k1 = { id: 'k1', text: 'Ich hol sie', von: 'Svenja', am: '2026-11-29T10:00:00Z' };
    const k2 = { id: 'k2', text: 'Gut', von: 'Luki', am: '2026-11-29T10:01:00Z' };
    const t = { id: 't', title: 'Kita', kommentare: { k1 } };
    const vorher = stand({ tasks: [t] });
    const nachher = stand({ tasks: [{ ...t, kommentare: { k1, k2 } }] });
    assert.deepEqual(schreibvorgaenge(vorher, nachher), [
      { art: 'aendern', sammlung: 'tasks', id: 't', felder: [{ pfad: ['kommentare', 'k2'], wert: k2 }] },
    ]);
  });

  it('löscht ein Feld, das es nicht mehr gibt', () => {
    const felder = feldaenderungen({ id: 'x', a: 1, b: 2 }, { id: 'x', a: 1 }, new Set());
    assert.deepEqual(felder, [{ pfad: ['b'], wert: ENTFERNT }]);
  });

  it('behandelt undefined wie ein fehlendes Feld', () => {
    assert.deepEqual(feldaenderungen({ a: 1, b: undefined }, { a: 1 }, new Set()), []);
  });

  it('vergleicht Listen und verschachtelte Werte nach Inhalt', () => {
    assert.equal(gleich({ ids: ['a', 'b'], z: { x: 1 } }, { z: { x: 1 }, ids: ['a', 'b'] }), true);
    assert.equal(gleich(['a', 'b'], ['b', 'a']), false);
    assert.equal(gleich(null, undefined), false);
  });

  it('schreibt beim Preisgedächtnis nur den einen Artikel', () => {
    const vorher = stand();
    const alt = { ...vorher.settings, priceMemory: { milch: { cents: 119 } } } as AppState['settings'];
    const neu = {
      ...alt,
      priceMemory: { milch: { cents: 119 }, brot: { cents: 250 } },
    } as unknown as AppState['settings'];
    const vorgaenge = schreibvorgaenge({ ...vorher, settings: alt }, { ...vorher, settings: neu });
    assert.equal(vorgaenge.length, 1);
    const [v] = vorgaenge;
    assert.equal(v.art, 'einstellungen');
    if (v.art !== 'einstellungen') return;
    assert.deepEqual(v.felder, [{ pfad: ['priceMemory', 'brot'], wert: { cents: 250 } }]);
    assert.equal(v.ganz, neu);
  });

  it('nimmt einen entfernten Preis als gelöschtes Feld', () => {
    const felder = feldaenderungen(
      { priceMemory: { milch: { cents: 119 } } },
      { priceMemory: {} },
      new Set(['priceMemory']),
    );
    assert.deepEqual(felder, [{ pfad: ['priceMemory', 'milch'], wert: ENTFERNT }]);
  });

  it('schreibt bei unveränderten Einstellungen nichts, auch wenn das Objekt neu ist', () => {
    const vorher = stand();
    assert.deepEqual(schreibvorgaenge(vorher, { ...vorher, settings: { ...vorher.settings } }), []);
  });
});

describe('Neuversuche', () => {
  it('merkt Vorgänge je Dokument', () => {
    assert.equal(schluessel({ art: 'loeschen', sammlung: 'tasks', id: 't1' }), 'tasks/t1');
    assert.equal(schluessel({ art: 'einstellungen', felder: [], ganz: {} }), 'meta/settings');
  });

  it('wartet zunehmend länger, höchstens fünf Minuten', () => {
    assert.deepEqual([1, 2, 3, 4].map(wartezeit), [5_000, 10_000, 20_000, 40_000]);
    assert.equal(wartezeit(20), 300_000);
  });
});
