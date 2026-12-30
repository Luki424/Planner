import { Icon } from './Icon';
import { TABS, UNTER_MEHR, type View } from './typen';

/** Am Handy der Weg zu Einkauf und Urlaub, die unten keinen eigenen Reiter haben. */
export function MehrBereiche({
  setView,
  openShopping,
}: {
  setView: (view: View) => void;
  openShopping: number;
}) {
  return (
    <nav className="mehr-bereiche" aria-label="Weitere Bereiche">
      {TABS.filter(([key]) => UNTER_MEHR.includes(key)).map(([key, label, icon]) => (
        <button key={key} className="btn" onClick={() => setView(key)}>
          <Icon d={icon} />
          {label}
          {key === 'shopping' && openShopping > 0 && (
            <span className="badge">{openShopping}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
