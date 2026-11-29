import { useMemo, useState } from 'react';
import { formatQuantity } from '../domain/meals';
import { rezeptAusText } from '../domain/rezeptImport';
import { addIngredient, addRecipe } from '../storage/store';

/**
 * „Rezept einfügen": Text von einer Rezeptseite hinein, Vorschau, übernehmen.
 *
 * Die Vorschau ist der wichtige Teil. Rezeptseiten schreiben Zutaten auf
 * hundert Arten – was der Planer nicht versteht, soll man sehen, bevor es
 * im Rezept steht, und nicht erst beim Einkaufen.
 */
export function RezeptEinfuegen({
  onFertig,
  onAbbrechen,
}: {
  onFertig: (rezeptId: string) => void;
  onAbbrechen: () => void;
}) {
  const [text, setText] = useState('');
  const [titel, setTitel] = useState<string | null>(null);
  const [aus, setAus] = useState<Set<number>>(new Set());
  const erkannt = useMemo(() => rezeptAusText(text), [text]);
  const name = (titel ?? erkannt.titel).trim();
  const zutaten = erkannt.zutaten.filter((_, i) => !aus.has(i));

  const uebernehmen = () => {
    if (!name) return;
    const rezept = addRecipe(name, erkannt.portionen ?? 2);
    for (const z of zutaten) addIngredient(rezept.id, z);
    onFertig(rezept.id);
  };

  return (
    <div className="rezept-einfuegen">
      <label className="field">
        <span>Text von der Rezeptseite</span>
        <textarea
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAus(new Set());
          }}
          placeholder={'Auf der Rezeptseite Titel und Zutaten markieren, kopieren und hier einfügen.\n\nZutaten für 4 Portionen\n500 g Spaghetti\n2 Zwiebeln\n1 Dose Tomaten …'}
          aria-label="Rezepttext"
        />
      </label>

      {text.trim() && (
        <>
          <label className="field">
            <span>Name des Gerichts</span>
            <input
              value={titel ?? erkannt.titel}
              onChange={(e) => setTitel(e.target.value)}
              placeholder="z. B. Spaghetti Bolognese"
            />
          </label>
          {erkannt.zutaten.length === 0 ? (
            <p className="hint">
              Keine Zutaten erkannt. Am besten klappt es mit einer Zutat pro Zeile, Menge vorne.
            </p>
          ) : (
            <>
              <p className="muted small">
                {erkannt.portionen ? `Für ${erkannt.portionen} Portionen. ` : ''}Antippen nimmt eine
                Zeile heraus, Vorräte wie Salz kommen nicht von selbst auf die Einkaufsliste.
              </p>
              <ul className="rezept-vorschau">
                {erkannt.zutaten.map((z, i) => (
                  <li key={i}>
                    <button
                      className={`rezept-zeile${aus.has(i) ? ' aus' : ''}`}
                      onClick={() =>
                        setAus((alt) => {
                          const neu = new Set(alt);
                          if (neu.has(i)) neu.delete(i);
                          else neu.add(i);
                          return neu;
                        })
                      }
                      aria-pressed={!aus.has(i)}
                    >
                      <span className="menge">{formatQuantity(z.quantity, z.unit)}</span>
                      <span>{z.name}</span>
                      {z.staple && <span className="muted small">Vorrat</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <div className="button-row">
        <button className="btn ghost" onClick={onAbbrechen}>
          Abbrechen
        </button>
        <span className="spacer" />
        <button className="btn primary" onClick={uebernehmen} disabled={!name || zutaten.length === 0}>
          {zutaten.length > 0 ? `Übernehmen (${zutaten.length})` : 'Übernehmen'}
        </button>
      </div>
    </div>
  );
}
