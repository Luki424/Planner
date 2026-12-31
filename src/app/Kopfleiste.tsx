import { SyncBar } from '../components/SyncBar';
import { nextChoice } from '../domain/theme';
import type { useSync } from '../sync/useSync';
import type { useTheme } from '../hooks/useTheme';
import { Icon } from './Icon';
import { TABS, type View, type Dialog } from './typen';

/** Die Kopfzeile: Marke, Reiter am Rechner, Suche, Synchron-Anzeige, Hell/Dunkel und Kurzhilfe. */
export function Kopfleiste({
  compact,
  view,
  setView,
  openShopping,
  setSucheOffen,
  sync,
  theme,
  setDialog,
}: {
  compact: boolean;
  view: View;
  setView: (view: View) => void;
  openShopping: number;
  setSucheOffen: (offen: boolean) => void;
  sync: ReturnType<typeof useSync>;
  theme: ReturnType<typeof useTheme>;
  setDialog: (dialog: Dialog) => void;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden />
        <h1>Tagesplaner</h1>
      </div>

      {!compact && (
        <nav className="tabs" aria-label="Ansicht">
          {TABS.map(([key, label, icon]) => (
            <button
              key={key}
              className={`tab${view === key ? ' on' : ''}`}
              onClick={() => setView(key)}
            >
              <Icon d={icon} />
              {label}
              {key === 'shopping' && openShopping > 0 && (
                <span className="tab-badge">{openShopping}</span>
              )}
            </button>
          ))}
        </nav>
      )}

      <div className="topbar-right">
        {/*
          Der Suchknopf steht auch am Handy in der Kopfzeile: Suchen ist
          kein Ort, sondern ein Weg – ein eigener Reiter wäre falsch.
        */}
        <button
          className="icon-btn"
          onClick={() => setSucheOffen(true)}
          title="Suchen (/)"
          aria-label="Suchen"
        >
          <Icon d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.3 15.3 20 20" />
        </button>
        <button
          className="icon-btn theme-toggle"
          onClick={() => theme.setChoice(nextChoice(theme.choice, theme.mode === 'light'))}
          title={`Umschalten auf ${theme.mode === 'dark' ? 'hell' : 'dunkel'}`}
          aria-label={`Erscheinungsbild umschalten, gerade ${
            theme.mode === 'dark' ? 'dunkel' : 'hell'
          }`}
        >
          <Icon
            d={
              theme.mode === 'dark'
                ? 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'
                : 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'
            }
          />
        </button>
        <button
          className="btn ghost"
          onClick={() => setDialog({ kind: 'help' })}
          title="Kurzhilfe"
        >
          ?
        </button>
        {/* Hinter den Knöpfen, wie am schmalen Bildschirm sichtbar: die Lesereihenfolge folgt dem DOM. */}
        <SyncBar sync={sync} compact={compact} />
      </div>
    </header>
  );
}
