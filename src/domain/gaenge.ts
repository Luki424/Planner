import { normalizeName } from './prices';
import type { ShoppingItem } from './types';

/**
 * Gänge im Laden – damit man einmal durchläuft statt hin und her.
 *
 * Die Reihenfolge folgt dem üblichen Weg durch einen deutschen Supermarkt:
 * vorne Obst und Gemüse, dann Brot, Kühlregal, Fleisch, Trockenes, Getränke,
 * hinten Drogerie und an der Kasse Tiefkühl, damit es nicht antaut. Das passt
 * nicht auf jeden Laden, aber auf die meisten besser als „in der Reihenfolge,
 * in der es eingetippt wurde".
 *
 * Erraten wird aus dem Namen, mit einer kurzen Stichwortliste. Was sie nicht
 * kennt oder falsch einordnet, korrigiert man einmal am Eintrag – das wird
 * je Artikel gemerkt wie der Preis und gilt dann für beide im Haushalt.
 */

export type GangId =
  | 'obst'
  | 'brot'
  | 'kuehl'
  | 'fleisch'
  | 'vorrat'
  | 'fruehstueck'
  | 'getraenke'
  | 'drogerie'
  | 'tiefkuehl'
  | 'sonstiges';

export const GAENGE: { id: GangId; name: string }[] = [
  { id: 'obst', name: 'Obst & Gemüse' },
  { id: 'brot', name: 'Brot & Backwaren' },
  { id: 'kuehl', name: 'Kühlregal' },
  { id: 'fleisch', name: 'Fleisch & Fisch' },
  { id: 'vorrat', name: 'Nudeln, Konserven & Backen' },
  { id: 'fruehstueck', name: 'Frühstück & Süßes' },
  { id: 'getraenke', name: 'Getränke' },
  { id: 'drogerie', name: 'Drogerie & Haushalt' },
  { id: 'tiefkuehl', name: 'Tiefkühl' },
  { id: 'sonstiges', name: 'Sonstiges' },
];

const GANG_IDS = new Set<string>(GAENGE.map((g) => g.id));

export function istGang(id: unknown): id is GangId {
  return typeof id === 'string' && GANG_IDS.has(id);
}

/*
 * Stichwörter, schon vereinheitlicht (klein, ä → ae …). Ein Treffer zählt,
 * wenn ein Wort des Namens damit endet oder beginnt: „Vollmilch" endet auf
 * „milch". „Tomatenmark" steht ausdrücklich bei den Konserven, damit es nicht
 * über „tomate" beim Gemüse landet.
 */
const STICHWORTE: Record<Exclude<GangId, 'sonstiges'>, string[]> = {
  obst: [
    'apfel', 'aepfel', 'banane', 'birne', 'orange', 'mandarine', 'zitrone', 'limette',
    'traube', 'erdbeer', 'himbeer', 'heidelbeer', 'blaubeer', 'beeren', 'kiwi', 'mango',
    'ananas', 'melone', 'pfirsich', 'nektarine', 'pflaume', 'kirsche', 'avocado',
    'tomate', 'gurke', 'paprika', 'zucchini', 'aubergine', 'karotte', 'moehre', 'kartoffel',
    'zwiebel', 'knoblauch', 'salat', 'rucola', 'spinat', 'brokkoli', 'blumenkohl', 'kohl',
    'lauch', 'porree', 'sellerie', 'pilz', 'champignon', 'ingwer', 'kraeuter', 'petersilie',
    'basilikum', 'schnittlauch', 'dill', 'koriander', 'radieschen', 'fenchel', 'kuerbis',
    'mais', 'spargel', 'obst', 'gemuese', 'rote bete', 'suesskartoffel',
  ],
  brot: [
    'brot', 'broetchen', 'semmel', 'toast', 'baguette', 'brezel', 'breze', 'croissant',
    'kuchen', 'laugen', 'ciabatta', 'wrap', 'tortilla',
  ],
  kuehl: [
    'milch', 'joghurt', 'jogurt', 'quark', 'sahne', 'butter', 'kaese', 'gouda', 'mozzarella',
    'feta', 'parmesan', 'frischkaese', 'skyr', 'schmand', 'creme fraiche', 'eier', 'ei',
    'margarine', 'pudding', 'kefir', 'buttermilch', 'tofu', 'hummus', 'aufschnitt',
    'salami', 'schinken', 'wurst', 'lyoner', 'teig',
  ],
  fleisch: [
    'fleisch', 'hack', 'hackfleisch', 'haehnchen', 'huhn', 'huehnchen', 'pute', 'rind',
    'schwein', 'schnitzel', 'steak', 'bratwurst', 'wuerstchen', 'speck', 'lachs', 'fisch',
    'thunfischsteak', 'garnele', 'shrimps', 'gulasch', 'filet', 'kotelett', 'braten',
  ],
  vorrat: [
    'nudeln', 'spaghetti', 'penne', 'fusilli', 'lasagne', 'reis', 'mehl', 'zucker',
    'salz', 'pfeffer', 'gewuerz', 'oel', 'olivenoel', 'essig', 'bruehe', 'linsen',
    'bohnen', 'kichererbsen', 'tomatenmark', 'passierte', 'dosentomaten', 'konserve',
    'dose', 'thunfisch', 'senf', 'ketchup', 'mayo', 'mayonnaise', 'sosse', 'sauce',
    'backpulver', 'hefe', 'vanillezucker', 'speisestaerke', 'couscous', 'bulgur',
    'quinoa', 'haferflocken', 'pesto', 'gnocchi', 'nuesse', 'mandeln',
  ],
  fruehstueck: [
    'muesli', 'cornflakes', 'marmelade', 'konfituere', 'honig', 'nutella', 'kaffee',
    'tee', 'kakao', 'schokolade', 'schoko', 'keks', 'kekse', 'chips', 'gummibaerchen',
    'suessigkeiten', 'riegel', 'cracker', 'salzstangen', 'popcorn', 'aufstrich',
  ],
  getraenke: [
    'wasser', 'sprudel', 'saft', 'schorle', 'cola', 'limo', 'limonade', 'bier', 'wein',
    'sekt', 'prosecco', 'radler', 'eistee', 'mineralwasser', 'smoothie', 'getraenk',
  ],
  drogerie: [
    'klopapier', 'toilettenpapier', 'kuechenrolle', 'kuechenpapier', 'taschentuecher',
    'spuelmittel', 'spuelmaschinentabs', 'tabs', 'waschmittel', 'weichspueler',
    'shampoo', 'duschgel', 'seife', 'zahnpasta', 'zahnbuerste', 'deo', 'creme',
    'muellbeutel', 'muelltueten', 'alufolie', 'frischhaltefolie', 'backpapier',
    'schwamm', 'putzmittel', 'reiniger', 'windeln', 'feuchttuecher', 'rasierer',
    'batterien', 'gluehbirne', 'servietten', 'kerzen', 'tampons', 'binden',
  ],
  tiefkuehl: [
    'tk', 'tiefkuehl', 'pizza', 'eis', 'eiswuerfel', 'pommes', 'fischstaebchen',
    'gefroren', 'rahmspinat',
  ],
};

/*
 * Nachschlagetabelle: Stichwort → Gang. Gleiche Stichwörter in zwei Gängen
 * gibt es nicht; wäre es doch so, gewönne der erste in GAENGE.
 */
const NACH_STICHWORT: [string, GangId][] = Object.entries(STICHWORTE)
  .flatMap(([gang, worte]) => worte.map((wort) => [wort, gang as GangId] as [string, GangId]))
  // Längere Stichwörter zuerst: „tomatenmark" vor „tomate", „eiswuerfel" vor „eis".
  .sort((a, b) => b[0].length - a[0].length);

/** Errät den Gang aus dem Namen; `sonstiges`, wenn nichts passt. */
export function ratGang(name: string): GangId {
  const norm = normalizeName(name);
  if (!norm) return 'sonstiges';
  const woerter = norm.split(/[\s,/()-]+/).filter(Boolean);

  // „TK-Spinat" ist Tiefkühl, auch wenn Spinat sonst beim Gemüse liegt.
  if (woerter.some((w) => w === 'tk' || w.startsWith('tiefkuehl'))) return 'tiefkuehl';

  for (const [wort, gang] of NACH_STICHWORT) {
    // Mehrwortige Stichwörter („rote bete") im ganzen Namen suchen.
    if (wort.includes(' ') && norm.includes(wort)) return gang;
  }

  /*
   * Zwei Durchgänge, weil im Deutschen das Ende eines Worts sagt, was es ist:
   * „Butterkeks" ist ein Keks, keine Butter. Erst zählt also, womit ein Wort
   * endet (oder ob es genau passt), und nur wenn nichts passt, womit es beginnt
   * („Hähnchenbrust").
   */
  for (const anfang of [false, true]) {
    for (const [wort, gang] of NACH_STICHWORT) {
      if (wort.includes(' ')) continue;
      for (const w of woerter) {
        // Kurze Stichwörter („ei", „eis") nur als ganzes Wort – sonst läge
        // „Reis" im Tiefkühl und „Brei" bei den Eiern.
        if (wort.length <= 3) {
          if (!anfang && w === wort) return gang;
        } else if (anfang ? w.startsWith(wort) : w === wort || w.endsWith(wort)) {
          return gang;
        }
      }
    }
  }
  return 'sonstiges';
}

/** Gemerkte Gänge; ein unbekannter Wert (etwa aus einer neueren Fassung) wird übergangen. */
export type GangGedaechtnis = Record<string, string>;

/** Gemerkter Gang vor geratenem: einmal korrigiert, gilt es für immer. */
export function gangFuer(name: string, gedaechtnis: GangGedaechtnis | undefined): GangId {
  const gemerkt = gedaechtnis?.[normalizeName(name)];
  return istGang(gemerkt) ? gemerkt : ratGang(name);
}

/**
 * Merkt sich einen Gang. Entspricht er dem, was ohnehin erraten würde, wird
 * nichts gespeichert (oder ein alter Eintrag entfernt) – das Gedächtnis
 * soll nur die Ausnahmen halten, nicht jeden Artikel zweimal.
 */
export function merkeGang(
  gedaechtnis: GangGedaechtnis,
  name: string,
  gang: GangId,
): GangGedaechtnis {
  const key = normalizeName(name);
  if (!key) return gedaechtnis;
  const geraten = ratGang(name);
  if (gang === geraten) {
    if (!(key in gedaechtnis)) return gedaechtnis;
    const { [key]: _weg, ...rest } = gedaechtnis;
    return rest;
  }
  if (gedaechtnis[key] === gang) return gedaechtnis;
  return { ...gedaechtnis, [key]: gang };
}

export type GangGruppe = { gang: (typeof GAENGE)[number]; items: ShoppingItem[] };

/**
 * Teilt die Liste in Gänge in Ladenreihenfolge. Leere Gänge fallen weg;
 * innerhalb eines Gangs bleibt die Reihenfolge, in der die Einträge kamen.
 */
export function nachGaengen(items: ShoppingItem[], gedaechtnis: GangGedaechtnis | undefined): GangGruppe[] {
  const je = new Map<GangId, ShoppingItem[]>();
  for (const item of items) {
    const gang = gangFuer(item.name, gedaechtnis);
    const liste = je.get(gang);
    if (liste) liste.push(item);
    else je.set(gang, [item]);
  }
  return GAENGE.filter((g) => je.has(g.id)).map((g) => ({ gang: g, items: je.get(g.id)! }));
}
