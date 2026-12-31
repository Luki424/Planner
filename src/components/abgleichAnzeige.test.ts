import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SyncApi, SyncStatus } from '../sync/useSync';
import { SyncBar } from './SyncBar';
import { UpdateBanner } from './UpdateBanner';
import type { AppUpdate } from '../hooks/useAppUpdate';
import {
  syncAnzeige,
  ausgangBestaetigung,
  bestaetigungNach,
  beobachteNetz,
} from './abgleichAnzeige';
import { UPDATE_RUHE, beiNeuerFassung, beiOfflineBereit, spaeter } from '../hooks/appUpdateStand';

function sync(status: SyncStatus, ausstehend = false): SyncApi {
  return {
    status,
    ausstehend,
    message: status === 'error' ? 'Die Verbindung ist weg.' : null,
    busy: false,
    email: 'test@example.com',
    displayName: 'Test',
    householdId: status === 'unconfigured' || status === 'signed-out' ? null : 'HAUS1',
    members: 2,
    configured: status !== 'unconfigured',
    configLocked: false,
    signIn: async () => {},
    resetPassword: async () => {},
    signUp: async () => {},
    signOut: async () => {},
    createHousehold: async () => {},
    joinHousehold: async () => {},
    applyConfig: () => {},
    removeConfig: () => {},
  };
}

function pill(status: SyncStatus, ausstehend = false, compact = true): string {
  return renderToStaticMarkup(
    createElement(SyncBar, { sync: sync(status, ausstehend), compact }),
  );
}

function klasse(html: string): string {
  const fund = html.match(/class="([^"]*sync-pill[^"]*)"/);
  return fund?.[1] ?? '';
}

describe('Sync-Anzeige', () => {
  it('ist nur bei bestätigtem Live-Abgleich ohne offene Änderungen grün', () => {
    const anzeige = syncAnzeige({ status: 'live', ausstehend: false, message: null });
    assert.equal(anzeige.ton, 'ok');
    assert.equal(anzeige.text, 'Synchronisiert');

    for (const schmal of [true, false]) {
      const html = pill('live', false, schmal);
      assert.match(html, /Synchronisiert/);
      assert.match(klasse(html), /\bok\b/);
      assert.doesNotMatch(klasse(html), /\bwarn\b|\bbad\b|\bbusy\b/);
    }
  });

  it('zeigt Gelb und Klartext, solange der Abgleich nicht bestätigt ist', () => {
    const anzeige = syncAnzeige({ status: 'live', ausstehend: true, message: null });
    assert.equal(anzeige.ton, 'warn');
    assert.equal(anzeige.text, 'Abgleich ausstehend');
    assert.match(anzeige.erklaerung, /nicht alle Daten bestätigt|ausstehend/i);

    const html = pill('live', true, true);
    assert.match(html, /Abgleich ausstehend/);
    assert.match(klasse(html), /\bwarn\b/);
    assert.doesNotMatch(klasse(html), /\bok\b/);
    assert.doesNotMatch(html, /Synchronisiert/);
  });

  it('zeigt Rot mit Worten, wenn der Abgleich scheitert', () => {
    const html = pill('error', true, true);
    assert.match(html, /Abgleich fehlgeschlagen/);
    assert.match(klasse(html), /\bbad\b/);
    assert.doesNotMatch(klasse(html), /\bok\b/);
    assert.match(html, /Die Verbindung ist weg/);
    assert.doesNotMatch(html, /Synchronisiert/);
  });

  it('bleibt ohne Grün bei Offline-Ersatz, Cache, Abmeldung und fehlendem Haushalt', () => {
    const faelle: Array<[SyncStatus, boolean, RegExp]> = [
      ['connecting', true, /Verbinde/],
      ['signed-out', false, /Nicht angemeldet/],
      ['unconfigured', false, /Nur auf diesem Gerät/],
      ['no-household', false, /Kein Haushalt/],
    ];
    for (const [status, ausstehend, text] of faelle) {
      const html = pill(status, ausstehend, true);
      assert.match(html, text, status);
      assert.doesNotMatch(klasse(html), /\bok\b/, status);
      assert.doesNotMatch(html, /Synchronisiert/, status);
      assert.equal(syncAnzeige({ status, ausstehend, message: null }).ton === 'ok', false);
    }
  });

  it('nennt den Zustand im Element, nicht nur als Farbe oder title', () => {
    const html = pill('live', false, true);
    assert.match(html, /role="status"/);
    assert.match(html, /sync-text/);
    const vorgelesen = html.match(/aria-label="([^"]*)"/)?.[1] ?? '';
    assert.match(vorgelesen, /Synchronisiert/);
    assert.doesNotMatch(vorgelesen, /test@example\.com|HAUS1/);
  });
});

function update(teil: Partial<AppUpdate> & Pick<AppUpdate, 'available' | 'offen'>): AppUpdate {
  return {
    offlineReady: false,
    apply: () => {},
    dismiss: () => {},
    ...teil,
  };
}

function banner(teil: Partial<AppUpdate> & Pick<AppUpdate, 'available' | 'offen'>): string {
  return renderToStaticMarkup(createElement(UpdateBanner, { update: update(teil) }));
}

describe('Update-Hinweis', () => {
  it('zeigt Blau und die Worte Update verfügbar, bis jemand lädt', () => {
    const html = banner({ available: true, offen: true, offlineReady: false });
    assert.match(html, /Update verfügbar/);
    assert.match(html, /update-banner|update-hinweis/);
    assert.match(html, /Später/);
    assert.match(html, /Jetzt laden/);
    assert.doesNotMatch(html, /location\.reload|meta http-equiv/i);
  });

  it('lässt nach Später einen bedienbaren Ladehinweis stehen', () => {
    const stand = spaeter(beiNeuerFassung(UPDATE_RUHE));
    assert.equal(stand.available, true);
    assert.equal(stand.offen, false);

    let geladen = 0;
    const html = renderToStaticMarkup(
      createElement(UpdateBanner, {
        update: update({
          available: stand.available,
          offen: stand.offen,
          offlineReady: stand.offlineReady,
          apply: () => {
            geladen += 1;
          },
        }),
      }),
    );
    assert.equal(geladen, 0);
    assert.match(html, /Update verfügbar/);
    assert.match(html, /<button[^>]*>[\s\S]*Jetzt laden[\s\S]*<\/button>/);
    assert.doesNotMatch(html, /Später/);
  });

  it('vergisst ein Update nicht, wenn nur der Offline-Hinweis kommt', () => {
    const gemerkt = beiNeuerFassung(UPDATE_RUHE);
    assert.deepEqual(beiOfflineBereit(gemerkt), gemerkt);
    const nurOffline = beiOfflineBereit(UPDATE_RUHE);
    assert.equal(nurOffline.offlineReady, true);
    assert.equal(nurOffline.available, false);
    assert.equal(spaeter(nurOffline).available, false);
    assert.equal(spaeter(nurOffline).offlineReady, false);
  });

  it('zeigt Sync und Update gleichzeitig', () => {
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(SyncBar, { sync: sync('live', false), compact: true }) as ReactElement,
        createElement(UpdateBanner, {
          update: update({ available: true, offen: false }),
        }) as ReactElement,
      ),
    );
    assert.match(html, /Synchronisiert/);
    assert.match(html, /Update verfügbar/);
  });
});

/** Regelrümpfe, deren Selektor die Klasse nennt. Medienqueries zählen mit. */
function regelruempfe(css: string, klasse: string): string[] {
  const ruempfe: string[] = [];
  const muster = /([^{}]+)\{([^{}]*)\}/g;
  for (const treffer of css.matchAll(muster)) {
    if (treffer[1].includes(klasse)) ruempfe.push(treffer[2]);
  }
  return ruempfe;
}

describe('Regression: Update, Netz und Kontodaten', () => {
  it('legt den Update-Hinweis in den Fluss, nicht fixiert über Rückgängig', () => {
    /*
     * Ursache: .update-hinweis und .update-banner sind position:fixed mit
     * z-index 70, der Rückgängig-Streifen liegt auf 65 und die Kurzhilfe auf 60.
     * Nur die Ebene zu senken ließe den Hinweis weiter auf denselben Punkten liegen.
     */
    const dateien = ['../styles/05-einkauf-und-sprache.css', '../styles/10-handy.css'];
    for (const datei of dateien) {
      const css = readFileSync(new URL(datei, import.meta.url), 'utf8');
      for (const klasse of ['.update-hinweis', '.update-banner']) {
        for (const rumpf of regelruempfe(css, klasse)) {
          assert.doesNotMatch(rumpf, /position:\s*fixed/, `${datei} ${klasse}`);
          assert.doesNotMatch(rumpf, /z-index:\s*70/, `${datei} ${klasse}`);
        }
      }
    }
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    const banner = app.indexOf('<UpdateBanner');
    const haupt = app.indexOf('<main');
    assert.ok(banner >= 0 && haupt >= 0 && banner < haupt, 'Hinweis vor dem Inhalt, nicht darüber');
  });

  it('bricht „Synchronisiert“ am PC nicht mitten im Wort', () => {
    const css = readFileSync(new URL('../styles/05-einkauf-und-sprache.css', import.meta.url), 'utf8');
    const text = regelruempfe(css, '.sync-text').join('\n');
    assert.match(text, /white-space:\s*nowrap/);
    assert.doesNotMatch(text, /overflow-wrap:\s*anywhere/);
  });

  it('liest den Status in derselben Reihenfolge, in der er sichtbar am Ende steht', () => {
    /*
     * Am schmalen Bildschirm setzt order den Status sichtbar hinter Suche,
     * Erscheinungsbild und Hilfe. Die zugängliche Reihenfolge folgt dem DOM
     * und stand bisher direkt nach der Suche.
     */
    const quelle = readFileSync(new URL('../app/Kopfleiste.tsx', import.meta.url), 'utf8');
    const suche = quelle.indexOf('aria-label="Suchen"');
    const hilfe = quelle.indexOf('title="Kurzhilfe"');
    const status = quelle.indexOf('<SyncBar');
    assert.ok(suche >= 0 && hilfe >= 0 && status >= 0);
    assert.ok(suche < hilfe, 'Suche vor Hilfe');
    assert.ok(hilfe < status, 'Status nach der Hilfe, nicht zwischen Suche und Hilfe');
  });

  it('ist offline sofort nicht grün, auch ohne neue Momentaufnahme', () => {
    const anzeige = syncAnzeige({
      status: 'live',
      ausstehend: false,
      message: null,
      online: false,
    });
    assert.notEqual(anzeige.ton, 'ok');
    assert.notEqual(anzeige.text, 'Synchronisiert');

    const vorher = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: false },
      configurable: true,
    });
    try {
      const html = pill('live', false, true);
      assert.doesNotMatch(klasse(html), /\bok\b/);
      assert.doesNotMatch(html, /Synchronisiert/);
    } finally {
      if (vorher) Object.defineProperty(globalThis, 'navigator', vorher);
      else Reflect.deleteProperty(globalThis, 'navigator');
    }
  });

  it('nennt Konto und Haushaltscode nicht in Status, title oder Fehlertext', () => {
    const faelle = [
      pill('live', false, true),
      pill('live', false, false),
      pill('error', true, true),
      pill('live', true, false),
    ];
    for (const html of faelle) {
      assert.doesNotMatch(html, /test@example\.com/);
      assert.doesNotMatch(html, /HAUS1/);
      assert.doesNotMatch(html, /\stitle="/);
    }
  });

  it('priorisiert Fehler und verwechselt Anmeldung nicht mit dem Netz', () => {
    const fehler = syncAnzeige({
      status: 'error',
      ausstehend: true,
      message: 'weg test@example.com HAUS1',
      online: false,
      freigabe: false,
      privat: ['test@example.com', 'HAUS1'],
    });
    assert.equal(fehler.ton, 'bad');
    assert.match(fehler.erklaerung, /weg/);
    assert.doesNotMatch(`${fehler.text} ${fehler.erklaerung}`, /test@example\.com|HAUS1/);

    const abgemeldet = syncAnzeige({ status: 'signed-out', ausstehend: false, online: false });
    assert.equal(abgemeldet.text, 'Nicht angemeldet');
    assert.notEqual(abgemeldet.ton, 'ok');

    const lokal = syncAnzeige({ status: 'unconfigured', ausstehend: false, online: false });
    assert.equal(lokal.text, 'Nur auf diesem Gerät');
    assert.notEqual(lokal.ton, 'ok');

    const cache = syncAnzeige({ status: 'live', ausstehend: true, online: true, freigabe: true });
    assert.equal(cache.ton, 'warn');
    assert.notEqual(cache.text, 'Synchronisiert');
  });

  it('lässt Online allein nicht als neue Bestätigung gelten und kehrt danach zu Grün zurück', () => {
    let stand = bestaetigungNach(ausgangBestaetigung(true), {
      art: 'abgleich',
      status: 'live',
      ausstehend: false,
      online: true,
    });
    assert.equal(stand.gruenErlaubt, true);

    const ziele = new Map<string, Set<() => void>>();
    const fenster = {
      addEventListener(name: string, fn: () => void) {
        const satz = ziele.get(name) ?? new Set<() => void>();
        satz.add(fn);
        ziele.set(name, satz);
      },
      removeEventListener(name: string, fn: () => void) {
        ziele.get(name)?.delete(fn);
      },
    };
    const stop = beobachteNetz(fenster, (online) => {
      stand = bestaetigungNach(stand, { art: 'netz', online });
    });
    for (const fn of ziele.get('offline') ?? []) fn();
    assert.equal(stand.gruenErlaubt, false);
    stand = bestaetigungNach(stand, {
      art: 'abgleich',
      status: 'live',
      ausstehend: true,
      online: false,
    });
    for (const fn of ziele.get('online') ?? []) fn();
    assert.equal(stand.gruenErlaubt, false);
    const veraltet = syncAnzeige({
      status: 'live',
      ausstehend: false,
      online: true,
      freigabe: stand.gruenErlaubt,
    });
    assert.notEqual(veraltet.ton, 'ok');
    stand = bestaetigungNach(stand, {
      art: 'abgleich',
      status: 'live',
      ausstehend: true,
      online: true,
    });
    assert.equal(stand.gruenErlaubt, false);
    stand = bestaetigungNach(stand, {
      art: 'abgleich',
      status: 'live',
      ausstehend: false,
      online: true,
    });
    assert.equal(stand.gruenErlaubt, true);
    assert.equal(
      syncAnzeige({ status: 'live', ausstehend: false, online: true, freigabe: true }).ton,
      'ok',
    );
    stop();
    assert.equal(ziele.get('offline')?.size ?? 0, 0);
    assert.equal(ziele.get('online')?.size ?? 0, 0);
  });

  it('bleibt nach einem kurzen Funkloch ohne Rückmeldung neutral statt dauerhaft gelb oder fälschlich grün', () => {
    const live = { art: 'abgleich', status: 'live', ausstehend: false, online: true } as const;
    let stand = bestaetigungNach(ausgangBestaetigung(true), live);
    stand = bestaetigungNach(stand, { art: 'netz', online: false });
    stand = bestaetigungNach(stand, { art: 'netz', online: true });
    stand = bestaetigungNach(stand, live);
    assert.equal(stand.gruenErlaubt, false, 'die Rückkehr allein genügt nicht');
    const anzeige = syncAnzeige({ ...live, freigabe: stand.gruenErlaubt });
    assert.equal(anzeige.ton, 'ruhig');
    assert.equal(anzeige.text, 'Stand unbestätigt');
    assert.doesNotMatch(anzeige.erklaerung, /vom Server bestätigt|Synchronisiert/);
    assert.equal(syncAnzeige({ ...live, ausstehend: true, freigabe: false }).ton, 'warn');
  });

  it('wertet einen schon offline beendeten Zwischenstand bei Netzrückkehr nicht als neue Bestätigung', () => {
    const live = { art: 'abgleich', status: 'live', ausstehend: false, online: true } as const;
    let stand = bestaetigungNach(ausgangBestaetigung(true), live);
    stand = bestaetigungNach(stand, { art: 'netz', online: false });
    stand = bestaetigungNach(stand, { ...live, online: false, ausstehend: true });
    stand = bestaetigungNach(stand, { ...live, online: false });
    stand = bestaetigungNach(stand, { art: 'netz', online: true });
    stand = bestaetigungNach(stand, live);
    assert.equal(stand.gruenErlaubt, false);
    stand = bestaetigungNach(stand, { ...live, ausstehend: true });
    assert.equal(bestaetigungNach(stand, live).gruenErlaubt, true);
  });

  it('startet ohne Netz nicht grün', () => {
    let stand = ausgangBestaetigung(false);
    stand = bestaetigungNach(stand, {
      art: 'abgleich',
      status: 'connecting',
      ausstehend: true,
      online: false,
    });
    assert.equal(stand.gruenErlaubt, false);
    const anzeige = syncAnzeige({
      status: 'connecting',
      ausstehend: true,
      online: false,
      freigabe: stand.gruenErlaubt,
    });
    assert.equal(anzeige.text, 'Ohne Netz');
    assert.notEqual(anzeige.ton, 'ok');
  });
});
