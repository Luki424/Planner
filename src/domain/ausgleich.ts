import type { Expense, ID, Member } from './types';

/**
 * Wer schuldet wem – der Ausgleich in der Haushaltskasse.
 *
 * Vorbild sind Splitwise und Honeydue: Bei Paaren ist „wer hat wie viel
 * ausgelegt" einer der häufigsten Gründe für eine Finanz-App. Die Daten
 * dafür hatte der Planer schon („wer hat bezahlt"), nur die Rechnung fehlte.
 *
 * Die Regel, bewusst einfach:
 *  - Jede Ausgabe gehört dem Haushalt und wird **auf alle Personen gleich
 *    verteilt**.
 *  - Bezahlt hat, wer an der Ausgabe steht; mehrere teilen sich den Betrag.
 *  - Ohne Angabe ist sie aus der gemeinsamen Kasse bezahlt – dann schuldet
 *    niemand niemandem etwas.
 *  - Feste Kosten zählen nicht mit: Miete und Strom sind meist längst über
 *    Daueraufträge geregelt, und eine Miete, die einer überweist, würde den
 *    Ausgleich jeden Monat um Hunderte Euro verschieben.
 *  - Ein Ausgleich („Svenja hat Luki 23,40 € gegeben") zählt wie eine
 *    Zahlung von der einen an die andere Person.
 */

export type Ausgleich = {
  id: ID;
  /** YYYY-MM-DD */
  date: string;
  vonId: ID;
  anId: ID;
  cents: number;
  createdAt: string;
};

/** Saldo je Person: positiv heißt „bekommt Geld", negativ „schuldet". */
export function salden(
  expenses: Expense[],
  members: Member[],
  ausgleiche: Ausgleich[],
): Map<ID, number> {
  const ids = members.map((m) => m.id);
  const saldo = new Map<ID, number>(ids.map((id) => [id, 0]));
  if (ids.length < 2) return saldo;
  const bekannt = new Set(ids);

  for (const e of expenses) {
    const zahler = e.memberIds.filter((id) => bekannt.has(id));
    if (zahler.length === 0 || e.cents <= 0) continue;
    // Bezahlt: der Betrag auf die Zahler verteilt.
    for (const [id, teil] of aufteilen(e.cents, zahler)) saldo.set(id, saldo.get(id)! + teil);
    // Getragen: derselbe Betrag auf alle verteilt.
    for (const [id, teil] of aufteilen(e.cents, ids)) saldo.set(id, saldo.get(id)! - teil);
  }

  for (const a of ausgleiche) {
    if (!bekannt.has(a.vonId) || !bekannt.has(a.anId) || a.vonId === a.anId) continue;
    saldo.set(a.vonId, saldo.get(a.vonId)! + a.cents);
    saldo.set(a.anId, saldo.get(a.anId)! - a.cents);
  }
  return saldo;
}

/**
 * Teilt Cent-genau: 10 € auf drei sind 3,34 + 3,33 + 3,33, nicht dreimal
 * 3,33 mit einem verschwundenen Cent. Der Rest geht reihum an die ersten.
 */
function aufteilen(cents: number, ids: ID[]): [ID, number][] {
  const grund = Math.floor(cents / ids.length);
  const rest = cents - grund * ids.length;
  return ids.map((id, i) => [id, grund + (i < rest ? 1 : 0)]);
}

export type Zahlung = { vonId: ID; anId: ID; cents: number };

/**
 * Wer wem wie viel geben muss, damit alle bei null stehen – mit möglichst
 * wenigen Zahlungen. Zu zweit ist das immer genau eine.
 */
export function zahlungen(saldo: Map<ID, number>): Zahlung[] {
  const plus = [...saldo].filter(([, c]) => c > 0).map(([id, c]) => ({ id, c }));
  const minus = [...saldo].filter(([, c]) => c < 0).map(([id, c]) => ({ id, c: -c }));
  plus.sort((a, b) => b.c - a.c);
  minus.sort((a, b) => b.c - a.c);

  const ergebnis: Zahlung[] = [];
  let i = 0;
  let j = 0;
  while (i < plus.length && j < minus.length) {
    const betrag = Math.min(plus[i].c, minus[j].c);
    if (betrag > 0) ergebnis.push({ vonId: minus[j].id, anId: plus[i].id, cents: betrag });
    plus[i].c -= betrag;
    minus[j].c -= betrag;
    if (plus[i].c === 0) i += 1;
    if (minus[j].c === 0) j += 1;
  }
  return ergebnis;
}
