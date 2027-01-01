import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dokumentPfad, stauSammler, type Stapel, type StauMutation } from './schreibstau';

const DOCS = 'projects/p/databases/(default)/documents/households/H/';
const name = (id: string) => `${DOCS}blocks/${id}`;
const setze = (id: string, wert = 1): StauMutation => ({ update: { name: name(id), fields: { wert } } });
const loesche = (id: string): StauMutation => ({ delete: name(id) });
const aendere = (id: string, wert: number): StauMutation => ({
  update: { name: name(id), fields: { wert } },
  updateMask: { fieldPaths: ['wert'] },
  currentDocument: { exists: true },
});

function behalten(stapel: Stapel[]) {
  const s = stauSammler();
  for (const b of stapel) s.dazu(b);
  return s.ergebnis().behalten;
}
const reihe = (...m: StauMutation[]): Stapel[] => m.map((x, i) => ({ batchId: i + 1, userId: 'u', mutations: [x] }));

test('die Rückkopplung (4 Blöcke löschen und neu setzen) schrumpft auf einen Stapel je Block', () => {
  const runde = [...'abcd'].map((id) => loesche(id)).concat([...'abcd'].map((id) => setze(id)));
  const stau = reihe(...Array.from({ length: 1000 }, () => runde).flat());
  assert.equal(stau.length, 8000);
  assert.deepEqual(behalten(stau), [7997, 7998, 7999, 8000]);
});

test('echte Änderungen bleiben: was nach dem letzten Überschreiben kommt, geht mit', () => {
  // 1 überholt, 2 überholt, 3 letzter Ganzschreiber, 4 Änderung danach; 5 nur Änderungen.
  assert.deepEqual(behalten(reihe(setze('a'), aendere('a', 2), setze('a', 3), aendere('a', 4), aendere('b', 1), aendere('b', 2))), [3, 4, 5, 6]);
});

test('Sammelstapel bleiben; bedingte Schreiber überholen nichts', () => {
  const stau: Stapel[] = [
    { batchId: 1, userId: 'u', mutations: [setze('a'), setze('b')] },
    { batchId: 2, userId: 'u', mutations: [setze('a')] },
    { batchId: 3, userId: 'u', mutations: [setze('a'), loesche('b')] },
    { batchId: 4, userId: 'u', mutations: [{ ...setze('a'), currentDocument: { exists: false } }] },
    { batchId: 5, userId: 'u', mutations: [{ ...setze('a'), updateTransforms: [{}] }] },
  ];
  assert.deepEqual(behalten(stau), [1, 2, 3, 4, 5]);
});

test('Konten werden getrennt gezählt', () => {
  assert.deepEqual(
    behalten([
      { batchId: 1, userId: 'u', mutations: [setze('a')] },
      { batchId: 2, userId: 'v', mutations: [setze('a')] },
    ]),
    [1, 2],
  );
});

test('der Endstand ist mit und ohne Bereinigung derselbe', () => {
  let zufall = 7;
  const naechste = (n: number) => (zufall = (zufall * 48271) % 2147483647) % n;
  const anwenden = (stapel: Stapel[]) => {
    const stand = new Map<string, unknown>();
    for (const m of stapel.flatMap((b) => b.mutations)) {
      if (m.delete) stand.delete(m.delete);
      else if (!m.updateMask) stand.set(m.update!.name, m.update!.fields);
      else if (stand.has(m.update!.name)) stand.set(m.update!.name, m.update!.fields);
    }
    return [...stand].sort();
  };
  for (let lauf = 0; lauf < 200; lauf++) {
    const stau = reihe(...Array.from({ length: 40 }, (_, i) => {
      const id = 'abc'[naechste(3)];
      return [setze(id, i), loesche(id), aendere(id, i)][naechste(3)];
    }));
    const ids = new Set(behalten(stau));
    assert.deepEqual(anwenden(stau.filter((b) => ids.has(b.batchId))), anwenden(stau));
  }
});

test('Pfade aus dem Firestore-Index werden zurückgelesen', () => {
  assert.equal(dokumentPfad('households\u0001\u0001H\u0001\u0001blocks\u0001\u0001x\u0001\u0001'), 'households/H/blocks/x');
});
