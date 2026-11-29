import { TABS, type View } from './typen';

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
      {TABS.map(([key, label, icon]) => (
        <button
          key={key}
          className={view === key ? 'on' : ''}
          onClick={() => setView(key)}
          aria-current={view === key}
        >
          <span className="tabbar-icon" aria-hidden>
            {icon}
          </span>
          {label}
          {key === 'shopping' && openShopping > 0 && (
            <span className="tab-badge">{openShopping}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
