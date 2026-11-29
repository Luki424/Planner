import { BucketView } from '../components/BucketView';
import { SeriesView } from '../components/SeriesView';
import { TodoView } from '../components/TodoView';
import type { AppState, ID } from '../domain/types';
import type { Dialog, TodoPane } from './typen';

/** Der Reiter „Liste“: Zu erledigen, Wiederkehrend und Bucketlist. */
export function Listenreiter({
  todoPane,
  setTodoPane,
  state,
  today,
  activeContexts,
  date,
  setDialog,
}: {
  todoPane: TodoPane;
  setTodoPane: (pane: TodoPane) => void;
  state: AppState;
  today: string;
  activeContexts: Set<ID>;
  date: string;
  setDialog: (dialog: Dialog) => void;
}) {
  return (
    <>
      <div className="segmented inline todo-tabs" role="tablist">
        <button
          className={todoPane === 'offen' ? 'on' : ''}
          role="tab"
          aria-selected={todoPane === 'offen'}
          onClick={() => setTodoPane('offen')}
        >
          Zu erledigen
        </button>
        <button
          className={todoPane === 'serien' ? 'on' : ''}
          role="tab"
          aria-selected={todoPane === 'serien'}
          onClick={() => setTodoPane('serien')}
        >
          Wiederkehrend
        </button>
        {/*
          Die Bucketlist steht hier und nicht als eigener Reiter: Sie
          gehört zu den Listen, und die untere Leiste trägt schon sechs
          Einträge – ein siebter macht sie auf einem Handy unbrauchbar.
        */}
        <button
          className={todoPane === 'bucket' ? 'on' : ''}
          role="tab"
          aria-selected={todoPane === 'bucket'}
          onClick={() => setTodoPane('bucket')}
        >
          Bucketlist
        </button>
      </div>
      {todoPane === 'offen' && (
        <TodoView
          state={state}
          today={today}
          activeContexts={activeContexts}
          targetDate={date}
          onEditTask={(task) => setDialog({ kind: 'task', task })}
        />
      )}
      {todoPane === 'serien' && (
        <SeriesView
          series={state.series}
          contexts={state.contexts}
          members={state.members}
          tasks={state.tasks}
          onEdit={(series) => setDialog({ kind: 'series', series })}
          onNew={() => setDialog({ kind: 'series', series: null })}
        />
      )}
      {todoPane === 'bucket' && <BucketView items={state.bucket} members={state.members} />}
    </>
  );
}
