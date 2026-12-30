import { Backlog } from '../components/Backlog';
import { MonthView } from '../components/MonthView';
import { WeekView } from '../components/WeekView';
import type { AppState, Block, ID, Task } from '../domain/types';
import type { Dispatch, SetStateAction } from 'react';
import type { View, Dialog, WeekPane } from './typen';

/** Der Reiter „Woche“ mit den Karteikarten Woche und Monat. */
export function Wochenreiter({
  monatsansicht,
  weekPane,
  setWeekPane,
  weekPoolOpen,
  setWeekPoolOpen,
  pool,
  state,
  activeContexts,
  date,
  today,
  setDialog,
  visibleBlocks,
  holidays,
  compact,
  setDate,
  setView,
}: {
  monatsansicht: boolean;
  weekPane: WeekPane;
  setWeekPane: (pane: WeekPane) => void;
  weekPoolOpen: boolean;
  setWeekPoolOpen: Dispatch<SetStateAction<boolean>>;
  pool: Task[];
  state: AppState;
  activeContexts: Set<ID>;
  date: string;
  today: string;
  setDialog: (dialog: Dialog) => void;
  visibleBlocks: Block[];
  holidays: Map<string, string>;
  compact: boolean;
  setDate: (date: string) => void;
  setView: (view: View) => void;
}) {
  return (
    <>
      {/*
        Kein Aufgabenpool daneben – weder im Monat noch in der Woche.
        Er belegte 370 der 1440 Pixel, und was blieb, teilten sich
        sieben Spalten: für den Titel eines Termins waren es am Ende
        75 Pixel. „Zahnarzttermin Dr. Berger" ist darin bei keiner
        Schriftgröße lesbar. Ohne ihn hat jede Spalte 186 statt 135.
        Eingeplant wird im Tag und auf der Liste; ein Klick auf den
        Wochentag führt dorthin.
      */}
      <div className={`week-wrap${monatsansicht ? ' is-month' : ''}`}>
        <div className="segmented inline week-tabs" role="tablist">
          <button
            className={weekPane === 'woche' ? 'on' : ''}
            role="tab"
            aria-selected={weekPane === 'woche'}
            onClick={() => setWeekPane('woche')}
          >
            Woche
          </button>
          <button
            className={weekPane === 'monat' ? 'on' : ''}
            role="tab"
            aria-selected={weekPane === 'monat'}
            onClick={() => setWeekPane('monat')}
          >
            Monat
          </button>
        </div>

        {/*
          Nur in der Woche: dort zieht man Aufgaben auf einen Tag.
          Im Monat gibt es keine Ablagefläche dafür.
        */}
        {!monatsansicht && (
          <button
            className="btn ghost week-pool-toggle"
            aria-expanded={weekPoolOpen}
            onClick={() => setWeekPoolOpen((offen) => !offen)}
          >
            {weekPoolOpen ? '▴' : '▾'} Inbox
            {!weekPoolOpen && pool.length > 0 && (
              <span className="chip-count">{pool.length}</span>
            )}
          </button>
        )}

        {!monatsansicht && weekPoolOpen && (
          <Backlog
            tasks={pool}
            contexts={state.contexts}
            members={state.members}
            activeContexts={activeContexts}
            targetDate={date}
            today={today}
            variant="strip"
            onEditTask={(task) => setDialog({ kind: 'task', task })}
            onNewTask={() => setDialog({ kind: 'task', task: null })}
          />
        )}

        {monatsansicht ? (
          <MonthView
            state={state}
            blocks={visibleBlocks}
            anchorDate={date}
            today={today}
            activeContexts={activeContexts}
            holidays={holidays}
            // Am Handy ist ein Feld rund 55 px breit; mehr als zwei
            // Zeilen wären dort nur noch Streifen.
            maxPerDay={compact ? 2 : 4}
            onOpenDay={(d) => {
              setDate(d);
              setView('day');
            }}
            onOpenWeek={(d) => {
              setDate(d);
              setWeekPane('woche');
            }}
            onNewOn={(d) =>
              setDialog({
                kind: 'block',
                block: null,
                startMin: state.settings.dayStartMin + 180,
                date: d,
              })
            }
          />
        ) : (
          <WeekView
            state={state}
            blocks={visibleBlocks}
            anchorDate={date}
            today={today}
            activeContexts={activeContexts}
            holidays={holidays}
            onOpenDay={(d) => {
              setDate(d);
              setView('day');
            }}
            onNewOn={(d) =>
              setDialog({
                kind: 'block',
                block: null,
                startMin: state.settings.dayStartMin + 180,
                date: d,
              })
            }
            compact={compact}
            onEditTask={(task) => setDialog({ kind: 'task', task })}
            onEditBlock={(block) =>
              setDialog({ kind: 'block', block, startMin: block.startMin })
            }
          />
        )}
      </div>
    </>
  );
}
