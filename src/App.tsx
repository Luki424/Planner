import { Icon } from './app/Icon';
import { SYMBOLE } from './domain/symbole';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Backlog } from './components/Backlog';
import { SettingsView } from './components/SettingsView';
import { StartScreen } from './components/StartScreen';
import { AssistantView } from './components/AssistantView';
import { AssistantBubble } from './components/AssistantBubble';
import { SearchOverlay } from './components/SearchOverlay';
import { ShoppingView, type ShoppingKarte } from './components/ShoppingView';
import { SyncError } from './components/SyncBar';
import { TripView } from './components/TripView';
import { UndoBar } from './components/UndoBar';
import { ReminderBar } from './components/ReminderBar';
import { UpdateBanner } from './components/UpdateBanner';
import { NeuVomAnderen } from './components/NeuVomAnderen';
import { GeteiltDialog } from './components/GeteiltDialog';
import { liesEinstieg, type Einstieg } from './domain/einstieg';
import { HeuteKarte } from './components/HeuteKarte';
import { VacationView } from './components/VacationView';
import { VoiceCapture } from './components/VoiceCapture';
import { type Dialog, type TodoPane, type View, type WeekPane } from './app/typen';
import { Kopfleiste } from './app/Kopfleiste';
import { Tagesansicht } from './app/Tagesansicht';
import { Wochenreiter } from './app/Wochenreiter';
import { Listenreiter } from './app/Listenreiter';
import { MehrBereiche } from './app/MehrBereiche';
import { WochenLeiste } from './app/WochenLeiste';
import { TagKacheln } from './app/TagKacheln';
import { Tableiste } from './app/Tableiste';
import { Dialoge } from './app/Dialoge';
import {
  addDays,
  formatDateLong,
  formatDateShort,
  formatDuration,
  isoWeekNumber,
  today as todayISO,
  weekDates,
} from './domain/dates';
import {
  dueNotices,
  occurrencesOn,
} from './domain/anniversaries';
import { holidayMap, type Bundesland } from './domain/holidays';
import { monthGrid, monthLabel, monthLabelShort, shiftMonthByDate } from './domain/month';
import { nextChoice } from './domain/theme';
import { absencesOn } from './domain/leave';
import { blockMemberIds, matchesMembers, memberIdsOf } from './domain/people';
import { clamp, plannedMinutes, snap } from './domain/scheduling';
import type { AppState, ID, Task } from './domain/types';
import type { Parsed } from './domain/voice';
import { type DragPayload, type DropTarget } from './hooks/dragContext';
import { DragProvider } from './hooks/useDragDrop';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useTheme } from './hooks/useTheme';
import { useCalendarFeed } from './hooks/useCalendarFeed';
import { usePlaceSharing } from './hooks/usePlaceSharing';
import { ladeFreigabe, ladeIchBin, beiFreigabewechsel } from './storage/freigabe';
import { useSync } from './sync/useSync';
import { loadState, saveState, saveStateSync } from './storage/db';
import { verschlanke, zusammenfuehren } from './domain/notspur';
import {
  addFixedBlock,
  addShoppingItems,
  addTask,
  addTrip,
  backlogTasks,
  configurePersistence,
  flushPersistence,
  hydrate,
  materializeSeries,
  scheduleTask,
  setTrashAuthor,
  unscheduleTask,
  updateAbsence,
  updateBlock,
  useAppState,
} from './storage/store';

/** Synchron lesbare Kopie für den Startbildschirm. */
const PHOTO_KEY = 'planner:photo';
const CAPTION_KEY = 'planner:caption';
const WEEK_POOL_KEY = 'planner:wochenpool';
/** Großansicht für Tag, Woche und Monat am Handy – bleibt auf dem Gerät. */
const GROSS_KEY = 'planner:grossansicht';

export default function App() {
  const state = useAppState();
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>('day');
  const [date, setDate] = useState(todayISO);
  const [today, setToday] = useState(todayISO);
  const [hiddenContexts, setHiddenContexts] = useState<Set<ID>>(new Set());
  const [hiddenMembers, setHiddenMembers] = useState<Set<ID>>(new Set());
  const [dialog, setDialog] = useState<Dialog>(null);
  /*
   * Serien sind wiederkehrende Aufgaben und gehören deshalb zur Aufgabenliste,
   * nicht in einen eigenen Reiter – so bleibt die Navigation bei sechs Punkten.
   */
  const [todoPane, setTodoPane] = useState<TodoPane>('offen');
  /*
   * Woche und Monat sind dieselbe Frage in zwei Auflösungen und teilen sich
   * deshalb einen Reiter. Ein siebter Punkt in der Navigationsleiste wäre am
   * Handy nur noch 59 px breit.
   */
  const [weekPane, setWeekPane] = useState<WeekPane>('woche');
  const [shoppingKarte, setShoppingKarte] = useState<ShoppingKarte>('liste');
  const [sucheOffen, setSucheOffen] = useState(false);
  /*
   * Schnellzugriff am App-Symbol oder „Teilen" aus einer anderen App. Beides
   * kommt als Adresse herein und wird einmal beim Start gelesen; danach wird
   * die Adresse geputzt, sonst wiederholte jedes Neuladen den Einstieg.
   */
  const [einstieg, setEinstieg] = useState<Einstieg | null>(() =>
    typeof window === 'undefined' ? null : liesEinstieg(window.location.search),
  );
  const [assistentOffen, setAssistentOffen] = useState(false);
  /*
   * Eine Frage, die beim Öffnen gleich hinausgeht. Kommt vom Weckwort:
   * „Hey Planer, was steht Donnerstag an" soll nicht nur aufmachen.
   */
  const [assistentFrage, setAssistentFrage] = useState<string | undefined>(undefined);
  const assistentOeffnen = useCallback((frage?: string) => {
    setAssistentFrage(frage);
    setAssistentOffen(true);
  }, []);
  /*
   * Der Aufgabenpool über der Woche. Standardmäßig zu – offen nimmt er der
   * Woche Höhe weg, und meistens will man dort nur schauen. Die Wahl bleibt
   * auf dem Gerät, damit man sie nicht bei jedem Besuch neu trifft.
   */
  /*
   * Die Großansicht am Handy. Über Tag, Woche und Monat standen Kopfzeile,
   * Diktieren, Filter und Tageslast – zusammen gut 60 Prozent des
   * Bildschirms, die Zeitachse bekam den Rest. In der Großansicht bleiben nur
   * Blättern, das Umschalten und „+ Termin"; alles andere ist einen Tipp
   * entfernt. Die Wahl bleibt auf dem Gerät.
   */
  const [grossWahl, setGrossWahl] = useState(() => {
    try {
      return localStorage.getItem(GROSS_KEY) === 'an';
    } catch {
      return false;
    }
  });
  const grossUmschalten = () =>
    setGrossWahl((alt) => {
      try {
        localStorage.setItem(GROSS_KEY, alt ? 'aus' : 'an');
      } catch {
        // ohne Ablage gilt die Wahl eben nur bis zum Schließen
      }
      return !alt;
    });
  const [weekPoolOpen, setWeekPoolOpen] = useState(() => {
    try {
      return localStorage.getItem(WEEK_POOL_KEY) === 'offen';
    } catch {
      return false;
    }
  });
  /*
   * Der Startbildschirm erscheint, bevor der gespeicherte Stand gelesen ist –
   * das Foto muss also ohne ihn auskommen. Deshalb liegt eine Kopie synchron
   * lesbar in localStorage.
   */
  const [startPhoto] = useState(() => {
    try {
      return {
        photo: localStorage.getItem(PHOTO_KEY),
        caption: localStorage.getItem(CAPTION_KEY) ?? '',
      };
    } catch {
      return { photo: null, caption: '' };
    }
  });
  const [startVisible, setStartVisible] = useState(true);
  /** Geöffnete Reise; null zeigt die Jahresübersicht. */
  const [openTripId, setOpenTripId] = useState<string | null>(null);

  const compact = useMediaQuery('(max-width: 860px)');
  const sync = useSync(ready);
  const update = useAppUpdate();
  const theme = useTheme();
  /*
   * Der abonnierte Arbeitskalender. Läuft beim Öffnen, wenn eine Woche um
   * ist – mehr geht ohne Server nicht, und das steht auch so an der
   * Einstellung.
   */
  useCalendarFeed(state, today, ready);
  /*
   * Standortfreigabe. Beides kommt vom Gerät, nicht aus dem Haushalt:
   * Niemand soll sie für den anderen einschalten können.
   */
  const teiltStandort = useSyncExternalStore(beiFreigabewechsel, ladeFreigabe, () => false);
  const ichBin = useSyncExternalStore(beiFreigabewechsel, ladeIchBin, () => null);
  usePlaceSharing(state, ichBin, ready && teiltStandort);

  /*
   * Der Tastaturgriff soll immer die aktuelle Wahl umschalten, ohne dass die
   * Tastenbelegung bei jedem Wechsel neu registriert werden muss.
   */
  const themeRef = useRef(() => {});
  themeRef.current = () => theme.setChoice(nextChoice(theme.choice, theme.mode === 'light'));

  useEffect(() => {
    configurePersistence(
      (next) => void saveState(next),
      (next) => saveStateSync(verschlanke(next)),
    );
    void loadState<AppState>(zusammenfuehren)
      .then((loaded) => hydrate(loaded))
      .catch(() => hydrate(null))
      .finally(() => setReady(true));
  }, []);

  // Kopie für den nächsten Start bereitlegen, sobald sich das Bild ändert.
  useEffect(() => {
    if (!ready) return;
    try {
      if (state.settings.personalPhoto)
        localStorage.setItem(PHOTO_KEY, state.settings.personalPhoto);
      else localStorage.removeItem(PHOTO_KEY);
      localStorage.setItem(CAPTION_KEY, state.settings.personalCaption);
    } catch {
      // Ohne Kopie startet der Planer eben ohne Bild – kein Beinbruch.
    }
  }, [ready, state.settings.personalPhoto, state.settings.personalCaption]);

  /*
   * Wer löscht, steht am Papierkorb-Eintrag. Der Store kennt die Anmeldung
   * nicht – sie wird ihm gesagt, statt ihn davon abhängig zu machen.
   */
  useEffect(() => {
    setTrashAuthor(sync.displayName);
  }, [sync.displayName]);

  useEffect(() => {
    if (!ready || !einstieg) return;
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    } catch {
      // Bleibt die Adresse stehen, kommt der Einstieg beim Neuladen eben noch einmal.
    }
    if (einstieg.art === 'geteilt') return; // der Dialog unten übernimmt
    setEinstieg(null);
    if (einstieg.art === 'einkauf') {
      setView('shopping');
      setShoppingKarte('liste');
    } else if (einstieg.art === 'heute') {
      setView('day');
      setDate(todayISO());
    } else if (einstieg.art === 'aufgabe') {
      setDialog({ kind: 'task', task: null });
    } else if (einstieg.art === 'termin') {
      setView('day');
      setDate(todayISO());
      // Zur nächsten vollen Viertelstunde – „jetzt" ist meistens gemeint.
      const jetzt = new Date();
      const min = Math.ceil((jetzt.getHours() * 60 + jetzt.getMinutes()) / 15) * 15;
      setDialog({ kind: 'block', block: null, startMin: Math.min(min, 23 * 60) });
    }
  }, [ready, einstieg]);

  // Den Startbildschirm noch kurz stehen lassen, damit er weich verschwindet.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setStartVisible(false), 420);
    return () => clearTimeout(timer);
  }, [ready]);

  // Beim Wegwischen oder Schließen den ausstehenden Stand sofort sichern,
  // statt auf das verzögerte Speichern zu warten.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushPersistence();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flushPersistence);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flushPersistence);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WEEK_POOL_KEY, weekPoolOpen ? 'offen' : 'zu');
    } catch {
      // Ohne Gedächtnis startet der Streifen eben zu – kein Beinbruch.
    }
  }, [weekPoolOpen]);

  // Ein über Mitternacht offener Tab soll trotzdem den richtigen Tag als "heute" führen.
  useEffect(() => {
    const timer = setInterval(() => setToday(todayISO()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const monatsansicht = view === 'week' && weekPane === 'monat';
  const bilanzansicht = view === 'week' && weekPane === 'bilanz';
  // Die Bilanz hat keine Datumsleiste und damit keinen Knopf zum Zurückschalten.
  const gross = compact && grossWahl && (view === 'day' || view === 'week') && !bilanzansicht;

  /** Ein Klick auf ‹ oder › springt um das, was gerade zu sehen ist. */
  const blaettern = useCallback(
    (richtung: 1 | -1) =>
      setDate((d) =>
        monatsansicht
          ? shiftMonthByDate(d, richtung)
          : addDays(d, view === 'week' ? 7 * richtung : richtung),
      ),
    [monatsansicht, view],
  );

  const visibleDates = useMemo(
    () =>
      monatsansicht
        ? monthGrid(date).flat()
        : view === 'week'
          ? weekDates(date)
          : [...weekDates(date), today],
    [monatsansicht, view, date, today],
  );

  useEffect(() => {
    if (!ready) return;
    materializeSeries(visibleDates);
  }, [ready, visibleDates, state.series]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') blaettern(-1);
      else if (e.key === 'ArrowRight') blaettern(1);
      else if (e.key === 't') setDate(todayISO());
      else if (e.key === 'd') setView('day');
      else if (e.key === 'w') {
        setView('week');
        setWeekPane('woche');
      } else if (e.key === 'm') {
        setView('week');
        setWeekPane('monat');
      } else if (e.key === 'e') setView('shopping');
      else if (e.key === 'u') setView('vacation');
      else if (e.key === 'l') setView('todo');
      else if (e.key === 'h') themeRef.current();
      else if (e.key === 'n') {
        e.preventDefault();
        setDialog({ kind: 'task', task: null });
      } else if (e.key === '?') setDialog({ kind: 'help' });
      else if (e.key === '/') {
        // Wie überall: Schrägstrich öffnet die Suche.
        e.preventDefault();
        setSucheOffen(true);
      } else if (e.key === 'k') {
        // „k" wie Klönen – „a" wäre schon dreimal vergeben.
        e.preventDefault();
        assistentOeffnen();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view, blaettern, assistentOeffnen]);

  const activeContexts = useMemo(
    () => new Set(state.contexts.filter((c) => !hiddenContexts.has(c.id)).map((c) => c.id)),
    [state.contexts, hiddenContexts],
  );

  const activeMembers = useMemo(
    () => new Set(state.members.filter((m) => !hiddenMembers.has(m.id)).map((m) => m.id)),
    [state.members, hiddenMembers],
  );

  /*
   * Der Personenfilter greift zusätzlich zum Bereichsfilter. Einträge ohne
   * Zuordnung bleiben immer sichtbar – siehe domain/people.
   */
  const visibleBlocks = useMemo(
    () => state.blocks.filter((b) => matchesMembers(blockMemberIds(b, state.tasks), activeMembers)),
    [state.blocks, state.tasks, activeMembers],
  );

  /* ------------------------------------------------------------ Ablegen */

  const handleDrop = useCallback(
    (payload: DragPayload, target: DropTarget) => {
      const { dayStartMin, dayEndMin, slotMin } = state.settings;
      const limit = (value: number) => clamp(value, dayStartMin, dayEndMin - slotMin);

      if (target.kind === 'pool') {
        if (payload.kind !== 'block') return;
        const block = state.blocks.find((b) => b.id === payload.blockId);
        // Feste Termine haben keine Aufgabe, die in den Pool zurückkönnte.
        if (block?.taskId) unscheduleTask(block.taskId);
        return;
      }

      if (target.kind === 'day') {
        if (payload.kind === 'task') scheduleTask(payload.taskId, target.date);
        else updateBlock(payload.blockId, { date: target.date });
        return;
      }

      if (payload.kind === 'task') {
        scheduleTask(payload.taskId, target.date, limit(target.startMin));
      } else {
        updateBlock(payload.blockId, {
          date: target.date,
          startMin: limit(snap(target.startMin - payload.grabOffsetMin, slotMin)),
        });
      }
    },
    [state.blocks, state.settings],
  );

  /* -------------------------------------------------------------- Sprache */

  const acceptVoice = useCallback(
    (parsed: Parsed) => {
      const contextId = state.contexts[0]?.id ?? '';
      if (parsed.kind === 'shopping') {
        addShoppingItems(parsed.items.map((item) => ({ ...item, createdBy: sync.displayName })));
        setView('shopping');
        return;
      }
      if (parsed.kind === 'appointment') {
        addFixedBlock({
          date: parsed.date,
          startMin: parsed.startMin,
          durationMin: parsed.durationMin,
          title: parsed.title,
          contextId,
          memberIds: parsed.memberIds,
        });
        setDate(parsed.date);
        return;
      }
      addTask({
        title: parsed.title,
        contextId,
        estimateMin: parsed.estimateMin ?? 30,
        dueDate: parsed.date,
        memberIds: parsed.memberIds,
      });
    },
    [state.contexts, sync.displayName],
  );

  /* ----------------------------------------------------------- Kennzahlen */

  const dayBlocks = useMemo(
    () => visibleBlocks.filter((b) => b.date === date && activeContexts.has(b.contextId)),
    [visibleBlocks, date, activeContexts],
  );

  // Feiertage und Abwesenheiten des gezeigten Tages – der Tagesplan soll
  // nicht so tun, als wäre ein Urlaubstag ein Arbeitstag.
  const holidays = useMemo(
    () =>
      holidayMap(
        [Number(date.slice(0, 4)) - 1, Number(date.slice(0, 4)), Number(date.slice(0, 4)) + 1],
        state.settings.bundesland as Bundesland,
      ),
    [date, state.settings.bundesland],
  );
  const dayHoliday = holidays.get(date) ?? null;
  const dayAbsences = useMemo(() => absencesOn(state.absences, date), [state.absences, date]);

  /*
   * Jahrestage des gezeigten Tages – und, solange man auf heute schaut, auch
   * die angekündigten. Ein Geburtstag nützt wenig, wenn man ihn erst am Tag
   * selbst sieht; die Ankündigung gehört deshalb dorthin, wo man morgens
   * ohnehin hinschaut.
   */
  const dayAnniversaries = useMemo(
    () =>
      date === today
        ? dueNotices(state.anniversaries, date)
        : occurrencesOn(state.anniversaries, date),
    [state.anniversaries, date, today],
  );

  const planned = plannedMinutes(dayBlocks);
  const load = Math.round((planned / state.settings.capacityMin) * 100);
  const dayTasks = dayBlocks
    .map((b) => (b.taskId ? state.tasks.find((t) => t.id === b.taskId) : undefined))
    .filter((t): t is Task => Boolean(t));
  const doneCount = new Set(dayTasks.filter((t) => t.status === 'done').map((t) => t.id)).size;
  const openCount = new Set(dayTasks.filter((t) => t.status === 'open').map((t) => t.id)).size;

  const yesterday = addDays(date, -1);
  const rolloverCount = state.blocks.filter(
    (b) =>
      b.date === yesterday &&
      b.taskId &&
      state.tasks.find((t) => t.id === b.taskId)?.status === 'open',
  ).length;

  const pool = useMemo(
    () => backlogTasks(state).filter((t) => matchesMembers(memberIdsOf(t), activeMembers)),
    [state, activeMembers],
  );
  const openShopping = state.shopping.filter((item) => !item.done).length;
  const defaultContextId = state.contexts[0]?.id ?? '';

  const backlog = (
    <Backlog
      tasks={pool}
      contexts={state.contexts}
      members={state.members}
      activeContexts={activeContexts}
      targetDate={date}
      today={today}
      onEditTask={(task) => setDialog({ kind: 'task', task })}
      onNewTask={() => setDialog({ kind: 'task', task: null })}
    />
  );

  /*
   * Der Schalter für die Großansicht – hervorgehoben statt als graues
   * Symbol: Ein „⤢" zwischen lauter gleich aussehenden Rahmenknöpfen wurde
   * übersehen. Farbe und ein Wort sagen, dass es hier etwas umzuschalten gibt
   * und was. Er steht neben „Diktieren", wo Platz ist; in der Großansicht,
   * wo Diktieren fehlt, am Ende der Datumszeile.
   */
  const grossKnopf = (
    <button
      className="btn gross-schalter"
      onClick={grossUmschalten}
      aria-pressed={gross}
      aria-label={gross ? 'Großansicht verlassen' : 'Großansicht'}
      title={
        gross
          ? 'Kopfzeile, Diktieren und Filter wieder zeigen'
          : 'Kalender bildschirmfüllend zeigen'
      }
    >
      <span aria-hidden="true"><Icon d={gross ? SYMBOLE.klein : SYMBOLE.gross} /></span>
      <span className="gross-wort">{gross ? 'Normal' : 'Großansicht'}</span>
    </button>
  );

  const start = startVisible ? (
    <StartScreen
      photo={ready ? state.settings.personalPhoto : startPhoto.photo}
      caption={ready ? state.settings.personalCaption : startPhoto.caption}
      ready={ready}
    />
  ) : null;

  if (!ready) return start;

  return (
    <DragProvider onDrop={handleDrop}>
      {start}
      <div className={`app${compact ? ' compact' : ''}${gross ? ' gross' : ''}`}>
        <Kopfleiste
          compact={compact}
          view={view}
          setView={setView}
          openShopping={openShopping}
          setSucheOffen={setSucheOffen}
          sync={sync}
          theme={theme}
          setDialog={setDialog}
        />

        {/*
          Ein Sync-Fehler steht über allem, in jeder Ansicht. Er kann bedeuten,
          dass Neues nur lokal bleibt – das darf nicht in einem Tooltip stehen.
        */}
        <SyncError sync={sync} />

        {(view === 'day' || view === 'week' || view === 'todo') && (
          <div className={`subbar${view === 'todo' ? ' bare' : ''}`}>
            {/*
              Das Mikrofon sitzt in der Leiste, die sich Tag und Woche teilen –
              so ist es in beiden Ansichten an derselben Stelle erreichbar.
            */}
            <VoiceCapture
              mode="plan"
              members={state.members}
              today={today}
              onAccept={acceptVoice}
              label={view === 'todo' ? 'Erledigung diktieren' : 'Termin oder Aufgabe diktieren'}
            />
            {compact && !gross && view !== 'todo' && !bilanzansicht && grossKnopf}
            {/*
              In der Bilanz gibt es nichts zu blättern – der Zeitraum wird
              dort gewählt, und „KW 32" wäre schlicht falsch.
            */}
            {view !== 'todo' && !bilanzansicht && (
              <div className="date-nav">
                <button className="icon-btn" onClick={() => blaettern(-1)} aria-label="Zurück">
                  ‹
                </button>
                <button className="btn ghost" onClick={() => setDate(today)}>
                  Heute
                </button>
                <button className="icon-btn" onClick={() => blaettern(1)} aria-label="Weiter">
                  ›
                </button>
                <strong className="current-date">
                  {monatsansicht
                    ? compact
                      ? monthLabelShort(date)
                      : monthLabel(date)
                    : view === 'week'
                      ? `KW ${isoWeekNumber(date)}${compact ? '' : ` · ab ${formatDateLong(weekDates(date)[0])}`}`
                      : compact
                        ? `${formatDateShort(date)}`
                        : formatDateLong(date)}
                </strong>
                {date === today && <span className="badge">heute</span>}
                {gross && (hiddenContexts.size > 0 || hiddenMembers.size > 0) && (
                  <span className="badge leise" title="Ein Teil ist ausgeblendet">
                    gefiltert
                  </span>
                )}
                {gross && grossKnopf}
              </div>
            )}

            {/*
              Bereiche und Personen stehen in einem gemeinsamen Streifen.
              Am Rechner ist der Streifen nicht vorhanden (`display: contents`),
              dort bleiben es zwei Gruppen nebeneinander wie bisher. Am Handy
              wird er zu einer einzigen, seitlich schiebbaren Reihe – zwei
              Reihen kosteten dort 104 von 839 Zeilen, für eine Angabe, die man
              selten ändert.
            */}
            <div className="filter-strip">
              <div className="filters">
                {state.contexts.map((context) => {
                  const on = !hiddenContexts.has(context.id);
                  return (
                    <button
                      key={context.id}
                      className={`chip${on ? ' on' : ''}`}
                      style={{ '--accent': context.color } as React.CSSProperties}
                      onClick={() =>
                        setHiddenContexts((current) => {
                          const next = new Set(current);
                          if (next.has(context.id)) next.delete(context.id);
                          else next.add(context.id);
                          return next;
                        })
                      }
                    >
                      <span className="dot" />
                      {context.name}
                    </button>
                  );
                })}
              </div>

              {state.members.length > 0 && (
                <div className="filters">
                  {state.members.map((member) => {
                    const on = !hiddenMembers.has(member.id);
                    return (
                      <button
                        key={member.id}
                        className={`chip person${on ? ' on' : ''}`}
                        style={{ '--accent': member.color } as React.CSSProperties}
                        title={`Nur ${member.name} zeigen oder ausblenden`}
                        onClick={() =>
                          setHiddenMembers((current) => {
                            const next = new Set(current);
                            if (next.has(member.id)) next.delete(member.id);
                            else next.add(member.id);
                            return next;
                          })
                        }
                      >
                        <span className="dot" />
                        {member.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {view === 'day' && (
              <div className="day-stats">
                <div className="load-bar wide" title={`${load}% der Tageskapazität verplant`}>
                  <div
                    className={`load-fill${planned > state.settings.capacityMin ? ' over' : ''}`}
                    style={{ width: `${Math.min(100, load)}%` }}
                  />
                </div>
                <span className="muted small">
                  {formatDuration(planned)} von {formatDuration(state.settings.capacityMin)} ·{' '}
                  {doneCount} erledigt · {openCount} offen
                </span>
              </div>
            )}
          </div>
        )}


        {ready && einstieg?.art === 'geteilt' && (
          <GeteiltDialog
            geteilt={einstieg}
            state={state}
            today={today}
            displayName={sync.displayName}
            onClose={() => setEinstieg(null)}
            onFertig={(wohin) => {
              setEinstieg(null);
              if (wohin === 'einkauf') {
                setView('shopping');
                setShoppingKarte('liste');
              } else {
                setView('todo');
              }
            }}
          />
        )}
        {/* In der Großansicht gehört der Platz der Zeitachse. */}
        {!gross && (
          <HeuteKarte
            state={state}
            today={today}
            onOpen={(ziel) => {
              setView(ziel.view);
              if (ziel.view === 'day') setDate(today);
              if (ziel.view === 'shopping') setShoppingKarte(ziel.karte);
            }}
          />
        )}
        <NeuVomAnderen
          state={state}
          ich={sync.displayName}
          onOpen={(ziel) => {
            setView(ziel.view);
            if (ziel.view === 'day') setDate(ziel.date);
            if (ziel.view === 'shopping') setShoppingKarte('liste');
          }}
        />
        {view === 'day' && !gross && (
          <WochenLeiste
            date={date}
            today={today}
            belegt={
              new Set(
                state.blocks.filter((b) => activeContexts.has(b.contextId)).map((b) => b.date),
              )
            }
            onWahl={setDate}
          />
        )}
        {view === 'day' && !gross && (
          <TagKacheln
            bloecke={dayBlocks.filter((b) => activeContexts.has(b.contextId))}
            aufgaben={state.tasks}
            istHeute={date === today}
            erledigt={doneCount}
            offen={openCount}
            verplantMin={planned}
            kapazitaetMin={state.settings.capacityMin}
          />
        )}
        <main className={`content view-${view}`}>
          {view === 'day' && (
            <Tagesansicht
              compact={compact}
              gross={gross}
              backlog={backlog}
              setDialog={setDialog}
              state={state}
              rolloverCount={rolloverCount}
              yesterday={yesterday}
              date={date}
              dayHoliday={dayHoliday}
              dayAbsences={dayAbsences}
              dayAnniversaries={dayAnniversaries}
              today={today}
              visibleBlocks={visibleBlocks}
              activeContexts={activeContexts}
            />
          )}

          {view === 'week' && (
            <Wochenreiter
              monatsansicht={monatsansicht}
              bilanzansicht={bilanzansicht}
              weekPane={weekPane}
              setWeekPane={setWeekPane}
              weekPoolOpen={weekPoolOpen}
              setWeekPoolOpen={setWeekPoolOpen}
              pool={pool}
              state={state}
              activeContexts={activeContexts}
              date={date}
              today={today}
              setDialog={setDialog}
              visibleBlocks={visibleBlocks}
              holidays={holidays}
              compact={compact}
              setDate={setDate}
              setView={setView}
            />
          )}

          {view === 'vacation' &&
            (openTripId ? (
              <TripView state={state} tripId={openTripId} onBack={() => setOpenTripId(null)} />
            ) : (
              <VacationView
                state={state}
                today={today}
                onOpenTrip={(id) => setOpenTripId(id)}
                onNewTrip={(absence) => {
                  const trip = addTrip({
                    title: 'Neue Reise',
                    destination: '',
                    startDate: absence.startDate,
                    endDate: absence.endDate,
                    notes: '',
                  });
                  updateAbsence(absence.id, { tripId: trip.id });
                  setOpenTripId(trip.id);
                }}
              />
            ))}

          {view === 'shopping' && (
            <ShoppingView
              items={state.shopping}
              today={today}
              displayName={sync.displayName}
              priceMemory={state.settings.priceMemory}
              state={state}
              karte={shoppingKarte}
              onKarte={setShoppingKarte}
            />
          )}

          {view === 'todo' && (
            <Listenreiter
              todoPane={todoPane}
              setTodoPane={setTodoPane}
              state={state}
              today={today}
              activeContexts={activeContexts}
              date={date}
              setDialog={setDialog}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              state={state}
              sync={sync}
              theme={theme}
              bereiche={
                compact && <MehrBereiche setView={setView} openShopping={openShopping} />
              }
            />
          )}
        </main>

        {compact && (
          <Tableiste
            view={view}
            setView={setView}
            openShopping={openShopping}
          />
        )}

        <UpdateBanner update={update} />
        <UndoBar state={state} />

        {sucheOffen && (
          <SearchOverlay
            state={state}
            today={today}
            onClose={() => setSucheOffen(false)}
            onOpen={(ziel) => {
              /*
               * Ein Treffer führt dorthin, wo er steht – samt Datum und
               * Karteikarte. Ein Suchergebnis, das nur die Ansicht wechselt
               * und den Benutzer weitersuchen lässt, hilft nicht.
               */
              setView(ziel.view);
              if (ziel.view === 'day') setDate(ziel.date);
              if (ziel.view === 'shopping') setShoppingKarte(ziel.karte);
            }}
          />
        )}

        {assistentOffen && (
          <AssistantView
            state={state}
            today={today}
            displayName={sync.displayName}
            startFrage={assistentFrage}
            onClose={() => {
              setAssistentOffen(false);
              setAssistentFrage(undefined);
            }}
          />
        )}

        {/*
          Die Blase liegt über den Ansichten, aber unter den Dialogen: Wer
          einen Termin bearbeitet, fragt gerade nicht den Assistenten – und
          sie verdeckte dort „Speichern".
        */}
        <AssistantBubble offen={assistentOffen} onOeffnen={assistentOeffnen} />

        <ReminderBar state={state} today={today} />

        <Dialoge
          dialog={dialog}
          state={state}
          defaultContextId={defaultContextId}
          setDialog={setDialog}
          date={date}
        />
      </div>
    </DragProvider>
  );
}
