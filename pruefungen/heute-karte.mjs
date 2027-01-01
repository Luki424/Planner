/*
 * Die Heute-Karte am kleinen Handy: frei von Überdeckung, oben nicht
 * abgeschnitten – und ein Tipp trifft den Hinweis, nicht „Gelesen".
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
 * lag absolut über der Karte, und die Kopfzeile mit ihrem reservierten Rand ist
 * im LukAI-Look weg – bei langem Text liefen die Hinweise unter ihm hindurch.
 *
 * Der erste Fix machte den Knopf zu einem statischen Flex-Element. Dadurch
 * verlor das `::after` des Knopfs (die am Handy gestreckte Trefferfläche,
 * 10-handy.css) seinen Bezug und lag über der ganzen Karte: Ein Tipp auf
 * „Als Nächstes" löste „Gelesen" aus. Deshalb prüft diese Prüfung auch die
 * Trefferfläche (elementFromPoint) und einen echten Tipp auf den Link – nicht
 * nur Rechtecke.
 *
 * Warum es so spät auffiel: Der Rundgang sieht die Überdeckung nur, wenn der
 * nächste Termin einen langen Titel hat – morgens steht dort „Oberderdingen
 * Christoph Wacker". Darum nimmt diese Prüfung alle Termine von heute mit
 * Uhrzeit weg und legt selbst einen langen nächsten an; die Uhr steht dabei.
 *
 * Gegen den alten Stand (#84) fallen Überdeckung und abgeschnittener Anfang,
 * gegen den ersten Fix (57638c9) die Trefferfläche.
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
// Ein Hinweis ohne Link mit einem langen, untrennbaren Wort: „Firmengründungsjubiläum“
// lief unter „Gelesen“, ohne dass sich die Zeilenkästen überlappten.
daten.anniversaries = [
  ...daten.anniversaries,
  {
    id: 'j3',
    title: 'Firmengründungsjubiläum',
    kind: 'jahrestag',
    month: Number(heute.slice(5, 7)),
    day: Number(heute.slice(8, 10)),
    sinceYear: 2020,
    leadDays: 14,
    notes: '',
    memberIds: [],
    createdAt: jetzt.toISOString(),
  },
];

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
// Die Uhr steht: Zwischen Datenerstellung und Seitenstart darf kein Datumswechsel
// liegen. setFixedTime friert nur das Datum ein – die Timer der App laufen weiter.
await page.clock.setFixedTime(jetzt);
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
  const beschreibe = (el) => {
    if (!el) return 'nichts';
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const text = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${text ? ` „${text}"` : ''}`;
  };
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
  const mitte = (r) => ({ x: (r.links + r.rechts) / 2, y: (r.oben + r.unten) / 2 });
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
  // Auch der Text selbst muss vor dem Knopf enden – ein langes Wort kann aus
  // seinem Zeilenkasten herausragen, ohne dass die Kästen sich überlappen.
  const ueberdeckterText = [];
  for (const el of knoepfe) {
    const lauf = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let knoten;
    while ((knoten = lauf.nextNode())) {
      if (!knoten.textContent.trim()) continue;
      const bereich = document.createRange();
      bereich.selectNodeContents(knoten);
      for (const q of bereich.getClientRects()) {
        const u = ueberlappung(
          {
            links: Math.max(q.left, kb.left),
            oben: Math.max(q.top, kb.top),
            rechts: Math.min(q.right, kb.right),
            unten: Math.min(q.bottom, kb.bottom),
          },
          wegR,
        );
        if (u) {
          ueberdeckterText.push(`${knoten.textContent.trim().slice(0, 30)} (${u})`);
          break;
        }
      }
    }
  }

  const ersteOben = runde(knoepfe[0].getBoundingClientRect().top);
  const zeilenOben = runde(zeilen.getBoundingClientRect().top);
  const scrollStart = karte.scrollTop;
  const scrollMax = Math.round(karte.scrollHeight - karte.clientHeight);

  // Ist der „Gelesen"-Knopf überhaupt zu sehen?
  const wegStil = getComputedStyle(weg);
  let deckkraft = 1;
  for (let p = weg; p && p !== document.documentElement; p = p.parentElement) {
    deckkraft = Math.min(deckkraft, Number(getComputedStyle(p).opacity));
  }
  const wegBox = weg.getBoundingClientRect();
  const knopfSichtbar =
    wegStil.display !== 'none' &&
    wegStil.visibility !== 'hidden' &&
    deckkraft !== 0 &&
    wegBox.width > 0 &&
    wegBox.height > 0;

  // Was bekommt ein Finger an dieser Stelle? (Das ::after des Knopfs fängt Tipps.)
  const linkSicht = sicht(link);
  const linkMitte = mitte(linkSicht);
  const amLink = document.elementFromPoint(linkMitte.x, linkMitte.y);
  const wegMitte = mitte(wegR);
  const amKnopf = document.elementFromPoint(wegMitte.x, wegMitte.y);

  return {
    titel: link.innerText.replace(/\s+/g, ' ').trim(),
    hinweise: knoepfe.length,
    ueberdeckt,
    ueberdeckterText,
    ersteOben,
    zeilenOben,
    innenOben: runde(innen.oben),
    innenUnten: runde(innen.unten),
    scrollStart,
    scrollMax,
    knopfSichtbar,
    amKnopf: { imKnopf: amKnopf === weg || weg.contains(amKnopf), element: beschreibe(amKnopf) },
    amLink: {
      imLink: amLink === link || link.contains(amLink),
      element: beschreibe(amLink),
    },
    linkMitte: { x: Math.round(linkMitte.x), y: Math.round(linkMitte.y) },
    kartenMitte: { x: Math.round(kb.left + kb.width / 2), y: Math.round(kb.top + kb.height / 2) },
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
  'Auch Text ohne Link läuft nicht unter „Gelesen"',
  m.ueberdeckterText.length === 0,
  m.ueberdeckterText.length ? m.ueberdeckterText.join(' | ') : 'frei',
);
pruefe(
  'Die Karte beginnt oben – nichts abgeschnitten',
  m.scrollStart === 0 && m.ersteOben >= m.innenOben - 1 && m.zeilenOben >= m.innenOben - 1,
  `erster Hinweis bei ${m.ersteOben} px, Karte innen ab ${m.innenOben} px, scrollTop ${m.scrollStart}`,
);
pruefe(
  '„Gelesen" ist sichtbar und zu treffen',
  m.knopfSichtbar && m.amKnopf.imKnopf,
  `an der Stelle des Knopfs: ${m.amKnopf.element}`,
);
pruefe(
  'Ein Tipp auf „Als Nächstes" trifft den Link, nicht „Gelesen"',
  m.amLink.imLink,
  `an (${m.linkMitte.x}, ${m.linkMitte.y}) liegt: ${m.amLink.element}`,
);

// Das Rad scrollt die Karte wirklich – ein gesetztes scrollTop allein sagt das nicht.
await page.mouse.move(m.kartenMitte.x, m.kartenMitte.y);
await page.mouse.wheel(0, 800);
await page.waitForTimeout(300);
const nachRad = await page.evaluate(() => {
  const karte = document.querySelector('.heute-karte');
  const kb = karte.getBoundingClientRect();
  const unten = kb.bottom - parseFloat(getComputedStyle(karte).paddingBottom);
  const letzte = [...document.querySelectorAll('.heute-zeilen li')].at(-1);
  return {
    scrollTop: Math.round(karte.scrollTop),
    letzterUnten: Math.round(letzte.getBoundingClientRect().bottom * 10) / 10,
    innenUnten: Math.round(unten * 10) / 10,
  };
});
pruefe(
  'Das Rad scrollt die Karte bis zum letzten Hinweis',
  m.scrollMax > 0 && nachRad.scrollTop > 0 && nachRad.letzterUnten <= nachRad.innenUnten + 1,
  `scrollTop ${nachRad.scrollTop} von ${m.scrollMax} px, letzter Hinweis endet bei ${nachRad.letzterUnten} px (Karte innen bis ${nachRad.innenUnten} px)`,
);

// Zurück nach oben und wirklich tippen: Der Link öffnet den Tag (und „Gelesen" ist weg).
await page.evaluate(() => {
  document.querySelector('.heute-karte').scrollTop = 0;
});
await page.waitForTimeout(200);
await page.touchscreen.tap(m.linkMitte.x, m.linkMitte.y);
await page.waitForTimeout(400);
const nachTipp = await page.evaluate(() => ({
  aktiv: (document.querySelector('.tabbar button.on')?.innerText || '').replace(/\s+/g, ' ').trim(),
  karteDa: !!document.querySelector('.heute-karte'),
}));
pruefe(
  'Ein Tipp auf „Als Nächstes" öffnet den Tag',
  /Tag/.test(nachTipp.aktiv) && !nachTipp.karteDa,
  `danach aktiv: „${nachTipp.aktiv || '—'}"${nachTipp.karteDa ? ', Karte noch da' : ''}`,
);

await browser.close();
console.log(fehler ? `\n${fehler} Befund(e).` : '\nAlles grün');
process.exit(fehler ? 1 : 0);
