import {
  BASE_PACK_COST, CARD_BY_ID, DECK_SIZE, HIGH_ROLL_COST, MAX_INVENTORY, PACK_SIZE, PRESTIGE_MIN, RECYCLE_REWARDS, WINDOW,
} from './cards';
import {
  combine, completedRealms, computeDeck, hasCard, instantiate, interactionOf, resolveClick, rollCard, rollCrystal,
  type DeckStats, type Rng,
} from './engine';
import type { Achievement, CardInstance, Deck, GameState } from './types';

const goal = (id: string, name: string, description: string, reward: number): Achievement =>
  ({ id, name, description, reward, achieved: false, redeemed: false });

const ACHIEVEMENTS: Achievement[] = [
  goal('cookies_100', 'Cookie Novice', 'Reach 100 cookies', 10),
  goal('cookies_100000', 'Cookie Apprentice', 'Reach 100,000 cookies', 50),
  goal('cookies_1000000', 'Cookie Expert', 'Reach 1 million cookies', 100),
  goal('cookies_1000000000', 'Cookie Master', 'Reach 1 billion cookies', 500),
  goal('cookies_1000000000000', 'Cookie Legend', 'Reach 1 trillion cookies', 1000),
  goal('first_roll', 'Rookie Roller', 'Open your first pack', 1),
  goal('first_uncommon', 'Uncommon Find', 'Own an uncommon card', 5),
  goal('first_rare', 'Rare Discovery', 'Own a rare card', 10),
  goal('first_epic', 'Epic Acquisition', 'Own an epic card', 50),
  goal('first_legendary', 'Legendary Feat', 'Own a legendary card', 100),
  goal('first_mythical', 'Mythical Marvel', 'Own a mythical card', 500),
  goal('bond_first', 'Side by Side', 'Bond two cards in your deck', 10),
  goal('bond_named', 'On a First-Name Basis', 'Make a bond that has a name', 25),
  goal('bond_chain', 'Unbroken Leading', 'Bond all six cards in your deck in one chain', 250),
  goal('window_realm', 'One Row Lit', 'Find every card in one realm of the Window', 200),
  goal('window_half', 'Half the Light', 'Find 33 cards of the Window', 100),
  goal('window_full', 'The Great Window', 'Find all 66 cards', 1000),
];
/** Window goals track discoveries, which are kept forever, so they pay out once. */
const isPermanent = (a: Achievement) => a.id.startsWith('window_');

export function freshState(): GameState {
  return {
    cookies: 0,
    mystical: 0,
    inventory: [],
    deck: Array(DECK_SIZE).fill(null),
    activeSlots: 1,
    packCost: BASE_PACK_COST,
    autoMerge: false,
    achievements: ACHIEVEMENTS.map(a => ({ ...a })),
    discovered: [],
    souls: 0,
    scholarTimer: null,
    celestialTimer: 0,
    rage: 0,
    gardenSeconds: 0,
    coin: { side: null, left: 0 },
    crystal: null,
    crystalClicks: 0,
  };
}

/** Bring a saved card up to date: text, set and rarity come from the current card list. */
function hydrate(saved: CardInstance): CardInstance {
  const card = CARD_BY_ID[saved.id];
  const filled: CardInstance = {
    ...saved,
    level: saved.level || 1,
    enhancements: saved.enhancements || 0,
    currentCps: saved.currentCps || saved.cps,
    boosts: saved.boosts || 0,
    uses: saved.uses || 1,
    foilType: saved.foilType || 'normal',
    isLocked: saved.isLocked || false,
    resetProtected: saved.resetProtected || false,
  };
  if (!card) return filled;
  const { name, rarity, description, ability, set } = card;
  // The Demon Lord's buff grows as he is fed, so his is kept as saved.
  return { ...filled, name, rarity, description, ability, set, buffs: saved.id === 'demonLord' ? saved.buffs : card.buffs };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'clear' | 'removeItem'>;

const KEYS = {
  cookies: 'cookies', mystical: 'mysticalCookies', inventory: 'generators', deck: 'activeDeck', activeSlots: 'activeSlots',
  packCost: 'lowLevelRollCost', autoMerge: 'autoEnhanceEnabled', achievements: 'achievements', discovered: 'discovered',
  souls: 'souls', scholarTimer: 'scholarBreakthrough',
} as const;

/** Reads the same localStorage keys the original game wrote, so old saves carry over. */
export function loadState(store: Store | null): GameState {
  const state = freshState();
  const read = <T>(key: string, fallback: T): T => {
    try {
      const raw = store?.getItem(key);
      return raw == null ? fallback : (JSON.parse(raw) as T) ?? fallback;
    } catch {
      return fallback;
    }
  };
  state.cookies = read(KEYS.cookies, 0);
  state.mystical = read(KEYS.mystical, 0);
  state.inventory = read<CardInstance[]>(KEYS.inventory, []).filter(Boolean).map(hydrate);
  const deck: Deck = read<Deck>(KEYS.deck, []).map(card => card && hydrate(card));
  state.deck = Array.from({ length: DECK_SIZE }, (_, i) => deck[i] ?? null);
  state.activeSlots = Math.min(DECK_SIZE, read(KEYS.activeSlots, 1));
  state.packCost = read(KEYS.packCost, BASE_PACK_COST);
  state.autoMerge = read(KEYS.autoMerge, false);
  state.souls = read(KEYS.souls, 0);
  state.scholarTimer = read<number | null>(KEYS.scholarTimer, null);
  const saved = read<Achievement[]>(KEYS.achievements, []);
  state.achievements = state.achievements.map(a => {
    const old = saved.find(s => s.id === a.id);
    return old ? { ...a, achieved: old.achieved, redeemed: old.redeemed } : a;
  });
  state.discovered = read<string[]>(KEYS.discovered, []);
  return withDiscoveries(state);
}

const owned = (s: GameState): CardInstance[] => [...s.inventory, ...s.deck.filter((c): c is CardInstance => c !== null)];

function withDiscoveries(state: GameState): GameState {
  const known = new Set(state.discovered);
  owned(state).forEach(card => CARD_BY_ID[card.id] && known.add(card.id));
  return known.size === state.discovered.length ? state : { ...state, discovered: [...known] };
}

export interface FloatEvent {
  value: number;
  crit: boolean;
  mystical?: boolean;
}
export type Notice = { text: string; cardId?: string };

export interface RollResult {
  tier: 'low' | 'high';
  cards: CardInstance[];
  fresh: Set<string>;
}

export const slotCost = (slotNumber: number) => 100 ** slotNumber;
export const recycleReward = (card: CardInstance) =>
  Math.round(RECYCLE_REWARDS[card.rarity] * (1 + card.enhancements));
export const prestigeReward = (cookies: number) =>
  cookies < PRESTIGE_MIN ? 0 : Math.floor(Math.sqrt(cookies / PRESTIGE_MIN));

export class Game {
  state: GameState;
  stats: DeckStats;
  private listeners = new Set<() => void>();
  private floats = new Set<(e: FloatEvent) => void>();
  private notices = new Set<(n: Notice) => void>();
  private sinceClick = 0;
  private second = 0;

  constructor(private store: Store | null, private rng: Rng = Math.random) {
    this.state = loadState(store);
    this.stats = computeDeck(this.state.deck, this.state);
  }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => void this.listeners.delete(fn); };
  getState = () => this.state;
  onFloat(fn: (e: FloatEvent) => void) { this.floats.add(fn); return () => void this.floats.delete(fn); }
  onNotice(fn: (n: Notice) => void) { this.notices.add(fn); return () => void this.notices.delete(fn); }

  private set(patch: Partial<GameState>) {
    this.state = checkAchievements(withDiscoveries({ ...this.state, ...patch }));
    this.stats = computeDeck(this.state.deck, this.state);
    this.listeners.forEach(fn => fn());
  }
  private notify(text: string, cardId?: string) { this.notices.forEach(fn => fn({ text, cardId })); }

  save() {
    if (!this.store) return;
    try {
      for (const [field, key] of Object.entries(KEYS) as [keyof typeof KEYS, string][]) {
        const value = this.state[field];
        if (value === null) this.store.removeItem(key);
        else this.store.setItem(key, JSON.stringify(value));
      }
    } catch { /* storage full or blocked: keep playing */ }
  }

  // ------------------------------------------------------------------- time

  tick(dt: number) {
    const s = this.state;
    const patch: Partial<GameState> = { cookies: s.cookies + this.stats.cps * dt };
    const speed = hasCard(s.deck, 'watchmaker') ? 2 : 1;
    const t = dt * speed;

    this.sinceClick += dt;
    if (s.rage > 0 && this.sinceClick > 2) patch.rage = Math.max(0, s.rage - 10 * dt);

    if (hasCard(s.deck, 'goldenGarden')) patch.gardenSeconds = Math.min(300, s.gardenSeconds + t);
    else if (s.gardenSeconds) patch.gardenSeconds = 0;

    if (hasCard(s.deck, 'fortuneCoin')) {
      const left = s.coin.left - t;
      patch.coin = left > 0 ? { ...s.coin, left } : { side: this.rng() < 0.5 ? 'heads' : 'tails', left: 10 };
    } else if (s.coin.side) patch.coin = { side: null, left: 0 };

    if (s.crystal) {
      const left = s.crystal.left - dt;
      patch.crystal = left > 0 ? { ...s.crystal, left } : null;
    }

    if (this.stats.sets.some(({ set, active }) => set.name === 'Celestial' && active)) {
      const elapsed = s.celestialTimer + t;
      patch.celestialTimer = elapsed % 10;
      if (elapsed >= 10) {
        patch.mystical = s.mystical + Math.floor(elapsed / 10);
        this.floats.forEach(fn => fn({ value: Math.floor(elapsed / 10), crit: false, mystical: true }));
      }
    } else if (s.celestialTimer) patch.celestialTimer = 0;

    if (hasCard(s.deck, 'scholar')) {
      const left = (s.scholarTimer ?? 90 + Math.floor(this.rng() * 360)) - t;
      patch.scholarTimer = left;
      if (left <= 0) {
        patch.scholarTimer = null;
        patch.deck = s.deck.map(card => (card?.id === 'scholar' ? breakthrough(card) : card));
        this.notify('Your Scholar broke through!', 'mythicalScholar');
      }
    } else if (s.scholarTimer !== null) patch.scholarTimer = null;

    this.set(patch);

    this.second += dt;
    if (this.second >= 1) {
      this.second %= 1;
      const golems = this.state.deck.filter(card => card?.id === 'harvestGolem').length;
      for (let i = 0; i < golems; i++) this.earnClick();
      this.save();
    }
  }

  // --------------------------------------------------------------- clicking

  click() {
    this.sinceClick = 0;
    if (hasCard(this.state.deck, 'berserker')) this.set({ rage: Math.min(50, this.state.rage + 1) });
    if (hasCard(this.state.deck, 'crystalCave')) {
      const clicks = this.state.crystalClicks + 1;
      if (clicks >= 10) this.set({ crystalClicks: 0, crystal: { kind: rollCrystal(this.rng), left: 10 } });
      else this.set({ crystalClicks: clicks });
    }
    this.earnClick();
  }

  private earnClick() {
    const { cookies, mystical, crit } = resolveClick(this.state.deck, this.stats, this.rng);
    this.set({ cookies: this.state.cookies + cookies, mystical: this.state.mystical + mystical });
    this.floats.forEach(fn => {
      fn({ value: cookies, crit });
      if (mystical) fn({ value: mystical, crit: false, mystical: true });
    });
  }

  // ---------------------------------------------------------------- rolling

  packPrice() {
    const discount = hasCard(this.state.deck, 'nightMarket') ? 0.85 : 1;
    return Math.ceil(this.state.packCost * PACK_SIZE * discount);
  }

  /** Why a roll is not possible right now, or null if it is. */
  rollBlocked(tier: 'low' | 'high', count: number): string | null {
    const s = this.state;
    const free = MAX_INVENTORY - s.inventory.length;
    if (free < count) return `Needs ${count} free space${count === 1 ? '' : 's'}, you have ${free}`;
    if (tier === 'low' && s.cookies < this.packPrice()) return 'Not enough cookies';
    if (tier === 'high' && s.mystical < HIGH_ROLL_COST * count) return 'Not enough mystical cookies';
    return null;
  }

  roll(tier: 'low' | 'high', count: number): RollResult | null {
    if (this.rollBlocked(tier, count)) return null;
    const s = this.state;
    const cards = Array.from({ length: count }, () => rollCard(tier, this.stats.buffs.luck, this.rng));
    const fresh = new Set(cards.map(c => c.id).filter(id => !s.discovered.includes(id)));
    this.set({
      ...(tier === 'low'
        ? { cookies: s.cookies - this.packPrice(), packCost: Math.ceil(s.packCost * 1.05) }
        : { mystical: s.mystical - HIGH_ROLL_COST * count }),
      inventory: [...s.inventory, ...cards],
    });
    return { tier, cards, fresh };
  }

  // ------------------------------------------------------------ moving cards

  find(instanceId: string) { return owned(this.state).find(card => card.instanceId === instanceId); }
  deckIndex(instanceId: string) { return this.state.deck.findIndex(card => card?.instanceId === instanceId); }

  /** Put a card in a deck slot, swapping with whatever is there. */
  place(instanceId: string, slot: number) {
    const s = this.state;
    const card = this.find(instanceId);
    if (!card || slot < 0 || slot >= s.activeSlots) return;
    const from = this.deckIndex(instanceId);
    const deck = [...s.deck];
    const displaced = deck[slot];
    deck[slot] = card;
    if (from >= 0) {
      if (from !== slot) deck[from] = displaced;
      this.set({ deck });
    } else {
      const inventory = s.inventory.filter(c => c.instanceId !== instanceId);
      this.set({ deck, inventory: displaced ? [...inventory, displaced] : inventory });
    }
  }

  firstFreeSlot() {
    return this.state.deck.findIndex((card, i) => i < this.state.activeSlots && card === null);
  }

  unequip(instanceId: string) {
    const index = this.deckIndex(instanceId);
    if (index < 0) return;
    if (this.state.inventory.length >= MAX_INVENTORY) return this.notify('Your collection is full. Recycle or merge a card first.');
    this.set({
      deck: this.state.deck.map((card, i) => (i === index ? null : card)),
      inventory: [...this.state.inventory, this.state.deck[index]!],
    });
  }

  reorder(instanceId: string, beforeId: string) {
    const card = this.state.inventory.find(c => c.instanceId === instanceId);
    const to = this.state.inventory.findIndex(c => c.instanceId === beforeId);
    if (!card || to < 0) return;
    const rest = this.state.inventory.filter(c => c !== card);
    rest.splice(to, 0, card);
    this.set({ inventory: rest });
  }

  private replace(state: GameState, instanceId: string, next: CardInstance | null): GameState {
    return {
      ...state,
      inventory: state.inventory.flatMap(c => (c.instanceId === instanceId ? (next ? [next] : []) : [c])),
      deck: state.deck.map(c => (c?.instanceId === instanceId ? next : c)),
    };
  }

  /** Use, feed or merge one card into another. Returns false if they do nothing together. */
  useOn(sourceId: string, targetId: string): boolean {
    const source = this.find(sourceId);
    const target = this.find(targetId);
    const kind = source && target && interactionOf(source, target);
    if (!source || !target || !kind) return false;

    let next = this.state;
    const spend = (card: CardInstance) => {
      const left = card.isOneTimeUse ? card.uses - 1 : 0;
      next = this.replace(next, card.instanceId, left > 0 ? { ...card, uses: left } : null);
    };
    if (kind === 'fuse') {
      if (target.isLocked) return false;
      spend(source);
      spend(target);
      next = { ...next, inventory: [...next.inventory, instantiate(CARD_BY_ID.cookieGoddess, 'phantom')] };
      this.notify('Omniscience and Omnipotence became the Cookie Goddess.', 'cookieGoddess');
    } else {
      const result = combine(source, target, this.stats.buffs.sacrificeMultiplier, this.rng);
      if (kind === 'merge') next = this.replace(next, sourceId, null);
      else spend(source);
      next = this.replace(next, targetId, result);
      if (result.level > target.level && result.level > source.level) this.notify(`${result.name} reached level ${result.level}. Output doubled.`, result.id);
      else if (kind === 'foil') this.notify(result.foilType === 'normal' ? 'The Faker botched it: no foil.' : `${result.name} is now ${result.foilType} foil.`, result.id);
    }
    this.set(next);
    return true;
  }

  /** Merge every unlocked duplicate. The merged card stays in the deck if either copy was there. */
  mergeAll(only?: string): number {
    let merged = 0;
    for (let guard = 0; guard < 200; guard++) {
      const groups = new Map<string, CardInstance[]>();
      const inDeck = new Set(this.state.deck.map(c => c?.instanceId));
      owned(this.state).forEach(c => {
        if (!only || c.id === only) groups.set(c.id, [...(groups.get(c.id) ?? []), c]);
      });
      const pair = [...groups.values()].map(cards => {
        const target = [...cards].sort((a, b) =>
          Number(inDeck.has(b.instanceId)) - Number(inDeck.has(a.instanceId)) || Number(b.isLocked) - Number(a.isLocked))[0];
        const source = cards.find(c => c !== target && !c.isLocked);
        return source && ([source, target] as const);
      }).find(Boolean);
      if (!pair || !this.useOn(pair[0].instanceId, pair[1].instanceId)) break;
      merged++;
    }
    return merged;
  }

  toggleAutoMerge() {
    this.set({ autoMerge: !this.state.autoMerge });
    if (this.state.autoMerge) this.mergeAll();
  }

  toggleLock(instanceId: string) {
    const card = this.find(instanceId);
    if (card) this.set(this.replace(this.state, instanceId, { ...card, isLocked: !card.isLocked }));
  }

  recycle(instanceId: string) {
    const card = this.find(instanceId);
    if (!card || card.isLocked) return;
    const reward = recycleReward(card);
    const next = this.replace(this.state, instanceId, null);
    this.set({ ...next, mystical: next.mystical + reward, souls: next.souls + 1 });
    if (reward) this.floats.forEach(fn => fn({ value: reward, crit: false, mystical: true }));
  }

  // --------------------------------------------------------------- progress

  buySlot() {
    const { activeSlots, cookies } = this.state;
    const cost = slotCost(activeSlots + 1);
    if (activeSlots < DECK_SIZE && cookies >= cost) this.set({ activeSlots: activeSlots + 1, cookies: cookies - cost });
  }

  claim(id: string) {
    const a = this.state.achievements.find(x => x.id === id);
    if (!a?.achieved || a.redeemed) return;
    this.set({
      mystical: this.state.mystical + a.reward,
      achievements: this.state.achievements.map(x => (x === a ? { ...a, redeemed: true } : x)),
    });
  }

  addCookies(amount: number) { this.set({ cookies: this.state.cookies + amount }); }

  prestige() {
    const reward = prestigeReward(this.state.cookies);
    if (!reward) return;
    const s = this.state;
    const restart = (card: CardInstance): CardInstance => ({
      ...card,
      level: 1, boosts: 0, enhancements: 0,
      currentCps: CARD_BY_ID[card.id]?.cps ?? card.cps,
      onClick: CARD_BY_ID[card.id]?.onClick ?? card.onClick,
    });
    const kept = owned(s).filter(c => c.resetProtected).map(restart);
    // Only one slot survives, so protected deck cards wait in the collection.
    const inDeck = s.deck.find(c => c?.resetProtected);
    const first = inDeck ? kept.find(c => c.instanceId === inDeck.instanceId)! : null;
    const achievements = s.achievements.map(a => (isPermanent(a) ? a : { ...a, achieved: false, redeemed: false }));
    this.set({
      ...freshState(),
      mystical: s.mystical + reward,
      autoMerge: s.autoMerge,
      discovered: s.discovered,
      achievements,
      deck: [first, ...Array(DECK_SIZE - 1).fill(null)],
      inventory: kept.filter(c => c !== first),
    });
    this.save();
  }

  reset() {
    Object.values(KEYS).forEach(key => this.store?.removeItem(key));
    this.set(freshState());
    this.save();
  }
}

function breakthrough(card: CardInstance): CardInstance {
  const { id, name, rarity, description, ability, set, buffs, cps } = CARD_BY_ID.mythicalScholar;
  return { ...card, id, name, rarity, description, ability, set, buffs, cps, currentCps: card.currentCps * 100, onClick: card.onClick * 100 };
}

function checkAchievements(state: GameState): GameState {
  const pending = state.achievements.filter(a => !a.achieved);
  if (!pending.length) return state;
  const cards = owned(state);
  const { bonds } = computeDeck(state.deck, state);
  const met = (id: string): boolean => {
    const [kind, what] = id.split('_');
    switch (kind) {
      case 'cookies': return state.cookies >= Number(what);
      case 'first': return what === 'roll' ? cards.length > 0 : cards.some(c => c.rarity === what);
      case 'bond': return what === 'first' ? bonds.length > 0 : what === 'named' ? bonds.some(b => b.named) : bonds.length === DECK_SIZE - 1;
      case 'window':
        return what === 'realm' ? completedRealms(state.discovered) > 0
          : state.discovered.length >= (what === 'half' ? 33 : WINDOW.flat().length);
      default: return false;
    }
  };
  const done = new Set(pending.filter(a => met(a.id)).map(a => a.id));
  if (!done.size) return state;
  return { ...state, achievements: state.achievements.map(a => (done.has(a.id) ? { ...a, achieved: true } : a)) };
}
