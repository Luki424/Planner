import { SyncBar } from '../components/SyncBar';
import { nextChoice } from '../domain/theme';
import type { useSync } from '../sync/useSync';
import type { useTheme } from '../hooks/useTheme';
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
          {TABS.map(([key, label]) => (
            <button
              key={key}
              className={`tab${view === key ? ' on' : ''}`}
              onClick={() => setView(key)}
            >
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
          🔍
        </button>
        <SyncBar sync={sync} compact={compact} />
        <button
          className="icon-btn theme-toggle"
          onClick={() => theme.setChoice(nextChoice(theme.choice, theme.mode === 'light'))}
          title={`Umschalten auf ${theme.mode === 'dark' ? 'hell' : 'dunkel'}`}
          aria-label={`Erscheinungsbild umschalten, gerade ${
            theme.mode === 'dark' ? 'dunkel' : 'hell'
          }`}
        >
          {theme.mode === 'dark' ? '☀' : '☾'}
        </button>
        <button
          className="btn ghost"
          onClick={() => setDialog({ kind: 'help' })}
          title="Kurzhilfe"
        >
          ?
        </button>
      </div>
    </header>
  );
}
