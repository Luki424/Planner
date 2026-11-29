import type { ID, Expense, RecurringExpense, RecurringInterval, Receipt } from '../../domain/types';
import type { Ausgleich } from '../../domain/ausgleich';
import { newId, state, set, inDenPapierkorb, sammle } from './kern';
import { clearDoneShoppingItems } from './einkauf';

/* ---------------------------------------------------------- Haushaltskasse */

export type NewExpenseInput = {
  date: string;
  title: string;
  cents: number;
  estimatedCents?: number | null;
  category?: string;
  memberIds?: ID[];
  note?: string;
};

export function addExpense(input: NewExpenseInput): Expense {
  const expense: Expense = {
    id: newId(),
    date: input.date,
    title: input.title.trim() || 'Ausgabe',
    cents: Math.max(0, Math.round(input.cents)),
    estimatedCents: input.estimatedCents ?? null,
    category: input.category?.trim() || 'Sonstiges',
    memberIds: input.memberIds ?? [],
    note: input.note ?? '',
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, expenses: [...s.expenses, expense] }));
  return expense;
}

export function updateExpense(id: ID, patch: Partial<Expense>) {
  set((s) => ({ ...s, expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
}

export function deleteExpense(id: ID) {
  /*
   * Der Beleg geht mit. Bliebe er liegen, wäre er ein Bild ohne Bezug: nicht
   * mehr auffindbar, aber weiter in jedem Abgleich mitgeschleppt.
   */
  set((s) => {
    const ausgabe = s.expenses.find((e) => e.id === id);
    const belege = s.receipts.filter((r) => r.expenseId === id);
    return {
      ...s,
      expenses: s.expenses.filter((e) => e.id !== id),
      receipts: s.receipts.filter((r) => r.expenseId !== id),
      // Der Beleg geht mit – und kommt mit zurück.
      trash: ausgabe
        ? inDenPapierkorb(s, `Ausgabe „${ausgabe.title}"`, [
            ...sammle(s, 'expenses', [ausgabe]),
            ...sammle(s, 'receipts', belege),
          ])
        : s.trash,
    };
  });
}

/* ----------------------------------------------------------------- Belege */

/**
 * Legt einen fotografierten Beleg zu einer Ausgabe.
 *
 * Je Ausgabe genau einer: Ein zweiter ersetzt den ersten. Wer wirklich zwei
 * Bons hat, hat zwei Einkäufe – und dafür gibt es zwei Ausgaben.
 */
export function addReceipt(expenseId: ID, image: string, addedBy: string | null = null): Receipt {
  const receipt: Receipt = {
    id: newId(),
    expenseId,
    image,
    addedBy,
    createdAt: new Date().toISOString(),
  };
  set((s) => ({
    ...s,
    receipts: [...s.receipts.filter((r) => r.expenseId !== expenseId), receipt],
  }));
  return receipt;
}

/**
 * Entfernt alle Belegbilder, um Platz zu schaffen.
 *
 * Bewusst **nicht** über den Papierkorb, anders als `deleteReceipt`. Wer
 * hier tippt, hat kein Speicherproblem gelöst, wenn die Bilder anschließend
 * im Papierkorb weiterliegen – genau das ist die Falle, die diese Funktion
 * umgeht. Eine Rücknahme gibt es dafür nicht, und das muss vorher dastehen.
 *
 * Die Ausgaben selbst bleiben unberührt: Der Betrag ist gebucht, nur das
 * Foto zum Nachschauen ist weg.
 */
export function belegbilderEntfernen(): number {
  const anzahl = state.receipts.length;
  if (anzahl > 0) set((s) => ({ ...s, receipts: [] }));
  return anzahl;
}

export function deleteReceipt(id: ID) {
  set((s) => {
    const beleg = s.receipts.find((r) => r.id === id);
    return {
      ...s,
      receipts: s.receipts.filter((r) => r.id !== id),
      trash: beleg ? inDenPapierkorb(s, 'Beleg', sammle(s, 'receipts', [beleg])) : s.trash,
    };
  });
}

/**
 * Bucht den Inhalt des Wagens als Ausgabe und räumt die Liste auf.
 *
 * Das Preisgedächtnis lernt dabei wie beim schlichten Aufräumen – aber aus
 * den geschätzten Einzelpreisen, nicht aus dem Rechnungsbetrag: der gilt für
 * den ganzen Einkauf und ließe sich keiner einzelnen Position zuordnen.
 */
export function bookDoneAsExpense(input: {
  date: string;
  title: string;
  cents: number;
  category?: string;
  memberIds?: ID[];
  note?: string;
  /** Fotografierter Bon, schon verkleinert. */
  receipt?: string | null;
  receiptBy?: string | null;
}): Expense | null {
  const abgehakt = state.shopping.filter((item) => item.done);
  if (abgehakt.length === 0) return null;

  const geschaetzt = abgehakt.reduce((sum, item) => sum + (item.estimatedCents ?? 0), 0);
  const expense = addExpense({
    ...input,
    estimatedCents: geschaetzt > 0 ? geschaetzt : null,
  });
  if (input.receipt) addReceipt(expense.id, input.receipt, input.receiptBy ?? null);
  clearDoneShoppingItems();
  return expense;
}

/* ------------------------------------------------------------ Feste Kosten */

export type NewRecurringInput = {
  title: string;
  cents: number;
  category?: string;
  memberIds?: ID[];
  interval?: RecurringInterval;
  startMonth: string;
  note?: string;
};

export function addRecurringExpense(input: NewRecurringInput): RecurringExpense {
  const rule: RecurringExpense = {
    id: newId(),
    title: input.title.trim() || 'Fester Posten',
    cents: Math.max(0, Math.round(input.cents)),
    category: input.category?.trim() || 'Wohnen',
    memberIds: input.memberIds ?? [],
    interval: input.interval ?? 'monatlich',
    startMonth: input.startMonth,
    endMonth: null,
    note: input.note ?? '',
    createdAt: new Date().toISOString(),
  };
  set((s) => ({ ...s, recurringExpenses: [...s.recurringExpenses, rule] }));
  return rule;
}

export function updateRecurringExpense(id: ID, patch: Partial<RecurringExpense>) {
  set((s) => ({
    ...s,
    recurringExpenses: s.recurringExpenses.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  }));
}

/**
 * Betrag ändern heißt: den alten Posten beenden und einen neuen anlegen.
 *
 * Eine Mieterhöhung ab Juli soll den Juni nicht rückwirkend teurer machen.
 * Mit Start- und Endmonat bildet das die Wirklichkeit ab und kommt ohne
 * Sondermechanik für rückwirkende Änderungen aus.
 */
export function changeRecurringAmount(
  id: ID,
  cents: number,
  fromMonth: string,
): RecurringExpense | null {
  const alt = state.recurringExpenses.find((r) => r.id === id);
  if (!alt) return null;

  const vorMonat = shiftMonthKey(fromMonth, -1);
  // Ab dem Startmonat geändert: dann gibt es nichts zu bewahren.
  if (fromMonth <= alt.startMonth) {
    updateRecurringExpense(id, { cents: Math.max(0, Math.round(cents)) });
    return { ...alt, cents };
  }

  updateRecurringExpense(id, { endMonth: vorMonat });
  return addRecurringExpense({
    title: alt.title,
    cents,
    category: alt.category,
    memberIds: alt.memberIds,
    interval: alt.interval,
    startMonth: fromMonth,
    note: alt.note,
  });
}

/** Beendet einen Posten, ohne die Vergangenheit zu verändern. */
export function endRecurringExpense(id: ID, lastMonth: string) {
  updateRecurringExpense(id, { endMonth: lastMonth });
}

export function deleteRecurringExpense(id: ID) {
  set((s) => ({ ...s, recurringExpenses: s.recurringExpenses.filter((r) => r.id !== id) }));
}

/** Nur hier gebraucht – die Monatsrechnung liegt in domain/budget. */
function shiftMonthKey(key: string, delta: number): string {
  let jahr = Number(key.slice(0, 4));
  let monat = Number(key.slice(5, 7)) + delta;
  while (monat < 1) {
    monat += 12;
    jahr -= 1;
  }
  while (monat > 12) {
    monat -= 12;
    jahr += 1;
  }
  return `${jahr}-${String(monat).padStart(2, '0')}`;
}

/* ------------------------------------------------------------- Ausgleich */

/** Hält fest, dass eine Person der anderen Geld gegeben hat. */
export function addAusgleich(input: { vonId: ID; anId: ID; cents: number; date: string }) {
  if (input.cents <= 0 || input.vonId === input.anId) return;
  const eintrag: Ausgleich = { id: newId(), ...input, createdAt: new Date().toISOString() };
  set((s) => ({
    ...s,
    settings: {
      ...s.settings,
      ausgleiche: { ...(s.settings.ausgleiche ?? {}), [eintrag.id]: eintrag },
    },
  }));
}

/** Nimmt einen versehentlich erfassten Ausgleich zurück. */
export function deleteAusgleich(id: ID) {
  set((s) => {
    const alle = s.settings.ausgleiche ?? {};
    if (!(id in alle)) return s;
    const { [id]: _weg, ...rest } = alle;
    return { ...s, settings: { ...s.settings, ausgleiche: rest } };
  });
}
