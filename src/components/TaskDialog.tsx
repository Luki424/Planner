import { useState } from 'react';
import { memberIdsOf } from '../domain/people';
import type { Context, Member, Task } from '../domain/types';
import {
  addTask,
  addTeilaufgaben,
  deleteTask,
  deleteTeilaufgabe,
  neueTeilaufgabe,
  toggleTeilaufgabe,
  updateTask,
  useStore,
} from '../storage/store';
import { geordnet, type Teilaufgaben } from '../domain/teilaufgaben';
import { TeilaufgabenListe } from './TeilaufgabenListe';
import { DurationSelect } from './DurationSelect';
import { Kommentare } from './Kommentare';
import { MemberPicker } from './MemberPicker';
import { Modal } from './Modal';

type Props = {
  task: Task | null;
  contexts: Context[];
  members: Member[];
  defaultContextId: string;
  defaultDueDate?: string | null;
  onClose: () => void;
};

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];

export function TaskDialog({
  task,
  contexts,
  members,
  defaultContextId,
  defaultDueDate,
  onClose,
}: Props) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [contextId, setContextId] = useState(task?.contextId ?? defaultContextId);
  const [estimateMin, setEstimateMin] = useState(task?.estimateMin ?? 30);
  const [allDay, setAllDay] = useState(Boolean(task?.allDay));
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDueDate ?? '');
  const [memberIds, setMemberIds] = useState(task ? memberIdsOf(task) : []);
  /*
   * Teilaufgaben einer bestehenden Aufgabe gehen sofort in den Speicher – ein
   * Häkchen soll nicht erst mit „Speichern" gelten, und der andere soll es
   * gleich sehen. Bei einer neuen Aufgabe sammelt ein Entwurf, bis sie
   * angelegt wird.
   */
  const gespeichert = useStore((s) =>
    task ? s.tasks.find((t) => t.id === task.id)?.teilaufgaben : undefined,
  );
  const [entwurfTeile, setEntwurfTeile] = useState<Teilaufgaben>({});
  const teile = task ? gespeichert : entwurfTeile;

  const save = () => {
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      notes,
      contextId,
      estimateMin: allDay ? 0 : estimateMin,
      allDay,
      dueDate: dueDate || null,
      memberIds,
    };
    if (task) updateTask(task.id, payload);
    else addTask({ ...payload, teilaufgaben: entwurfTeile });
    onClose();
  };

  return (
    <Modal
      title={task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
      onClose={onClose}
      footer={
        <>
          {task && (
            <button
              className="btn danger ghost"
              onClick={() => {
                deleteTask(task.id);
                onClose();
              }}
            >
              Löschen
            </button>
          )}
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary" onClick={save} disabled={!title.trim()}>
            Speichern
          </button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span>Titel</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Was steht an?"
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Bereich</span>
            <select value={contextId} onChange={(e) => setContextId(e.target.value)}>
              {contexts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Dauer</span>
            <DurationSelect
              estimateMin={estimateMin}
              allDay={allDay}
              onChange={(next) => {
                setEstimateMin(next.estimateMin);
                setAllDay(next.allDay);
              }}
              options={DURATIONS}
            />
          </label>

          <label className="field">
            <span>Fällig bis</span>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>

        <MemberPicker members={members} value={memberIds} onChange={setMemberIds} />

        <TeilaufgabenListe
          liste={geordnet(teile)}
          onAdd={(texte) => {
            if (task) addTeilaufgaben(task.id, texte);
            else
              setEntwurfTeile((alt) => ({
                ...alt,
                ...Object.fromEntries(
                  texte.map((t, i) => {
                    const n = neueTeilaufgabe(t, i);
                    return [n.id, n];
                  }),
                ),
              }));
          }}
          onToggle={(id) => {
            if (task) toggleTeilaufgabe(task.id, id);
            else
              setEntwurfTeile((alt) => ({ ...alt, [id]: { ...alt[id], done: !alt[id].done } }));
          }}
          onDelete={(id) => {
            if (task) deleteTeilaufgabe(task.id, id);
            else
              setEntwurfTeile((alt) => {
                const { [id]: _weg, ...rest } = alt;
                return rest;
              });
          }}
        />

        <label className="field">
          <span>Notizen</span>
          <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {task?.seriesId && (
          <p className="hint">
            Diese Aufgabe stammt aus einer Serie. Änderungen gelten nur für diesen Termin.
          </p>
        )}
        <button type="submit" hidden />
      </form>
      {/* Erst nach dem Anlegen: Ein Kommentar braucht etwas, woran er hängt. */}
      {task && <Kommentare ziel={{ sammlung: 'tasks', id: task.id }} />}
    </Modal>
  );
}
