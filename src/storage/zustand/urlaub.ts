import type { Absence, AbsenceKind, Anniversary, ID, LeaveYear, Member, Trip, TripItem, TripItemKind } from '../../domain/types';
import { newId, set, inDenPapierkorb, sammle } from './kern';

/* ------------------------------------------------------ Urlaub und Reisen */

export function addMember(name: string, color: string, annualLeaveDays = 30): Member {
  const member: Member = { id: newId(), name: name.trim() || 'Person', color, annualLeaveDays };
  set((s) => ({ ...s, members: [...s.members, member] }));
  return member;
}

export function updateMember(id: ID, patch: Partial<Member>) {
  set((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
}

/** Löscht eine Person samt ihrer Abwesenheiten und Jahresangaben. */
export function deleteMember(id: ID) {
  set((s) => {
    // Aufgaben und Termine der Person bleiben bestehen – sie sind Arbeit, die
    // weiter ansteht. Nur die Zuordnung fällt weg, sie gelten dann als offen.
    const ohne = <T extends { memberIds: ID[] }>(list: T[]) =>
      list.map((e) =>
        e.memberIds.includes(id) ? { ...e, memberIds: e.memberIds.filter((m) => m !== id) } : e,
      );
    return {
      ...s,
      members: s.members.filter((m) => m.id !== id),
      absences: s.absences.filter((a) => a.memberId !== id),
      leaveYears: s.leaveYears.filter((y) => y.memberId !== id),
      tasks: ohne(s.tasks),
      blocks: ohne(s.blocks),
      series: ohne(s.series),
    };
  });
}

export type NewAbsenceInput = {
  memberId: ID;
  kind: AbsenceKind;
  startDate: string;
  endDate: string;
  note?: string;
  tripId?: ID | null;
};

export function addAbsence(input: NewAbsenceInput): Absence {
  // Verdrehte Eingaben still geraderücken statt einen Zeitraum ohne Tage anzulegen.
  const [startDate, endDate] =
    input.endDate < input.startDate
      ? [input.endDate, input.startDate]
      : [input.startDate, input.endDate];

  const absence: Absence = {
    id: newId(),
    memberId: input.memberId,
    kind: input.kind,
    startDate,
    endDate,
    note: input.note ?? '',
    tripId: input.tripId ?? null,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, absences: [...s.absences, absence] }));
  return absence;
}

export function updateAbsence(id: ID, patch: Partial<Absence>) {
  set((s) => ({
    ...s,
    absences: s.absences.map((a) => {
      if (a.id !== id) return a;
      const next = { ...a, ...patch };
      return next.endDate < next.startDate
        ? { ...next, startDate: next.endDate, endDate: next.startDate }
        : next;
    }),
  }));
}

export function deleteAbsence(id: ID) {
  set((s) => ({ ...s, absences: s.absences.filter((a) => a.id !== id) }));
}

/** Legt die Jahresangabe an oder ändert sie; die Kennung bleibt stabil. */
export function setLeaveYear(memberId: ID, year: number, patch: Partial<LeaveYear>) {
  set((s) => {
    const id = `${memberId}-${year}`;
    const existing = s.leaveYears.find((y) => y.id === id);
    const member = s.members.find((m) => m.id === memberId);
    const base: LeaveYear = existing ?? {
      id,
      memberId,
      year,
      entitlementDays: member?.annualLeaveDays ?? 30,
      carryOverDays: 0,
    };
    const next = { ...base, ...patch, id, memberId, year };
    return {
      ...s,
      leaveYears: existing
        ? s.leaveYears.map((y) => (y.id === id ? next : y))
        : [...s.leaveYears, next],
    };
  });
}

/* ------------------------------------------- Geburtstage und Jahrestage */

export function addAnniversary(input: Omit<Anniversary, 'id' | 'createdAt'>): Anniversary {
  const anniversary: Anniversary = {
    ...input,
    id: newId(),
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, anniversaries: [...s.anniversaries, anniversary] }));
  return anniversary;
}

export function updateAnniversary(id: ID, patch: Partial<Anniversary>) {
  set((s) => ({
    ...s,
    anniversaries: s.anniversaries.map((a) => (a.id === id ? { ...a, ...patch } : a)),
  }));
}

export function deleteAnniversary(id: ID) {
  set((s) => {
    const jahrestag = s.anniversaries.find((a) => a.id === id);
    return {
      ...s,
      anniversaries: s.anniversaries.filter((a) => a.id !== id),
      trash: jahrestag
        ? inDenPapierkorb(
            s,
            `Jahrestag „${jahrestag.title}"`,
            sammle(s, 'anniversaries', [jahrestag]),
          )
        : s.trash,
    };
  });
}

export function addTrip(input: Omit<Trip, 'id' | 'createdAt'>): Trip {
  const trip: Trip = { ...input, id: newId(), createdAt: new Date().toISOString() };
  set((s) => ({ ...s, trips: [...s.trips, trip] }));
  return trip;
}

export function updateTrip(id: ID, patch: Partial<Trip>) {
  set((s) => ({ ...s, trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
}

/** Löscht eine Reise samt ihrer Punkte; verknüpfte Abwesenheiten bleiben bestehen. */
export function deleteTrip(id: ID) {
  set((s) => {
    const reise = s.trips.find((t) => t.id === id);
    const punkte = s.tripItems.filter((i) => i.tripId === id);
    return {
      ...s,
      trips: s.trips.filter((t) => t.id !== id),
      tripItems: s.tripItems.filter((i) => i.tripId !== id),
      absences: s.absences.map((a) => (a.tripId === id ? { ...a, tripId: null } : a)),
      // Die Packliste kommt mit zurück – eine Reise ohne sie wäre ein Rumpf.
      trash: reise
        ? inDenPapierkorb(s, `Reise „${reise.title}"`, [
            ...sammle(s, 'trips', [reise]),
            ...sammle(s, 'tripItems', punkte),
          ])
        : s.trash,
    };
  });
}

export function addTripItem(input: {
  tripId: ID;
  kind: TripItemKind;
  title: string;
  estimatedCents?: number | null;
  date?: string | null;
  note?: string;
}): TripItem {
  const item: TripItem = {
    id: newId(),
    tripId: input.tripId,
    kind: input.kind,
    title: input.title.trim(),
    done: false,
    estimatedCents: input.estimatedCents ?? null,
    date: input.date ?? null,
    note: input.note ?? '',
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, tripItems: [...s.tripItems, item] }));
  return item;
}

export function updateTripItem(id: ID, patch: Partial<TripItem>) {
  set((s) => ({ ...s, tripItems: s.tripItems.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
}

export function toggleTripItem(id: ID) {
  set((s) => ({
    ...s,
    tripItems: s.tripItems.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
  }));
}

export function deleteTripItem(id: ID) {
  set((s) => ({ ...s, tripItems: s.tripItems.filter((i) => i.id !== id) }));
}
