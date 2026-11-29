import { today } from '../../domain/dates';
import type { BucketItem, ID, Place } from '../../domain/types';
import { newId, state, set } from './kern';

/* ------------------------------------------------------------- Standorte */

/**
 * Den eigenen Standort melden – genau einen Eintrag je Person.
 *
 * Kein Verlauf: Der vorherige Eintrag wird ersetzt, nicht ergänzt. „Wo bist
 * du gerade" ist etwas anderes als eine Spur der letzten Wochen, und eine
 * Spur wäre nicht mehr wegzubekommen.
 */
/* ------------------------------------------------------------ Bucketlist */

/**
 * Anlegen, ändern, abhaken, löschen.
 *
 * Abhaken setzt das Datum – und Wiederaufmachen nimmt es zurück. Ein Eintrag,
 * der als „geschafft" dasteht, aber kein Datum trägt, wäre eine halbe Angabe;
 * genau die Zeile „geschafft im Juni 2026" ist der Ertrag einer Bucketlist.
 */
export function addBucketItem(input: {
  title: string;
  note?: string;
  targetYear?: number | null;
  memberIds?: ID[];
}): BucketItem {
  const item: BucketItem = {
    id: newId(),
    title: input.title.trim(),
    note: input.note?.trim() ?? '',
    targetYear: input.targetYear ?? null,
    memberIds: input.memberIds ?? [],
    done: false,
    doneAt: null,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, bucket: [...s.bucket, item] }));
  return item;
}

export function updateBucketItem(id: ID, patch: Partial<Omit<BucketItem, 'id'>>) {
  set((s) => ({
    ...s,
    bucket: s.bucket.map((i) => (i.id === id ? { ...i, ...patch } : i)),
  }));
}

export function toggleBucketItem(id: ID) {
  set((s) => ({
    ...s,
    bucket: s.bucket.map((i) =>
      i.id === id
        ? {
            ...i,
            done: !i.done,
            /*
             * Der Tag in Ortszeit. `toISOString()` rechnet in UTC – wer an
             * Silvester kurz nach Mitternacht abhakt, bekäme damit den 31.12.
             * und „geschafft im Dezember" statt „im Januar".
             */
            doneAt: i.done ? null : today(),
          }
        : i,
    ),
  }));
}

export function deleteBucketItem(id: ID) {
  set((s) => ({ ...s, bucket: s.bucket.filter((i) => i.id !== id) }));
}

export function reportPlace(input: {
  memberId: ID;
  lat: number;
  lon: number;
  accuracyM: number;
  manual?: boolean;
}): Place {
  const vorhandener = state.places.find((p) => p.memberId === input.memberId);
  const place: Place = {
    // Die Kennung bleibt, damit der Abgleich ein Ändern sieht und kein Anlegen.
    id: vorhandener?.id ?? newId(),
    memberId: input.memberId,
    lat: input.lat,
    lon: input.lon,
    accuracyM: input.accuracyM,
    at: new Date().toISOString(),
    manual: Boolean(input.manual),
  };
  set((s) => ({
    ...s,
    places: [...s.places.filter((p) => p.memberId !== input.memberId), place],
  }));
  return place;
}

/**
 * Den eigenen Standort zurücknehmen.
 *
 * Gehört zum Abschalten dazu: Wer nicht mehr teilt, will nicht, dass der
 * letzte Punkt stehen bleibt. Ohne das wäre „aus" nur „ab jetzt nichts
 * Neues mehr".
 */
export function clearPlace(memberId: ID) {
  set((s) => ({ ...s, places: s.places.filter((p) => p.memberId !== memberId) }));
}
