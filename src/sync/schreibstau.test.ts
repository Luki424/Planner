import assert from 'node:assert/strict';
import { beforeEach, describe, test, type TestContext } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  deleteDoc,
  disableNetwork,
  doc,
  getDocFromCache,
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
  setDoc,
  terminate,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { raeumeSchreibstau, stauSammler, type Stapel, type StauMutation } from './schreibstau';

const DOCS = 'projects/p/databases/(default)/documents/households/H/';
const name = (id: string) => `${DOCS}blocks/${id}`;
const setze = (id: string, wert = 1): StauMutation => ({
  update: { name: name(id), fields: { wert } },
});
const loesche = (id: string): StauMutation => ({ delete: name(id) });
const aendere = (id: string, wert: number): StauMutation => ({
  update: { name: name(id), fields: { geaendert: wert } },
  updateMask: { fieldPaths: ['geaendert'] },
  currentDocument: { exists: true },
});

/**
 * Was liegen bleibt. Die ersten zehn Stapel je Konto sind ohnehin tabu; ein
 * Vorlauf nimmt diese Plätze ein, damit hier die eigentliche Regel zählt.
 */
function behalten(stapel: Stapel[]) {
  const s = stauSammler();
  let nr = -1000;
  for (const userId of new Set(stapel.map((b) => b.userId))) {
    for (let i = 0; i < 10; i++)
      s.dazu({ batchId: nr++, userId, mutations: [setze(`vorlauf${i}`)] });
  }
  for (const b of stapel) s.dazu(b);
  return s.ergebnis().behalten.filter((id) => id > 0);
}
const reihe = (...m: Array<StauMutation | StauMutation[]>): Stapel[] =>
  m.map((x, i) => ({ batchId: i + 1, userId: 'u', mutations: [x].flat() }));

describe('was überholt ist', () => {
  test('die Rückkopplung (4 Blöcke löschen und neu setzen) schrumpft auf einen Stapel je Block', () => {
    const runde = [...'abcd'].map((id) => loesche(id)).concat([...'abcd'].map((id) => setze(id)));
    const stau = reihe(...Array.from({ length: 1000 }, () => runde).flat());
    assert.equal(stau.length, 8000);
    assert.deepEqual(behalten(stau), [7997, 7998, 7999, 8000]);
  });

  test('echte Änderungen bleiben: was nach dem letzten Überschreiben kommt, geht mit', () => {
    // 1 überholt, 2 überholt, 3 letzter Ganzschreiber, 4 Änderung danach; 5 nur Änderungen.
    assert.deepEqual(
      behalten(
        reihe(
          setze('a'),
          aendere('a', 2),
          setze('a', 3),
          aendere('a', 4),
          aendere('b', 1),
          aendere('b', 2),
        ),
      ),
      [3, 4, 5, 6],
    );
  });

  test('bedingte Schreiber überholen nichts', () => {
    const bedingt = { ...setze('a'), currentDocument: { exists: false } };
    const umgerechnet = { ...setze('a'), updateTransforms: [{}] };
    assert.deepEqual(behalten(reihe(setze('a'), bedingt, umgerechnet)), [1, 2, 3]);
  });

  test('ein zu großes Set überholt nichts: Der Server lehnt es ab', () => {
    const zuGross: StauMutation = {
      update: { name: name('a'), fields: { titel: 'x'.repeat(1_048_577) } },
    };
    // Die gültige Löschung davor bleibt stehen …
    assert.deepEqual(behalten(reihe(loesche('a'), zuGross)), [1, 2]);
    // … und ein normales Set davor ebenso.
    assert.deepEqual(behalten(reihe(setze('a'), zuGross)), [1, 2]);
  });

  test('die dokumentierte Speichergröße zählt, nicht die JSON-Länge', () => {
    // Als JSON 1.048.563 Byte (unter 1 MiB), nach Firestore-Rechnung 1.048.659 –
    // die 32 leeren Maps in der Liste wiegen je 32 Byte.
    const maps = Array.from({ length: 32 }, () => ({ mapValue: { fields: {} } }));
    const knapp: StauMutation = {
      update: {
        name: name('a'),
        fields: {
          titel: { stringValue: 'x'.repeat(1_047_556) },
          k: { arrayValue: { values: maps } },
        },
      },
    };
    assert.ok(JSON.stringify(knapp.update).length < 1_048_576);
    assert.deepEqual(behalten(reihe(loesche('a'), knapp)), [1, 2]);
  });

  test('ein Feldname über 1.500 Byte überholt nichts', () => {
    const zuLang: StauMutation = {
      update: { name: name('a'), fields: { ['f'.repeat(1_501)]: { stringValue: 'x' } } },
    };
    assert.deepEqual(behalten(reihe(loesche('a'), zuLang)), [1, 2]);
  });

  test('ein zu großer Feldwert überholt nichts (1 MiB − 89)', () => {
    const zuGross: StauMutation = {
      update: { name: name('a'), fields: { t: { stringValue: 'x'.repeat(1_048_488) } } },
    };
    assert.deepEqual(behalten(reihe(loesche('a'), zuGross)), [1, 2]);
  });

  test('ein zu langer Feldpfad überholt nichts', () => {
    const a = 'a'.repeat(800);
    const b = 'b'.repeat(700); // zusammen mit dem Punkt 1.501 Byte
    const tief: StauMutation = {
      update: {
        name: name('a'),
        fields: { [a]: { mapValue: { fields: { [b]: { stringValue: 'x' } } } } },
      },
    };
    assert.deepEqual(behalten(reihe(loesche('a'), tief)), [1, 2]);
  });

  test('zu tief verschachtelt überholt nichts', () => {
    let wert: Record<string, unknown> = { stringValue: 'x' };
    for (let i = 0; i < 22; i += 1) wert = { mapValue: { fields: { e: wert } } };
    const tief: StauMutation = { update: { name: name('a'), fields: { oben: wert } } };
    assert.deepEqual(behalten(reihe(loesche('a'), tief)), [1, 2]);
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

  test('über einen Sammelstapel hinweg wird nichts verworfen: Er braucht den Stand davor', () => {
    // Ohne Stapel 1 gäbe es a nicht, der Sammelstapel 2 fiele ganz durch und b wäre verloren.
    assert.deepEqual(
      behalten(reihe(setze('a'), [aendere('a', 2), setze('b')], loesche('a'))),
      [1, 2, 3],
    );
  });

  test('ein Sammelstapel mitten im Stau hält das Aufräumen davor und danach nicht auf', () => {
    const stau = reihe(
      loesche('a'),
      setze('a'),
      [setze('a'), setze('b')],
      loesche('a'),
      setze('a'),
      loesche('a'),
    );
    assert.deepEqual(behalten(stau), [2, 3, 6]);
  });

  test('der Haushalt selbst bleibt liegen: An ihm hängen die Zugriffsregeln der übrigen Schreiber', () => {
    const haushalt: StauMutation = {
      update: { name: DOCS.slice(0, -1), fields: { members: ['u'] } },
    };
    assert.deepEqual(behalten(reihe(haushalt, setze('a'), haushalt)), [1, 2, 3]);
  });

  test('die ersten zehn Stapel je Konto bleiben: Ein anderer Tab hat sie womöglich schon im Versand', () => {
    const s = stauSammler();
    for (const b of reihe(...Array.from({ length: 30 }, (_, i) => setze('a', i)))) s.dazu(b);
    assert.deepEqual(s.ergebnis().behalten, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 30]);
  });

  test('Unbekanntes bricht ab, statt es zu verwerfen', () => {
    const s = stauSammler();
    assert.throws(
      () => s.dazu({ batchId: 1, userId: 'u', mutations: [{ verify: name('a') } as StauMutation] }),
      /Unbekannt/,
    );
    assert.throws(() => s.dazu({ batchId: 1, userId: 'u', mutations: [] }), /Unbekannt/);
  });

  test('am Server kommt mit und ohne Bereinigung dasselbe an', () => {
    let zufall = 7;
    const naechste = (n: number) => (zufall = (zufall * 48271) % 2147483647) % n;
    /** Wie der Server: Ein Stapel gilt ganz oder gar nicht. */
    const anwenden = (anfang: string[], stapel: Stapel[]) => {
      let stand = new Map<string, object>(anfang.map((id) => [name(id), { alt: true }]));
      const abgelehnt: number[] = [];
      for (const { batchId, mutations } of stapel) {
        const neu = new Map(stand);
        const gilt = mutations.every((m) => {
          const ziel = m.delete ?? m.update!.name;
          if (m.currentDocument && !neu.has(ziel)) return false;
          if (m.delete) neu.delete(ziel);
          else
            neu.set(ziel, {
              ...(m.updateMask ? neu.get(ziel) : {}),
              ...(m.update!.fields as object),
            });
          return true;
        });
        if (gilt) stand = neu;
        else abgelehnt.push(batchId);
      }
      return { stand: [...stand].sort(), abgelehnt };
    };
    let verworfen = 0;
    for (let lauf = 0; lauf < 1000; lauf++) {
      const einer = (i: number) => {
        const id = 'abc'[naechste(3)];
        return [setze(id, i), loesche(id), aendere(id, i)][naechste(3)];
      };
      const stau = reihe(
        ...Array.from({ length: 40 }, (_, i) => (naechste(8) ? einer(i) : [einer(i), einer(i)])),
      );
      const ids = new Set(behalten(stau));
      verworfen += stau.length - ids.size;
      const anfang = [...'abc'].filter(() => naechste(2));
      const ohne = anwenden(anfang, stau);
      const mit = anwenden(
        anfang,
        stau.filter((b) => ids.has(b.batchId)),
      );
      assert.deepEqual(mit.stand, ohne.stand);
      // Auch jeder einzelne behaltene Stapel gelingt oder scheitert wie zuvor.
      assert.deepEqual(
        mit.abgelehnt,
        ohne.abgelehnt.filter((id) => ids.has(id)),
      );
    }
    assert.ok(verworfen > 10_000, `nur ${verworfen} verworfen – der Vergleich prüft sonst nichts`);
  });
});

/*
 * Ab hier schreibt das echte SDK in eine IndexedDB im Arbeitsspeicher. So wird
 * gegen sein Ablageformat geprüft und nicht gegen unsere Vorstellung davon.
 * Ohne den Schalter kennt es in Node kein `window` und damit keine Abmeldung.
 */
process.env.USE_MOCK_PERSISTENCE = 'YES';
const merker = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => merker.get(k) ?? null,
  setItem: (k: string, v: string) => void merker.set(k, v),
  removeItem: (k: string) => void merker.delete(k),
};
Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true });
let beimVerlassen = () => {};
Object.assign(globalThis, {
  window: {
    localStorage,
    addEventListener: (_: 'pagehide', f: () => void) => void (beimVerlassen = f),
    removeEventListener() {},
  },
});

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  merker.clear();
});

const ABLAGE = 'firestore/[DEFAULT]/probe/';
const MINUTE = 60_000;
const block = (db: Firestore, id: string) => doc(db, 'households', 'H', 'blocks', id);

/** Ein Tab mit dem echten SDK, ohne Netz. Die Zusagen bleiben offen, wie bei erschöpftem Kontingent. */
async function imTab(arbeit: (db: Firestore) => unknown) {
  const app = initializeApp({ projectId: 'probe', apiKey: 'x', appId: 'x' });
  const db = initializeFirestore(app, {
    host: '127.0.0.1:1',
    ssl: false,
    localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({}) }),
  });
  await disableNetwork(db);
  try {
    await arbeit(db);
  } finally {
    await terminate(db);
    await deleteApp(app);
  }
}

/** `paare` Runden löschen und neu setzen: die Rückkopplung im Kleinen. */
function schleife(db: Firestore, id: string, paare: number) {
  for (let i = 1; i <= paare; i++) {
    void deleteDoc(block(db, id));
    void setDoc(block(db, id), { wert: i });
  }
}

const warte = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

async function inAblage<T>(arbeit: (tx: IDBTransaction) => Promise<T>): Promise<T> {
  const db = await warte(indexedDB.open(`${ABLAGE}main`));
  try {
    return await arbeit(
      db.transaction(['owner', 'clientMetadata', 'mutations', 'documentMutations'], 'readwrite'),
    );
  } finally {
    db.close();
  }
}

const stand = () =>
  inAblage(async (tx) => ({
    stapel: (await warte(tx.objectStore('mutations').getAll())) as Stapel[],
    index: (await warte(tx.objectStore('documentMutations').getAllKeys())) as Array<
      [string, string, number]
    >,
  }));

/** Stapelnummern – und die Zusicherung, auf die sich das SDK verlässt: je Dokument eines Stapels ein Indexeintrag. */
async function nummern() {
  const { stapel, index } = await stand();
  const sortiert = (n: number[]) => n.sort((a, b) => a - b);
  const soll = sortiert(
    stapel.flatMap((s) =>
      [...new Set(s.mutations.map((m) => m.delete ?? m.update?.name))].map(() => s.batchId),
    ),
  );
  assert.deepEqual(
    sortiert(index.map((k) => k[2])),
    soll,
  );
  return stapel.map((s) => s.batchId);
}

const bis = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('in der Ablage des echten SDK', () => {
  test('Stapel und Index passen danach zusammen, und das SDK arbeitet weiter', async () => {
    await imTab((db) => {
      schleife(db, 'x', 20);
      void updateDoc(block(db, 'x'), { notiz: 'danach' });
    });
    assert.deepEqual(await raeumeSchreibstau('probe', undefined, 20), {
      behalten: 12,
      verworfen: 29,
    });
    assert.deepEqual(await nummern(), [...bis(10), 40, 41]);
    await imTab(async (db) => {
      const x = await getDocFromCache(block(db, 'x'));
      assert.deepEqual(x.data(), { wert: 20, notiz: 'danach' });
      assert.equal(x.metadata.hasPendingWrites, true);
      await new Promise((r) => setImmediate(r, void setDoc(block(db, 'y'), { wert: 1 })));
    });
    assert.deepEqual(await nummern(), [...bis(10), 40, 41, 42]);
  });

  test('auch Kennungen mit Steuerzeichen, wie sie ein Import mitbringen kann', async () => {
    const kennungen = ['a', 'mit\u0000null', 'mit\u0001eins', '\u0001\u0000\u0001\u0001'];
    await imTab((db) => {
      for (let i = 0; i < 12; i++)
        for (const id of kennungen) void setDoc(block(db, id), { wert: i });
    });
    await raeumeSchreibstau('probe', undefined, 20);
    assert.deepEqual(await nummern(), [...bis(10), 45, 46, 47, 48]);
  });

  test('ein Sammelstapel behält, worauf er aufbaut', async () => {
    await imTab((db) => {
      schleife(db, 'x', 10);
      void setDoc(block(db, 'a'), { wert: 1 });
      void writeBatch(db)
        .update(block(db, 'a'), { wert: 2 })
        .set(block(db, 'b'), { wert: 1 })
        .commit();
      void deleteDoc(block(db, 'a'));
    });
    await raeumeSchreibstau('probe', undefined, 20);
    assert.deepEqual(await nummern(), [...bis(10), 20, 21, 22, 23]);
  });

  test('bis zur Grenze wird nur gelesen, und eine fehlende Ablage nicht angelegt', async (t) => {
    assert.equal(await raeumeSchreibstau('probe'), null);
    assert.deepEqual(await indexedDB.databases(), []);

    await imTab((db) => schleife(db, 'x', 10));
    const transaction = t.mock.method(IDBDatabase.prototype, 'transaction');
    assert.equal(await raeumeSchreibstau('probe', () => assert.fail('kein Stau'), 20), null);
    assert.deepEqual(
      transaction.mock.calls.map((c) => c.arguments[1] ?? 'readonly'),
      ['readonly'],
    );
  });
});

describe('andere Tabs', () => {
  test('arbeitet einer mit der Ablage, wird abgebrochen und nichts angefasst', async () => {
    await imTab(async (db) => {
      schleife(db, 'x', 15);
      await getDocFromCache(block(db, 'x'));
      const vorher = await stand();
      await assert.rejects(raeumeSchreibstau('probe', undefined, 20), /anderer Tab/);
      assert.deepEqual(await stand(), vorher);
    });
  });

  test('beim Verlassen meldet sich das SDK dort ab, wo hier nachgesehen wird', async () => {
    await imTab(async () => {
      const [{ ownerId }] = (await inAblage((tx) =>
        warte(tx.objectStore('owner').getAll()),
      )) as Array<{ ownerId: string }>;
      beimVerlassen();
      assert.deepEqual([...merker.keys()], [`firestore_zombie_${ABLAGE}_${ownerId}`]);
    });
  });

  const eintragen = (store: 'owner' | 'clientMetadata', alter: number) =>
    inAblage((tx) =>
      store === 'owner'
        ? warte(
            tx.objectStore(store).put(
              {
                ownerId: 'fremd',
                allowTabSynchronization: false,
                leaseTimestampMs: Date.now() - alter,
              },
              'owner',
            ),
          )
        : warte(
            tx.objectStore(store).put({
              clientId: 'fremd',
              updateTimeMs: Date.now() - alter,
              networkEnabled: true,
              inForeground: false,
            }),
          ),
    );

  for (const store of ['owner', 'clientMetadata'] as const) {
    test(`${store}: Ein gedrosselter Tab mit einem Lebenszeichen je Minute zählt trotzdem`, async () => {
      await imTab((db) => schleife(db, 'x', 15));
      await eintragen(store, 1.2 * MINUTE);
      await assert.rejects(raeumeSchreibstau('probe', undefined, 20), /anderer Tab/);
      assert.deepEqual(await nummern(), bis(30));
    });

    test(`${store}: Ein geschlossener Tab hält nicht auf`, async () => {
      await imTab((db) => schleife(db, 'x', 15));
      await eintragen(store, 1000);
      merker.set(`firestore_zombie_${ABLAGE}_fremd`, '1');
      assert.deepEqual(await raeumeSchreibstau('probe', undefined, 20), {
        behalten: 11,
        verworfen: 19,
      });
    });

    test(`${store}: Ein abgestürzter Tab hält nicht für immer auf`, async () => {
      await imTab((db) => schleife(db, 'x', 15));
      await eintragen(store, 5 * MINUTE);
      assert.deepEqual(await raeumeSchreibstau('probe', undefined, 20), {
        behalten: 11,
        verworfen: 19,
      });
    });
  }

  test('räumen zwei Tabs gleichzeitig auf, kommen beide durch', async () => {
    await imTab((db) => schleife(db, 'x', 15));
    assert.deepEqual(
      await Promise.all([
        raeumeSchreibstau('probe', undefined, 20),
        raeumeSchreibstau('probe', undefined, 20),
      ]),
      [
        { behalten: 11, verworfen: 19 },
        { behalten: 11, verworfen: 0 },
      ],
    );
    assert.deepEqual(await nummern(), [...bis(10), 30]);
  });
});

describe('wenn etwas schiefgeht', () => {
  /** Nur die großen Ablagen stören, nicht die Suche nach anderen Tabs. */
  const stoere = (
    t: TestContext,
    was: 'count' | 'getAll' | 'delete',
    wie: (store: IDBObjectStore, echt: () => unknown) => unknown,
  ) => {
    const echt = IDBObjectStore.prototype[was] as (...a: unknown[]) => unknown;
    t.mock.method(IDBObjectStore.prototype, was, function (this: IDBObjectStore, ...a: unknown[]) {
      const original = () => echt.apply(this, a);
      return this.name === 'mutations' || this.name === 'documentMutations'
        ? wie(this, original)
        : original();
    });
  };

  test('schlägt eine Abfrage fehl, bleibt alles, wie es war', { timeout: 5000 }, async (t) => {
    await imTab((db) => schleife(db, 'x', 15));
    const vorher = await stand();
    stoere(t, 'getAll', (store) => store.add({ batchId: 1 }));
    await assert.rejects(raeumeSchreibstau('probe', undefined, 20), { name: 'ConstraintError' });
    t.mock.restoreAll();
    assert.deepEqual(await stand(), vorher);
  });

  test(
    'wirft ein Aufruf mitten im Löschen, wird auch das schon Gelöschte zurückgenommen',
    { timeout: 5000 },
    async (t) => {
      await imTab((db) => schleife(db, 'x', 15));
      const vorher = await stand();
      stoere(t, 'delete', (store, echt) => {
        if (store.name === 'mutations') throw new Error('kaputt'); // Der Index ist da schon geräumt.
        return echt();
      });
      await assert.rejects(raeumeSchreibstau('probe', undefined, 20), /kaputt/);
      t.mock.restoreAll();
      assert.deepEqual(await stand(), vorher);
    },
  );

  test('ein AbortError ohne eigenes Upgrade heißt nicht „keine Ablage“', { timeout: 5000 }, async (t) => {
    await imTab((db) => schleife(db, 'x', 15));
    t.mock.method(indexedDB, 'open', () => {
      const r: { onsuccess?: () => void; onerror?: () => void; error?: unknown } = {};
      queueMicrotask(() => {
        r.error = new DOMException('Verbindung geschlossen', 'AbortError');
        r.onerror?.();
      });
      return r as unknown as IDBOpenDBRequest;
    });
    await assert.rejects(
      raeumeSchreibstau('probe', undefined, 20),
      (e: { name?: string }) => e?.name === 'AbortError',
    );
  });

  test('ein Öffnungsfehler zählt nicht als „keine Ablage“', { timeout: 5000 }, async (t) => {
    await imTab((db) => schleife(db, 'x', 15));
    t.mock.method(indexedDB, 'open', () => {
      const r: { onsuccess?: () => void; onerror?: () => void; error?: unknown } = {};
      queueMicrotask(() => {
        r.error = new DOMException('kaputt', 'UnknownError');
        r.onerror?.();
      });
      return r as unknown as IDBOpenDBRequest;
    });
    await assert.rejects(
      raeumeSchreibstau('probe', undefined, 20),
      (e: { name?: string }) => e?.name === 'UnknownError',
    );
  });

  test(
    'passt der Index nicht zu den Stapeln, wird gar nichts angefasst',
    { timeout: 5000 },
    async () => {
      await imTab((db) => schleife(db, 'x', 15));
      const [, pfad] = (await stand()).index[0];
      await inAblage((tx) => warte(tx.objectStore('documentMutations').delete(['', pfad, 15])));
      const vorher = await stand();
      await assert.rejects(raeumeSchreibstau('probe', undefined, 20), /Index/);
      assert.deepEqual(await stand(), vorher);
    },
  );

  test(
    'antwortet die Ablage gar nicht, geht es nach der Frist weiter',
    { timeout: 5000 },
    async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      const anfrage = {} as { result: unknown; onsuccess: () => void };
      t.mock.method(indexedDB, 'open', () => anfrage);
      const lauf = raeumeSchreibstau('probe');
      t.mock.timers.tick(10_000);
      await assert.rejects(lauf, /antwortet nicht/);

      // Meldet sie sich doch noch, darf keine Verbindung liegen bleiben.
      const close = t.mock.fn();
      anfrage.result = { close };
      anfrage.onsuccess();
      await new Promise(setImmediate);
      assert.equal(close.mock.callCount(), 1);
    },
  );

  for (const [was, frist] of [
    ['count', 10_000],
    ['getAll', 10 * MINUTE],
  ] as const) {
    test(
      `kommt auf ${was} keine Antwort, geht es nach der Frist weiter`,
      { timeout: 5000 },
      async (t) => {
        await imTab((db) => schleife(db, 'x', 15));
        const vorher = await stand();
        t.mock.timers.enable({ apis: ['setTimeout'] });
        let lauf: Promise<unknown> = Promise.resolve();
        await new Promise<void>((erreicht) => {
          stoere(t, was, () => {
            erreicht();
            return {};
          });
          lauf = raeumeSchreibstau('probe', undefined, 20);
        });
        t.mock.timers.tick(frist);
        await assert.rejects(lauf, /antwortet nicht/);
        t.mock.restoreAll();
        assert.deepEqual(await stand(), vorher);
      },
    );
  }
});
