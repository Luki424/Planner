import { KOMMENTAR_MAX, type Kommentar } from '../../domain/kommentare';
import type { ID } from '../../domain/types';
import { newId, set, wer } from './kern';

/* ---------------------------------------------------------- Kommentare */

/** Woran ein Kommentar hängt: an einer Aufgabe oder an einem festen Termin. */
export type KommentarZiel = { sammlung: 'tasks' | 'blocks'; id: ID };

export function addKommentar(ziel: KommentarZiel, text: string): Kommentar | null {
  const sauber = text.trim().slice(0, KOMMENTAR_MAX);
  if (!sauber) return null;
  const kommentar: Kommentar = { id: newId(), text: sauber, von: wer, am: new Date().toISOString() };
  set((s) => {
    if (ziel.sammlung === 'tasks') {
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === ziel.id
            ? { ...t, kommentare: { ...(t.kommentare ?? {}), [kommentar.id]: kommentar } }
            : t,
        ),
      };
    }
    return {
      ...s,
      blocks: s.blocks.map((b) =>
        b.id === ziel.id
          ? { ...b, kommentare: { ...(b.kommentare ?? {}), [kommentar.id]: kommentar } }
          : b,
      ),
    };
  });
  return kommentar;
}

export function deleteKommentar(ziel: KommentarZiel, kommentarId: ID) {
  const ohne = <T extends { id: ID; kommentare?: Record<string, Kommentar> }>(e: T): T => {
    if (e.id !== ziel.id || !e.kommentare?.[kommentarId]) return e;
    const { [kommentarId]: _weg, ...rest } = e.kommentare;
    return { ...e, kommentare: rest };
  };
  set((s) =>
    ziel.sammlung === 'tasks'
      ? { ...s, tasks: s.tasks.map(ohne) }
      : { ...s, blocks: s.blocks.map(ohne) },
  );
}
