import {
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  setDoc,
  updateDoc,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';
import { ENTFERNT, type Feldaenderung, type Schreibvorgang } from './aenderungen';

/**
 * Führt einen Schreibvorgang aus. Geänderte Einträge bekommen nur ihre
 * geänderten Felder (siehe `aenderungen.ts`).
 */
export async function schreibeVorgang(db: Firestore, householdId: string, vorgang: Schreibvorgang) {
  if (vorgang.art === 'einstellungen') {
    const ref = doc(db, 'households', householdId, 'meta', 'settings');
    try {
      await aktualisieren(ref, vorgang.felder);
    } catch (error) {
      // Noch keine Einstellungen auf dem Server: dann eben ganz anlegen.
      if (!istNichtGefunden(error)) throw error;
      await setDoc(ref, vorgang.ganz);
    }
    return;
  }

  const ref = doc(db, 'households', householdId, vorgang.sammlung, vorgang.id);
  if (vorgang.art === 'anlegen') return setDoc(ref, vorgang.daten);
  if (vorgang.art === 'loeschen') return deleteDoc(ref);
  try {
    await aktualisieren(ref, vorgang.felder);
  } catch (error) {
    /*
     * Den Eintrag gibt es auf dem Server nicht mehr – der andere hat ihn
     * gelöscht, während hier noch geändert wurde. Das Löschen gewinnt:
     * Ein halber Eintrag aus den paar geänderten Feldern wäre schlimmer.
     */
    if (istNichtGefunden(error)) return;
    throw error;
  }
}

function aktualisieren(ref: DocumentReference, felder: Feldaenderung[]) {
  const paare = felder.flatMap(({ pfad, wert }) => [
    new FieldPath(...pfad),
    wert === ENTFERNT ? deleteField() : wert,
  ]);
  const [erstesFeld, ersterWert, ...rest] = paare as [FieldPath, unknown, ...unknown[]];
  return updateDoc(ref, erstesFeld, ersterWert, ...rest);
}

function istNichtGefunden(error: unknown): boolean {
  return (error as { code?: string })?.code === 'not-found';
}
