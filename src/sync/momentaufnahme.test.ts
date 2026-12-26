import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestaetigungsstand, ersterStand, sammlungAnwenden } from './momentaufnahme';

const server = { fromCache: false, hasPendingWrites: false };
const cache = { fromCache: true, hasPendingWrites: false };
const pending = { fromCache: false, hasPendingWrites: true };

test('only confirmed server emptiness causes initial upload; cache absence never does', () => {
  assert.equal(ersterStand(false, true, true, cache), 'warten');
  assert.equal(ersterStand(false, true, true, pending), 'warten');
  assert.equal(ersterStand(false, true, true, server), 'senden');
  assert.equal(ersterStand(false, true, false, server), 'uebernehmen');
  assert.equal(ersterStand(false, false, true, cache), 'uebernehmen');
  assert.equal(ersterStand(true, true, true, server), 'uebernehmen');
});
test('confirmation requires all collections; pending writes or disconnected cache cancel it', () => {
  const s = bestaetigungsstand(['blocks','settings']);
  assert.equal(s.aktualisieren('blocks', server), true);
  assert.equal(s.aktualisieren('settings', cache), true);
  assert.equal(s.aktualisieren('settings', server), false);
  assert.equal(s.aktualisieren('blocks', pending), true);
  assert.equal(s.aktualisieren('settings', server), true);
  assert.equal(s.aktualisieren('blocks', server), false);
  assert.equal(s.aktualisieren('blocks', cache), true);
});

test('metadata-only confirmation never reapplies old collections after initial data', () => {
  assert.equal(sammlungAnwenden(false, 0), true);
  assert.equal(sammlungAnwenden(true, 0), false);
  assert.equal(sammlungAnwenden(true, 1), true);
});