/**
 * Ein Rezept aus kopiertem Text übernehmen.
 *
 * Bei Bring! und Cozi ist „Rezept importieren" ein Hauptgrund für die App:
 * Zutaten nicht abtippen müssen. Eine Rezeptseite direkt abrufen kann der
 * Planer nicht – der Browser verbietet einer Seite, fremde Seiten zu lesen
 * (CORS), und einen eigenen Server gibt es nicht. Was geht: Auf der
 * Rezeptseite die Zutaten markieren, kopieren, hier einfügen. Der Rest
 * passiert hier, ohne Netz und ohne Kosten.
 *
 * Erkannt werden die üblichen Schreibweisen deutscher Rezeptseiten:
 * „200 g Mehl", „1/2 TL Salz", „½ Zwiebel", „1-2 Knoblauchzehen",
 * „3 Eier (Größe M)", „Salz und Pfeffer", auch „200g" zusammengeschrieben
 * und Menge und Zutat in zwei Zeilen untereinander, wie es beim Kopieren
 * aus Tabellen oft passiert.
 */

export type ImportZutat = { name: string; quantity: number | null; unit: string; staple: boolean };

export type ImportRezept = {
  titel: string;
  portionen: number | null;
  zutaten: ImportZutat[];
};

/** Einheiten, wie sie auf Rezeptseiten stehen → wie der Planer sie schreibt. */
const EINHEITEN: Record<string, string> = {
  g: 'g', gr: 'g', gramm: 'g',
  kg: 'kg', kilo: 'kg',
  mg: 'mg',
  ml: 'ml', cl: 'cl', dl: 'dl', l: 'l', liter: 'l',
  el: 'EL', essloeffel: 'EL', essl: 'EL',
  tl: 'TL', teeloeffel: 'TL', teel: 'TL',
  msp: 'Msp.', messerspitze: 'Msp.',
  prise: 'Prise', prisen: 'Prise',
  pck: 'Pck.', pkg: 'Pck.', packung: 'Pck.', packungen: 'Pck.', paeckchen: 'Pck.', pk: 'Pck.',
  dose: 'Dose', dosen: 'Dose',
  bund: 'Bund',
  stange: 'Stange', stangen: 'Stange',
  becher: 'Becher',
  glas: 'Glas', glaeser: 'Glas',
  tasse: 'Tasse', tassen: 'Tasse',
  stueck: 'Stück', stk: 'Stück', st: 'Stück',
  scheibe: 'Scheibe', scheiben: 'Scheibe',
  zehe: 'Zehe', zehen: 'Zehe',
  zweig: 'Zweig', zweige: 'Zweig',
  handvoll: 'Handvoll',
  spritzer: 'Spritzer', schuss: 'Schuss',
  wuerfel: 'Würfel', blatt: 'Blatt', blaetter: 'Blatt',
};

/** Was fast jeder im Schrank hat – kommt nicht ungefragt auf die Einkaufsliste. */
const VORRAT = [
  'salz', 'pfeffer', 'zucker', 'mehl', 'oel', 'olivenoel', 'sonnenblumenoel', 'rapsoel',
  'essig', 'wasser', 'backpulver', 'natron', 'paprikapulver', 'muskat', 'zimt', 'oregano',
  'vanillezucker', 'speisestaerke', 'bruehe', 'gemuesebruehe', 'senf', 'chili',
];

const BRUECHE: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

function falte(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/\.$/, '');
}

/** „1/2", „1,5", „½", „1 ½", „1-2" (nimmt die obere Zahl) → Zahl. */
function zahl(roh: string): number | null {
  let s = roh.trim().replace(',', '.');
  const bereich = /^([\d.½¼¾⅓⅔⅛/ ]+)\s*[-–]\s*([\d.½¼¾⅓⅔⅛/ ]+)$/.exec(s);
  if (bereich) s = bereich[2].trim();
  let summe = 0;
  let gefunden = false;
  for (const teil of s.split(/\s+/)) {
    for (const [z, w] of Object.entries(BRUECHE)) {
      if (teil.endsWith(z)) {
        summe += w;
        gefunden = true;
      }
    }
    const ohne = teil.replace(/[½¼¾⅓⅔⅛]/g, '');
    if (!ohne) continue;
    const bruch = /^(\d+)\/(\d+)$/.exec(ohne);
    if (bruch && Number(bruch[2]) > 0) {
      summe += Number(bruch[1]) / Number(bruch[2]);
      gefunden = true;
    } else if (/^\d+(?:\.\d+)?$/.test(ohne)) {
      summe += Number(ohne);
      gefunden = true;
    } else return null;
  }
  return gefunden ? Math.round(summe * 1000) / 1000 : null;
}

const MENGE = String.raw`(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?(?:\s*[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛])(?:\s*[-–]\s*(\d+(?:[.,]\d+)?|[½¼¾⅓⅔⅛]))?`;

/** Eine Zeile → Zutat, oder null, wenn es keine ist. */
export function zutatAusZeile(zeile: string): ImportZutat | null {
  let s = zeile
    .replace(/^\s*(?:[-*•·▪◦]|☐|\[[ xX]?\])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s || s.length > 90) return null;
  // Kommentar in Klammern weg: „3 Eier (Größe M)" → „3 Eier".
  s = s.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  // „Salz, etwas" / „Petersilie, gehackt" – nach dem Komma steht nur Beiwerk.
  const [vorKomma] = s.split(/,(?!\d)\s*/);
  s = vorKomma.trim();
  if (!s) return null;

  let quantity: number | null = null;
  let unit = '';
  const m = new RegExp(`^${MENGE}\\s*(.*)$`).exec(s);
  if (m) {
    quantity = zahl(m[2] ? `${m[1]}-${m[2]}` : m[1]);
    s = m[3].trim();
    // Einheit direkt danach, auch zusammengeschrieben: „200g Mehl".
    const e = /^([A-Za-zÄÖÜäöüß]+\.?)\s+(.+)$/.exec(s);
    if (e && EINHEITEN[falte(e[1])]) {
      unit = EINHEITEN[falte(e[1])];
      s = e[2].trim();
    }
  } else {
    // Ohne Zahl: „etwas Salz", „Salz und Pfeffer", „n. B. Chili".
    s = s.replace(/^(?:etwas|einige|wenig|n\.\s?b\.|nach belieben)\s+/i, '').trim();
  }
  if (!s || /^\d/.test(s)) return null;
  const name = s.charAt(0).toUpperCase() + s.slice(1);
  const f = falte(name);
  const staple = VORRAT.some((v) => f === v || f.endsWith(v) || f.startsWith(`${v} `));
  return { name, quantity, unit, staple };
}

const UEBERSCHRIFT_ZUTATEN = /^(?:zutaten|zutatenliste|ingredients)\b/i;
const UEBERSCHRIFT_ENDE =
  /^(?:zubereitung|anleitung|zubereitungsschritte|so wird'?s gemacht|schritt\s*1|arbeitszeit|kochzeit|zubereitungszeit|nährwerte|tipp|instructions|method)\b/i;

/** Liest Titel, Portionen und Zutaten aus eingefügtem Text. */
export function rezeptAusText(text: string): ImportRezept {
  const alle = text
    .split(/\r?\n/)
    .map((z) => z.replace(/ /g, ' ').trim())
    .filter(Boolean);

  const portionenTreffer =
    /(?:für|fuer)\s+(\d+)\s*(?:personen|portionen|pers\.?|port\.?|stück)/i.exec(text) ??
    /(\d+)\s*(?:portionen|personen)\b/i.exec(text) ??
    /portionen\s*:?\s*(\d+)/i.exec(text);
  const portionen = portionenTreffer ? Number(portionenTreffer[1]) || null : null;

  // Zwischen „Zutaten" und „Zubereitung", falls es die Überschriften gibt.
  let start = alle.findIndex((z) => UEBERSCHRIFT_ZUTATEN.test(z));
  let bereich = start >= 0 ? alle.slice(start + 1) : alle;
  const ende = bereich.findIndex((z) => UEBERSCHRIFT_ENDE.test(z));
  if (ende >= 0) bereich = bereich.slice(0, ende);

  // Titel: die erste Zeile vor den Zutaten, die nicht nach Menge aussieht.
  const kopf = start > 0 ? alle.slice(0, start) : alle.slice(0, 1);
  const titel =
    kopf.find(
      (z) => z.length <= 80 && !/^\d/.test(z) && !UEBERSCHRIFT_ZUTATEN.test(z) && !/portion|person/i.test(z),
    ) ?? '';
  if (start < 0) start = 0;

  /*
   * Aus Tabellen kopiert stehen Menge und Zutat oft untereinander:
   * „200 g" / „Mehl". Eine Zeile, die nur aus Menge (und Einheit) besteht,
   * wird mit der nächsten zusammengelegt.
   */
  const zusammen: string[] = [];
  for (let i = 0; i < bereich.length; i += 1) {
    const z = bereich[i];
    const nurMenge = new RegExp(`^${MENGE}\\s*([A-Za-zÄÖÜäöüß]+\\.?)?$`).exec(z);
    if (nurMenge && (!nurMenge[3] || EINHEITEN[falte(nurMenge[3])]) && i + 1 < bereich.length) {
      zusammen.push(`${z} ${bereich[i + 1]}`);
      i += 1;
    } else zusammen.push(z);
  }

  const mitUeberschrift = alle.some((z) => UEBERSCHRIFT_ZUTATEN.test(z));
  const zutaten = zusammen
    .filter((z) => z !== titel)
    // Ohne Überschrift nur Zeilen, die mit einer Menge beginnen – sonst
    // würde aus jedem Satz der Zubereitung eine Zutat.
    .filter((z) => mitUeberschrift || new RegExp(`^(?:[-*•·]\\s*)?${MENGE}`).test(z))
    .filter((z) => !/portion|person/i.test(z) || /^\d+\s*(?:g|ml)\b/i.test(z))
    .map(zutatAusZeile)
    .filter((z): z is ImportZutat => z !== null);

  return { titel, portionen, zutaten };
}
