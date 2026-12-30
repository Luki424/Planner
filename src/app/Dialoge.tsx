import { BlockDialog } from '../components/BlockDialog';
import { Modal } from '../components/Modal';
import { SeriesDialog } from '../components/SeriesDialog';
import { TaskDialog } from '../components/TaskDialog';
import type { AppState } from '../domain/types';
import type { Dialog } from './typen';

/** Die Dialoge für Aufgabe, Termin und Serie sowie die Kurzhilfe. */
export function Dialoge({
  dialog,
  state,
  defaultContextId,
  setDialog,
  date,
}: {
  dialog: Dialog;
  state: AppState;
  defaultContextId: string;
  setDialog: (dialog: Dialog) => void;
  date: string;
}) {
  return (
    <>
      {dialog?.kind === 'task' && (
        <TaskDialog
          task={dialog.task}
          contexts={state.contexts}
          members={state.members}
          defaultContextId={defaultContextId}
          defaultDueDate={null}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'block' && (
        <BlockDialog
          block={dialog.block}
          date={dialog.date ?? date}
          startMin={dialog.startMin}
          contexts={state.contexts}
          members={state.members}
          tasks={state.tasks}
          defaultContextId={defaultContextId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'series' && (
        <SeriesDialog
          series={dialog.series}
          contexts={state.contexts}
          members={state.members}
          defaultContextId={defaultContextId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'help' && (
        <Modal title="Kurzhilfe" onClose={() => setDialog(null)}>
          <ul className="help-list">
            <li>
              <b>Einplanen:</b> Aufgabe am Griff (⠿) auf die Zeitachse ziehen – das geht mit Maus
              und Finger. Oder „Einplanen" tippen, dann sucht der Planer die nächste freie Lücke.
            </li>
            <li>
              <b>Verschieben:</b> Blöcke am linken Griff ziehen; am unteren Rand ziehen ändert die
              Dauer.
            </li>
            <li>
              <b>Sprache:</b> das Mikrofon antippen und sprechen – „morgen um 15 Uhr Zahnarzt" wird zum
              Termin, „zwei Liter Milch und Brot für 3 Euro" landet auf der Einkaufsliste. Vor dem
              Übernehmen siehst du, was verstanden wurde.
            </li>
            <li>
              <b>Zurück in den Pool:</b> ↩ am Block, oder den Block auf den Pool ziehen.
            </li>
            <li>
              <b>Assistent:</b> die Sprechblase antippen und fragen – „was steht Donnerstag an" oder „Zahnarzt
              am Dienstag um zehn". Eingetragen wird erst, wenn du den Vorschlag bestätigst. Der
              Zugang wird einmal unter „Mehr" eingerichtet und bleibt auf diesem Gerät.
            </li>
            <li>
              <b>Tastatur:</b> <kbd>←</kbd>/<kbd>→</kbd> blättern, <kbd>t</kbd> heute,{' '}
              <kbd>d</kbd> Tag, <kbd>w</kbd> Woche, <kbd>m</kbd> Monat, <kbd>l</kbd> Liste,{' '}
              <kbd>e</kbd> Einkauf, <kbd>n</kbd> neue Aufgabe, <kbd>/</kbd> suchen, <kbd>k</kbd>{' '}
              fragen.
            </li>
          </ul>
        </Modal>
      )}
    </>
  );
}
