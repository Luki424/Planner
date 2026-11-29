/*
 * Doppelt eingelesene Kalendertermine aufräumen.
 *
 * Nachgestellt, wie es am 29.11. war: Ein Gerät hatte eingelesen, bevor der
 * Haushalt seinen Stand geliefert hatte, und dieselben Termine standen danach
 * zweimal im Plan – mit eigener Block-Kennung, aber derselben
 * Termin-Kennung. Dazu ein Doppel, das unter einer anderen Termin-Kennung
 * hereinkam, und zwei Einträge, die keine Doppel sind: ganztägig und mit
 * Uhrzeit am selben Tag, und zwei eigene Termine ohne Kennung.
 *
 * Danach: Ein erneutes Einlesen derselben Termine legt nichts mehr an.
 *
 * Aufruf (Entwicklungsserver auf 5178): node pruefungen/doppelte.mjs
 */
import { BROWSER, ZIEL, ladePlaywright, mitDaten, oeffneAbschnitt } from './testdaten.mjs';

const { chromium, devices } = await ladePlaywright();

let fehler = 0;
const pruefe = (titel, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${titel}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fehler += 1;
};

const Q = '@beispiel.kal';
const block = (id, uid, date, start, title, extra = {}) => ({
  id,
  date,
  startMin: start,
  durationMin: 60,
  taskId: null,
  title,
  notes: '',
  contextId: 'c1',
  memberIds: [],
  ...(uid ? { icsUid: uid } : {}),
  ...extra,
});

const ZUSTAND = {
  version: 1,
  contexts: [{ id: 'c1', name: 'Beruflich', color: '#3b82f6' }],
  blocks: [
    block('a1', `jour-fixe-20261130t1100${Q}`, '2026-11-30', 660, 'Jour fixe'),
    block('a2', `jour-fixe-20261130t1100${Q}`, '2026-11-30', 660, 'Jour fixe'),
    block('b1', `werksbesuch-20261202t0900${Q}`, '2026-12-02', 540, 'Werksbesuch'),
    block('b2', `werksbesuch-20261202t0900${Q}`, '2026-12-02', 540, 'Werksbesuch'),
    block('b3', `werksbesuch-20261202t0900${Q}`, '2026-12-02', 540, 'Werksbesuch'),
    block('c1', `alte-kennung${Q}`, '2026-12-03', 600, 'Inventur '),
    block('c2', `inventur-20261203t1000${Q}`, '2026-12-03', 600, 'Inventur'),
    block('d1', `inventur-20261203${Q}`, '2026-12-03', 0, 'Inventur', {
      allDay: true,
      durationMin: 0,
    }),
    block('e1', null, '2026-12-01', 480, 'Zahnarzt'),
    block('e2', null, '2026-12-01', 480, 'Zahnarzt'),
  ],
};

const ereignis = (uid, tag, von, bis, titel) =>
  [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${tag}T${von}00`,
    `DTEND:${tag}T${bis}00`,
    `SUMMARY:${titel}`,
    'END:VEVENT',
  ].join('\n');

/* Dieselben Termine noch einmal – eine Kennung davon gibt es im Plan gar nicht. */
const NOCHMAL = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  ereignis(`jour-fixe-20261130t1100${Q}`, '20261130', '1100', '1200', 'Jour fixe'),
  ereignis(`ganz-neue-kennung${Q}`, '20261202', '0900', '1000', 'Werksbesuch'),
  'END:VCALENDAR',
  '',
].join('\n');

const browser = await chromium.launch({ executablePath: BROWSER });
const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'de-DE' });
await context.addInitScript(() => {
  const fest = new Date('2026-11-29T10:00:00');
  const Echt = Date;
  class Fix extends Echt {
    constructor(...a) {
      super(...(a.length ? a : [fest]));
    }
    static now() {
      return fest.getTime();
    }
  }
  globalThis.Date = Fix;
});
await mitDaten(context, ZUSTAND);
const page = await context.newPage();
await page.goto(ZIEL);
await page.waitForSelector('.topbar');
await page.waitForTimeout(1000);
await page.click('.tabbar button:has-text("Mehr")');
await oeffneAbschnitt(page, 'kalender');
await page.waitForTimeout(300);

const gruppe = page.locator('.settings-group:has(h3:text-is("Kalender"))');
const text = async () => (await gruppe.innerText()).replace(/\s+/g, ' ');

const vorher = await text();
pruefe(
  'der Hinweis nennt vier Doppel',
  /4 eingelesene Termine stehen doppelt im Plan/.test(vorher),
  vorher.slice(0, 160),
);
if (process.env.BILD) await page.locator('.doppelte').screenshot({ path: process.env.BILD });

await gruppe.locator('button', { hasText: '4 Doppel entfernen' }).click();
await page.waitForTimeout(800);
const nachher = await text();
pruefe(
  'die Meldung bestätigt es',
  /4 doppelte Einträge entfernt \(im Papierkorb\)/.test(nachher),
  nachher.slice(0, 160),
);
pruefe('der Hinweis ist weg', !nachher.includes('doppelt im Plan'));
pruefe(
  'stattdessen steht da, dass keine mehr da sind',
  nachher.includes('Doppelte Termine: keine gefunden'),
);
const version = await page
  .locator('text=/Version vom \\d/')
  .innerText()
  .catch(() => '');
pruefe(
  'unter Mehr steht, welche Version läuft',
  /Version vom \d+\.\d+\.\d{4}/.test(version),
  version,
);

const stand = await page.evaluate(
  () =>
    new Promise((ok, nein) => {
      const r = indexedDB.open('planner');
      r.onerror = () => nein(r.error);
      r.onsuccess = () => {
        const g = r.result.transaction('state').objectStore('state').get('app');
        g.onsuccess = () => ok(g.result);
        g.onerror = () => nein(g.error);
      };
    }),
);
const ids = stand.blocks.map((b) => b.id).sort();
pruefe(
  'je einer bleibt, die kleinste Kennung; Ganztägiges und Eigenes unberührt',
  JSON.stringify(ids) === JSON.stringify(['a1', 'b1', 'c1', 'd1', 'e1', 'e2']),
  ids.join(', '),
);
pruefe(
  'die Entfernten liegen im Papierkorb',
  stand.trash?.some((t) => t.label === 'Doppelte Kalendereinträge'),
);

/* Noch einmal einlesen: nichts Neues, auch nicht über die fremde Kennung. */
await page.locator('button', { hasText: 'Text einfügen' }).click();
await page.fill('.ics-einfuegen textarea', NOCHMAL);
await page.click('.ics-einfuegen button:has-text("Lesen")');
await page.waitForSelector('.ics-preview');
await page.click('.ics-preview button:has-text("Übernehmen")');
await page.waitForTimeout(800);
const meldung = await text();
pruefe(
  'erneutes Einlesen: beide waren schon da',
  /0 übernommen, 2 waren schon da/.test(meldung),
  meldung.match(/\d+ übernommen[^.]*\./)?.[0] ?? '',
);

await browser.close();
console.log(fehler ? `\n${fehler} Fehler` : '\nalles in Ordnung');
process.exit(fehler ? 1 : 0);
