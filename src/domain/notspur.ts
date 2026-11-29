import type { AppState, Receipt } from './types';
import type { TrashEntry } from './trash';

/**
 * Die Notspur beim Ausblenden – schlank, damit sie in localStorage passt.
 *
 * IndexedDB schreibt asynchron. Wird der Tab gleich danach geschlossen oder
 * weggewischt, bricht die Transaktion ab, und die letzte Änderung ist weg.
 * Deshalb legt die App beim Ausblenden zusätzlich einen synchronen Spiegel
 * in localStorage ab.
 *
 * Dieser Spiegel war lange der *ganze* Stand – samt Belegbildern, die je bis
 * zu einem halben Megabyte wiegen. localStorage fasst je nach Browser fünf
 * bis zehn Megabyte, und zwar Zeichen in UTF-16. Ab einer Handvoll Belege
 * schlug das Schreiben fehl, die Ausnahme wurde geschluckt, und die Notspur
 * tat nichts mehr. Niemand hat es gemerkt, weil sie nur in dem einen
 * Augenblick gebraucht wird, in dem man nicht hinsieht.
 *
 * Jetzt lässt der Spiegel die Bilder aus und setzt an ihre Stelle eine Marke.
 * Bilder ändern sich praktisch nie in der letzten Viertelsekunde vor dem
 * Schließen; was sich ändert, sind Häkchen, Titel, Zeiten. Beim Laden holt
 * `zusammenfuehren` die Bilder aus der regulären Ablage zurück.
 */

/** Steht im Spiegel dort, wo ein Bild ausgelassen wurde. Kein Bild beginnt so. */
export const BILD_AUSGELASSEN = 'notspur:bild-ausgelassen';

const ohneBild = (r: Receipt): Receipt => ({ ...r, image: BILD_AUSGELASSEN });

const istBeleg = (collection: string, entity: unknown): entity is Receipt =>
  collection === 'receipts' &&
  typeof entity === 'object' &&
  entity !== null &&
  typeof (entity as Receipt).image === 'string';

/** Der Stand ohne Bilder – für den synchronen Spiegel. */
export function verschlanke(state: AppState): AppState {
  return {
    ...state,
    receipts: state.receipts.map(ohneBild),
    trash: state.trash.map((eintrag) => ({
      ...eintrag,
      items: eintrag.items.map((item) =>
        istBeleg(item.collection, item.entity) ? { ...item, entity: ohneBild(item.entity) } : item,
      ),
    })),
    settings: {
      ...state.settings,
      personalPhoto: state.settings.personalPhoto ? BILD_AUSGELASSEN : null,
    },
  };
}

/** Alle Belegbilder eines Standes nach Beleg-Id – lebende und gelöschte. */
function bilderNachId(state: AppState | null): Map<string, string> {
  const bilder = new Map<string, string>();
  if (!state) return bilder;
  for (const r of state.receipts ?? []) {
    if (r.image && r.image !== BILD_AUSGELASSEN) bilder.set(r.id, r.image);
  }
  for (const eintrag of state.trash ?? []) {
    for (const item of eintrag.items ?? []) {
      if (istBeleg(item.collection, item.entity) && item.entity.image !== BILD_AUSGELASSEN) {
        bilder.set(item.entity.id, item.entity.image);
      }
    }
  }
  return bilder;
}

/**
 * Führt den Spiegel mit der regulären Ablage zusammen.
 *
 * Der Spiegel ist der jüngere Stand und gewinnt in allem – außer bei den
 * Bildern, die er nicht hat. Die kommen aus `regulaer`, gesucht über die
 * Beleg-Id, egal ob der Beleg dort noch lebt oder schon im Papierkorb liegt:
 * Wer in der letzten Viertelsekunde einen Beleg gelöscht hat, findet ihn so
 * mitsamt Bild im Papierkorb wieder.
 *
 * Findet sich ein Bild nirgends, ist der Beleg in genau dieser Spanne
 * angelegt worden und sein Bild hat die Ablage nie erreicht. Dann fällt der
 * Beleg weg – die Ausgabe bleibt gebucht. Ein Beleg ohne Bild wäre ein
 * kaputtes Bild in der Kasse, und das hilft niemandem.
 */
export function zusammenfuehren(spiegel: AppState, regulaer: AppState | null): AppState {
  const bilder = bilderNachId(regulaer);

  const mitBild = (r: Receipt): Receipt | null => {
    if (r.image !== BILD_AUSGELASSEN) return r;
    const bild = bilder.get(r.id);
    return bild ? { ...r, image: bild } : null;
  };

  const receipts = (spiegel.receipts ?? [])
    .map(mitBild)
    .filter((r): r is Receipt => r !== null);

  const trash: TrashEntry[] = [];
  for (const eintrag of spiegel.trash ?? []) {
    const items = [];
    for (const item of eintrag.items ?? []) {
      if (!istBeleg(item.collection, item.entity)) {
        items.push(item);
        continue;
      }
      const beleg = mitBild(item.entity);
      if (beleg) items.push({ ...item, entity: beleg });
    }
    if (items.length > 0) trash.push({ ...eintrag, items });
  }

  const foto = spiegel.settings?.personalPhoto;
  const personalPhoto =
    foto === BILD_AUSGELASSEN ? (regulaer?.settings?.personalPhoto ?? null) : (foto ?? null);

  return {
    ...spiegel,
    receipts,
    trash,
    settings: { ...spiegel.settings, personalPhoto },
  };
}
