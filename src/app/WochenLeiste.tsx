import { useRef } from 'react';
import { addDays, formatDateLong, parseISODate, weekDates } from '../domain/dates';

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
  // Waagerecht wischen blättert eine Woche weiter oder zurück.
  const startX = useRef<number | null>(null);

  return (
    <nav
      className="wochenleiste"
      aria-label="Tag wählen"
      onTouchStart={(e) => {
        startX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const weg = startX.current === null ? 0 : e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(weg) > 50) onWahl(addDays(date, weg < 0 ? 7 : -7));
      }}
    >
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
