import { Icon } from './Icon';
import { HANDY_TABS, UNTER_MEHR, type View } from './typen';

/** Die untere Navigationsleiste am Handy. */
export function Tableiste({
  view,
  setView,
  openShopping,
}: {
  view: View;
  setView: (view: View) => void;
  openShopping: number;
}) {
  return (
    <nav className="tabbar" aria-label="Ansicht">
      {HANDY_TABS.map(([key, label, icon]) => {
        const aktiv = view === key || (key === 'settings' && UNTER_MEHR.includes(view));
        return (
        <button
          key={key}
          className={aktiv ? 'on' : ''}
          onClick={() => setView(key)}
          aria-current={aktiv}
        >
          <span className="tabbar-icon" aria-hidden>
            <Icon d={icon} />
          </span>
          {label}
          {key === 'settings' && openShopping > 0 && (
            <span className="tab-badge">{openShopping}</span>
          )}
        </button>
        );
      })}
    </nav>
  );
}
