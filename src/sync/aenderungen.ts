import { SYNCED_COLLECTIONS, type AppState, type SyncedCollection } from '../domain/types';

/**
 * Was zwischen zwei Ständen hochzuladen ist – ohne Firebase, damit es sich
 * prüfen lässt.
 *
 * Früher wurde jeder geänderte Eintrag als Ganzes geschrieben. Hakt Svenja
 * auf der Einkaufsliste ab, während Luki am selben Eintrag die Menge ändert,
 * gewann dabei der, der zuletzt schrieb – mit *seinem* alten Stand aller
 * übrigen Felder. Das Häkchen war wieder weg, ohne dass es jemand gemerkt
 * hätte. Jetzt gehen nur die Felder hinauf, die sich wirklich geändert haben;
 * was der andere am selben Eintrag geändert hat, bleibt stehen. Ändern beide
 * *dasselbe* Feld, gewinnt weiter der Letzte – das ist dann aber auch zu sehen.
 */

/** Ein Feld, das es nicht mehr gibt, wird auf dem Server gelöscht. */
export const ENTFERNT: unique symbol = Symbol('entfernt');

export type Feldaenderung = { pfad: string[]; wert: unknown };

export type Schreibvorgang =
  | { art: 'anlegen'; sammlung: SyncedCollection; id: string; daten: object }
  | { art: 'aendern'; sammlung: SyncedCollection; id: string; felder: Feldaenderung[] }
  | { art: 'loeschen'; sammlung: SyncedCollection; id: string }
  | { art: 'einstellungen'; felder: Feldaenderung[]; ganz: object };

/** Schlüssel, unter dem ein Schreibvorgang für Neuversuche gemerkt wird. */
export function schluessel(vorgang: Schreibvorgang): string {
  return vorgang.art === 'einstellungen' ? 'meta/settings' : `${vorgang.sammlung}/${vorgang.id}`;
}

/**
 * Einstellungen, deren Inhalt eine Sammlung nach Schlüsseln ist. Dort wird
 * eine Ebene tiefer verglichen: Kauft Svenja Milch und Luki gleichzeitig
 * Brot, sollen beide Preise im Gedächtnis landen, nicht nur einer.
 */
const TIEFER_VERGLICHEN = new Set(['priceMemory', 'gangMemory', 'ausgleiche']);

/**
 * Felder an Einträgen, die ebenfalls eine Ebene tiefer verglichen werden:
 * Schreiben beide gleichzeitig einen Kommentar an denselben Termin, oder hakt
 * Svenja eine Teilaufgabe ab, während Luki eine andere abhakt, sollen beide
 * Änderungen ankommen.
 */
const TIEFER_IM_EINTRAG = new Set(['kommentare', 'teilaufgaben']);

export function schreibvorgaenge(vorher: AppState, nachher: AppState): Schreibvorgang[] {
  const vorgaenge: Schreibvorgang[] = [];

  for (const sammlung of SYNCED_COLLECTIONS) {
    const alt = vorher[sammlung] as Array<{ id: string }>;
    const neu = nachher[sammlung] as Array<{ id: string }>;
    if (alt === neu) continue;

    const altNachId = new Map(alt.map((eintrag) => [eintrag.id, eintrag]));
    const neueIds = new Set(neu.map((eintrag) => eintrag.id));

    for (const eintrag of neu) {
      const bisher = altNachId.get(eintrag.id);
      // Objektgleichheit genügt als schneller Weg: der Store ersetzt geänderte Einträge.
      if (bisher === eintrag) continue;
      if (!bisher) {
        vorgaenge.push({ art: 'anlegen', sammlung, id: eintrag.id, daten: eintrag });
        continue;
      }
      const felder = feldaenderungen(bisher, eintrag, TIEFER_IM_EINTRAG);
      if (felder.length > 0) vorgaenge.push({ art: 'aendern', sammlung, id: eintrag.id, felder });
    }
    for (const eintrag of alt) {
      if (!neueIds.has(eintrag.id)) vorgaenge.push({ art: 'loeschen', sammlung, id: eintrag.id });
    }
  }

  if (vorher.settings !== nachher.settings) {
    const felder = feldaenderungen(vorher.settings, nachher.settings, TIEFER_VERGLICHEN);
    if (felder.length > 0) vorgaenge.push({ art: 'einstellungen', felder, ganz: nachher.settings });
  }

  return vorgaenge;
}

/** Geänderte Felder der obersten Ebene, bei `tiefer` eine Ebene darunter. */
export function feldaenderungen(alt: object, neu: object, tiefer: Set<string>): Feldaenderung[] {
  const a = alt as Record<string, unknown>;
  const n = neu as Record<string, unknown>;
  const felder: Feldaenderung[] = [];

  for (const name of new Set([...Object.keys(a), ...Object.keys(n)])) {
    if (name === 'id') continue;
    const vorher = a[name];
    const nachher = n[name];
    if (gleich(vorher, nachher)) continue;

    if (tiefer.has(name) && istObjekt(vorher) && istObjekt(nachher)) {
      for (const teil of new Set([...Object.keys(vorher), ...Object.keys(nachher)])) {
        if (gleich(vorher[teil], nachher[teil])) continue;
        felder.push({ pfad: [name, teil], wert: nachher[teil] === undefined ? ENTFERNT : nachher[teil] });
      }
      continue;
    }

    felder.push({ pfad: [name], wert: nachher === undefined ? ENTFERNT : nachher });
  }

  return felder;
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

/** Inhaltlicher Vergleich; `undefined` und ein fehlendes Feld gelten als gleich. */
export function gleich(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((wert, i) => gleich(wert, b[i]));
  }
  if (istObjekt(a) && istObjekt(b)) {
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!gleich(a[name], b[name])) return false;
    }
    return true;
  }
  return false;
}

/**
 * Wartezeit vor dem n-ten Neuversuch (ab 1): 5 s, 10 s, 20 s … höchstens
 * 5 Minuten. Ein Fehler, der von selbst vergeht – Kontingent erschöpft,
 * Server kurz weg –, löst sich so ohne Zutun; einer, der bleibt, kostet
 * alle fünf Minuten einen Versuch.
 */
export function wartezeit(versuch: number): number {
  return Math.min(5_000 * 2 ** Math.max(0, versuch - 1), 300_000);
}
