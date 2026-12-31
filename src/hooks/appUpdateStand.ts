/** Ob eine neue Fassung bereitliegt und ob die große Leiste noch offen ist. */
export type UpdateStand = {
  available: boolean;
  offlineReady: boolean;
  offen: boolean;
};

export const UPDATE_RUHE: UpdateStand = {
  available: false,
  offlineReady: false,
  offen: false,
};

/** Neue Fassung: zeigen, aber eine schon gewählte „Später“-Pause nicht aufreißen. */
export function beiNeuerFassung(stand: UpdateStand): UpdateStand {
  return {
    available: true,
    offlineReady: stand.offlineReady,
    offen: stand.available ? stand.offen : true,
  };
}

/** Offline-Bereitschaft verdrängt kein wartendes Update. */
export function beiOfflineBereit(stand: UpdateStand): UpdateStand {
  if (stand.available) return stand;
  return { available: false, offlineReady: true, offen: true };
}

/**
 * „Später“ oder „Alles klar“.
 * Ein verfügbares Update bleibt merken, nur die große Leiste geht zu.
 */
export function spaeter(stand: UpdateStand): UpdateStand {
  if (stand.available) return { ...stand, offen: false, offlineReady: false };
  return { available: false, offlineReady: false, offen: false };
}
