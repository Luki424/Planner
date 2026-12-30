import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatTime, parseTime, today as todayISO } from '../domain/dates';
import { THEME_LABELS, type ThemeChoice, type ThemeMode } from '../domain/theme';
import type { AppState } from '../domain/types';
import { storageBackend } from '../storage/db';
import {
  bitteUmDauerhaft,
  groesse,
  platzText,
  speicherlage,
  speicherplatz,
  type Speicherlage,
} from '../storage/dauerhaft';
import { verbrauch } from '../domain/speicher';
import type { SyncApi, SyncStatus } from '../sync/useSync';
import { doppelteTermine } from '../domain/doppel';
import { anzahl } from '../domain/text';
import { useOffeneAbschnitte } from '../hooks/useOffeneAbschnitte';
import { Abschnitt } from './Abschnitt';
import { AnniversarySettings } from './AnniversarySettings';
import { CalendarSettings } from './CalendarSettings';
import { CalendarFeedSettings } from './CalendarFeedSettings';
import { AssistantSettings } from './AssistantSettings';
import { ReminderSettings } from './ReminderSettings';
import { TrashSettings } from './TrashSettings';
import { MemberSettings } from './MemberSettings';
import { PlaceSettings } from './PlaceSettings';
import { PersonalPhotoSettings } from './PersonalPhotoSettings';
import { SyncSettings } from './SyncSettings';
import {
  addContext,
  belegbilderEntfernen,
  deleteContext,
  emptyTrash,
  replaceState,
  resetState,
  updateContext,
  updateSettings,
} from '../storage/store';

const PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

type ThemeApi = {
  choice: ThemeChoice;
  mode: ThemeMode;
  setChoice: (next: ThemeChoice) => void;
};

const THEME_CHOICES: ThemeChoice[] = ['system', 'light', 'dark'];

const ALLE_ABSCHNITTE = [
  'bild',
  'gemeinsam',
  'personen',
  'orte',
  'bereiche',
  'jahrestage',
  'abo',
  'kalender',
  'tag',
  'erinnerungen',
  'assistent',
  'erscheinung',
  'papierkorb',
  'daten',
];

const SYNC_KURZ: Record<SyncStatus, string> = {
  unconfigured: 'nur dieses Gerät',
  'signed-out': 'abgemeldet',
  connecting: 'verbindet …',
  'no-household': 'kein Haushalt',
  live: 'verbunden',
  error: 'Fehler',
};

export function SettingsView({
  state,
  sync,
  theme,
  bereiche,
}: {
  state: AppState;
  sync: SyncApi;
  theme: ThemeApi;
  /** Sprünge zu Bereichen, die am Handy keinen eigenen Reiter haben. */
  bereiche?: ReactNode;
}) {
  const { offen, umschalten, alle } = useOffeneAbschnitte();
  const a = (id: string) => ({ id, offen: offen.has(id), umschalten });
  const doppelte = useMemo(() => doppelteTermine(state.blocks).length, [state.blocks]);
  const eingelesen = useMemo(() => state.blocks.filter((b) => b.icsUid).length, [state.blocks]);
  const [newContext, setNewContext] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const backend = storageBackend();

  /*
   * Was den Platz belegt. Das Stringify geht über den ganzen Stand und darf
   * deshalb nicht bei jedem Neuzeichnen laufen – bei einem Haushalt mit
   * Belegen sind das mehrere Megabyte.
   */
  const platzposten = useMemo(() => verbrauch(state), [state]);

  /*
   * Ob die Ablage dauerhaft ist, entscheidet der Browser – und er sagt es nur,
   * wenn man fragt. Hier wird gefragt, sobald die Einstellungen aufgehen.
   */
  const [lage, setLage] = useState<Speicherlage | null>(null);
  const [platz, setPlatz] = useState<{ benutzt: number; erlaubt: number } | null>(null);
  useEffect(() => {
    void speicherlage().then(setLage);
    void speicherplatz().then(setPlatz);
  }, []);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planner-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppState;
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.contexts)) {
        throw new Error('Unerwartetes Format');
      }
      replaceState(parsed);
      setMessage('Daten importiert.');
    } catch (error) {
      setMessage(`Import fehlgeschlagen: ${(error as Error).message}`);
    }
  };

  const setTime = (key: 'dayStartMin' | 'dayEndMin', value: string) => {
    const min = parseTime(value);
    if (min !== null) updateSettings({ [key]: min });
  };

  return (
    <section className="panel wide">
      <header className="panel-head">
        <h2>Einstellungen</h2>
        <span className="spacer" />
        <button
          className="btn ghost tiny"
          onClick={() => alle(offen.size > 0 ? null : ALLE_ABSCHNITTE)}
        >
          {offen.size > 0 ? 'Alle zuklappen' : 'Alle aufklappen'}
        </button>
      </header>

      {bereiche}

      <h3 className="mehr-gruppe">Haushalt</h3>

      <Abschnitt
        {...a('bild')}
        titel="Euer Bild"
        kurz={state.settings.personalPhoto ? 'gesetzt' : 'keins'}
      >
        <PersonalPhotoSettings
          photo={state.settings.personalPhoto}
          caption={state.settings.personalCaption}
          shared={sync.status === 'live'}
        />
      </Abschnitt>

      <Abschnitt
        {...a('gemeinsam')}
        titel="Gemeinsam nutzen"
        kurz={sync.status === 'live' && sync.ausstehend ? 'Abgleich ausstehend' : SYNC_KURZ[sync.status]}
        warn={sync.status === 'error' || (sync.status === 'live' && sync.ausstehend)}
      >
        <SyncSettings sync={sync} state={state} />
      </Abschnitt>

      <Abschnitt
        {...a('personen')}
        titel="Personen"
        kurz={state.members.map((m) => m.name).join(', ') || 'noch keine'}
      >
        <MemberSettings members={state.members} bundesland={state.settings.bundesland} />
      </Abschnitt>

      <Abschnitt {...a('orte')} titel="Wo seid ihr" kurz="Standort teilen">
        <PlaceSettings state={state} displayName={sync.displayName} />
      </Abschnitt>

      <Abschnitt
        {...a('bereiche')}
        titel="Bereiche"
        kurz={state.contexts.map((c) => c.name).join(', ')}
      >
        <div className="settings-group">
          <h3>Bereiche</h3>
          <ul className="context-list">
            {state.contexts.map((context) => (
              <li key={context.id} className="context-row">
                <input
                  type="color"
                  value={context.color}
                  onChange={(e) => updateContext(context.id, { color: e.target.value })}
                  aria-label={`Farbe für ${context.name}`}
                />
                <input
                  value={context.name}
                  onChange={(e) => updateContext(context.id, { name: e.target.value })}
                  aria-label="Name des Bereichs"
                />
                <button
                  className="btn tiny danger ghost"
                  disabled={state.contexts.length <= 1}
                  title={
                    state.contexts.length <= 1
                      ? 'Mindestens ein Bereich muss bleiben'
                      : 'Bereich löschen, Inhalte wandern in den ersten verbleibenden Bereich'
                  }
                  onClick={() => deleteContext(context.id)}
                >
                  Löschen
                </button>
              </li>
            ))}
          </ul>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newContext.trim()) return;
              addContext(newContext, PALETTE[state.contexts.length % PALETTE.length]);
              setNewContext('');
            }}
          >
            <input
              value={newContext}
              onChange={(e) => setNewContext(e.target.value)}
              placeholder="Neuer Bereich, z.B. Familie"
            />
            <button className="btn" type="submit" disabled={!newContext.trim()}>
              Hinzufügen
            </button>
          </form>
        </div>
      </Abschnitt>

      <h3 className="mehr-gruppe">Kalender und Termine</h3>

      <Abschnitt
        {...a('jahrestage')}
        titel="Geburtstage und Jahrestage"
        kurz={String(state.anniversaries.length)}
      >
        <AnniversarySettings
          anniversaries={state.anniversaries}
          members={state.members}
          today={todayISO()}
        />
      </Abschnitt>

      <Abschnitt
        {...a('abo')}
        titel="Kalender abonnieren"
        kurz={state.settings.calendarFeed ? 'eingerichtet' : 'kein Abo'}
      >
        <CalendarFeedSettings state={state} />
      </Abschnitt>

      <Abschnitt
        {...a('kalender')}
        titel="Kalender einlesen"
        kurz={
          doppelte > 0
            ? `${doppelte} doppelt`
            : eingelesen > 0
              ? `${eingelesen} eingelesen`
              : 'Datei oder Text'
        }
        warn={doppelte > 0}
      >
        <CalendarSettings state={state} wartetAufHaushalt={sync.status === 'connecting'} />
      </Abschnitt>

      <Abschnitt
        {...a('tag')}
        titel="Tag"
        kurz={`${formatTime(state.settings.dayStartMin)}–${formatTime(state.settings.dayEndMin)}`}
      >
        <div className="settings-group">
          <h3>Tag</h3>
          <div className="field-row">
            <label className="field">
              <span>Tag beginnt</span>
              <input
                defaultValue={formatTime(state.settings.dayStartMin)}
                onBlur={(e) => setTime('dayStartMin', e.target.value)}
              />
            </label>
            <label className="field">
              <span>Tag endet</span>
              <input
                defaultValue={formatTime(state.settings.dayEndMin)}
                onBlur={(e) => setTime('dayEndMin', e.target.value)}
              />
            </label>
            <label className="field">
              <span>Raster</span>
              <select
                value={state.settings.slotMin}
                onChange={(e) => updateSettings({ slotMin: Number(e.target.value) })}
              >
                {[5, 10, 15, 30].map((s) => (
                  <option key={s} value={s}>
                    {s} min
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Kapazität pro Tag</span>
              <select
                value={state.settings.capacityMin}
                onChange={(e) => updateSettings({ capacityMin: Number(e.target.value) })}
              >
                {[240, 300, 360, 420, 480, 540, 600].map((m) => (
                  <option key={m} value={m}>
                    {m / 60} h
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="hint">
            Die Kapazität ist die Referenz für die Auslastungsanzeige – also die Zeit, die du
            realistisch für geplante Aufgaben hast, nicht die Länge deines Tages.
          </p>
        </div>
      </Abschnitt>

      <Abschnitt {...a('erinnerungen')} titel="Erinnerungen">
        <ReminderSettings />
      </Abschnitt>

      <h3 className="mehr-gruppe">Assistent und Darstellung</h3>

      <Abschnitt {...a('assistent')} titel="Assistent">
        <AssistantSettings />
      </Abschnitt>

      <Abschnitt {...a('erscheinung')} titel="Erscheinungsbild" kurz={THEME_LABELS[theme.choice]}>
        <div className="settings-group">
          <h3>Erscheinungsbild</h3>
          <div className="segmented inline" role="radiogroup" aria-label="Erscheinungsbild">
            {THEME_CHOICES.map((wahl) => (
              <button
                key={wahl}
                className={theme.choice === wahl ? 'on' : ''}
                role="radio"
                aria-checked={theme.choice === wahl}
                onClick={() => theme.setChoice(wahl)}
              >
                {THEME_LABELS[wahl]}
              </button>
            ))}
          </div>
          <p className="hint">
            {theme.choice === 'system'
              ? `Richtet sich nach dem Gerät – gerade ${theme.mode === 'dark' ? 'dunkel' : 'hell'}.`
              : 'Feste Wahl, unabhängig vom Gerät.'}{' '}
            Die Einstellung gilt nur auf diesem Gerät; ihr müsst euch also nicht einigen.
          </p>
        </div>
      </Abschnitt>

      <h3 className="mehr-gruppe">Ablage</h3>

      {/*
        Der Papierkorb zeigt sich nur, wenn etwas drin liegt – man geht nicht
        in ihn hinein, man sucht ihn im Notfall.
      */}
      {state.trash.length > 0 && (
        <Abschnitt
          {...a('papierkorb')}
          titel="Papierkorb"
          kurz={anzahl(state.trash.length, 'Eintrag', 'Einträge')}
        >
          <TrashSettings state={state} today={todayISO()} />
        </Abschnitt>
      )}

      <Abschnitt
        {...a('daten')}
        titel="Daten"
        kurz={`Version vom ${import.meta.env.VITE_STAND ?? 'unbekannt'}`}
      >
        <div className="settings-group">
          <h3>Daten</h3>
          <p className="hint">
            Alles liegt lokal in diesem Browser. Nichts wird hochgeladen. Für ein Backup oder den
            Wechsel auf ein anderes Gerät nutze Export und Import.
          </p>
          {backend === 'localstorage' && (
            <p className="hint warn">
              IndexedDB ist hier nicht verfügbar – der Planer speichert ersatzweise im lokalen
              Speicher des Browsers.
            </p>
          )}
          {backend === 'memory' && (
            <p className="hint warn">
              Dieser Browser erlaubt keinen dauerhaften Speicher. Dein Stand geht beim Schließen des
              Tabs verloren – exportiere ihn, wenn du ihn behalten willst.
            </p>
          )}

          {/*
            Der wichtigste Satz dieser Gruppe.

            Standardmäßig darf ein Browser die Ablage einer Seite räumen, sobald
            der Platz auf dem Gerät knapp wird – ohne Rückfrage, ohne Hinweis.
            Genau so sind hier zweimal Anmeldung, Verbindung und alle
            gerätelokalen Einstellungen verschwunden, ohne dass die App etwas
            gelöscht hätte. Wer das nicht weiß, sucht den Fehler bei sich.
          */}
          {lage?.bekannt && lage.dauerhaft && (
            <p className="hint">
              <strong>Dauerhaft gespeichert.</strong> Der Browser räumt diese Ablage nicht von
              selbst weg, auch nicht bei knappem Speicher.
              {platz && ` Belegt: ${platzText(platz.benutzt, platz.erlaubt)}.`}
            </p>
          )}
          {lage?.bekannt && !lage.dauerhaft && (
            <p className="hint achtung">
              <strong>Noch nicht dauerhaft gespeichert.</strong> Solange das so ist, darf der
              Browser diese Ablage räumen, wenn der Speicher knapp wird – mitsamt Anmeldung und
              Verbindung, ohne Rückfrage.
              {platz && ` Belegt: ${platzText(platz.benutzt, platz.erlaubt)}.`}
            </p>
          )}
          {lage?.bekannt && !lage.dauerhaft && (
            <div className="button-row">
              <button
                className="btn primary"
                onClick={() =>
                  void bitteUmDauerhaft().then((ok) => {
                    setLage({ bekannt: true, dauerhaft: ok });
                    setMessage(
                      ok
                        ? 'Der Browser hat zugesagt: Die Ablage wird nicht mehr von selbst geräumt.'
                        : 'Der Browser hat abgelehnt. Das entscheidet er selbst – oft hilft es, den Planer als App zum Startbildschirm hinzuzufügen und es dann erneut zu versuchen.',
                    );
                  })
                }
              >
                Dauerhaft speichern
              </button>
            </div>
          )}
          {/*
            Was den Platz belegt.

            Ohne diese Antwort ist „schaff Platz" ein Ratschlag ohne Adresse –
            und mit ihr lässt sich umgekehrt ausschließen, dass es am Platz
            liegt. Siehe domain/speicher.ts.
          */}
          <p className="hint">
            <strong>Was den Platz belegt:</strong> zusammen etwa {groesse(platzposten.gesamt)}{' '}
            eigene Daten.
          </p>
          <ul className="speicher-liste">
            {platzposten.posten.map((posten) => (
              <li key={posten.name}>
                <span className="speicher-zeile">
                  <span>{posten.name}</span>
                  <b>{groesse(posten.bytes)}</b>
                </span>
                {posten.hinweis && <span className="speicher-hinweis">{posten.hinweis}</span>}
              </li>
            ))}
          </ul>
          {(state.trash.length > 0 || state.receipts.length > 0) && (
            <div className="button-row">
              {state.trash.length > 0 && (
                <button
                  className="btn"
                  onClick={() => {
                    const frei = groesse(JSON.stringify(state.trash).length);
                    if (
                      confirm(
                        `Papierkorb leeren? Das gibt etwa ${frei} frei. Wiederherstellen lässt sich danach nichts mehr.`,
                      )
                    ) {
                      emptyTrash();
                      setMessage(`Papierkorb geleert – etwa ${frei} frei.`);
                    }
                  }}
                >
                  Papierkorb leeren
                </button>
              )}
              {state.receipts.length > 0 && (
                <button
                  className="btn"
                  onClick={() => {
                    const frei = groesse(
                      state.receipts.reduce((summe, r) => summe + r.image.length, 0),
                    );
                    if (
                      confirm(
                        `Alle ${state.receipts.length} Belegbilder entfernen? Das gibt etwa ${frei} frei. Die Ausgaben bleiben gebucht, nur die Fotos sind weg – und zwar endgültig, nicht im Papierkorb.`,
                      )
                    ) {
                      const anzahl = belegbilderEntfernen();
                      setMessage(`${anzahl} Belegbilder entfernt – etwa ${frei} frei.`);
                    }
                  }}
                >
                  Belegbilder entfernen
                </button>
              )}
            </div>
          )}
          <div className="button-row">
            <button className="btn" onClick={exportJson}>
              Exportieren
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              Importieren
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importJson(file);
                e.target.value = '';
              }}
            />
            <span className="spacer" />
            <button
              className="btn danger ghost"
              onClick={() => {
                if (
                  confirm('Wirklich alle Daten löschen? Das lässt sich nicht rückgängig machen.')
                ) {
                  resetState();
                  setMessage('Alle Daten gelöscht.');
                }
              }}
            >
              Alles zurücksetzen
            </button>
          </div>
          {message && <p className="hint">{message}</p>}
        </div>
      </Abschnitt>
    </section>
  );
}
