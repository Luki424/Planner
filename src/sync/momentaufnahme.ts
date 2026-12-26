/** Firestore's cache is not proof that the server collection is empty or current. */
export type Momentaufnahme = { fromCache: boolean; hasPendingWrites: boolean };

export function ersterStand(gesehen: boolean, leer: boolean, lokalVorhanden: boolean, meta: Momentaufnahme): 'warten' | 'senden' | 'uebernehmen' {
  if (gesehen || !leer) return 'uebernehmen';
  if (meta.fromCache || meta.hasPendingWrites) return 'warten';
  return lokalVorhanden ? 'senden' : 'uebernehmen';
}

/** Initial unknown, cached or pending collections are not confirmed synced. */
export function bestaetigungsstand(namen: readonly string[]) {
  const offen = new Set(namen);
  return {
    aktualisieren(name: string, meta: Momentaufnahme) {
      if (meta.fromCache || meta.hasPendingWrites) offen.add(name);
      else offen.delete(name);
      return offen.size > 0;
    },
  };
}

/** Eine bloße Metadaten-Bestätigung darf neuere lokale Eingaben nicht ersetzen. */
export function sammlungAnwenden(schonGesehen: boolean, datenAenderungen: number): boolean {
  return !schonGesehen || datenAenderungen > 0;
}