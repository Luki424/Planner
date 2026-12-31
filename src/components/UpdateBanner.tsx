import * as React from 'react';
import type { AppUpdate } from '../hooks/useAppUpdate';

// Die Tests laufen über tsx ohne die JSX-Automatik des Builds.
void React.createElement;

/**
 * Hinweis, dass eine neue Fassung bereitliegt.
 * „Später“ klappt nur die große Leiste zu. Laden bleibt ein eigener Tipp.
 */
export function UpdateBanner({ update }: { update: AppUpdate }) {
  if (update.available && !update.offen) {
    return (
      <div className="update-hinweis" role="status">
        <span className="update-titel">Update verfügbar</span>
        <button type="button" className="btn primary tiny" onClick={update.apply}>
          Jetzt laden
        </button>
      </div>
    );
  }

  if (!update.offen || (!update.available && !update.offlineReady)) return null;

  return (
    <div className={`update-banner${update.available ? ' verfuegbar' : ''}`} role="status">
      {update.available ? (
        <>
          <span className="update-titel">Update verfügbar</span>
          <span>Eine neue Fassung liegt bereit.</span>
          <button type="button" className="btn ghost tiny" onClick={update.dismiss}>
            Später
          </button>
          <button type="button" className="btn primary tiny" onClick={update.apply}>
            Jetzt laden
          </button>
        </>
      ) : (
        <>
          <span>Der Planer funktioniert jetzt auch ohne Netz.</span>
          <button type="button" className="btn ghost tiny" onClick={update.dismiss}>
            Alles klar
          </button>
        </>
      )}
    </div>
  );
}
