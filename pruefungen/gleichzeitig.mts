/*
 * Zwei Geräte ändern gleichzeitig – gegen den Firestore-Emulator.
 *
 * Bis hierher schrieb der Abgleich jeden geänderten Eintrag als Ganzes. Hakte
 * Svenja die Milch ab, während Luki die Menge änderte, war danach eines von
 * beidem weg. Ebenso im Preisgedächtnis: Es lag als ein Feld in den
 * Einstellungen, zwei neue Preise zur gleichen Zeit – einer blieb übrig.
 *
 * Diese Prüfung braucht den Emulator und läuft deshalb nicht in der CI
 * (dort laufen nur die *.mjs). Aufruf:
 *
 *   npx firebase emulators:start --only firestore --project tagesplaner-dev
 *   npx tsx pruefungen/gleichzeitig.mts
 *
 * Mit ALTER_STAND=1 schreibt sie wie vorher ganze Dokumente; dann fallen
 * „beide Felder bleiben stehen" und „beide Preise im Gedächtnis".
 */
import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, initializeFirestore, setDoc, terminate, type Firestore } from 'firebase/firestore';
import { schreibvorgaenge } from '../src/sync/aenderungen';
import { schreibeVorgang as neu } from '../src/sync/schreiben';
import type { Schreibvorgang } from '../src/sync/aenderungen';

/** Der alte Weg: ganzes Dokument, wie es auf diesem Gerät steht. */
const alt = async (db: Firestore, h: string, v: Schreibvorgang, ganz: AppState) => {
  if (v.art === 'einstellungen') return setDoc(doc(db, 'households', h, 'meta', 'settings'), ganz.settings);
  const ref = doc(db, 'households', h, v.sammlung, v.id);
  if (v.art === 'loeschen') return deleteDoc(ref);
  const eintrag = (ganz[v.sammlung] as Array<{ id: string }>).find((e) => e.id === v.id);
  return setDoc(ref, eintrag ?? {});
};
const ALT = process.env.ALTER_STAND === '1';

/** Hochladen, was zwischen zwei Ständen eines Geräts geändert wurde. */
const hochladen = (db: Firestore, vorher: AppState, nachher: AppState) =>
  Promise.all(schreibvorgaenge(vorher, nachher).map((v) => (ALT ? alt(db, H, v, nachher) : neu(db, H, v))));

import { SYNCED_COLLECTIONS, type AppState } from '../src/domain/types';

const client = (name: string, uid: string) => {
  const app = initializeApp({ projectId: 'tagesplaner-dev', apiKey: 'demo' }, name);
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: { user_id: uid, sub: uid } as never });
  return db;
};
const stand = (teile: object): AppState => {
  const s = { settings: { dayStartMin: 420, priceMemory: {} } } as unknown as AppState;
  for (const n of SYNCED_COLLECTIONS) (s[n] as unknown[]) = [];
  return { ...s, ...teile } as AppState;
};
let fehler = 0;
const pruefe = (t: string, ok: boolean, d = '') => { console.log(`${ok ? 'OK  ' : 'FEHL'} ${t} ${d}`); if (!ok) fehler++; };

const H = 'HAUS' + Date.now();
const luki = client('luki', 'u1');
const svenja = client('svenja', 'u2');
await setDoc(doc(luki, 'households', H), { members: ['u1'] });
await setDoc(doc(luki, 'households', H), { members: ['u1', 'u2'] });

const milch = { id: 'm', name: 'Milch', quantity: 1, done: false, note: 'Bio' };
const leer = stand({});
await hochladen(luki, leer, stand({ shopping: [milch] }));

// Beide ändern gleichzeitig vom selben Stand aus verschiedene Felder.
const basis = stand({ shopping: [milch] });
await Promise.all([
  hochladen(luki, basis, stand({ shopping: [{ ...milch, quantity: 3 }] })),
  hochladen(svenja, basis, stand({ shopping: [{ ...milch, done: true }] })),
]);
const nachher = (await getDoc(doc(luki, 'households', H, 'shopping', 'm'))).data();
pruefe('beide Felder bleiben stehen', nachher?.quantity === 3 && nachher?.done === true, JSON.stringify(nachher));

// Feld entfernen
const ohneNotiz = { ...milch, quantity: 3, done: true } as Record<string, unknown>;
delete ohneNotiz.note;
await hochladen(luki, stand({ shopping: [{ ...milch, quantity: 3, done: true }] }), stand({ shopping: [ohneNotiz] }));
const ohne = (await getDoc(doc(luki, 'households', H, 'shopping', 'm'))).data();
pruefe('entferntes Feld ist weg', ohne !== undefined && !('note' in ohne), JSON.stringify(ohne));

// Einstellungen: noch kein Dokument -> wird ganz angelegt
const s0 = stand({});
const s1 = { ...s0, settings: { ...s0.settings, priceMemory: { 'h.milch': { cents: 119 } } } } as AppState;
await hochladen(luki, s0, s1);
let st = (await getDoc(doc(luki, 'households', H, 'meta', 'settings'))).data();
pruefe('Einstellungen ganz angelegt', st?.dayStartMin === 420 && st?.priceMemory?.['h.milch']?.cents === 119, JSON.stringify(st));

// Gleichzeitig verschiedene Preise (Name mit Punkt)
const lp = { ...s1, settings: { ...s1.settings, priceMemory: { ...s1.settings.priceMemory, brot: { cents: 250 } } } } as AppState;
const sp = { ...s1, settings: { ...s1.settings, priceMemory: { ...s1.settings.priceMemory, 'käse 1.5': { cents: 399 } } } } as AppState;
await Promise.all([
  hochladen(luki, s1, lp),
  hochladen(svenja, s1, sp),
]);
st = (await getDoc(doc(luki, 'households', H, 'meta', 'settings'))).data();
pruefe('beide Preise im Gedächtnis', Object.keys(st?.priceMemory ?? {}).sort().join('|') === 'brot|h.milch|käse 1.5', JSON.stringify(st?.priceMemory));

// Gelöscht, während der andere ändert: Löschen gewinnt, kein Fehler, kein halber Eintrag
await hochladen(svenja, stand({ shopping: [ohneNotiz] }), stand({}));
let wurf = null;
try {
  await hochladen(luki, stand({ shopping: [ohneNotiz] }), stand({ shopping: [{ ...ohneNotiz, done: false }] }));
} catch (e) { wurf = e; }
const weg = await getDoc(doc(luki, 'households', H, 'shopping', 'm'));
pruefe('Löschen gewinnt ohne Fehler', wurf === null && !weg.exists(), String(wurf));

// Abgewiesener Schreibvorgang wirft (Grundlage für den Neuversuch)
const fremd = client('fremd', 'u9');
let abgewiesen = false;
try { await neu(fremd, H, { art: 'anlegen', sammlung: 'tasks', id: 't', daten: { id: 't' } }); } catch (e) { abgewiesen = (e as { code?: string }).code === 'permission-denied'; }
pruefe('Abweisung kommt als Fehler an', abgewiesen);

await Promise.all([terminate(luki), terminate(svenja), terminate(fremd)]);
console.log(fehler ? `${fehler} FEHLER` : 'alles grün');
process.exit(fehler ? 1 : 0);
