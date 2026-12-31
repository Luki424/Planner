import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { UPDATE_RUHE, beiNeuerFassung, beiOfflineBereit, spaeter } from './appUpdateStand';

export type AppUpdate = {
  /** Eine neue Fassung liegt bereit und wartet auf Bestätigung. */
  available: boolean;
  /** Die App wurde für den Betrieb ohne Netz eingerichtet. */
  offlineReady: boolean;
  /** Die große Leiste ist offen. Nach „Später“ bleibt available trotzdem wahr. */
  offen: boolean;
  apply: () => void;
  dismiss: () => void;
};

/**
 * Verwaltet den Service Worker.
 *
 * Aktualisiert wird erst auf Zuruf: eine neue Fassung mitten im Einkauf
 * einzuspielen würde die Seite neu laden und die Liste vor der Nase
 * wegziehen. „Später“ merkt sich die Fassung und lässt einen kleinen
 * Ladeknopf stehen.
 */
export function useAppUpdate(): AppUpdate {
  const [stand, setStand] = useState(UPDATE_RUHE);
  const [apply, setApply] = useState<() => void>(() => () => {});

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onNeedRefresh: () => setStand((alt) => beiNeuerFassung(alt)),
      onOfflineReady: () => setStand((alt) => beiOfflineBereit(alt)),
    });
    // In eine Funktion gewickelt, sonst hielte useState sie für einen Erzeuger.
    setApply(() => () => void update(true));
  }, []);

  return {
    available: stand.available,
    offlineReady: stand.offlineReady,
    offen: stand.offen,
    apply,
    dismiss: () => setStand((alt) => spaeter(alt)),
  };
}
