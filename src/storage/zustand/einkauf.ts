import { aenderung, aendertEtwas } from '../../domain/geaendert';
import { merkeGang, type GangId } from '../../domain/gaenge';
import { rememberPrice } from '../../domain/prices';
import type { ID, ShoppingItem } from '../../domain/types';
import { newId, set, inDenPapierkorb, sammle, wer } from './kern';

/* ------------------------------------------------------------- Einkaufsliste */

export type NewShoppingInput = {
  name: string;
  quantity?: number | null;
  unit?: string;
  estimatedCents?: number | null;
  note?: string;
  createdBy?: string | null;
};

export function addShoppingItem(input: NewShoppingInput): ShoppingItem {
  const item: ShoppingItem = {
    id: newId(),
    name: input.name.trim(),
    quantity: input.quantity ?? null,
    unit: input.unit ?? '',
    estimatedCents: input.estimatedCents ?? null,
    done: false,
    note: input.note ?? '',
    createdAt: new Date().toISOString(),
    doneAt: null,
    createdBy: input.createdBy ?? wer,
  };
  set((s) => ({
    ...s,
    shopping: [...s.shopping, item],
    settings:
      item.estimatedCents !== null
        ? {
            ...s.settings,
            priceMemory: rememberPrice(s.settings.priceMemory, item.name, item.estimatedCents),
          }
        : s.settings,
  }));
  return item;
}

export function addShoppingItems(inputs: NewShoppingInput[]): ShoppingItem[] {
  return inputs.map(addShoppingItem);
}

export function updateShoppingItem(id: ID, patch: Partial<ShoppingItem>) {
  set((s) => {
    const shopping = s.shopping.map((item) =>
      item.id === id
        ? { ...item, ...patch, ...(aendertEtwas(item, patch) ? aenderung(wer, 'geaendert') : {}) }
        : item,
    );
    const changed = shopping.find((item) => item.id === id);
    const learned =
      changed && changed.estimatedCents !== null
        ? rememberPrice(s.settings.priceMemory, changed.name, changed.estimatedCents)
        : s.settings.priceMemory;
    return {
      ...s,
      shopping,
      settings:
        learned === s.settings.priceMemory ? s.settings : { ...s.settings, priceMemory: learned },
    };
  });
}

/**
 * Ordnet einen Artikel einem Gang zu. Gemerkt wird je Artikel, nicht je
 * Eintrag: Wer „Hafermilch" einmal zu den Getränken legt, findet sie dort
 * auch beim nächsten Einkauf – und die andere Person ebenso.
 */
export function setShoppingGang(name: string, gang: GangId) {
  set((s) => {
    const gangMemory = merkeGang(s.settings.gangMemory, name, gang);
    return gangMemory === s.settings.gangMemory
      ? s
      : { ...s, settings: { ...s.settings, gangMemory } };
  });
}

export function toggleShoppingItem(id: ID) {
  set((s) => ({
    ...s,
    shopping: s.shopping.map((item) =>
      item.id === id
        ? item.done
          ? { ...item, done: false, doneAt: null, ...aenderung(wer, 'geaendert') }
          : { ...item, done: true, doneAt: new Date().toISOString(), ...aenderung(wer, 'gekauft') }
        : item,
    ),
  }));
}

export function deleteShoppingItem(id: ID) {
  set((s) => {
    const posten = s.shopping.find((item) => item.id === id);
    return {
      ...s,
      shopping: s.shopping.filter((item) => item.id !== id),
      trash: posten
        ? inDenPapierkorb(s, `Einkauf „${posten.name}"`, sammle(s, 'shopping', [posten]))
        : s.trash,
    };
  });
}

/**
 * Räumt nach dem Einkauf auf. Die Preise wandern vorher ins Gedächtnis –
 * sonst wäre mit dem Aufräumen auch das Wissen weg, was ein Artikel kostet.
 */
export function clearDoneShoppingItems() {
  set((s) => {
    let memory = s.settings.priceMemory;
    for (const item of s.shopping) {
      if (item.done && item.estimatedCents !== null) {
        memory = rememberPrice(memory, item.name, item.estimatedCents, item.doneAt ?? undefined);
      }
    }
    return {
      ...s,
      shopping: s.shopping.filter((item) => !item.done),
      settings:
        memory === s.settings.priceMemory ? s.settings : { ...s.settings, priceMemory: memory },
    };
  });
}

/*
 * Die Summenrechnung liegt in `domain/reference.ts`, weil sie jetzt auch
 * Richtwerte kennt – hier wäre sie am falschen Ort: der Speicher entscheidet
 * nicht, welcher Preis für eine Position gilt.
 */
