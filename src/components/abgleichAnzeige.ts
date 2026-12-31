import type { SyncStatus } from '../sync/useSync';

export type SyncTon = 'ok' | 'warn' | 'bad' | 'ruhig';

export type SyncAnzeige = {
  /** Grün nur bei bestätigtem Abgleich. Sonst Gelb, Rot oder ruhig. */
  ton: SyncTon;
  text: string;
  erklaerung: string;
};

/**
 * Ob Grün nach dem letzten Netzabriss wieder erlaubt ist.
 *
 * `netzriss` merkt, dass „live“ ohne Ausstehendes noch der alte Stand sein kann.
 * `zwischenstand` merkt einen noch offenen Übergang zurück zu „live“.
 */
export type Bestaetigung = {
  gruenErlaubt: boolean;
  zwischenstand: boolean;
  netzriss: boolean;
};

export function ausgangBestaetigung(online: boolean): Bestaetigung {
  return { gruenErlaubt: false, zwischenstand: false, netzriss: !online };
}

export type BestaetigungEreignis =
  | { art: 'netz'; online: boolean }
  | { art: 'abgleich'; status: SyncStatus; ausstehend: boolean; online: boolean };

/**
 * Nur ein neuer Übergang zum bestätigten Live-Stand erlaubt wieder Grün.
 * Ein erneuter Verbindungsversuch kann die Cache-Meldung weiter verzögern.
 * Weder die Netzrückkehr noch die verstrichene Zeit bestätigen den Abgleich.
 */
export function bestaetigungNach(stand: Bestaetigung, ereignis: BestaetigungEreignis): Bestaetigung {
  if (ereignis.art === 'netz') {
    if (!ereignis.online) return ausgangBestaetigung(false);
    return stand;
  }
  const bestaetigt = ereignis.online && ereignis.status === 'live' && !ereignis.ausstehend;
  if (!ereignis.online) {
    const nichtGruen = ereignis.status !== 'live' || ereignis.ausstehend;
    return {
      gruenErlaubt: false,
      // Ein schon offline abgeschlossener Übergang zählt bei der Rückkehr nicht erneut.
      zwischenstand: nichtGruen,
      netzriss: true,
    };
  }
  if (!bestaetigt) return { gruenErlaubt: false, zwischenstand: true, netzriss: stand.netzriss };
  if (stand.netzriss && !stand.zwischenstand) return stand;
  return { gruenErlaubt: true, zwischenstand: false, netzriss: false };
}

type NetzZiel = {
  addEventListener: (name: string, fn: () => void) => void;
  removeEventListener: (name: string, fn: () => void) => void;
};

/** Hängt online/offline an und gibt das Abnehmen zurück. */
export function beobachteNetz(ziel: NetzZiel, beiAenderung: (online: boolean) => void): () => void {
  const beiOffline = () => beiAenderung(false);
  const beiOnline = () => beiAenderung(true);
  ziel.addEventListener('offline', beiOffline);
  ziel.addEventListener('online', beiOnline);
  return () => {
    ziel.removeEventListener('offline', beiOffline);
    ziel.removeEventListener('online', beiOnline);
  };
}

export function browserIstOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

/** Konto und Haushaltscode gehören nicht in die Statuszeile, auch nicht in Fehlertext. */
export function ohneKontoangaben(text: string | null | undefined, privat: Array<string | null | undefined>): string {
  let aus = text?.trim() ?? '';
  for (const teil of privat) {
    const wert = teil?.trim();
    if (!wert) continue;
    aus = aus.split(wert).join(' ');
  }
  return aus.replace(/\s+/g, ' ').trim();
}

/**
 * Sichtbarer Abgleich-Zustand. Nur lesend: keine Anfrage, kein Schreibvorgang.
 *
 * Grenzen, damit hier keine Sicherheit behauptet wird, die es nicht gibt:
 * - `ausstehend` ist das einzige Signal für Cache oder ungesendete Änderungen.
 *   Solange es falsch bleibt, sieht man einen noch offenen Schreibvorgang nicht.
 * - `navigator.onLine === false` deckt genau diese Lücke sofort, auch vor der
 *   nächsten Momentaufnahme. Ein Browser, der trotz Cache „online“ meldet,
 *   ist von hier nicht zu erkennen.
 * - Ein Online-Ereignis ist kein neuer Servernachweis. Grün wird erst wieder
 *   erlaubt, wenn nach dem Abriss ein nicht-grüner Zwischenstand gemeldet wurde
 *   und danach live ohne Ausstehendes bei bestehendem Netz anliegt.
 * - Bei unverändertem Live-Stand ist weder eine neue Bestätigung noch ein
 *   Rückstand erkennbar. Die Anzeige bleibt dann neutral.
 * - Abmeldung, fehlender Haushalt und rein lokale Nutzung sind keine Netzfrage.
 */
export function syncAnzeige(input: {
  status: SyncStatus;
  ausstehend: boolean;
  message?: string | null;
  /** false: der Browser meldet kein Netz. Fehlt die Angabe, ist das kein Offline. */
  online?: boolean;
  /**
   * false: live ohne Ausstehendes ist noch der Stand von vor dem Netzabriss.
   * Fehlt die Angabe, gilt der Live-Stand wie bisher als bestätigt.
   */
  freigabe?: boolean;
  /** Wird nur aus Meldungen entfernt, nie angezeigt. */
  privat?: Array<string | null | undefined>;
}): SyncAnzeige {
  const online = input.online !== false;
  const freigabe = input.freigabe !== false;

  if (input.status === 'error') {
    const grund = ohneKontoangaben(input.message, input.privat ?? []);
    return {
      ton: 'bad',
      text: 'Abgleich fehlgeschlagen',
      erklaerung: grund || 'Die Synchronisation meldet einen Fehler.',
    };
  }
  if (input.status === 'signed-out') {
    return {
      ton: 'ruhig',
      text: 'Nicht angemeldet',
      erklaerung: 'Die Anmeldung fehlt. Ohne sie gibt es keinen bestätigten Abgleich.',
    };
  }
  if (input.status === 'no-household') {
    return {
      ton: 'ruhig',
      text: 'Kein Haushalt',
      erklaerung: 'Angemeldet, aber noch keinem Haushalt zugeordnet.',
    };
  }
  if (!online && (input.status === 'live' || input.status === 'connecting')) {
    return {
      ton: 'warn',
      text: 'Ohne Netz',
      erklaerung: 'Ohne Netz gibt es keine neue Bestätigung. Der letzte Stand gilt nicht als abgeglichen.',
    };
  }
  if (input.status === 'live' && input.ausstehend) {
    return {
      ton: 'warn',
      text: 'Abgleich ausstehend',
      erklaerung: 'Der Server hat noch nicht alle Daten bestätigt. Änderungen sind möglicherweise erst auf diesem Gerät sichtbar.',
    };
  }
  if (input.status === 'live' && !freigabe) {
    return {
      ton: 'ruhig',
      text: 'Stand unbestätigt',
      erklaerung: 'Seit der Netzunterbrechung fehlt eine neue Bestätigung vom Server.',
    };
  }
  if (input.status === 'live') {
    return {
      ton: 'ok',
      text: 'Synchronisiert',
      erklaerung: 'Der Abgleich ist vom Server bestätigt, und es liegen keine Änderungen mehr offen.',
    };
  }
  if (input.status === 'connecting') {
    return {
      ton: 'ruhig',
      text: 'Verbinde …',
      erklaerung: 'Die Verbindung steht noch nicht. Das ist kein bestätigter Abgleich.',
    };
  }
  return {
    ton: 'ruhig',
    text: 'Nur auf diesem Gerät',
    erklaerung: 'Die Daten liegen nur in diesem Browser. Unter Einstellungen lässt sich das Teilen einrichten.',
  };
}
