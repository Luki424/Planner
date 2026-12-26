import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentSingleTabManager,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { SYNCED_COLLECTIONS, type AppState, type SyncedCollection } from '../domain/types';
import {
  applyRemoteCollection,
  applyRemoteSettings,
  getState,
  subscribeToStore,
} from '../storage/store';
import {
  clearStoredConfig,
  configIsBuiltIn,
  isCompleteConfig,
  readConfig,
  saveConfig,
  type FirebaseConfig,
} from './config';
import { gleich, schluessel, schreibvorgaenge, wartezeit, type Schreibvorgang } from './aenderungen';
import { schreibeVorgang } from './schreiben';
import { bestaetigungsstand, ersterStand, sammlungAnwenden } from './momentaufnahme';

export type SyncStatus =
  | 'unconfigured'
  | 'signed-out'
  | 'connecting'
  | 'no-household'
  | 'live'
  | 'error';

export type SyncApi = {
  status: SyncStatus;
  /** Noch nicht vom Server bestätigte Momentaufnahmen. */
  ausstehend: boolean;
  message: string | null;
  busy: boolean;
  email: string | null;
  displayName: string | null;
  householdId: string | null;
  members: number;
  configured: boolean;
  configLocked: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /**
   * Schickt eine Mail zum Neusetzen des Passworts.
   *
   * Antwortet bewusst gleich, ob es zu der Adresse ein Konto gibt oder nicht:
   * Die Seite ist öffentlich, und wer fremde Adressen durchprobiert, soll
   * daraus nicht ablesen können, wer hier ein Konto hat.
   */
  resetPassword: (email: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  createHousehold: () => Promise<void>;
  joinHousehold: (code: string) => Promise<void>;
  applyConfig: (config: FirebaseConfig) => void;
  removeConfig: () => void;
};

type Connection = { app: FirebaseApp; auth: Auth; db: Firestore };

let connection: Connection | null = null;

/** Baut die Verbindung genau einmal auf – Firebase verträgt keine Doppelinitialisierung. */
function connect(config: FirebaseConfig): Connection {
  if (connection) return connection;
  const app = initializeApp(config);
  const emulator = import.meta.env.VITE_FIREBASE_EMULATOR;

  const db = emulator
    ? initializeFirestore(app, { ignoreUndefinedProperties: true })
    : initializeFirestore(app, {
        // Offline-Puffer: unterwegs im Laden ist das Netz oft weg.
        localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({}) }),
        /*
         * Ein nicht gesetztes optionales Feld ist kein Fehler, sondern der
         * Normalfall – ohne diese Zeile wirft Firestore beim Schreiben und
         * der Abgleich bliebe ganz stehen. Ein Gerät mit älterem Stand kennt
         * neue Felder eben noch nicht.
         */
        ignoreUndefinedProperties: true,
      });
  /*
   * initializeAuth statt getAuth: getAuth bringt den Popup-/Redirect-Weg für
   * fremde Anbieter mit und lädt dafür ein Skript von apis.google.com nach.
   * Hier wird nur mit E-Mail und Passwort angemeldet – die Anfrage an Google
   * wäre reine Nebenwirkung und schlägt in abgeschotteten Netzen fehl.
   */
  const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  });

  if (emulator) {
    // Entwicklung gegen die lokalen Emulatoren statt gegen echte Projektdaten.
    connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator, 8080);
  }

  connection = { app, auth, db };
  return connection;
}

function errorText(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'Diese E-Mail-Adresse sieht nicht richtig aus.',
    'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.',
    'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.',
    'auth/user-not-found': 'Zu dieser E-Mail gibt es noch kein Konto.',
    'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto – melde dich an.',
    'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.',
    'auth/missing-email': 'Trag zuerst deine E-Mail-Adresse ein.',
    'auth/too-many-requests':
      'Zu viele Versuche in kurzer Zeit. Firebase bremst jetzt – in ein paar Minuten geht es wieder.',
    'auth/network-request-failed': 'Keine Verbindung zu Firebase.',
    'auth/operation-not-allowed':
      'Anmeldung per E-Mail ist im Firebase-Projekt noch nicht aktiviert.',
    'permission-denied': 'Die Sicherheitsregeln erlauben diesen Zugriff nicht.',
    'failed-precondition': 'Firestore ist im Projekt noch nicht angelegt.',
  };
  if (map[code]) return map[code];
  const message = (error as { message?: string })?.message;
  return message ? `${message}` : 'Unbekannter Fehler.';
}

/** Kurzer, gut vorlesbarer Code – wird zugleich zur Kennung des Haushalts. */
function newHouseholdCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const random = crypto.getRandomValues(new Uint8Array(10));
  for (const byte of random) code += alphabet[byte % alphabet.length];
  return code;
}

export function useSync(ready: boolean): SyncApi {
  // Die Konfiguration wird beim Start einmal gelesen; ein Wechsel lädt die
  // Seite neu, weil Firebase sich nicht sauber neu initialisieren lässt.
  const [config] = useState<FirebaseConfig | null>(() => readConfig());
  const [status, setStatus] = useState<SyncStatus>(() =>
    readConfig() ? 'connecting' : 'unconfigured',
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [members, setMembers] = useState(0);
  const [momentaufnahmenOffen, setMomentaufnahmenOffen] = useState(true);

  /** Zustand, von dem bekannt ist, dass er dem Server entspricht. */
  const baselineRef = useRef<AppState | null>(null);

  /* --------------------------------------------------------- Anmeldung */

  useEffect(() => {
    if (!config) {
      setStatus('unconfigured');
      return;
    }
    let cancelled = false;
    try {
      const { auth } = connect(config);
      const unsubscribe = onAuthStateChanged(auth, (next) => {
        if (cancelled) return;
        setUser(next);
        setStatus(next ? 'connecting' : 'signed-out');
      });
      return () => {
        cancelled = true;
        unsubscribe();
      };
    } catch (error) {
      setStatus('error');
      setMessage(errorText(error));
      return;
    }
  }, [config]);

  /* ---------------------------------------------------------- Haushalt */

  useEffect(() => {
    if (!config || !user) {
      setHouseholdId(null);
      return;
    }
    const { db } = connect(config);
    const profile = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(
      profile,
      (snapshot) => {
        const id = (snapshot.data()?.householdId as string | undefined) ?? null;
        setHouseholdId(id);
        setStatus(id ? 'connecting' : 'no-household');
      },
      (error) => {
        setStatus('error');
        setMessage(errorText(error));
      },
    );
    return unsubscribe;
  }, [config, user]);

  useEffect(() => {
    if (!config || !householdId) {
      setMembers(0);
      return;
    }
    const { db } = connect(config);
    const unsubscribe = onSnapshot(doc(db, 'households', householdId), (snapshot) => {
      const list = (snapshot.data()?.members as string[] | undefined) ?? [];
      setMembers(list.length);
    });
    return unsubscribe;
  }, [config, householdId]);

  /* ------------------------------------------------- Daten herunterladen */

  useEffect(() => {
    if (!ready || !config || !user || !householdId) return;
    const { db } = connect(config);
    const seen = new Set<string>();
    const stand = bestaetigungsstand([...SYNCED_COLLECTIONS, 'meta/settings']);
    setMomentaufnahmenOffen(true);
    let beendet = false;
    const meldung = (error: unknown) => {
      if (beendet) return;
      setStatus('error');
      setMessage(errorText(error));
    };
    const verbunden = () => setStatus((alt) => alt === 'error' ? alt : 'live');

    const unsubscribers = SYNCED_COLLECTIONS.map((name) =>
      onSnapshot(
        collection(db, 'households', householdId, name),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (beendet) return;
          setMomentaufnahmenOffen(stand.aktualisieren(name, snapshot.metadata));
          const remote = snapshot.docs.map((entry) => entry.data() as { id: string });
          const local = getState()[name] as Array<{ id: string }>;

          // Erst eine bestätigte leere Sammlung rechtfertigt das erstmalige
          // Hochladen. Ein leerer Cache ist keine Aussage über den Haushalt.
          const schonGesehen = seen.has(name);
          const aktion = ersterStand(schonGesehen, remote.length === 0, local.length > 0, snapshot.metadata);
          if (aktion === 'warten') {
            verbunden(); // Die vorhandenen lokalen Funktionen bleiben verfügbar.
            return;
          }
          seen.add(name);
          if (aktion === 'senden') {
            setMomentaufnahmenOffen(stand.aktualisieren(name, { fromCache: false, hasPendingWrites: true }));
            void pushCollection(db, householdId, name, local).catch(meldung);
            verbunden();
            return;
          }

          if (sammlungAnwenden(schonGesehen, snapshot.docChanges().length)) {
            applyRemoteCollection(name, remote);
            baselineRef.current = getState();
          }
          verbunden();
        },
        meldung,
      ),
    );

    const settingsRef = doc(db, 'households', householdId, 'meta', 'settings');
    let sawSettings = false;
    let letzteSettings: AppState['settings'] | null = null;
    unsubscribers.push(
      onSnapshot(settingsRef, { includeMetadataChanges: true }, (snapshot) => {
        if (beendet) return;
        setMomentaufnahmenOffen(stand.aktualisieren('meta/settings', snapshot.metadata));
        if (!snapshot.exists()) {
          letzteSettings = null;
          const aktion = ersterStand(sawSettings, true, true, snapshot.metadata);
          if (aktion === 'senden') {
            sawSettings = true;
            setMomentaufnahmenOffen(stand.aktualisieren('meta/settings', { fromCache: false, hasPendingWrites: true }));
            void setDoc(settingsRef, getState().settings).catch(meldung);
          }
          return;
        }
        sawSettings = true;
        const neu = snapshot.data() as AppState['settings'];
        if (!gleich(letzteSettings, neu)) {
          letzteSettings = neu;
          applyRemoteSettings(neu);
          baselineRef.current = getState();
        }
      }, meldung),
    );

    baselineRef.current = getState();
    return () => {
      beendet = true;
      unsubscribers.forEach((stop) => stop());
    };
  }, [ready, config, user, householdId]);

  /* --------------------------------------------------- Daten hochladen */

  useEffect(() => {
    if (!ready || !config || !user || !householdId) return;
    const { db } = connect(config);
    let cancelled = false;

    /*
     * Jede Änderung geht sofort an Firestore, ohne auf die Bestätigung des
     * vorigen Schreibvorgangs zu warten.
     *
     * Bis hierher wurde immer nur ein Schreibvorgang gleichzeitig abgesetzt.
     * Ohne Netz kommt aber keine Bestätigung – und alles, was danach
     * geändert wurde, lag nur in der Ablage der App, nicht im Puffer von
     * Firestore. Kam dann ein Stand vom Server herein oder wurde die App
     * geschlossen, war es weg: im Laden abgehakt, zu Hause wieder offen.
     * Firestore hält die Reihenfolge der Schreibvorgänge eines Geräts selbst
     * ein; überholen kann sich nichts.
     */
    const pump: Parameters<typeof subscribeToStore>[0] = (quelle) => {
      if (cancelled) return;
      const baseline = baselineRef.current;
      const current = getState();
      if (!baseline || baseline === current) return;
      baselineRef.current = current;
      // Server-Snapshots (auch Rollbacks bei abgewiesenen Writes) sind kein
      // neuer Benutzerauftrag. Der Vergleichsstand rückt mit, aber nichts
      // davon darf wieder zum Server geschickt werden. Echte lokale Änderungen
      // laufen unverändert durch die feldgenaue Schreib- und Retry-Logik.
      if (quelle === 'remote') return;
      for (const vorgang of schreibvorgaenge(baseline, current)) senden(vorgang);
    };

    /*
     * Weist der Server einen Schreibvorgang zurück, nimmt Firestore ihn auch
     * auf dem Gerät zurück – die Änderung verschwindet vom Bildschirm. Früher
     * blieb es dabei. Jetzt wird sie gemerkt und mit wachsendem Abstand
     * erneut geschickt, bis sie ankommt. Spätere Änderungen am selben
     * Eintrag reihen sich dahinter ein, damit ein Neuversuch sie nicht mit
     * einem älteren Stand überschreibt.
     */
    const warteschlangen = new Map<string, Schreibvorgang[]>();
    let versuch = 0;
    let wecker: ReturnType<typeof setTimeout> | null = null;
    /** Ein Nachholen läuft gerade – ein zweites darf nicht daneben starten. */
    let laeuft = false;

    const senden = (vorgang: Schreibvorgang) => {
      const wartend = warteschlangen.get(schluessel(vorgang));
      if (wartend) {
        wartend.push(vorgang);
        return;
      }
      schreibeVorgang(db, householdId, vorgang).catch((error) => {
        if (cancelled) return;
        const k = schluessel(vorgang);
        warteschlangen.set(k, [vorgang, ...(warteschlangen.get(k) ?? [])]);
        fehlgeschlagen(error);
      });
    };

    const fehlgeschlagen = (error: unknown) => {
      setStatus('error');
      setMessage(errorText(error));
      if (wecker || laeuft) return;
      versuch += 1;
      wecker = setTimeout(nachholen, wartezeit(versuch));
    };

    const nachholen = async () => {
      wecker = null;
      laeuft = true;
      while (warteschlangen.size > 0) {
        const [k, vorgaenge] = warteschlangen.entries().next().value!;
        while (vorgaenge.length > 0) {
          if (cancelled) return;
          try {
            await schreibeVorgang(db, householdId, vorgaenge[0]);
            vorgaenge.shift();
          } catch (error) {
            laeuft = false;
            fehlgeschlagen(error);
            return;
          }
        }
        warteschlangen.delete(k);
      }
      laeuft = false;
      if (cancelled) return;
      versuch = 0;
      setStatus('live');
      setMessage(null);
    };

    const unsubscribe = subscribeToStore(pump);
    return () => {
      cancelled = true;
      if (wecker) clearTimeout(wecker);
      unsubscribe();
    };
  }, [ready, config, user, householdId]);

  /* ------------------------------------------------------------ Aktionen */

  const guarded = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }, []);

  const signIn = useCallback(
    (email: string, password: string) =>
      guarded(async () => {
        if (!config) throw new Error('Firebase ist noch nicht eingerichtet.');
        await signInWithEmailAndPassword(connect(config).auth, email.trim(), password);
      }),
    [config, guarded],
  );

  /*
   * Neues Passwort anfordern.
   *
   * „Kein Konto zu dieser Adresse" wird bewusst verschluckt und wie ein Erfolg
   * behandelt. Sonst könnte jeder, der die Seite öffnet, Adressen durchprobieren
   * und erfahren, wer hier ein Konto hat. Der Preis: Wer sich vertippt, wartet
   * auf eine Mail, die nie kommt – deshalb steht der Hinweis auf die
   * Schreibweise direkt in der Bestätigung.
   */
  const resetPassword = useCallback(
    (email: string) =>
      guarded(async () => {
        if (!config) throw new Error('Firebase ist noch nicht eingerichtet.');
        try {
          await sendPasswordResetEmail(connect(config).auth, email.trim());
        } catch (error) {
          const code = (error as { code?: string })?.code ?? '';
          if (code === 'auth/user-not-found') return;
          throw error;
        }
      }),
    [config, guarded],
  );

  const signUp = useCallback(
    (email: string, password: string, name: string) =>
      guarded(async () => {
        if (!config) throw new Error('Firebase ist noch nicht eingerichtet.');
        const { auth } = connect(config);
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
      }),
    [config, guarded],
  );

  const signOutNow = useCallback(
    () =>
      guarded(async () => {
        if (!config) return;
        await firebaseSignOut(connect(config).auth);
        baselineRef.current = null;
      }),
    [config, guarded],
  );

  const createHousehold = useCallback(
    () =>
      guarded(async () => {
        if (!config || !user) throw new Error('Bitte zuerst anmelden.');
        const { db } = connect(config);
        const code = newHouseholdCode();
        await setDoc(doc(db, 'households', code), {
          members: [user.uid],
          createdAt: new Date().toISOString(),
        });
        await setDoc(doc(db, 'users', user.uid), {
          householdId: code,
          displayName: user.displayName ?? user.email ?? '',
        });
      }),
    [config, guarded, user],
  );

  const joinHousehold = useCallback(
    (code: string) =>
      guarded(async () => {
        if (!config || !user) throw new Error('Bitte zuerst anmelden.');
        const { db } = connect(config);
        const id = code.trim().toUpperCase();
        const household = await getDoc(doc(db, 'households', id));
        if (!household.exists()) throw new Error('Diesen Haushalts-Code gibt es nicht.');
        await updateDoc(doc(db, 'households', id), { members: arrayUnion(user.uid) });
        await setDoc(doc(db, 'users', user.uid), {
          householdId: id,
          displayName: user.displayName ?? user.email ?? '',
        });
      }),
    [config, guarded, user],
  );

  const applyConfig = useCallback((next: FirebaseConfig) => {
    if (!isCompleteConfig(next)) return;
    saveConfig(next);
    // Firebase lässt sich nicht sauber neu initialisieren – ein Neuladen ist
    // der ehrlichere Weg als ein halb verbundener Zustand.
    window.location.reload();
  }, []);

  const removeConfig = useCallback(() => {
    clearStoredConfig();
    window.location.reload();
  }, []);

  return useMemo(
    () => ({
      status,
      ausstehend: Boolean(householdId) && momentaufnahmenOffen,
      message,
      busy,
      email: user?.email ?? null,
      displayName: user?.displayName ?? user?.email?.split('@')[0] ?? null,
      householdId,
      members,
      configured: config !== null,
      configLocked: configIsBuiltIn(),
      signIn,
      resetPassword,
      signUp,
      signOut: signOutNow,
      createHousehold,
      joinHousehold,
      applyConfig,
      removeConfig,
    }),
    [
      status,
      momentaufnahmenOffen,
      message,
      busy,
      user,
      householdId,
      members,
      config,
      signIn,
      resetPassword,
      signUp,
      signOutNow,
      createHousehold,
      joinHousehold,
      applyConfig,
      removeConfig,
    ],
  );
}

/* ------------------------------------------------------------- Schreiben */

async function pushCollection(
  db: Firestore,
  householdId: string,
  name: SyncedCollection,
  entities: Array<{ id: string }>,
) {
  const batch = writeBatch(db);
  for (const entity of entities) {
    batch.set(doc(db, 'households', householdId, name, entity.id), entity);
  }
  await batch.commit();
}
