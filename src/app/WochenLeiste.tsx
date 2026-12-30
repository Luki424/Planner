import { formatDateLong, parseISODate, weekDates } from '../domain/dates';

const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** Die sieben Tage der Woche über dem Tag; ein Punkt heißt: dort steht etwas. */
export function WochenLeiste({
  date,
  today,
  belegt,
  onWahl,
}: {
  date: string;
  today: string;
  belegt: Set<string>;
  onWahl: (date: string) => void;
}) {
  return (
    <nav className="wochenleiste" aria-label="Tag wählen">
      {weekDates(date).map((tag, i) => (
        <button
          key={tag}
          className={`${tag === date ? 'on' : ''}${tag === today ? ' heute' : ''}`}
          aria-current={tag === date ? 'date' : undefined}
          aria-label={`${formatDateLong(tag)}${belegt.has(tag) ? ', mit Einträgen' : ''}`}
          onClick={() => onWahl(tag)}
        >
          <span>{TAGE[i]}</span>
          <strong>{parseISODate(tag).getDate()}</strong>
          <i className={belegt.has(tag) ? 'punkt' : ''} />
        </button>
      ))}
    </nav>
  );
}
