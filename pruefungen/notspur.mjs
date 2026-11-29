/*
 * Die Notspur beim Schließen – mit einem Haushalt, der Belege hat.
 *
 * Beim Ausblenden schreibt die App einen synchronen Spiegel nach
 * localStorage, weil der asynchrone Weg über IndexedDB beim Abbau der Seite
 * zu spät kommt. Dieser Spiegel war der ganze Stand samt Belegbildern. Mit
 * ein paar Belegen passte er nicht mehr hinein, das Schreiben scheiterte
 * stumm, und die Notspur tat nichts.
 *
 * Nachgestellt wird genau der Fall, für den es sie gibt:
 *
 *  1. In IndexedDB liegen 20 Belege à ½ MB – mehr, als localStorage fasst.
 *  2. Eine Aufgabe wird angelegt, und IndexedDB kommt nicht mehr dazu, sie zu
 *     schreiben (der Tab wird weggewischt).
 *  3. Beim nächsten Öffnen ist die Aufgabe da – und alle Belegbilder auch.
 *
 * Gegen den alten Stand fallen die ersten drei Zusicherungen: Der Spiegel
 * fehlt, und die Aufgabe ist weg.
 *
 * Aufruf (Entwicklungsserver auf 5178):
 *   node pruefungen/notspur.mjs
 */
import { BROWSER, ZIEL, ladePlaywright, zustand } from './testdaten.mjs';

const { chromium, devices } = await ladePlaywright();
const browser = await chromium.launch({ executablePath: BROWSER });

let fehler = 0;
const pruefe = (titel, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${titel}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fehler += 1;
};

const ANZAHL = 20;
const TITEL = 'Prüfung Notspur';

const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'de-DE' });
/*
 * 1. Belege unmittelbar in die reguläre Ablage legen – von einer Seite
 * desselben Ursprungs aus, auf der der Planer *nicht* läuft. Liefe er, legte
 * er beim Verlassen seinen eigenen Stand darüber.
 */
const page = await context.newPage();
await page.goto(new URL('manifest.webmanifest', ZIEL).href);
await page.evaluate(
  async ({ stand, anzahl }) => {
    const bild = `data:image/jpeg;base64,${'A'.repeat(500_000)}`;
    stand.receipts = Array.from({ length: anzahl }, (_, i) => ({
      id: `pruef-r${i}`,
      expenseId: `pruef-e${i}`,
      image: bild,
      addedBy: null,
      createdAt: new Date().toISOString(),
    }));
    const db = await new Promise((ok, nein) => {
      const r = indexedDB.open('planner', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('state');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => nein(r.error);
    });
    await new Promise((ok, nein) => {
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(stand, 'app');
      tx.oncomplete = ok;
      tx.onerror = () => nein(tx.error);
    });
    db.close();
  },
  { stand: zustand(), anzahl: ANZAHL },
);
await page.goto(ZIEL);
await page.waitForSelector('.topbar');
await page.waitForTimeout(1500);

// 2. Ab jetzt kommt IndexedDB nicht mehr zum Zug – wie beim Wegwischen.
await page.evaluate(() => {
  IDBObjectStore.prototype.put = function () {
    throw new DOMException('Tab wird geschlossen', 'AbortError');
  };
});
await page.locator('button', { hasText: 'Pool (' }).first().click();
await page.waitForSelector('.quick-add input');
await page.locator('.quick-add input').first().fill(TITEL);
await page.locator('.quick-add button[type="submit"]').click();
await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));

const spiegel = await page.evaluate(() => localStorage.getItem('planner:mirror'));
pruefe('beim Ausblenden liegt ein Spiegel in localStorage', spiegel !== null);
pruefe(
  'der Spiegel enthält die neue Aufgabe',
  spiegel?.includes(TITEL) ?? false,
);
pruefe(
  'der Spiegel ist schlank – ohne Bilder',
  spiegel !== null && !spiegel.includes('data:image') && spiegel.length < 500_000,
  spiegel ? `${Math.round(spiegel.length / 1000)} kB` : 'kein Spiegel',
);

// 3. Neu öffnen – IndexedDB funktioniert wieder.
await page.reload();
await page.waitForSelector('.topbar');
await page.waitForTimeout(2000);

const nachher = await page.evaluate(async () => {
  const db = await new Promise((ok) => {
    const r = indexedDB.open('planner');
    r.onsuccess = () => ok(r.result);
  });
  const stand = await new Promise((ok) => {
    const r = db.transaction('state').objectStore('state').get('app');
    r.onsuccess = () => ok(r.result);
  });
  db.close();
  return {
    aufgabe: stand.tasks.some((t) => t.title === 'Prüfung Notspur'),
    belege: stand.receipts.length,
    mitBild: stand.receipts.filter((r) => r.image.startsWith('data:image/jpeg;base64,')).length,
    spiegel: localStorage.getItem('planner:mirror') !== null,
  };
});
pruefe('nach dem Öffnen ist die Aufgabe da', nachher.aufgabe);
pruefe(
  'alle Belege sind noch da, mit Bild',
  nachher.belege === ANZAHL && nachher.mitBild === ANZAHL,
  `${nachher.mitBild} von ${nachher.belege} mit Bild, erwartet ${ANZAHL}`,
);
pruefe('der Spiegel ist danach aufgeräumt', !nachher.spiegel);

await context.close();
await browser.close();
console.log(fehler === 0 ? '\nAlles grün' : `\n${fehler} fehlgeschlagen`);
process.exit(fehler === 0 ? 0 : 1);
