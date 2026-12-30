/*
 * Großansicht am Handy und die Gliederung unter „Mehr".
 *
 * Großansicht: Der Schalter neben dem Datum blendet Kopfzeile, Diktieren,
 * Filter und Assistent aus; die Zeitachse bekommt den Platz. Blättern,
 * „+ Termin" und die Umschaltung Woche/Monat bleiben. Ein aktiver Filter
 * ist in der Großansicht nicht zu sehen – deshalb die Marke „gefiltert".
 * Der Monat zeigt am Handy Titel, nicht nur Striche. Und die Wahl bleibt
 * nach dem Neuladen.
 *
 * Mehr: zugeklappt eine Zeile je Bereich, ein Tipp klappt auf, die Wahl
 * bleibt; „Alle aufklappen" öffnet alles.
 *
 * Aufruf (Entwicklungsserver auf 5178): node pruefungen/grossansicht.mjs
 */
import { BROWSER, ZIEL, ladePlaywright, mitDaten, zustand } from './testdaten.mjs';

const { chromium, devices } = await ladePlaywright();

let fehler = 0;
const pruefe = (titel, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${titel}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fehler += 1;
};

const browser = await chromium.launch({ executablePath: BROWSER });
const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'de-DE' });
await mitDaten(context, zustand());
const page = await context.newPage();
await page.goto(ZIEL);
await page.waitForSelector('.tabbar');
await page.waitForTimeout(800);

const sichtbar = (sel) =>
  page
    .locator(sel)
    .first()
    .isVisible()
    .catch(() => false);
const hoehe = (sel) =>
  page
    .locator(sel)
    .first()
    .evaluate((e) => e.getBoundingClientRect().height);
const bildhoehe = page.viewportSize().height;
const tab = async (t) => {
  await page.click(`.tabbar button:has-text("${t}")`);
  await page.waitForTimeout(400);
};

/* ---------- Tag ---------- */
await tab('Tag');
const vorher = await hoehe('.timeline');
pruefe('ohne Großansicht: Kopfzeile da', await sichtbar('.topbar'));
const knopf = await page.locator('.gross-schalter').evaluate((e) => {
  const st = getComputedStyle(e);
  const mic = document.querySelector('.mic')?.getBoundingClientRect();
  const b = e.getBoundingClientRect();
  return {
    text: e.innerText.replace(/\s+/g, ' ').trim(),
    gefuellt:
      st.backgroundColor === getComputedStyle(document.querySelector('.mic')).backgroundColor,
    nebenMikro: !!mic && Math.abs(mic.top - b.top) < 20,
  };
});
pruefe(
  'der Schalter ist hervorgehoben und beschriftet, neben „Diktieren"',
  knopf.text.includes('Großansicht') && knopf.gefuellt && knopf.nebenMikro,
  JSON.stringify(knopf),
);

await page.click('.gross-schalter');
await page.waitForTimeout(400);
const nachher = await hoehe('.timeline');
pruefe('Großansicht: Kopfzeile weg', !(await sichtbar('.topbar')));
pruefe(
  'Großansicht: Diktieren und Filter weg',
  !(await sichtbar('.mic')) && !(await sichtbar('.filter-strip')),
);
pruefe('Großansicht: Assistent-Blase weg', !(await sichtbar('.assistant-fab')));
pruefe(
  'Großansicht: Blättern und „+ Termin" bleiben',
  (await sichtbar('button[aria-label="Weiter"]')) &&
    (await sichtbar('.day-toolbar button:has-text("Termin")')),
);
pruefe(
  'die Zeitachse ist deutlich höher',
  // Die normale Ansicht ist selbst höher geworden, deshalb zählt der Gewinn in px.
  nachher >= vorher + 100 && nachher > bildhoehe * 0.65,
  `${Math.round(vorher)} → ${Math.round(nachher)} px von ${bildhoehe}`,
);
const rand = await page
  .locator('.gross-schalter')
  .evaluate((e) => e.getBoundingClientRect().right <= window.innerWidth);
pruefe('der Schalter liegt ganz im Bild', rand);

/* ---------- Monat ---------- */
await tab('Woche');
pruefe('Großansicht gilt auch in der Woche', !(await sichtbar('.topbar')));
await page.click('main .segmented button:has-text("Monat")');
await page.waitForTimeout(400);
const titel = await page.locator('.month-item-title').first();
const titelSichtbar = await titel.isVisible().catch(() => false);
pruefe(
  'Monat am Handy: Titel stehen in den Zellen',
  titelSichtbar && (await titel.innerText()).trim().length > 0,
);
const zeilen = await page
  .locator('.month-day')
  .first()
  .evaluate((e) => e.getBoundingClientRect().height);
pruefe('Monat: die Zeilen nutzen die Höhe', zeilen >= 84, `${Math.round(zeilen)} px`);

/* ---------- Filter, Bleiben, Verlassen ---------- */
await page.click('main .segmented button:has-text("Woche")');
await page.click('.gross-schalter');
await page.waitForTimeout(300);
await page.locator('.filter-strip .chip').first().click();
await page.click('.gross-schalter');
await page.waitForTimeout(300);
pruefe('mit Filter zeigt die Großansicht „gefiltert"', await sichtbar('.date-nav .badge.leise'));

await page.reload();
await page.waitForSelector('.tabbar');
await page.waitForTimeout(800);
await tab('Tag');
pruefe('die Wahl bleibt nach dem Neuladen', !(await sichtbar('.topbar')));
await page.click('.gross-schalter');
await page.waitForTimeout(300);
pruefe('verlassen: Kopfzeile wieder da', await sichtbar('.topbar'));

/* ---------- Mehr ---------- */
await tab('Mehr');
const offen = await page.locator('details.abschnitt[open]').count();
const alle = await page.locator('details.abschnitt').count();
pruefe('Mehr: zu Beginn alles zugeklappt', offen === 0 && alle >= 10, `${offen} von ${alle} offen`);
pruefe('Mehr: vier Gruppen', (await page.locator('.mehr-gruppe').allInnerTexts()).length === 4);
const kopf = page.locator('#mehr-personen summary');
pruefe('Mehr: die Zeile nennt die Personen', /Lukas/.test(await kopf.innerText()));
await kopf.click();
await page.waitForTimeout(200);
pruefe('Mehr: ein Tipp klappt auf', await page.locator('#mehr-personen').evaluate((d) => d.open));
await page.reload();
await page.waitForSelector('.tabbar');
await page.waitForTimeout(800);
await tab('Mehr');
pruefe('Mehr: offen bleibt offen', await page.locator('#mehr-personen').evaluate((d) => d.open));
await page.click('main button:has-text("Alle aufklappen")').catch(() => {});
await page.click('main button:has-text("Alle zuklappen")');
await page.click('main button:has-text("Alle aufklappen")');
await page.waitForTimeout(200);
const nun = await page.locator('details.abschnitt[open]').count();
pruefe('Mehr: „Alle aufklappen" öffnet alles', nun === alle, `${nun} von ${alle}`);

await browser.close();
console.log(fehler ? `\n${fehler} Fehler` : '\nalles in Ordnung');
process.exit(fehler ? 1 : 0);
