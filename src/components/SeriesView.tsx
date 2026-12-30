import { Icon } from '../app/Icon';
import { SYMBOLE } from '../domain/symbole';
import { addDays, formatDateShort, formatDuration, formatTime, today as todayISO } from '../domain/dates';
import { describePattern, seriesOccursOn, zustaendigAm } from '../domain/recurrence';
import type { Context, Member, Series, Task } from '../domain/types';
import { updateSeries } from '../storage/store';

type Props = {
  series: Series[];
  contexts: Context[];
  members?: Member[];
  tasks?: Task[];
  onEdit: (series: Series) => void;
  onNew: () => void;
};

/** Die nächste Fälligkeit ab heute, höchstens ein gutes Jahr voraus. */
function naechsterTag(series: Series, ab: string): string | null {
  for (let d = ab, i = 0; i < 400; d = addDays(d, 1), i += 1) {
    if (seriesOccursOn(series, d)) return d;
  }
  return null;
}

/**
 * Wer bei einer Serie im Wechsel in den letzten acht Wochen wie oft dran war
 * und es erledigt hat – damit „gerecht verteilt" nicht nur ein Gefühl ist.
 */
function bilanz(series: Series, tasks: Task[], heute: string): Map<string, number> {
  const ab = addDays(heute, -56);
  const zaehler = new Map<string, number>();
  for (const t of tasks) {
    if (t.seriesId !== series.id || t.status !== 'done' || !t.seriesDate) continue;
    if (t.seriesDate < ab || t.seriesDate > heute) continue;
    for (const id of t.memberIds) zaehler.set(id, (zaehler.get(id) ?? 0) + 1);
  }
  return zaehler;
}

export function SeriesView({ series, contexts, members = [], tasks = [], onEdit, onNew }: Props) {
  const heute = todayISO();
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? '?';
  return (
    <section className="panel wide">
      <header className="panel-head">
        <h2>Wiederkehrende Aufgaben</h2>
        <button className="btn primary" onClick={onNew}>
          + Serie
        </button>
      </header>

      <ul className="series-list">
        {[...series]
          .sort((a, b) => a.title.localeCompare(b.title, 'de'))
          .map((item) => {
            const context = contexts.find((c) => c.id === item.contextId);
            return (
              <li
                key={item.id}
                className={`series-card${item.active ? '' : ' inactive'}`}
                style={{ '--accent': context?.color } as React.CSSProperties}
              >
                <div className="series-main">
                  <button className="series-title" onClick={() => onEdit(item)}>
                    {item.title}
                  </button>
                  <span className="task-meta">
                    <span className="dot" />
                    {context?.name} · {describePattern(item.pattern)} ·{' '}
                    {item.allDay ? 'ganztägig' : formatDuration(item.estimateMin)}
                    {item.autoScheduleMin !== null && (
                      <> · fest um {formatTime(item.autoScheduleMin)}</>
                    )}
                    {item.endDate && <> · bis {item.endDate}</>}
                    {item.skipped.length > 0 && <> · {item.skipped.length}× übersprungen</>}
                  </span>
                  {item.wechsel && item.memberIds.length > 1 && (
                    <WechselZeile item={item} heute={heute} tasks={tasks} name={name} />
                  )}
                </div>
                <label
                  className="switch"
                  title={item.active ? 'Serie pausieren' : 'Serie aktivieren'}
                >
                  <input
                    type="checkbox"
                    checked={item.active}
                    onChange={(e) => updateSeries(item.id, { active: e.target.checked })}
                  />
                  <span>{item.active ? 'aktiv' : 'pausiert'}</span>
                </label>
              </li>
            );
          })}
      </ul>

      {series.length === 0 && (
        <p className="empty">
          Noch keine Serien. Typische Kandidaten: tägliche Mail-Zeit, Wochenplanung am Montag,
          monatliche Abrechnung.{' '}
          <button className="link" onClick={onNew}>
            Erste Serie anlegen
          </button>
        </p>
      )}
    </section>
  );
}

function WechselZeile({
  item,
  heute,
  tasks,
  name,
}: {
  item: Series;
  heute: string;
  tasks: Task[];
  name: (id: string) => string;
}) {
  const tag = item.active ? naechsterTag(item, heute) : null;
  const dran = tag ? zustaendigAm(item, tag)[0] : null;
  const erledigt = bilanz(item, tasks, heute);
  return (
    <span className="wechsel-zeile">
      <Icon d={SYMBOLE.wechsel} /> im Wechsel
      {dran && tag && (
        <>
          {' '}
          · als Nächstes <strong>{name(dran)}</strong> ({tag === heute ? 'heute' : formatDateShort(tag)})
        </>
      )}
      {erledigt.size > 0 && (
        <>
          {' '}
          · 8 Wochen:{' '}
          {item.memberIds.map((id) => `${name(id)} ${erledigt.get(id) ?? 0}×`).join(', ')}
        </>
      )}
    </span>
  );
}
