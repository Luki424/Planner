import { Icon } from '../app/Icon';
import { SYMBOLE } from '../domain/symbole';
import { fortschritt, type Teilaufgaben } from '../domain/teilaufgaben';

/** „☑ 2/5" hinter dem Titel – wie weit die Checkliste ist. */
export function TeilaufgabenZahl({ t }: { t: Teilaufgaben | undefined }) {
  const f = fortschritt(t);
  if (!f) return null;
  return (
    <span
      className="teilaufgaben-zahl"
      aria-label={`${f.erledigt} von ${f.gesamt} Teilaufgaben erledigt`}
    >
      {' '}
      <Icon d={SYMBOLE.liste} />
      {f.erledigt}/{f.gesamt}
    </span>
  );
}
