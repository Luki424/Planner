import { Icon } from '../app/Icon';
import { SYMBOLE } from '../domain/symbole';
import { anzahl, type Kommentare } from '../domain/kommentare';

/** „💬 2" am Eintrag – damit man sieht, dass es dort etwas zu lesen gibt. */
export function KommentarZahl({ k }: { k: Kommentare | undefined }) {
  const n = anzahl(k);
  if (n === 0) return null;
  return (
    <span className="kommentar-zahl" aria-label={`${n} ${n === 1 ? 'Kommentar' : 'Kommentare'}`}>
      {' '}
      <Icon d={SYMBOLE.nachricht} />
      {n}
    </span>
  );
}
