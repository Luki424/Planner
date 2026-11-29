import { MemberDots } from '../components/MemberPicker';
import { DayTimeline } from '../components/DayTimeline';
import { KIND_ICONS, describeLead, describeOccurrence } from '../domain/anniversaries';
import { ABSENCE_LABELS } from '../domain/leave';
import type { AppState, Block, ID } from '../domain/types';
import { rolloverOpenTasks } from '../storage/store';
import type { ReactNode } from 'react';
import type { Dialog } from './typen';
import type { Absence } from '../domain/types';
import type { Occurrence } from '../domain/anniversaries';

/** Der Reiter „Tag“: Pool und Zeitachse, darüber Hinweise auf Feiertage, Abwesenheiten und Jahrestage. */
export function Tagesansicht({
  compact,
  dayPane,
  gross,
  backlog,
  setDialog,
  state,
  rolloverCount,
  yesterday,
  date,
  dayHoliday,
  dayAbsences,
  dayAnniversaries,
  today,
  visibleBlocks,
  activeContexts,
}: {
  compact: boolean;
  dayPane: 'plan' | 'pool';
  gross: boolean;
  backlog: ReactNode;
  setDialog: (dialog: Dialog) => void;
  state: AppState;
  rolloverCount: number;
  yesterday: string;
  date: string;
  dayHoliday: string | null;
  dayAbsences: Absence[];
  dayAnniversaries: Occurrence[];
  today: string;
  visibleBlocks: Block[];
  activeContexts: Set<ID>;
}) {
  return (
    <>
      {(!compact || (dayPane === 'pool' && !gross)) && backlog}
      {(!compact || dayPane === 'plan' || gross) && (
        <div className="day-column">
          <div className="day-toolbar">
            <button
              className="btn"
              onClick={() =>
                setDialog({
                  kind: 'block',
                  block: null,
                  startMin: state.settings.dayStartMin + 180,
                })
              }
            >
              + Termin
            </button>
            {rolloverCount > 0 && (
              <button
                className="btn ghost"
                title="Nicht erledigte Aufgaben vom Vortag auf diesen Tag ziehen"
                onClick={() => rolloverOpenTasks(yesterday, date)}
              >
                {rolloverCount} vom Vortag
              </button>
            )}
            <span className="spacer" />
            <span className="muted small hide-narrow">
              Am Griff ziehen · Doppelklick legt einen Termin an
            </span>
          </div>
          {(dayHoliday || dayAbsences.length > 0 || dayAnniversaries.length > 0) && (
            <div className="day-notice">
              {dayHoliday && <span className="notice-tag holiday">{dayHoliday}</span>}
              {dayAnniversaries.map((o) => (
                <span key={o.anniversary.id} className="notice-tag anniversary">
                  <span aria-hidden="true">{KIND_ICONS[o.anniversary.kind]}</span>
                  {describeOccurrence(o)}
                  {o.inDays > 0 && <em> · {describeLead(o.inDays)}</em>}
                  <MemberDots memberIds={o.anniversary.memberIds} members={state.members} />
                </span>
              ))}
              {dayAbsences.map((absence) => {
                const member = state.members.find((m) => m.id === absence.memberId);
                return (
                  <span
                    key={absence.id}
                    className="notice-tag"
                    style={{ '--accent': member?.color } as React.CSSProperties}
                  >
                    <span className="dot" />
                    {member?.name}: {ABSENCE_LABELS[absence.kind]}
                  </span>
                );
              })}
            </div>
          )}
          <DayTimeline
            date={date}
            today={today}
            blocks={visibleBlocks.filter((b) => b.date === date)}
            tasks={state.tasks}
            contexts={state.contexts}
            members={state.members}
            activeContexts={activeContexts}
            settings={state.settings}
            onEditBlock={(block) =>
              setDialog({ kind: 'block', block, startMin: block.startMin })
            }
            onEditTask={(task) => setDialog({ kind: 'task', task })}
            onNewBlockAt={(startMin) => setDialog({ kind: 'block', block: null, startMin })}
          />
        </div>
      )}
    </>
  );
}
