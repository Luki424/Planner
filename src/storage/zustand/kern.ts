import { useSyncExternalStore } from 'react';
import { gleich } from '../../sync/aenderungen';
import { today } from '../../domain/dates';
import { purge, type TrashEntry, type TrashItem } from '../../domain/trash';
import type { AppState, Context, Entity, ID, Settings, ShoppingItem, SyncedCollection } from '../../domain/types';

export const STATE_VERSION = 1;

export const newId = (): ID =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function initialState(): AppState {
  const work: Context = { id: newId(), name: 'Beruflich', color: '#3b82f6' };
  const personal: Context = { id: newId(), name: 'Privat', color: '#10b981' };
  return {
    version: STATE_VERSION,
    contexts: [work, personal],
    taskLists: [],
    tasks: [],
    blocks: [],
    series: [],
    shopping: [],
    members: [],
    absences: [],
    leaveYears: [],
    anniversaries: [],
    trips: [],
    tripItems: [],
    recipes: [],
    recipeIngredients: [],
    meals: [],
    expenses: [],
    recurringExpenses: [],
    receipts: [],
    trash: [],
    places: [],
    bucket: [],
    settings: {
      dayStartMin: 6 * 60,
      dayEndMin: 22 * 60,
      slotMin: 15,
      capacityMin: 8 * 60,
      priceMemory: {},
      gangMemory: {},
      ausgleiche: {},
      personalPhoto: null,
      personalCaption: '',
      bundesland: 'NW',
    },
  };
}

/*
 * Nur dieses Modul setzt `state` und `hydrated`. Die Bereichsmodule daneben
 * lesen sie über den Import, der in ES-Modulen immer den aktuellen Wert
 * zeigt; schreiben dürfen sie nur über `set`.
 */
export let state: AppState = initialState();
export let hydrated = false;
export type Aenderungsquelle = 'local' | 'remote';
const listeners = new Set<(quelle: Aenderungsquelle) => void>();

function emit(quelle: Aenderungsquelle = 'local') {
  for (const listener of listeners) listener(quelle);
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let persist: ((s: AppState) => void) | null = null;
let persistSync: ((s: AppState) => void) | null = null;

/** Wird einmalig beim Start gesetzt, damit der Store nichts über IndexedDB wissen muss. */
export function configurePersistence(fn: (s: AppState) => void, syncFn?: (s: AppState) => void) {
  persist = fn;
  persistSync = syncFn ?? null;
}

export function set(updater: (current: AppState) => AppState, quelle: Aenderungsquelle = 'local') {
  const next = updater(state);
  if (quelle === 'remote' && next === state) return;
  state = next;
  emit(quelle);
  if (!hydrated || !persist) return;
  if (saveTimer) clearTimeout(saveTimer);
  const snapshot = state;
  saveTimer = setTimeout(() => persist?.(snapshot), 250);
}

/**
 * Schreibt einen ausstehenden Stand sofort weg.
 *
 * Das Sichern ist um einige Hundert Millisekunden verzögert, damit nicht jeder
 * Tastendruck in die Datenbank geht. Wird der Tab in genau dieser Spanne
 * geschlossen oder weggewischt, wäre die letzte Änderung verloren – am Handy
 * passiert das leicht. Deshalb hängt die App diesen Aufruf an das Ausblenden
 * der Seite.
 */
export function flushPersistence() {
  if (!hydrated) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  // Zuerst synchron: der asynchrone Weg käme beim Abbau der Seite zu spät.
  persistSync?.(state);
  persist?.(state);
}

export function hydrate(loaded: AppState | null) {
  if (loaded && loaded.version === STATE_VERSION) {
    // Fehlende Felder aus späteren Versionen tolerant auffüllen.
    state = {
      ...initialState(),
      ...loaded,
      settings: {
        ...initialState().settings,
        ...loaded.settings,
        // Aus älteren Ständen fehlen diese Felder noch.
        priceMemory: loaded.settings?.priceMemory ?? {},
        gangMemory: loaded.settings?.gangMemory ?? {},
        ausgleiche: loaded.settings?.ausgleiche ?? {},
        personalPhoto: loaded.settings?.personalPhoto ?? null,
        personalCaption: loaded.settings?.personalCaption ?? '',
        bundesland: loaded.settings?.bundesland ?? 'NW',
      },
      // Zuordnungen gibt es erst seit "wer macht was"; ältere Stände haben sie nicht.
      tasks: (loaded.tasks ?? []).map((t) => ({
        ...t,
        memberIds: t.memberIds ?? [],
        listId: t.listId ?? null,
        // Ganztägig gibt es erst seit später; alles Ältere hatte eine Dauer.
        allDay: t.allDay ?? false,
      })),
      blocks: (loaded.blocks ?? []).map((b) => ({
        ...b,
        memberIds: b.memberIds ?? [],
        allDay: b.allDay ?? false,
      })),
      series: (loaded.series ?? []).map((s) => ({
        ...s,
        skipped: s.skipped ?? [],
        memberIds: s.memberIds ?? [],
        allDay: s.allDay ?? false,
      })),
      // Abgelaufenes fliegt beim Laden, nicht im Hintergrund: Ein Aufräumen,
      // das niemand angestoßen hat, ist schwer nachzuvollziehen.
      trash: purge(loaded.trash ?? [], today()),
      places: loaded.places ?? [],
      // Ältere Stände kennen die Bucketlist nicht – dann ist sie eben leer.
      bucket: loaded.bucket ?? [],
    };
  }
  hydrated = true;
  emit();
}

export function isHydrated() {
  return hydrated;
}

export function getState(): AppState {
  return state;
}

function subscribe(listener: (quelle: Aenderungsquelle) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Für Nicht-React-Hörer wie die Sync-Schicht. */
export function subscribeToStore(listener: (quelle: Aenderungsquelle) => void): () => void {
  return subscribe(listener);
}

/**
 * Übernimmt eine Sammlung so, wie sie auf dem Server steht.
 * Der Server ist bei aktiver Synchronisation die Wahrheit; Firestore liefert
 * eigene, noch nicht bestätigte Änderungen bereits in seinen Momentaufnahmen
 * mit, sodass dabei nichts Lokales verloren geht.
 */
export function applyRemoteCollection(name: SyncedCollection, entities: Array<{ id: ID }>) {
  // Firestore liefert Dokumente in Schlüsselreihenfolge, also praktisch
  // zufällig. Ohne feste Sortierung stünden Bereiche und Einträge auf jedem
  // Gerät anders – und "der erste Bereich" wäre mal Privat, mal Beruflich.
  const ordered =
    name === 'contexts'
      ? [...(entities as Context[])].sort(byName)
      : name === 'shopping'
        ? [...(entities as ShoppingItem[])].sort(byCreatedAt)
        : entities;
  // Dokumente, die ein Gerät mit älterem Stand geschrieben hat, führen noch
  // keine Zuordnung. Ohne dieses Auffüllen käme sie als undefined zurück.
  const normalized =
    name === 'tasks' || name === 'blocks' || name === 'series'
      ? ordered.map((e) => ({ ...e, memberIds: (e as { memberIds?: ID[] }).memberIds ?? [] }))
      : ordered;
  // Gleiche Momentaufnahmen (auch die eigenen Firestore-Echos) sind keine Änderung.
  // Eingehende echte Änderungen bleiben sichtbar und werden weiterhin gespeichert.
  set((s) => gleich(s[name], normalized) ? s : ({ ...s, [name]: normalized as AppState[SyncedCollection] }), 'remote');
}

export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'de');

const byCreatedAt = (a: { createdAt: string }, b: { createdAt: string }) =>
  a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;

export function applyRemoteSettings(settings: Settings) {
  set((s) => {
    const next = {
      ...s.settings,
      ...settings,
      priceMemory: settings.priceMemory ?? {},
      gangMemory: settings.gangMemory ?? {},
      ausgleiche: settings.ausgleiche ?? {},
      personalPhoto: settings.personalPhoto ?? null,
      personalCaption: settings.personalCaption ?? '',
      bundesland: settings.bundesland ?? 'NW',
    };
    return gleich(s.settings, next) ? s : { ...s, settings: next };
  }, 'remote');
}

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/* --------------------------------------------------------------- Papierkorb */

/*
 * Die letzte Löschung *auf diesem Gerät*.
 *
 * Bewusst nicht im Zustand: Sie wird weder gespeichert noch abgeglichen.
 * Der Streifen „Rückgängig" soll dort auftauchen, wo jemand danebengetippt
 * hat – nicht auf dem anderen Handy, wo er nur verwirrt.
 */
let letzteLoeschung: { id: ID; at: number } | null = null;
const loeschHoerer = new Set<() => void>();

function loeschungMelden(id: ID | null) {
  letzteLoeschung = id ? { id, at: Date.now() } : null;
  for (const h of loeschHoerer) h();
}

/** Für den Rückgängig-Streifen. */
export function useLastDeletion(): { id: ID; at: number } | null {
  return useSyncExternalStore(
    (listener) => {
      loeschHoerer.add(listener);
      return () => {
        loeschHoerer.delete(listener);
      };
    },
    () => letzteLoeschung,
    () => letzteLoeschung,
  );
}

/**
 * Wer gerade angemeldet ist – gesetzt von der Sync-Schicht, sonst null.
 * Steht am Papierkorb-Eintrag und an allem, was von Hand angelegt wird
 * (Aufgaben, feste Termine, Einkäufe), damit der andere sieht, was neu ist.
 */
export let wer: string | null = null;
export function setTrashAuthor(name: string | null) {
  wer = name;
}

/**
 * Legt Gelöschtes in den Papierkorb und meldet es als letzte Löschung.
 *
 * Aufgerufen aus den `delete…`-Funktionen, nicht von außen: Was in den
 * Papierkorb wandert, entscheidet die Stelle, die auch weiß, was
 * zusammengehört.
 */
export function inDenPapierkorb(s: AppState, label: string, items: TrashItem[]): TrashEntry[] {
  if (items.length === 0) return s.trash;
  const jetzt = new Date();
  const eintrag: TrashEntry = {
    id: newId(),
    label,
    items,
    deletedOn: today(),
    deletedAt: jetzt.toISOString(),
    deletedBy: wer,
  };
  // Erst nach dem Setzen melden, sonst zeigte der Streifen auf nichts.
  queueMicrotask(() => loeschungMelden(eintrag.id));
  return purge([eintrag, ...s.trash], eintrag.deletedOn);
}

/** Kurzform: Einträge einer Sammlung als Papierkorb-Posten. */
export function sammle<K extends SyncedCollection>(
  _s: AppState,
  collection: K,
  entities: Entity[],
): TrashItem[] {
  return entities.map((entity) => ({ collection, entity }));
}

/** Holt einen Eintrag samt allem, was mit ihm ging, zurück. */
export function restoreFromTrash(id: ID) {
  set((s) => {
    const eintrag = s.trash.find((e) => e.id === id);
    if (!eintrag) return s;
    const next: AppState = { ...s, trash: s.trash.filter((e) => e.id !== id) };
    for (const { collection, entity } of eintrag.items) {
      const vorhanden = next[collection] as Entity[];
      // Doppelt zurückholen darf nichts verdoppeln – etwa wenn zwei Geräte
      // gleichzeitig auf „Rückgängig" tippen.
      if (vorhanden.some((e) => e.id === entity.id)) continue;
      (next[collection] as Entity[]) = [...vorhanden, entity];
    }
    return next;
  });
  loeschungMelden(null);
}

export function deleteFromTrash(id: ID) {
  set((s) => ({ ...s, trash: s.trash.filter((e) => e.id !== id) }));
  if (letzteLoeschung?.id === id) loeschungMelden(null);
}

export function emptyTrash() {
  set((s) => ({ ...s, trash: [] }));
  loeschungMelden(null);
}
