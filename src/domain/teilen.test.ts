import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { einkaufsText, packlistenText, teileText } from './teilen';
import type { ShoppingItem, TripItem } from './types';

const ware = (name: string, extra: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id: name,
  name,
  quantity: null,
  unit: '',
  estimatedCents: null,
  done: false,
  note: '',
  createdAt: '2026-11-29T10:00:00Z',
  doneAt: null,
  createdBy: null,
  ...extra,
});

const pack = (title: string, done = false, createdAt = '2026-11-01'): TripItem => ({
  id: title,
  tripId: 't',
  kind: 'packliste',
  title,
  done,
  estimatedCents: null,
  date: null,
  note: '',
  createdAt,
});

describe('Einkaufsliste als Text', () => {
  it('nimmt nur Offenes, mit Menge und Notiz', () => {
    const text = einkaufsText([
      ware('Milch', { quantity: 2, unit: 'l', createdAt: '2026-11-29T09:00:00Z' }),
      ware('Brot', { done: true }),
      ware('Äpfel', { note: 'Elstar' }),
    ]);
    assert.equal(text, 'Einkaufsliste\n– 2 l Milch\n– Äpfel (Elstar)');
  });

  it('gibt nichts, wenn alles gekauft ist', () => {
    assert.equal(einkaufsText([ware('Brot', { done: true })]), '');
  });

  it('schreibt Kommazahlen deutsch', () => {
    assert.match(einkaufsText([ware('Hack', { quantity: 0.5, unit: 'kg' })]), /– 0,5 kg Hack/);
  });
});

describe('Packliste als Text', () => {
  it('stellt Offenes vor Gepacktes', () => {
    const text = packlistenText('Gardasee', [
      pack('Pass', true, '2026-11-01'),
      pack('Ladekabel', false, '2026-11-02'),
      { ...pack('Hotel'), kind: 'budget' },
    ]);
    assert.equal(text, 'Packliste Gardasee\n☐ Ladekabel\n☑ Pass');
  });

  it('gibt nichts bei leerer Packliste', () => {
    assert.equal(packlistenText('X', []), '');
  });
});

describe('Teilen', () => {
  it('nimmt das Teilen-Menü, wenn es eins gibt', async () => {
    let geteilt = '';
    const nav = { share: async (d: ShareData) => void (geteilt = d.text ?? '') } as never;
    assert.equal(await teileText('T', 'hallo', nav), 'geteilt');
    assert.equal(geteilt, 'hallo');
  });

  it('wertet Abbrechen nicht als Fehler', async () => {
    const nav = {
      share: async () => {
        throw Object.assign(new Error('x'), { name: 'AbortError' });
      },
    } as never;
    assert.equal(await teileText('T', 'hallo', nav), 'abgebrochen');
  });

  it('kopiert, wenn es kein Teilen-Menü gibt', async () => {
    let kopiert = '';
    const nav = { clipboard: { writeText: async (t: string) => void (kopiert = t) } } as never;
    assert.equal(await teileText('T', 'hallo', nav), 'kopiert');
    assert.equal(kopiert, 'hallo');
  });

  it('meldet einen Fehler, wenn beides fehlt', async () => {
    assert.equal(await teileText('T', 'hallo', {} as never), 'fehler');
  });
});
