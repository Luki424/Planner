/**
 * Wie der Planer betreten wurde – über einen Schnellzugriff am App-Symbol
 * oder über „Teilen" aus einer anderen App.
 *
 * Beides kommt als Adresse an (`./?zu=einkauf`, `./?title=…&text=…&url=…`),
 * die das Manifest festlegt. Für das Teilen hängt der Browser die Felder an
 * die Adresse und ersetzt dabei alles, was dort schon stand – deshalb gibt
 * es kein eigenes Kennzeichen, sondern es zählen die Felder selbst. Hier wird sie gelesen, ohne Oberfläche, damit sich
 * prüfen lässt, was aus welcher Adresse wird.
 */

export type Einstieg =
  | { art: 'einkauf' }
  | { art: 'heute' }
  | { art: 'aufgabe' }
  | { art: 'termin' }
  | { art: 'geteilt'; titel: string; text: string; url: string };

const ZIELE: Record<string, Einstieg['art']> = {
  einkauf: 'einkauf',
  heute: 'heute',
  aufgabe: 'aufgabe',
  termin: 'termin',
};

export function liesEinstieg(search: string): Einstieg | null {
  const p = new URLSearchParams(search);

  if (p.has('title') || p.has('text') || p.has('url')) {
    const titel = (p.get('title') ?? '').trim();
    let text = (p.get('text') ?? '').trim();
    let url = (p.get('url') ?? '').trim();
    /*
     * Android legt die Adresse beim Teilen oft in `text` statt in `url`,
     * manchmal mit Begleittext („Schau mal: https://…"). Dann wird sie
     * herausgelöst, damit sie als Link ankommt und nicht als Einkauf.
     */
    if (!url) {
      const treffer = text.match(/https?:\/\/\S+/);
      if (treffer) {
        url = treffer[0];
        text = text.replace(treffer[0], '').trim();
      }
    }
    if (!titel && !text && !url) return null;
    return { art: 'geteilt', titel, text, url };
  }

  const zu = ZIELE[p.get('zu') ?? ''];
  return zu ? ({ art: zu } as Einstieg) : null;
}

/**
 * Zerlegt geteilten Text in Zeilen für die Einkaufsliste. Aufzählungszeichen
 * und Kästchen aus Notiz-Apps fallen weg („- Milch", „• Brot", „☐ Eier",
 * „[ ] Butter", „1. Mehl"), leere Zeilen auch.
 */
export function zeilenFuerEinkauf(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((z) =>
      z
        .replace(/^\s*(?:[-*•·▪◦–]|☐|☑|✓|✔|\[[ xX]?\]|\d+[.)])\s*/, '')
        .trim(),
    )
    .filter((z) => z.length > 0 && z.length <= 80);
}

/** Ein Titel für eine Aufgabe aus Geteiltem: Titel, sonst erste Zeile, sonst die Seite. */
export function aufgabenTitel(e: { titel: string; text: string; url: string }): string {
  if (e.titel) return e.titel.slice(0, 120);
  const erste = zeilenFuerEinkauf(e.text)[0];
  if (erste) return erste.slice(0, 120);
  try {
    return new URL(e.url).hostname.replace(/^www\./, '');
  } catch {
    return 'Geteilt';
  }
}
