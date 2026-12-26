import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState } from '../storage/zustand/kern';
import type { ShoppingItem } from '../domain/types';
import {
  applyRemoteCollection, applyRemoteSettings, getState, hydrate, subscribeToStore,
  updateShoppingItem, addShoppingItem, updateSettings,
} from '../storage/store';
import { schreibvorgaenge, type Schreibvorgang } from './aenderungen';

/** Wie die echte Sync-Pumpe: Änderungen vom Server sind nur ein neuer Vergleichsstand. */
function beobachten() {
  let basis = getState();
  const writes: Schreibvorgang[] = [];
  let notifications = 0;
  const stop = subscribeToStore((quelle: string) => {
    notifications++;
    const vorher = basis;
    basis = getState();
    if (quelle !== 'remote') writes.push(...schreibvorgaenge(vorher, basis));
  });
  return { writes, stop, get notifications() { return notifications; } };
}

test('Remote-Snapshot wird angezeigt und NICHT als lokaler Schreibvorgang zurückgesendet', () => {
  hydrate(initialState());
  const b = beobachten();
  try {
    const milch: ShoppingItem = { id: 'm', name: 'Testmilch', quantity: 1, unit: '', estimatedCents: null, done: false, note: '', createdAt: '2026-01-01', doneAt: null, createdBy: null };
    applyRemoteCollection('shopping', [milch]);
    assert.equal(getState().shopping[0].name, 'Testmilch');
    assert.equal(b.notifications, 1);
    assert.deepEqual(b.writes, []);
    updateShoppingItem('m', { done: true });
    assert.equal(getState().shopping[0].done, true);
    assert.equal(b.writes.length, 1);
    const write = b.writes[0];
    assert.equal(write.art, 'aendern');
    if (write.art === 'aendern') {
      assert.equal(write.sammlung, 'shopping');
      assert.equal(write.id, 'm');
      assert.deepEqual(write.felder.find((f) => f.pfad.join('.') === 'done'), { pfad: ['done'], wert: true });
    }
    // Ein vom SDK zurückgerollter Schreibvorgang darf keinen zweiten Upload auslösen.
    applyRemoteCollection('shopping', [{ ...getState().shopping[0], done: false }]);
    assert.equal(getState().shopping[0].done, false);
    assert.equal(b.writes.length, 1);
  } finally { b.stop(); }
});

test('Server-Einstellungen werden übernommen; Geräteänderungen gehen weiterhin hinaus', () => {
  hydrate(initialState());
  const b = beobachten();
  try {
    const remote = { ...getState().settings, dayStartMin: 480 };
    applyRemoteSettings(remote);
    assert.equal(getState().settings.dayStartMin, 480);
    assert.deepEqual(b.writes, []);
    updateSettings({ dayEndMin: 1200 });
    assert.equal(b.writes.length, 1);
    assert.equal(b.writes[0].art, 'einstellungen');
    if (b.writes[0].art === 'einstellungen') assert.deepEqual(b.writes[0].felder, [{ pfad: ['dayEndMin'], wert: 1200 }]);
  } finally { b.stop(); }
});

test('identische Snapshots verursachen kein Rendern, Speichern oder weiteres Diffing', () => {
  hydrate(initialState());
  const b = beobachten();
  try {
    const current = getState();
    for (let i=0;i<100;i++) {
      applyRemoteCollection('contexts', structuredClone(current.contexts));
      applyRemoteSettings(structuredClone(current.settings));
    }
    assert.equal(b.notifications, 0);
    assert.equal(getState(), current);
    assert.deepEqual(b.writes, []);
    // Echte lokale Erstellung bleibt unverändert.
    addShoppingItem({ name: 'Testartikel', quantity: 1 });
    assert.equal(getState().shopping.length, 1);
    assert.equal(b.writes.length, 1);
    assert.equal(b.writes[0].art, 'anlegen');
  } finally { b.stop(); }
});
