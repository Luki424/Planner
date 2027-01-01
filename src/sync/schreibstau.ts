/**
 * Notbremse gegen einen Schreibstau in der Firestore-Ablage des Geräts.
 *
 * Firestore hebt jeden unbestätigten Schreibvorgang in IndexedDB auf und
 * schickt ihn so lange, bis der Server ihn annimmt. Ein erschöpftes Kontingent
 * gilt dabei als vorübergehend: Nichts wird verworfen – auch nicht durch ein
 * App-Update. Die Rückkopplung vor #82 hat so auf einem Rechner rund 1,8
 * Millionen Stapel hinterlassen (dieselben vier Termine, abwechselnd gelöscht
 * und neu gesetzt), die nach jedem Zurücksetzen das Tageskontingent auffraßen.
 *
 * Verworfen wird nur, was nachweislich nichts mehr bewirkt: ein Einzelschreiber,
 * auf den für dasselbe Dokument ein bedingungsloses Setzen oder Löschen folgt.
 * Der Endstand ist derselbe, echte Änderungen gehen weiterhin hinaus.
 *
 * Greift in das Ablageformat des SDK ein (`mutations`, `documentMutations`,
 * Firestore 4.x) und muss laufen, **bevor** Firestore die Ablage öffnet.
 */
export type StauMutation = {
  update?: { name: string; fields?: unknown };
  delete?: string;
  updateMask?: unknown;
  updateTransforms?: unknown[];
  currentDocument?: unknown;
};
export type Stapel = { batchId: number; userId: string; mutations: StauMutation[] };

/** So viele offene Stapel sind im Alltag unerreichbar; darunter bleibt alles liegen. */
const GRENZE = 1000;

/** `households/…` – so steht ein Dokument im Schreibvorgang wie im Index. */
const pfadAusName = (name: string) => name.slice(name.indexOf('/documents/') + '/documents/'.length);

export function dokumentPfad(kodiert: string): string {
  return kodiert.split('\u0001\u0001').filter(Boolean).join('/');
}

const dokument = (userId: string, pfad: string) => `${userId}\n${pfad}`;

/** Nimmt die Stapel in aufsteigender Reihenfolge entgegen. */
export function stauSammler() {
  const jeDokument = new Map<string, number[]>();
  const sammelstapel: Stapel[] = [];
  const ueberschrieben = new Map<string, number>();
  let gesamt = 0;

  return {
    dazu(stapel: Stapel) {
      gesamt += 1;
      const [m] = stapel.mutations;
      const name = m?.delete ?? m?.update?.name;
      if (stapel.mutations.length !== 1 || !name) {
        sammelstapel.push(stapel);
        return;
      }
      const key = dokument(stapel.userId, pfadAusName(name));
      const ganz = !m.updateMask && !m.updateTransforms?.length && !m.currentDocument;
      if (ganz) {
        jeDokument.set(key, [stapel.batchId]);
        ueberschrieben.set(key, stapel.batchId);
        return;
      }
      const liste = jeDokument.get(key);
      if (liste) liste.push(stapel.batchId);
      else jeDokument.set(key, [stapel.batchId]);
    },
    ergebnis() {
      const behalten = [...jeDokument.values()].flat();
      for (const s of sammelstapel) behalten.push(s.batchId);
      behalten.sort((a, b) => a - b);
      return { behalten, verworfen: gesamt - behalten.length, ueberschrieben, sammelstapel };
    },
  };
}

const anfrage = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** Öffnet nur, was schon da ist – eine leer angelegte Ablage würde das SDK stolpern lassen. */
function vorhandeneAblage(name: string): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => r.transaction?.abort();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => resolve(null);
    r.onblocked = () => resolve(null);
  });
}

export async function raeumeSchreibstau(
  projektId: string,
  beiBeginn?: () => void,
  grenze = GRENZE,
): Promise<{ behalten: number; verworfen: number } | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await vorhandeneAblage(`firestore/[DEFAULT]/${projektId}/main`);
  if (!db) return null;
  try {
    const stores = ['mutations', 'documentMutations'];
    if (!stores.every((s) => db.objectStoreNames.contains(s))) return null;
    const offen = await anfrage(db.transaction('mutations').objectStore('mutations').count());
    if (offen <= grenze) return null;
    beiBeginn?.();

    // Eine einzige Transaktion: entweder ganz aufgeräumt oder gar nicht.
    const tx = db.transaction(stores, 'readwrite');
    const fertig = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    const mutations = tx.objectStore('mutations');
    const index = tx.objectStore('documentMutations');

    const sammler = stauSammler();
    for (let ab = 0; ; ) {
      const stapel = await anfrage<Stapel[]>(mutations.getAll(IDBKeyRange.lowerBound(ab), 10_000));
      if (stapel.length === 0) break;
      for (const s of stapel) sammler.dazu(s);
      ab = stapel[stapel.length - 1].batchId + 1;
    }
    const { behalten, verworfen, ueberschrieben, sammelstapel } = sammler.ergebnis();

    // Alles zwischen zwei behaltenen Stapeln in einem Zug.
    let ab = 0;
    for (const id of behalten) {
      if (id > ab) mutations.delete(IDBKeyRange.bound(ab, id, false, true));
      ab = id + 1;
    }

    // Der Index ist nach Dokument sortiert: je Dokument ein Bereich, dann weiterspringen.
    const kodiert = new Map<string, IDBValidKey>();
    await new Promise<void>((resolve, reject) => {
      const r = index.openKeyCursor();
      r.onerror = () => reject(r.error);
      r.onsuccess = () => {
        const cursor = r.result;
        if (!cursor) return resolve();
        const [userId, pfad, batchId] = cursor.primaryKey as [string, string, number];
        const key = dokument(userId, dokumentPfad(pfad));
        kodiert.set(key, pfad);
        const bis = ueberschrieben.get(key);
        if (bis === undefined || batchId >= bis) return cursor.continue();
        index.delete(IDBKeyRange.bound([userId, pfad, batchId], [userId, pfad, bis], false, true));
        cursor.continue([userId, pfad, bis]);
      };
    });
    // Sammelstapel bleiben – ihre Indexeinträge dürfen nicht im Bereich mit verschwinden.
    for (const s of sammelstapel) {
      for (const m of s.mutations) {
        const name = m.delete ?? m.update?.name;
        if (!name) continue;
        const pfad = kodiert.get(dokument(s.userId, pfadAusName(name)));
        if (pfad !== undefined) index.put({}, [s.userId, pfad, s.batchId]);
      }
    }

    await fertig;
    return { behalten: behalten.length, verworfen };
  } finally {
    db.close();
  }
}
