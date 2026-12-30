import { useEffect, useState } from 'react';
import { formatDuration, formatTime } from '../domain/dates';
import { naechsterTermin } from '../domain/tagesstand';
import type { Block, Task } from '../domain/types';

const jetzt = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

/** Rundanzeige aus Strichen, wie im LukAI-Dashboard. */
function Ring({ anteil }: { anteil: number }) {
  const striche = 24;
  const an = Math.round(Math.min(1, Math.max(0, anteil)) * striche);
  return (
    <svg className="kachel-ring" viewBox="0 0 200 200" aria-hidden="true">
      {Array.from({ length: striche }, (_, i) => (
        <line
          key={i}
          className={i < an ? 'an' : ''}
          x1="100"
          y1="14"
          x2="100"
          y2="42"
          transform={`rotate(${(i * 360) / striche} 100 100)`}
        />
      ))}
    </svg>
  );
}

/**
 * Der Tag auf einen Blick: nächster Termin, Erledigtes, verplante Zeit.
 * Am Handy bleibt nur der nächste Termin – die Zeitachse braucht den Platz.
 */
export function TagKacheln({
  bloecke,
  aufgaben,
  istHeute,
  erledigt,
  offen,
  verplantMin,
  kapazitaetMin,
}: {
  bloecke: Block[];
  aufgaben: Task[];
  istHeute: boolean;
  erledigt: number;
  offen: number;
  verplantMin: number;
  kapazitaetMin: number;
}) {
  const [nowMin, setNowMin] = useState(jetzt);
  useEffect(() => {
    const timer = setInterval(() => setNowMin(jetzt()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const n = naechsterTermin(bloecke, aufgaben, nowMin, istHeute);
  const wann = !n
    ? null
    : n.inMin === null
      ? formatTime(n.startMin)
      : n.inMin === 0
        ? 'Läuft'
        : `in ${formatDuration(n.inMin)}`;
  const gesamt = erledigt + offen;

  return (
    <section className="kacheln" aria-label="Der Tag auf einen Blick">
      <div className="kachel naechstes">
        <Ring anteil={n?.inMin === null || !n ? 0 : 1 - n.inMin / 120} />
        <div className="kachel-text">
          <span className="kachel-titel">{istHeute ? 'Als Nächstes' : 'Erster Termin'}</span>
          <strong>{wann ?? 'Nichts mehr offen'}</strong>
          {n && (
            <span className="kachel-fuss">
              {n.titel} · {formatTime(n.startMin)}–{formatTime(n.endeMin)}
            </span>
          )}
        </div>
      </div>
      <div className="kachel erledigt">
        <Ring anteil={gesamt ? erledigt / gesamt : 0} />
        <div className="kachel-text">
          <span className="kachel-titel">Erledigt</span>
          <strong>{gesamt ? `${erledigt}/${gesamt}` : '–'}</strong>
          <span className="kachel-fuss">{gesamt ? `${offen} offen` : 'Keine Aufgaben'}</span>
        </div>
      </div>
      <div className="kachel verplant">
        <Ring anteil={kapazitaetMin ? verplantMin / kapazitaetMin : 0} />
        <div className="kachel-text">
          <span className="kachel-titel">Verplant</span>
          <strong>{verplantMin ? formatDuration(verplantMin) : '–'}</strong>
          <span className="kachel-fuss">von {formatDuration(kapazitaetMin)}</span>
        </div>
      </div>
    </section>
  );
}
