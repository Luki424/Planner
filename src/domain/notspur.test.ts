import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BILD_AUSGELASSEN, verschlanke, zusammenfuehren } from './notspur';
import type { AppState } from './types';

/*
 * Die Notspur war tot, weil sie den ganzen Stand samt Belegbildern nach
 * localStorage schreiben wollte. Die Zusicherungen hier: Sie ist klein, und
 * beim Laden kommt trotzdem alles zurück – die jüngeren Änderungen aus dem
 * Spiegel, die Bilder aus der regulären Ablage.
 */

function planer(patch: Partial<AppState> = {}): AppState {
  return {
    version: 1,
    contexts: [],
    taskLists: [],
    tasks: [],
    blocks: [],
    series: [],
    shopping: [],
    members: [],
    absences: [],
    leaveYears: [],
    anniversaries: [],
    trips: [],
    tripItems: [],
    recipes: [],
    recipeIngredients: [],
    meals: [],
    expenses: [],
    recurringExpenses: [],
    receipts: [],
    trash: [],
    places: [],
    bucket: [],
    settings: {
      dayStartMin: 360,
      dayEndMin: 1320,
      slotMin: 15,
      capacityMin: 480,
      priceMemory: {},
      gangMemory: {},
      personalPhoto: null,
      personalCaption: '',
      bundesland: 'BW',
    },
    ...patch,
  } as AppState;
}

const beleg = (id: string, bytes: number) =>
  ({
    id,
    expenseId: `e-${id}`,
    image: `data:image/jpeg;base64,${'A'.repeat(bytes)}`,
    addedBy: null,
    createdAt: '2026-10-17T08:00:00.000Z',
  }) as AppState['receipts'][number];

const tasks = (titel: string) => [{ id: 't1', title: titel }] as never as AppState['tasks'];

const halbesMegabyte = 500_000;

describe('Notspur beim Ausblenden', () => {
  it('lässt alle Bilder aus, auch im Papierkorb und das persönliche Bild', () => {
    const voll = planer({
      receipts: Array.from({ length: 30 }, (_, i) => beleg(`r${i}`, halbesMegabyte)),
      trash: [
        {
          id: 'x1',
          label: 'Ausgabe',
          items: [{ collection: 'receipts', entity: beleg('rt', halbesMegabyte) }],
          deletedOn: '2026-11-28',
          deletedAt: '',
          deletedBy: null,
        },
      ] as AppState['trash'],
    });
    voll.settings.personalPhoto = `data:image/jpeg;base64,${'B'.repeat(300_000)}`;

    const schlank = JSON.stringify(verschlanke(voll));
    // 30 Belege à ½ MB passen in kein localStorage; ohne Bilder bleibt Text.
    assert.ok(JSON.stringify(voll).length > 15_000_000);
    assert.ok(schlank.length < 20_000, `noch ${schlank.length} Zeichen`);
    assert.ok(!schlank.includes('data:image'));
  });

  it('verändert den laufenden Stand nicht', () => {
    const stand = planer({ receipts: [beleg('r1', 10)] });
    const vorher = stand.receipts[0].image;
    verschlanke(stand);
    assert.equal(stand.receipts[0].image, vorher);
  });

  it('nimmt beim Laden die jüngeren Änderungen und die alten Bilder', () => {
    const regulaer = planer({ tasks: tasks('alt'), receipts: [beleg('r1', 10)] });
    regulaer.settings.personalPhoto = 'data:image/jpeg;base64,FOTO';
    const juenger = planer({ tasks: tasks('neu'), receipts: [beleg('r1', 10)] });
    juenger.settings.personalPhoto = 'data:image/jpeg;base64,FOTO';

    const geladen = zusammenfuehren(verschlanke(juenger), regulaer);
    assert.equal(geladen.tasks[0].title, 'neu');
    assert.equal(geladen.receipts[0].image, regulaer.receipts[0].image);
    assert.equal(geladen.settings.personalPhoto, 'data:image/jpeg;base64,FOTO');
    assert.ok(!JSON.stringify(geladen).includes(BILD_AUSGELASSEN));
  });

  it('findet das Bild eines gerade gelöschten Belegs für den Papierkorb', () => {
    const r = beleg('r1', 10);
    const regulaer = planer({ receipts: [r] });
    const juenger = planer({
      receipts: [],
      trash: [
        {
          id: 'x1',
          label: 'Beleg',
          items: [{ collection: 'receipts', entity: r }],
          deletedOn: '2026-11-29',
          deletedAt: '',
          deletedBy: null,
        },
      ] as AppState['trash'],
    });

    const geladen = zusammenfuehren(verschlanke(juenger), regulaer);
    assert.equal(geladen.receipts.length, 0);
    assert.equal((geladen.trash[0].items[0].entity as typeof r).image, r.image);
  });

  it('lässt einen Beleg weg, dessen Bild nie abgelegt wurde – die Ausgabe bleibt', () => {
    const regulaer = planer();
    const juenger = planer({
      expenses: [{ id: 'e-r1' }] as never,
      receipts: [beleg('r1', 10)],
    });
    const geladen = zusammenfuehren(verschlanke(juenger), regulaer);
    assert.equal(geladen.receipts.length, 0);
    assert.equal(geladen.expenses.length, 1);
  });

  it('hält ein entferntes persönliches Bild entfernt', () => {
    const regulaer = planer();
    regulaer.settings.personalPhoto = 'data:image/jpeg;base64,ALT';
    const geladen = zusammenfuehren(verschlanke(planer()), regulaer);
    assert.equal(geladen.settings.personalPhoto, null);
  });
});
