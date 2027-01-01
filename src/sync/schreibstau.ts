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
 * Arbeitet schon ein anderer Tab damit, bleibt alles liegen.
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

/**
 * So viele Stapel hält ein Tab zum Senden im Arbeitsspeicher, immer die ältesten
 * seines Kontos (`MAX_PENDING_WRITES` im SDK). Fehlt davon einer in der Ablage,
 * wenn seine Bestätigung kommt, steigt das SDK in diesem Tab aus. Einen
 * eingefrorenen Tab verrät kein Lebenszeichen – deshalb bleiben diese immer liegen.
 */
const IM_VERSAND = 10;

/**
 * So lange zählt das Lebenszeichen eines anderen Tabs. Das SDK gibt alle 4
 * Sekunden eines und rechnet mit 5. Das ist hier zu knapp: Während einer langen
 * Transaktion kommt keines, und im Hintergrund darf der Browser Zeitgeber bis
 * auf einmal je Minute drosseln.
 */
const LEBENSZEICHEN_MS = 2 * 60_000;

/**
 * Fristen je Versuch: das Nachsehen und das Aufräumen. Bei 1,8 Mio. Stapeln
 * dauerte das 2 Sekunden und 2 Minuten. Scheitert ein Versuch, versucht es
 * `main.tsx` erneut – erst danach startet der Planer.
 */
const FRIST_NACHSEHEN_MS = 10_000;
const FRIST_AUFRAEUMEN_MS = 10 * 60_000;

const ABLAGEN = ['owner', 'clientMetadata', 'mutations', 'documentMutations'];

/** Der Pfad, wie ihn das SDK in den Index schreibt (`encodeResourcePath`). */
const indexPfad = (teile: string[]) =>
  teile
    .map(
      (teil) =>
        `${teil.replaceAll('\u0001', '\u0001\u0011').replaceAll('\u0000', '\u0001\u0010')}\u0001\u0001`,
    )
    .join('');

type Dokument = {
  userId: string;
  pfad: string;
  /** Ein Eintrag in einer Sammlung des Haushalts – nicht der Haushalt selbst oder ein Profil. */
  eintrag: boolean;
  behalten: number[];
  /** Was das nächste bedingungslose Setzen oder Löschen überholt. */
  offen: number[];
  verworfen: number;
};

/*
 * Wie groß ein Dokument in Firestore ist, rechnet die Doku vor
 * (firebase.google.com/docs/firestore/storage-size): Dokumentname (jede
 * Sammlungs- und Dokument-Kennung als UTF-8 + 1, dazu 16), je Feld der Name
 * (UTF-8 + 1) und der Wert, dazu 32 für das Dokument. Text zählt UTF-8 + 1,
 * Zahlen/Zeit 8, Wahrheitswerte/null 1, Punkt 16, Bytes ihre Länge, Referenz
 * der Dokumentname, eine Map wie ein Dokument (mit 32), ein Array nur die
 * Summe seiner Werte. Über 1 MiB lehnt der Server das Dokument ab – und ein
 * Set, das er ablehnt, überschreibt nichts.
 */
const textBytes = (s: string) => new TextEncoder().encode(s).length;

function nameGroesse(name: string): number {
  const stelle = name.indexOf('/documents/');
  const teile = (stelle >= 0 ? name.slice(stelle + '/documents/'.length) : name).split('/');
  return teile.reduce((summe, teil) => summe + textBytes(teil) + 1, 16);
}

function wertGroesse(wert: unknown): number {
  if (wert === null || wert === undefined) return 1;
  if (typeof wert === 'string') return textBytes(wert) + 1;
  if (typeof wert === 'number' || typeof wert === 'bigint') return 8;
  if (typeof wert === 'boolean') return 1;
  if (Array.isArray(wert)) return wert.reduce<number>((summe, w) => summe + wertGroesse(w), 0);
  if (typeof wert !== 'object') return 0;
  const v = wert as Record<string, unknown>;
  if ('stringValue' in v) return textBytes(String(v.stringValue)) + 1;
  if ('integerValue' in v || 'doubleValue' in v || 'timestampValue' in v) return 8;
  if ('booleanValue' in v || 'nullValue' in v) return 1;
  if ('geoPointValue' in v) return 16;
  if ('referenceValue' in v) return nameGroesse(String(v.referenceValue));
  if ('bytesValue' in v) return Math.floor((String(v.bytesValue).length * 3) / 4);
  if ('arrayValue' in v) {
    const werte = (v.arrayValue as { values?: unknown[] } | null)?.values ?? [];
    return werte.reduce<number>((summe, w) => summe + wertGroesse(w), 0);
  }
  if ('mapValue' in v) {
    const innen = (v.mapValue as { fields?: Record<string, unknown> } | null)?.fields ?? {};
    return felderGroesse(innen) + 32;
  }
  return felderGroesse(v) + 32;
}

function felderGroesse(felder: Record<string, unknown>): number {
  let summe = 0;
  for (const [name, wert] of Object.entries(felder)) {
    summe += textBytes(name) + 1 + wertGroesse(wert);
  }
  return summe;
}

/**
 * Weitere Grenzen aus der Doku (firebase.google.com/docs/firestore/quotas):
 * ein Feldwert höchstens 1.048.487 Byte (= 1 MiB − 89), Feldname und Feldpfad
 * je höchstens 1.500 Byte, höchstens 20 Ebenen tief verschachtelt. Alles
 * andere lehnt der Server ab – ein solches Set überschreibt also nichts.
 * Ein Durchlauf je Dokument statt zweier (sonst verdoppelt sich die Arbeit
 * mit jeder Verschachtelungsebene).
 */
const FELDWERT_GRENZE = 1_048_487;
const FELDNAME_GRENZE = 1500;
const TIEFE_GRENZE = 20;

function felderErlaubt(felder: Record<string, unknown>, praefix = '', tiefe = 1): boolean {
  if (tiefe > TIEFE_GRENZE) return false;
  for (const [name, wert] of Object.entries(felder)) {
    if (textBytes(name) > FELDNAME_GRENZE) return false;
    const pfad = praefix ? `${praefix}.${name}` : name;
    if (textBytes(pfad) > FELDNAME_GRENZE) return false;
    if (!wertErlaubt(wert, pfad, tiefe)) return false;
  }
  return true;
}

function wertErlaubt(wert: unknown, pfad: string, tiefe: number): boolean {
  if (tiefe > TIEFE_GRENZE) return false;
  if (Array.isArray(wert)) {
    if (!wert.every((w) => wertErlaubt(w, pfad, tiefe + 1))) return false;
  } else if (wert !== null && typeof wert === 'object') {
    const v = wert as Record<string, unknown>;
    if ('mapValue' in v) {
      const innen = (v.mapValue as { fields?: Record<string, unknown> } | null)?.fields ?? {};
      if (!felderErlaubt(innen, pfad, tiefe + 1)) return false;
    } else if ('arrayValue' in v) {
      const werte = (v.arrayValue as { values?: unknown[] } | null)?.values ?? [];
      if (!werte.every((w) => wertErlaubt(w, pfad, tiefe + 1))) return false;
    }
  }
  return wertGroesse(wert) <= FELDWERT_GRENZE;
}

/**
 * Überschreibt dieser Schreibvorgang ein Dokument vollständig und sicher?
 *
 * Nur dann darf er überholen, was davor für dasselbe Dokument offen ist. Ein
 * Set, das der Server ablehnt – weil das Dokument die 1-MiB-Grenze reißt, ein
 * Feldwert zu groß, ein Feldname oder -pfad zu lang oder zu tief verschachtelt
 * ist – überschreibt nämlich nichts; die früheren Schreibvorgänge bleiben.
 */
function ueberschreibt(m: StauMutation): boolean {
  if (m.updateMask || m.updateTransforms?.length || m.currentDocument) return false;
  if (m.delete) return true;
  const felder = m.update?.fields;
  if (!felder || typeof felder !== 'object') return false;
  try {
    const f = felder as Record<string, unknown>;
    if (!felderErlaubt(f)) return false;
    return nameGroesse(m.update!.name) + felderGroesse(f) + 32 < 1_048_576;
  } catch {
    return false;
  }
}

/** Nimmt die Stapel in aufsteigender Reihenfolge entgegen. */
export function stauSammler() {
  const dokumente = new Map<string, Dokument>();
  const jeKonto = new Map<string, number>();

  const dokument = (userId: string, m: StauMutation) => {
    const name = m.delete ?? m.update?.name;
    if (!name) throw new Error('Unbekannter Schreibvorgang in der Firestore-Ablage');
    const schluessel = `${userId}\n${name}`;
    let d = dokumente.get(schluessel);
    if (!d) {
      const teile = name.split('/').slice(5); // projects/…/databases/…/documents/
      d = {
        userId,
        pfad: indexPfad(teile),
        eintrag: teile.length === 4,
        behalten: [],
        offen: [],
        verworfen: 0,
      };
      dokumente.set(schluessel, d);
    }
    return d;
  };

  return {
    dazu({ batchId, userId, mutations }: Stapel) {
      if (mutations.length === 0)
        throw new Error('Unbekannter Schreibvorgang in der Firestore-Ablage');
      const betroffen = mutations.map((m) => dokument(userId, m));
      const nummer = (jeKonto.get(userId) ?? 0) + 1;
      jeKonto.set(userId, nummer);

      /*
       * Manche Stapel sind eine Sperre: Sie bleiben, und mit ihnen alles, was
       * für ihre Dokumente davor noch gilt. Ein Sammelstapel gelingt ganz oder
       * gar nicht – fehlte ihm der Stand, auf dem er aufbaut, ginge auch der
       * Rest verloren. Am Haushalt hängen die Zugriffsregeln aller anderen.
       */
      if (mutations.length > 1 || !betroffen[0].eintrag || nummer <= IM_VERSAND) {
        for (const d of betroffen) {
          for (const id of d.offen) d.behalten.push(id);
          d.behalten.push(batchId);
          d.offen = [];
        }
        return;
      }

      const [d] = betroffen;
      const [m] = mutations;
      if (ueberschreibt(m)) {
        d.verworfen += d.offen.length;
        d.offen = [];
      }
      d.offen.push(batchId);
    },
    ergebnis() {
      const behalten = new Set<number>();
      const betroffen = [];
      for (const { userId, pfad, behalten: fest, offen, verworfen } of dokumente.values()) {
        const bleibt = [...fest, ...offen];
        for (const id of bleibt) behalten.add(id);
        if (verworfen > 0) betroffen.push({ userId, pfad, behalten: bleibt, verworfen });
      }
      return { behalten: [...behalten].sort((a, b) => a - b), dokumente: betroffen };
    },
  };
}

/** Die Bereiche zwischen den behaltenen Nummern – hinter der letzten liegt nie etwas Überholtes. */
function* luecken(behalten: number[]): Generator<[von: number, bis: number]> {
  let von = 0;
  for (const id of behalten) {
    if (id > von) yield [von, id];
    von = id + 1;
  }
}

const anfrage = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const abgeschlossen = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Aufräumen abgebrochen'));
  });

/** Wartet höchstens `ms`: Was hier hängt, hielte den Start des Planers auf. */
async function befristet<T>(arbeit: Promise<T>, ms: number): Promise<T> {
  let wecker: ReturnType<typeof setTimeout> | undefined;
  const frist = new Promise<never>((_, reject) => {
    wecker = setTimeout(() => reject(new Error('Die Firestore-Ablage antwortet nicht')), ms);
  });
  try {
    return await Promise.race([arbeit, frist]);
  } finally {
    clearTimeout(wecker);
  }
}

/** Öffnet nur, was schon da ist – eine leer angelegte Ablage würde das SDK stolpern lassen. */
async function vorhandeneAblage(name: string): Promise<IDBDatabase | null> {
  const r = indexedDB.open(name);
  let selbstAbgebrochen = false;
  r.onupgradeneeded = () => {
    // Die Ablage gibt es nicht: Das Upgrade wird abgebrochen.
    selbstAbgebrochen = true;
    r.transaction?.abort();
  };
  const offen = anfrage(r).catch((fehler: unknown) => {
    /*
     * Nur der selbst ausgelöste Upgrade-Abbruch heißt „keine Ablage“. Einen
     * AbortError gibt es auch, wenn der Browser die Verbindung erzwingt
     * schließt – dann ist die Ablage da und darf nicht als leer gelten.
     */
    if (selbstAbgebrochen && (fehler as { name?: string } | null)?.name === 'AbortError') return null;
    throw fehler;
  });
  try {
    return await befristet(offen, FRIST_NACHSEHEN_MS);
  } catch (fehler) {
    void offen.then(
      (db) => db?.close(), // Kommt sie doch noch, bleibt keine Verbindung liegen.
      () => {},
    );
    throw fehler;
  }
}

/** Arbeitet ein anderer Tab mit der Ablage? Dieselben Merkmale prüft das SDK, ehe es sie übernimmt. */
async function andererTab(tx: IDBTransaction, ablage: string): Promise<boolean> {
  const besitzer = await anfrage<Array<{ ownerId: string; leaseTimestampMs: number }>>(
    tx.objectStore('owner').getAll(),
  );
  const clients = await anfrage<Array<{ clientId: string; updateTimeMs: number }>>(
    tx.objectStore('clientMetadata').getAll(),
  );
  const jetzt = Date.now();
  return [
    ...besitzer.map((b) => ({ id: b.ownerId, zuletzt: b.leaseTimestampMs })),
    ...clients.map((c) => ({ id: c.clientId, zuletzt: c.updateTimeMs })),
  ].some(
    ({ id, zuletzt }) =>
      Math.abs(jetzt - zuletzt) < LEBENSZEICHEN_MS &&
      // Beim Schließen hinterlässt ein Tab hier, dass seine Zeichen nicht mehr gelten.
      localStorage.getItem(`firestore_zombie_${ablage}_${id}`) === null,
  );
}

async function aufraeumen(tx: IDBTransaction, ablage: string) {
  if (await andererTab(tx, ablage))
    throw new Error('Ein anderer Tab arbeitet mit der Firestore-Ablage');
  const mutations = tx.objectStore('mutations');
  const index = tx.objectStore('documentMutations');

  const sammler = stauSammler();
  let gesamt = 0;
  for (let ab = 0; ;) {
    const stapel = await anfrage<Stapel[]>(mutations.getAll(IDBKeyRange.lowerBound(ab), 10_000));
    if (stapel.length === 0) break;
    for (const s of stapel) sammler.dazu(s);
    gesamt += stapel.length;
    ab = stapel[stapel.length - 1].batchId + 1;
  }
  const { behalten, dokumente } = sammler.ergebnis();

  for (const d of dokumente) {
    let eintraege = 0;
    for (const [von, bis] of luecken(d.behalten)) {
      const bereich = IDBKeyRange.bound(
        [d.userId, d.pfad, von],
        [d.userId, d.pfad, bis],
        false,
        true,
      );
      eintraege += await anfrage(index.count(bereich));
      index.delete(bereich);
    }
    // Zu jedem verworfenen Stapel gehört genau ein Eintrag. Sonst lieber alles zurück.
    if (eintraege !== d.verworfen) throw new Error('Index und Stapel passen nicht zusammen');
  }
  for (const [von, bis] of luecken(behalten))
    mutations.delete(IDBKeyRange.bound(von, bis, false, true));

  await abgeschlossen(tx);
  return { behalten: behalten.length, verworfen: gesamt - behalten.length };
}

/**
 * Kommt immer zurück, notfalls nach einer Frist. Die Ablage ist dann entweder
 * ganz aufgeräumt oder unverändert.
 */
export async function raeumeSchreibstau(
  projektId: string,
  beiBeginn?: () => void,
  grenze = GRENZE,
): Promise<{ behalten: number; verworfen: number } | null> {
  if (typeof indexedDB === 'undefined') return null;
  const ablage = `firestore/[DEFAULT]/${projektId}/`;
  const db = await vorhandeneAblage(`${ablage}main`);
  if (!db) return null;
  let tx: IDBTransaction | undefined;
  try {
    if (!ABLAGEN.every((s) => db.objectStoreNames.contains(s))) return null;
    const offen = await befristet(
      anfrage(db.transaction('mutations').objectStore('mutations').count()),
      FRIST_NACHSEHEN_MS,
    );
    if (offen <= grenze) return null;
    beiBeginn?.();

    // Eine einzige Transaktion: entweder ganz aufgeräumt oder gar nicht. Das SDK
    // braucht für jeden Zugriff dieselben Ablagen und wartet so lange, in jedem Tab.
    tx = db.transaction(ABLAGEN, 'readwrite');
    return await befristet(aufraeumen(tx, ablage), FRIST_AUFRAEUMEN_MS);
  } catch (fehler) {
    try {
      tx?.abort();
    } catch {
      // Schon beendet.
    }
    throw fehler;
  } finally {
    db.close();
  }
}
