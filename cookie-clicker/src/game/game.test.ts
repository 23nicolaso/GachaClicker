import { describe, expect, it } from 'vitest';
import { CARD_BY_ID, CARDS, MAX_INVENTORY, WINDOW } from './cards';
import { combine, computeDeck, formatNumber, instantiate, interactionOf, rollCard, touches } from './engine';
import { Game, freshState } from './store';
import type { CardInstance, Deck, GameState } from './types';

const card = (id: string, over: Partial<CardInstance> = {}): CardInstance => ({ ...instantiate(CARD_BY_ID[id]), ...over });
const deckOf = (...ids: (string | null)[]): Deck => Array.from({ length: 6 }, (_, i) => (ids[i] ? card(ids[i]!) : null));
const ctx = (over: Partial<GameState> = {}): GameState => ({ ...freshState(), activeSlots: 6, ...over });

function memory(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
/** A game with a given state and a fixed random number. */
function game(over: Partial<GameState>, random = 0.99) {
  const g = new Game(null, () => random);
  Object.assign(g.state, over);
  g.addCookies(0);
  return g;
}

describe('the Great Window', () => {
  it('has exactly one pane for every card', () => {
    expect([...WINDOW.flat()].sort()).toEqual(CARDS.map(c => c.id).sort());
  });
});

describe('bonds', () => {
  it('multiply both cards when window neighbours sit side by side', () => {
    const together = computeDeck(deckOf('vengeance', 'destruction'), ctx());
    expect(touches('vengeance', 'destruction')).toBe(true);
    expect(together.bonds[0].named?.name).toBe('No Survivors');
    // x1.5 each from the bond, x1.5 to everything from its name
    expect(together.cps).toBeCloseTo((5000 + 10000) * 1.5 * 1.5);
  });
  it('need the cards to be adjacent in the deck', () => {
    expect(computeDeck(deckOf('vengeance', null, 'destruction'), ctx()).bonds).toHaveLength(0);
  });
});

describe('card abilities', () => {
  it('Old God silences and quadruples the card on its right', () => {
    const s = computeDeck(deckOf('oldGod', 'cookiePortal'), ctx());
    expect(s.buffs.cps).toBe(1);
    expect(s.cards[1]!.cps).toBe(80000);
  });
  it('Mirror Lake repeats the buffs on its left only', () => {
    expect(computeDeck(deckOf('cookiePortal', 'mirrorLake'), ctx()).buffs.cps).toBeCloseTo(1.4 ** 2);
    expect(computeDeck(deckOf('mirrorLake', 'cookiePortal'), ctx()).buffs.cps).toBeCloseTo(1.4);
  });
  it('Demon Prince counts empty unlocked slots', () => {
    expect(computeDeck(deckOf('demonPrince'), ctx({ activeSlots: 3 })).buffs.onClick).toBeCloseTo(2.2);
  });
  it('Fortune Coin flips, and stops when removed', () => {
    const g = game({ deck: deckOf('fortuneCoin'), activeSlots: 6 }, 0.1);
    g.tick(0.1);
    expect(g.stats.buffs.cps).toBe(3);
    g.unequip(g.state.deck[0]!.instanceId);
    g.tick(0.1);
    expect(g.stats.buffs.cps).toBe(1);
  });
  it('Crystal Cave drops a crystal on the 10th click', () => {
    const g = game({ deck: deckOf('crystalCave') });
    for (let i = 0; i < 9; i++) g.click();
    expect(g.state.crystal).toBeNull();
    g.click();
    expect(g.state.crystal?.kind).toBe('amber');
  });
  it('Scholar breaks through in the deck', () => {
    const g = game({ deck: deckOf('scholar'), scholarTimer: 1 });
    g.tick(1.1);
    expect(g.state.deck[0]!.id).toBe('mythicalScholar');
    expect(g.state.deck[0]!.currentCps).toBe(10_000_000);
  });
});

describe('rolling', () => {
  it('never falls back to a common on a high roll, however lucky you are', () => {
    for (const luck of [0, 1, 10]) for (const r of [0, 0.5, 0.999999]) {
      expect(['rare', 'epic', 'legendary', 'mythical']).toContain(rollCard('high', luck, () => r).rarity);
    }
  });
  it('refuses to overfill the collection', () => {
    const g = game({ cookies: 1e9, inventory: Array.from({ length: MAX_INVENTORY - 7 }, () => card('grandma')) });
    expect(g.roll('low', 8)).toBeNull();
    expect(g.state.cookies).toBe(1e9);
  });
});

describe('combining cards', () => {
  it('keeps the best of both copies, whichever way round', () => {
    const a = card('queen', { foilType: 'phantom', level: 2, currentCps: 100 });
    const b = card('queen', { boosts: 3, currentCps: 50, resetProtected: true });
    for (const m of [combine(a, b, 1), combine(b, a, 1)]) {
      expect(m).toMatchObject({ foilType: 'phantom', level: 2, boosts: 3, currentCps: 105, resetProtected: true });
    }
  });
  it('levels up after five merges and doubles output', () => {
    const m = combine(card('mine'), card('mine', { enhancements: 4 }), 1);
    expect(m).toMatchObject({ level: 2, enhancements: 0 });
    expect(m.currentCps).toBeCloseTo(2.2 * 2);
  });
  it('protects locked cards from being spent', () => {
    expect(interactionOf(card('mine', { isLocked: true }), card('mine'))).toBeNull();
  });
  it('spends one use of a consumable, not the stack', () => {
    const booster = card('cardBooster', { uses: 3 });
    const target = card('mine');
    const g = game({ inventory: [booster, target] });
    expect(g.useOn(booster.instanceId, target.instanceId)).toBe(true);
    expect(g.find(booster.instanceId)!.uses).toBe(2);
    expect(g.find(target.instanceId)!.boosts).toBe(1);
  });
  it('fuses the two omni cards into a phantom goddess', () => {
    const [a, b] = [card('omniscience'), card('omnipotence')];
    const g = game({ inventory: [a, b] });
    g.useOn(a.instanceId, b.instanceId);
    expect(g.state.inventory).toHaveLength(1);
    expect(g.state.inventory[0]).toMatchObject({ id: 'cookieGoddess', foilType: 'phantom' });
  });
  it('merge all leaves the result in the deck', () => {
    const g = game({ deck: deckOf('mine'), inventory: [card('mine'), card('mine'), card('farm')] });
    expect(g.mergeAll()).toBe(2);
    expect(g.state.deck[0]!.enhancements).toBe(2);
    expect(g.state.inventory.map(c => c.id)).toEqual(['farm']);
  });
});

describe('saves', () => {
  it('loads a save written by the original game', () => {
    const old = { id: 'grandma', name: 'Grandma', rarity: 'common', cps: 2, weight: 80, isOneTimeUse: false, level: 3, description: 'x', onClick: 0.4,
      critRate: 0.05, critMultiplier: 5, set: 'B&W', instanceId: 'g1', enhancements: 2, currentCps: 9, isLocked: true, foilType: 'holo', uses: 1, boosts: 1, resetProtected: false };
    const g = new Game(memory({ cookies: '1234.5', mysticalCookies: '7', generators: JSON.stringify([old]), activeDeck: JSON.stringify([null, null, null, null, null]), activeSlots: '2', lowLevelRollCost: '9' }));
    expect(g.state).toMatchObject({ cookies: 1234.5, mystical: 7, activeSlots: 2, packCost: 9, discovered: ['grandma'] });
    expect(g.state.deck).toHaveLength(6);
    expect(g.state.inventory[0]).toMatchObject({ set: 'Homestead', level: 3, currentCps: 9, foilType: 'holo', isLocked: true });
  });
  it('round-trips, and prestige keeps protected cards and the Window', () => {
    const store = memory();
    const g = new Game(store);
    Object.assign(g.state, { cookies: 4e7, inventory: [card('queen', { resetProtected: true, level: 4 }), card('mine')], activeSlots: 3 });
    g.prestige();
    const again = new Game(store);
    expect(again.state).toMatchObject({ cookies: 0, mystical: 2, activeSlots: 1 });
    expect(again.state.inventory).toHaveLength(1);
    expect(again.state.inventory[0]).toMatchObject({ id: 'queen', level: 1 });
  });
});

it('formats numbers', () => {
  expect([0, 0.5, 12, 1234, 5e6, 2e21].map(formatNumber)).toEqual(['0', '0.50', '12', '1.23k', '5.00m', '2.00s']);
});
