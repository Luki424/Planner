import { useMemo, useState } from 'react';
import { formatEuro, type Parsed } from '../domain/voice';
import { collectDisplayNames, recallPrice, suggestItems } from '../domain/prices';
import { formatQuantity } from '../domain/meals';
import { GAENGE, gangFuer, istGang, nachGaengen, type GangGedaechtnis } from '../domain/gaenge';
import { RICHTWERT_QUELLE, RICHTWERT_STAND, itemPrice, shoppingSum } from '../domain/reference';
import type { AppState, PriceMemoryEntry, ShoppingItem } from '../domain/types';
import {
  addShoppingItem,
  addShoppingItems,
  clearDoneShoppingItems,
  deleteShoppingItem,
  setShoppingGang,
  toggleShoppingItem,
  updateShoppingItem,
} from '../storage/store';
import { BookExpense } from './BookExpense';
import { BudgetView } from './BudgetView';
import { MealPlanView } from './MealPlanView';
import { VoiceCapture } from './VoiceCapture';
import { TeilenKnopf } from './TeilenKnopf';
import { einkaufsText } from '../domain/teilen';

type Props = {
  items: ShoppingItem[];
  today: string;
  displayName: string | null;
  priceMemory: Record<string, PriceMemoryEntry>;
  /** Für den Essensplan – er lebt in derselben Ansicht, weil er die Liste füllt. */
  state: AppState;
  /*
   * Welche Karteikarte offen ist, steuert die App – damit ein Suchtreffer
   * gleich auf der richtigen landet.
   */
  karte: ShoppingKarte;
  onKarte: (karte: ShoppingKarte) => void;
};

export type ShoppingKarte = 'liste' | 'essen' | 'ausgaben';

/** "1,50" oder "1.50" → Cent; leer → null. */
function parsePrice(value: string): number | null | undefined {
  const trimmed = value.trim().replace('€', '').trim();
  if (!trimmed) return null;
  const normalized = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(normalized) || normalized < 0) return undefined;
  return Math.round(normalized * 100);
}

const NACH_GAENGEN = 'planner:einkauf-nach-gaengen';

/*
 * Ob nach Gängen sortiert wird, entscheidet jedes Gerät für sich: Im Laden
 * will man die Gänge, am Rechner beim Eintippen vielleicht lieber sehen,
 * was zuletzt dazukam.
 */
function ladeNachGaengen(): boolean {
  try {
    return localStorage.getItem(NACH_GAENGEN) !== 'nein';
  } catch {
    return true;
  }
}

function speichereNachGaengen(an: boolean) {
  try {
    localStorage.setItem(NACH_GAENGEN, an ? 'ja' : 'nein');
  } catch {
    // ohne Ablage gilt die Wahl bis zum Schließen
  }
}

function formatPriceInput(cents: number | null): string {
  return cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',');
}

/*
 * Liste und Essensplan teilen sich eine Ansicht: der Plan erzeugt die Liste,
 * und der Weg dorthin soll ein Fingertipp sein, kein Tabwechsel.
 */
export function ShoppingView({
  items,
  today,
  displayName,
  priceMemory,
  state,
  karte,
  onKarte,
}: Props) {
  const [buchen, setBuchen] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftPrice, setDraftPrice] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [gaengeAn, setGaengeAn] = useState(ladeNachGaengen);

  const { open, done } = useMemo(() => {
    // Nach Erfassungszeit, damit die Liste bei beiden gleich aussieht und
    // nichts springt, wenn der oder die andere etwas ergänzt.
    const byCreated = [...items].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    return {
      open: byCreated.filter((item) => !item.done),
      done: byCreated.filter((item) => item.done),
    };
  }, [items]);

  const gangMemory: GangGedaechtnis = state.settings.gangMemory;
  const gruppen = useMemo(
    () => (gaengeAn ? nachGaengen(open, gangMemory) : null),
    [gaengeAn, open, gangMemory],
  );

  const displayNames = useMemo(() => collectDisplayNames(items), [items]);
  const suggestions = useMemo(
    () => suggestItems(priceMemory, displayNames, draft, items),
    [priceMemory, displayNames, draft, items],
  );
  const knownPrice = draft.trim() ? recallPrice(priceMemory, draft) : null;
  /*
   * Der Richtwert wird nur gezeigt, wo es keinen eigenen Preis gibt. Wer den
   * Artikel schon einmal gekauft hat, braucht keine Schätzung mehr.
   */
  const richtwert =
    draft.trim() && knownPrice === null ? itemPrice({ name: draft, estimatedCents: null }) : null;

  const offeneSumme = useMemo(() => shoppingSum(open), [open]);
  const gesamtSumme = useMemo(() => shoppingSum(items), [items]);
  const openTotal = offeneSumme.cents;
  const allTotal = gesamtSumme.cents;
  const missingPrices = offeneSumme.ohnePreis;

  const submitDraft = (overrides?: { name?: string; cents?: number | null }) => {
    const name = (overrides?.name ?? draft).trim();
    if (!name) return;
    const typed = parsePrice(draftPrice);
    // Ohne eingetippten Preis den zuletzt bezahlten übernehmen – sichtbar in
    // der Zeile und jederzeit korrigierbar.
    const price =
      overrides?.cents !== undefined
        ? overrides.cents
        : typed === undefined
          ? null
          : (typed ?? recallPrice(priceMemory, name));
    addShoppingItem({ name, estimatedCents: price, createdBy: displayName });
    setDraft('');
    setDraftPrice('');
  };

  const acceptVoice = (parsed: Parsed) => {
    if (parsed.kind !== 'shopping') return;
    addShoppingItems(
      parsed.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        estimatedCents: item.estimatedCents,
        createdBy: displayName,
      })),
    );
  };

  return (
    <section className="panel wide shopping">
      <header className="panel-head">
        <h2>
          {karte === 'liste' ? 'Einkaufsliste' : karte === 'essen' ? 'Essen' : 'Haushaltskasse'}
        </h2>
        {karte === 'liste' && (
          <VoiceCapture
            mode="shopping"
            today={today}
            onAccept={acceptVoice}
            label="Einkauf diktieren"
          />
        )}
      </header>

      <div className="segmented inline" role="tablist">
        <button
          className={karte === 'liste' ? 'on' : ''}
          role="tab"
          aria-selected={karte === 'liste'}
          onClick={() => onKarte('liste')}
        >
          Liste ({open.length})
        </button>
        <button
          className={karte === 'essen' ? 'on' : ''}
          role="tab"
          aria-selected={karte === 'essen'}
          onClick={() => onKarte('essen')}
        >
          Essensplan
        </button>
        <button
          className={karte === 'ausgaben' ? 'on' : ''}
          role="tab"
          aria-selected={karte === 'ausgaben'}
          onClick={() => onKarte('ausgaben')}
        >
          Ausgaben
        </button>
      </div>

      {karte === 'essen' ? (
        <MealPlanView state={state} anchorDate={today} displayName={displayName} />
      ) : karte === 'ausgaben' ? (
        <BudgetView state={state} displayName={displayName} />
      ) : (
        <>
          <div className="shopping-total">
            <div>
              <span className="total-value">{formatEuro(openTotal)}</span>
              <span className="muted small"> geschätzt · {open.length} offen</span>
            </div>
            {offeneSumme.geschaetztCents > 0 && (
              <span
                className="muted small"
                title={`Richtwerte für Artikel ohne eigenen Preis – ${RICHTWERT_QUELLE}, Stand ${RICHTWERT_STAND}`}
              >
                davon {formatEuro(offeneSumme.geschaetztCents)} geschätzt
              </span>
            )}
            {missingPrices > 0 && (
              <span className="muted small">
                {missingPrices} {missingPrices === 1 ? 'Position' : 'Positionen'} ohne Preis
              </span>
            )}
            {done.length > 0 && (
              <span className="muted small">
                im Wagen: {formatEuro(allTotal - openTotal)} · gesamt {formatEuro(allTotal)}
              </span>
            )}
            <TeilenKnopf titel="Einkaufsliste" text={einkaufsText(items)} />
          </div>

          <form
            className="shopping-add"
            onSubmit={(e) => {
              e.preventDefault();
              submitDraft();
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="z. B. 2 Liter Milch"
              aria-label="Neuer Eintrag"
            />
            <input
              className="price-input"
              value={draftPrice}
              onChange={(e) => setDraftPrice(e.target.value)}
              placeholder="€"
              inputMode="decimal"
              aria-label="Geschätzter Preis"
            />
            <button className="btn primary" type="submit" disabled={!draft.trim()}>
              +
            </button>
          </form>

          {(suggestions.length > 0 || knownPrice !== null || richtwert) && (
            <div className="suggestions">
              {knownPrice !== null && !draftPrice.trim() && (
                <span className="muted small">
                  zuletzt {formatEuro(knownPrice)} – wird übernommen
                </span>
              )}
              {richtwert && !draftPrice.trim() && (
                <span
                  className="muted small"
                  title={`${RICHTWERT_QUELLE}, Stand ${RICHTWERT_STAND}`}
                >
                  Richtwert {formatEuro(richtwert.cents)} für {richtwert.menge}
                </span>
              )}
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.name}
                  type="button"
                  className="chip on suggestion"
                  onClick={() => submitDraft({ name: suggestion.name, cents: suggestion.cents })}
                >
                  {suggestion.name}
                  {suggestion.cents !== null && (
                    <span className="muted small"> {formatEuro(suggestion.cents)}</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {open.length > 1 && (
            <div className="shopping-sort">
              <button
                type="button"
                className={`chip${gaengeAn ? ' on' : ''}`}
                aria-pressed={gaengeAn}
                onClick={() => {
                  speichereNachGaengen(!gaengeAn);
                  setGaengeAn(!gaengeAn);
                }}
                title="Sortiert die Liste nach dem Weg durch den Laden. Gilt nur auf diesem Gerät."
              >
                Nach Gängen
              </button>
            </div>
          )}

          {gruppen ? (
            gruppen.map(({ gang, items: imGang }) => (
              <section key={gang.id} className="shopping-gang" aria-label={gang.name}>
                <h4 className="shopping-gang-name">{gang.name}</h4>
                <ul className="shopping-list">
                  {imGang.map((item) => (
                    <ShoppingRow
                      key={item.id}
                      item={item}
                      gang={gang.id}
                      editing={editing === item.id}
                      onEdit={() => setEditing(editing === item.id ? null : item.id)}
                      onDone={() => setEditing(null)}
                    />
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <ul className="shopping-list">
              {open.map((item) => (
                <ShoppingRow
                  key={item.id}
                  item={item}
                  gang={gangFuer(item.name, gangMemory)}
                  editing={editing === item.id}
                  onEdit={() => setEditing(editing === item.id ? null : item.id)}
                  onDone={() => setEditing(null)}
                />
              ))}
            </ul>
          )}

          {open.length === 0 && (
            <p className="empty">
              Liste ist leer. Tippe oben etwas ein oder diktiere es – „zwei Liter Milch und Brot für
              drei Euro" wird direkt in zwei Positionen zerlegt.
            </p>
          )}

          {done.length > 0 && (
            <div className="shopping-done">
              <header className="panel-head slim">
                <h3>Im Wagen ({done.length})</h3>
                <button className="btn tiny primary" onClick={() => setBuchen(true)}>
                  Als Ausgabe buchen
                </button>
                <button
                  className="btn tiny ghost"
                  onClick={clearDoneShoppingItems}
                  title="Abgehaktes von der Liste nehmen, ohne es als Ausgabe festzuhalten"
                >
                  Nur entfernen
                </button>
              </header>

              {buchen && (
                <BookExpense
                  state={state}
                  today={today}
                  displayName={displayName}
                  estimatedCents={shoppingSum(done).cents}
                  count={done.length}
                  onClose={() => setBuchen(false)}
                />
              )}
              <ul className="shopping-list">
                {done.map((item) => (
                  <ShoppingRow
                    key={item.id}
                    item={item}
                    gang={gangFuer(item.name, gangMemory)}
                    editing={editing === item.id}
                    onEdit={() => setEditing(editing === item.id ? null : item.id)}
                    onDone={() => setEditing(null)}
                  />
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ShoppingRow({
  item,
  gang: gangBisher,
  editing,
  onEdit,
  onDone,
}: {
  item: ShoppingItem;
  gang: string;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
}) {
  const preis = itemPrice(item);
  /*
   * Beim Bearbeiten steht der Richtwert schon im Feld: bestätigen ist ein
   * Fingertipp, und was gespeichert wird, ist dann ein eigener Preis.
   */
  const [price, setPrice] = useState(() =>
    formatPriceInput(item.estimatedCents ?? (preis?.herkunft === 'richtwert' ? preis.cents : null)),
  );
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(
    item.quantity === null ? '' : String(item.quantity).replace('.', ','),
  );
  const [unit, setUnit] = useState(item.unit);
  const [gang, setGang] = useState(gangBisher);

  const priceValue = parsePrice(price);
  const priceInvalid = priceValue === undefined;

  const save = () => {
    if (priceInvalid || !name.trim()) return;
    const parsedQuantity = quantity.trim() ? Number(quantity.replace(',', '.')) : null;
    updateShoppingItem(item.id, {
      name: name.trim(),
      estimatedCents: priceValue,
      quantity: parsedQuantity !== null && Number.isFinite(parsedQuantity) ? parsedQuantity : null,
      unit: unit.trim(),
    });
    // Unter dem neuen Namen merken: wer „Milch" in „Hafermilch" ändert und
    // den Gang mit, meint den neuen Artikel.
    if (istGang(gang) && gang !== gangBisher) setShoppingGang(name.trim(), gang);
    onDone();
  };

  // „1,5 kg", nicht „1.5 kg" – die Liste ist deutsch, der Punkt war ein
  // Überbleibsel aus `String(1.5)`.
  const amount = formatQuantity(item.quantity, item.unit);

  if (editing) {
    return (
      <li className="shopping-row editing">
        <form
          className="shopping-edit"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Bezeichnung" />
          <div className="field-row tight">
            <input
              className="qty-input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Menge"
              inputMode="decimal"
              aria-label="Menge"
            />
            <input
              className="unit-input"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Einheit"
              aria-label="Einheit"
            />
            <input
              className="price-input"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="€"
              inputMode="decimal"
              aria-label="Geschätzter Preis"
            />
          </div>
          <label className="field-row tight shopping-gang-wahl">
            <span className="muted small">Gang</span>
            <select value={gang} onChange={(e) => setGang(e.target.value)} aria-label="Gang im Laden">
              {GAENGE.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          {priceInvalid && <p className="hint warn">Preis bitte als Zahl, z.B. 2,49</p>}
          <div className="button-row">
            {/*
              Nach dem Löschen den Bearbeiten-Zustand schließen. Solange
              nichts zurückkam, fiel das nicht auf – seit es den Papierkorb
              gibt, stünde die zurückgeholte Zeile sonst als offenes
              Formular da.
            */}
            <button
              className="btn danger ghost tiny"
              type="button"
              onClick={() => {
                deleteShoppingItem(item.id);
                onDone();
              }}
            >
              Löschen
            </button>
            <span className="spacer" />
            <button className="btn ghost tiny" type="button" onClick={onDone}>
              Abbrechen
            </button>
            <button className="btn primary tiny" type="submit" disabled={priceInvalid}>
              Speichern
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`shopping-row${item.done ? ' done' : ''}`}>
      <button
        className="check"
        aria-label={item.done ? 'Zurück auf die Liste' : 'In den Wagen'}
        onClick={() => toggleShoppingItem(item.id)}
      />
      <button className="shopping-main" onClick={onEdit}>
        <span className="shopping-name">
          {amount && <span className="qty">{amount}</span>}
          {item.name}
        </span>
        {item.createdBy && <span className="muted small">von {item.createdBy}</span>}
      </button>
      {/*
        Ein Richtwert steht als „ca." da und blasser als ein eigener Preis –
        er soll die Summe brauchbar machen, nicht so aussehen, als hättet ihr
        ihn eingetragen.
      */}
      <button className="shopping-price" onClick={onEdit}>
        {preis === null ? (
          <span className="muted">Preis?</span>
        ) : preis.herkunft === 'richtwert' ? (
          <span
            className="muted geschaetzt"
            title={`Richtwert für ${preis.menge} – ${RICHTWERT_QUELLE}, Stand ${RICHTWERT_STAND}. Antippen, um euren Preis einzutragen.`}
          >
            ca. {formatEuro(preis.cents)}
          </span>
        ) : (
          formatEuro(preis.cents)
        )}
      </button>
    </li>
  );
}
