/*
 * Die Heute-Karte am kleinen Handy: frei von Überdeckung, oben nicht abgeschnitten.
 *
 * Auslöser: Der Lauf zur Veröffentlichung am 1.1.2027 wurde rot. Der Rundgang
 * meldete auf kleinem Android (360 px, dunkel) in der Heute-Karte:
 *
 *   überdecken sich: button.link „Als Nächstes 14:00: CHARGE | RSM2 Worksh" ↔ button.btn „Gelesen"
 *
 * Auf dem Bildschirmfoto fehlte außerdem der Anfang der Karte („… in 12 Tagen)"):
 * Am Handy ist die Karte auf 28 vh begrenzt und scrollbar. Ihr Inhalt stand
 * mittig (`align-items: center`) und ragte oben und unten gleich weit heraus;
 * den oberen Teil kann man nicht scrollen, er ist verloren. Der „Gelesen"-Knopf
 * lag absolut über der Karte und die Kopfzeile mit ihrem reservierten Rand ist
 * im LukAI-Look weg – bei langem Text liefen die Hinweise unter ihm hindurch.
 *
 * Warum das so spät auffiel: Der Rundgang sieht es nur, wenn der nächste Termin
 * einen langen Titel hat – morgens steht dort „Oberderdingen Christoph Wacker".
 * Diese Prüfung nimmt alle Termine von heute mit Uhrzeit weg und legt selbst
 * einen langen nächsten an, der zu jeder Uhrzeit „Als Nächstes" ist.
 *
 * Gegen den alten Stand (#84) fallen die Zusicherungen zur Überdeckung und
 * zum abgeschnittenen Anfang.
 *
 * Aufruf (Entwicklungsserver auf 5178): node pruefungen/heute-karte.mjs
 */
import { BROWSER, ZIEL, ladePlaywright, mitDaten, zustand } from './testdaten.mjs';

const { chromium, devices } = await ladePlaywright();

let fehler = 0;
const pruefe = (titel, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${titel}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fehler += 1;
};

const jetzt = new Date();
const heute = `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, '0')}-${String(jetzt.getDate()).padStart(2, '0')}`;
const jetztMin = jetzt.getHours() * 60 + jetzt.getMinutes();

const daten = zustand();
daten.blocks = daten.blocks.filter((b) => !(b.date === heute && !b.allDay));
daten.blocks.push({
  id: 'b-heute',
  date: heute,
  startMin: jetztMin,
  durationMin: 24 * 60 - jetztMin,
  taskId: null,
  title: 'CHARGE | RSM2 Workshop "Batterierecycling: Sammelinfrastruktur, Logistik und Lagerung"',
  notes: '',
  contextId: 'ctx-beruf',
  memberIds: [],
});

const browser = await chromium.launch({ executablePath: BROWSER });
const context = await browser.newContext({
  ...devices['Pixel 7'],
  viewport: { width: 360, height: 740 },
  screen: { width: 360, height: 740 },
  locale: 'de-DE',
  colorScheme: 'dark',
});
await mitDaten(context, daten);
const page = await context.newPage();
await page.goto(ZIEL);
await page.waitForSelector('.tabbar');
await page.waitForTimeout(800);

// Im Reiter „Tag" steht der Termin schon darunter; die „Als Nächstes"-Zeile gibt es nur in den anderen.
await page.click('.tabbar button:has-text("Woche")');
await page.waitForTimeout(500);

const m = await page.evaluate(() => {
  const karte = document.querySelector('.heute-karte');
  const weg = document.querySelector('.heute-weg');
  const zeilen = document.querySelector('.heute-zeilen');
  const link = [...document.querySelectorAll('.heute-zeilen .link')].find((e) =>
    /Als Nächstes/.test(e.innerText),
  );
  if (!karte || !weg || !zeilen || !link) return null;

  const runde = (n) => Math.round(n * 10) / 10;
  const kb = karte.getBoundingClientRect();
  const st = getComputedStyle(karte);
  const innen = {
    links: kb.left,
    oben: kb.top + parseFloat(st.paddingTop),
    rechts: kb.right,
    unten: kb.bottom - parseFloat(st.paddingBottom),
  };
  // Was man von einem Element im Kartenkästchen wirklich sieht.
  const sicht = (el) => {
    const r = el.getBoundingClientRect();
    return {
      links: Math.max(r.left, kb.left),
      oben: Math.max(r.top, kb.top),
      rechts: Math.min(r.right, kb.right),
      unten: Math.min(r.bottom, kb.bottom),
    };
  };
  const ueberlappung = (a, b) => {
    const x = Math.min(a.rechts, b.rechts) - Math.max(a.links, b.links);
    const y = Math.min(a.unten, b.unten) - Math.max(a.oben, b.oben);
    return x > 2 && y > 2 ? `${Math.round(x)} × ${Math.round(y)} px` : '';
  };

  const knoepfe = [...document.querySelectorAll('.heute-zeilen li')];
  const wegR = sicht(weg);
  const ueberdeckt = [];
  for (const el of knoepfe) {
    const u = ueberlappung(sicht(el), wegR);
    if (u) ueberdeckt.push(`${el.innerText.replace(/\s+/g, ' ').slice(0, 40)} (${u})`);
  }

  const ersteOben = runde(knoepfe[0].getBoundingClientRect().top);
  const zeilenOben = runde(zeilen.getBoundingClientRect().top);
  const scrollStart = karte.scrollTop;
  const scrollMax = Math.round(karte.scrollHeight - karte.clientHeight);

  // Bis ans Ende scrollen: der letzte Hinweis muss dann ganz zu sehen sein.
  karte.scrollTop = karte.scrollHeight;
  const letzterUnten = runde(knoepfe[knoepfe.length - 1].getBoundingClientRect().bottom);

  return {
    titel: link.innerText.replace(/\s+/g, ' ').trim(),
    hinweise: knoepfe.length,
    ueberdeckt,
    ersteOben,
    zeilenOben,
    innenOben: runde(innen.oben),
    innenUnten: runde(innen.unten),
    scrollStart,
    scrollMax,
    nachScroll: karte.scrollTop,
    letzterUnten,
  };
});

if (!m) {
  console.log('FEHL Die Heute-Karte oder ihre Teile wurden nicht gefunden.');
  await browser.close();
  process.exit(1);
}

pruefe(
  '„Als Nächstes" zeigt den langen Titel',
  /CHARGE/.test(m.titel) && m.titel.length > 40,
  m.titel,
);
pruefe(
  '„Gelesen" überdeckt keinen Hinweis',
  m.ueberdeckt.length === 0,
  m.ueberdeckt.length ? m.ueberdeckt.join(' | ') : `${m.hinweise} Hinweise frei`,
);
pruefe(
  'Die Karte beginnt oben – nichts abgeschnitten',
  m.scrollStart === 0 && m.ersteOben >= m.innenOben - 1 && m.zeilenOben >= m.innenOben - 1,
  `erster Hinweis bei ${m.ersteOben} px, Karte innen ab ${m.innenOben} px, scrollTop ${m.scrollStart}`,
);
pruefe(
  'Bis zum letzten Hinweis scrollbar',
  m.scrollMax > 0 && m.nachScroll > 0 && m.letzterUnten <= m.innenUnten + 1,
  `scrollTop ${Math.round(m.nachScroll)} von ${m.scrollMax} px, letzter Hinweis endet bei ${m.letzterUnten} px (Karte innen bis ${m.innenUnten} px)`,
);

await browser.close();
console.log(fehler ? `\n${fehler} Befund(e).` : '\nAlles grün');
process.exit(fehler ? 1 : 0);
