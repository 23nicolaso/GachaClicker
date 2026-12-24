import {
  CARDS, FAKER_CHANCES, FOIL_BONUSES, FOIL_CHANCES, FOILS, HIGH_ROLL_CHANCES, LOW_ROLL_CHANCES, MAX_BOOSTS,
  NAMED_BONDS, RARITIES, REALMS, SET_BONUSES, WINDOW, type NamedBond, type SetBonus,
} from './cards';
import type { Buff, Card, CardInstance, Crystal, Deck, FoilType, GameState, Rarity } from './types';

export type Rng = () => number;

// ---------------------------------------------------------------- the Window

const POSITION = new Map<string, [number, number]>();
WINDOW.forEach((row, r) => row.forEach((id, c) => POSITION.set(id, [r, c])));

export const realmIndex = (id: string) => POSITION.get(id)?.[0] ?? 0;
export const realmOf = (id: string) => REALMS[realmIndex(id)];

export function touches(a: string, b: string): boolean {
  const p = POSITION.get(a);
  const q = POSITION.get(b);
  return !!p && !!q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1;
}

export function neighboursOf(id: string): string[] {
  const p = POSITION.get(id);
  if (!p) return [];
  const [r, c] = p;
  return [WINDOW[r]?.[c - 1], WINDOW[r]?.[c + 1], WINDOW[r - 1]?.[c], WINDOW[r + 1]?.[c]].filter(Boolean);
}

export const namedBond = (a: string, b: string): NamedBond | undefined =>
  NAMED_BONDS.find(({ pair: [x, y] }) => (x === a && y === b) || (x === b && y === a));

export const completedRealms = (discovered: string[]) =>
  WINDOW.filter(row => row.every(id => discovered.includes(id))).length;

// ------------------------------------------------------------------ the deck

export interface Buffs {
  cps: number;
  critRate: number;
  critMultiplier: number;
  onClick: number;
  sacrificeMultiplier: number;
  luck: number;
}

export interface Bond {
  /** Deck index of the left card; the right one is at index + 1. */
  index: number;
  named?: NamedBond;
}

export interface CardOutput {
  cps: number;
  click: number;
  critRate: number;
  critMultiplier: number;
  silenced: boolean;
}

export interface DeckStats {
  buffs: Buffs;
  cps: number;
  click: number;
  cards: (CardOutput | null)[];
  bonds: Bond[];
  sets: { set: SetBonus; count: number; active: boolean }[];
}

export type DeckContext = Pick<
  GameState, 'cookies' | 'activeSlots' | 'souls' | 'rage' | 'gardenSeconds' | 'coin' | 'crystal' | 'discovered'
>;

export const hasCard = (deck: Deck, id: string) => deck.some(card => card?.id === id);

const digits = (n: number) => (n < 1 ? 0 : Math.floor(Math.log10(n)) + 1);

export function computeDeck(deck: Deck, ctx: DeckContext): DeckStats {
  const buffs: Buffs = { cps: 1, critRate: 0, critMultiplier: 1, onClick: 1, sacrificeMultiplier: 1, luck: 0 };
  const apply = ({ type, value }: Buff) => {
    if (type === 'cps' || type === 'critMultiplier') buffs[type] *= 1 + value;
    else buffs[type] += value;
  };

  const own = deck.map(() => ({ mult: 1, critRate: 0, silenced: false }));

  // Position effects that change what a neighbour does come before any buffs.
  deck.forEach((card, i) => {
    if (card?.id === 'oldGod' && deck[i + 1]) {
      own[i + 1].silenced = true;
      own[i + 1].mult *= 4;
    }
  });
  const active = (id: string) => deck.some((card, i) => card?.id === id && !own[i].silenced);

  const setCounts = new Map<string, number>();
  deck.forEach((card, i) => {
    if (!card) return;
    if (card.set) setCounts.set(card.set, (setCounts.get(card.set) ?? 0) + 1);
    if (own[i].silenced) return;
    card.buffs?.forEach(apply);

    switch (card.id) {
      case 'mirrorLake':
        if (i > 0 && !own[i - 1].silenced) deck[i - 1]?.buffs?.forEach(apply);
        break;
      case 'pilgrim':
        apply({ type: 'cps', value: 0.08 * deck.slice(i + 1).filter(Boolean).length });
        break;
      case 'emberAngel':
        if (i > 0) own[i - 1].critRate += 0.15;
        if (i + 1 < deck.length) own[i + 1].critRate += 0.15;
        break;
      case 'oldKeep':
        if (i === 0 || i === ctx.activeSlots - 1) own[i].mult *= 5;
        break;
      case 'museum':
        apply({ type: 'cps', value: 0.15 * new Set(deck.filter(c => c !== null).map(c => realmIndex(c.id))).size });
        break;
      case 'vault':
        apply({ type: 'cps', value: 0.05 * digits(ctx.cookies) });
        break;
      case 'demonPrince':
        apply({ type: 'onClick', value: 0.6 * deck.slice(0, ctx.activeSlots).filter(c => c === null).length });
        break;
    }
  });

  // Shared state: having two of these does not count twice.
  if (active('afterlife')) buffs.cps *= 1 + Math.min(100, ctx.souls) / 100;
  if (active('goldenGarden')) buffs.cps *= 1 + Math.min(100, Math.floor(ctx.gardenSeconds / 3)) / 100;
  if (active('berserker')) buffs.onClick *= 1 + 0.02 * ctx.rage;
  if (active('fortuneCoin') && ctx.coin.side) buffs.cps *= ctx.coin.side === 'heads' ? 3 : 0.5;
  if (ctx.crystal?.kind === 'ruby') buffs.onClick *= 3;
  if (ctx.crystal?.kind === 'sapphire') buffs.cps *= 2;
  if (ctx.crystal?.kind === 'amber') buffs.critRate += 0.25;

  const bonds: Bond[] = [];
  const bondMult = active('springGoddess') ? 2.5 : 1.5;
  for (let i = 0; i + 1 < deck.length; i++) {
    const a = deck[i];
    const b = deck[i + 1];
    if (!a || !b || !touches(a.id, b.id)) continue;
    const named = namedBond(a.id, b.id);
    bonds.push({ index: i, named });
    own[i].mult *= bondMult;
    own[i + 1].mult *= bondMult;
    if (named) apply(named.buff);
  }
  if (active('leyLine')) {
    buffs.cps *= 1 + 0.25 * bonds.length;
    buffs.onClick *= 1 + 0.25 * bonds.length;
  }

  const sets = SET_BONUSES.filter(set => setCounts.has(set.name)).map(set => {
    const count = setCounts.get(set.name)!;
    return { set, count, active: count >= set.required };
  });
  sets.forEach(({ set, active }) => active && set.buff && apply(set.buff));

  const realms = completedRealms(ctx.discovered);
  buffs.cps *= 1.25 ** realms;
  buffs.onClick *= 1.25 ** realms;

  const cards = deck.map((card, i): CardOutput | null => {
    if (!card) return null;
    const { mult, critRate, silenced } = own[i];
    const base = cardPower(card) * mult;
    return {
      cps: card.currentCps * base * buffs.cps,
      click: card.onClick * base * buffs.onClick,
      critRate: Math.min(1, card.critRate + critRate + buffs.critRate + buffs.luck * 0.01),
      critMultiplier: card.critMultiplier * buffs.critMultiplier,
      silenced,
    };
  });
  const sum = (key: 'cps' | 'click') => cards.reduce((total, c) => total + (c?.[key] ?? 0), 0);
  return { buffs, cards, bonds, sets, cps: sum('cps'), click: sum('click') };
}

/** Foil and booster multiplier, the part of a card's output that travels with it. */
export const cardPower = (card: CardInstance) => FOIL_BONUSES[card.foilType] * 1.25 ** card.boosts;

export interface ClickResult {
  cookies: number;
  mystical: number;
  crit: boolean;
}

export function resolveClick(deck: Deck, stats: DeckStats, rng: Rng = Math.random): ClickResult {
  let cookies = 0;
  let mystical = 0;
  let crits = 0;
  stats.cards.forEach((out, i) => {
    if (!out) return;
    const crit = !deck[i]!.isOneTimeUse && rng() < out.critRate;
    if (crit) crits++;
    cookies += out.click * (crit ? out.critMultiplier : 1);
  });
  deck.forEach(card => {
    if (card?.id !== 'alchemist') return;
    const luck = stats.buffs.luck * 0.05;
    if (rng() < Math.min(0.2, 0.01 + luck)) mystical++;
    if (rng() < 0.05 + luck) cookies *= 2;
  });
  if (hasCard(deck, 'moonGarden')) cookies += crits * stats.cps * 0.5;
  return { cookies: Math.max(1, cookies), mystical, crit: crits > 0 };
}

export const rollCrystal = (rng: Rng = Math.random): Crystal =>
  (['ruby', 'sapphire', 'amber'] as const)[Math.min(2, Math.floor(rng() * 3))];

// -------------------------------------------------------------------- rolling

/** Luck leans the odds towards later entries, 10% per point per step. */
export function weightedPick<K extends string>(order: K[], chances: Record<K, number>, luck: number, rng: Rng): K {
  const weights = order.map((key, i) => chances[key] * (1 + luck * 0.1) ** i);
  let roll = rng() * weights.reduce((a, b) => a + b, 0);
  let last = order[0];
  for (let i = 0; i < order.length; i++) {
    if (weights[i] <= 0) continue;
    last = order[i];
    roll -= weights[i];
    if (roll < 0) return last;
  }
  return last;
}

export function instantiate(card: Card, foilType: FoilType = 'normal'): CardInstance {
  return {
    ...card,
    instanceId: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    level: 1,
    enhancements: 0,
    currentCps: card.cps,
    boosts: 0,
    uses: 1,
    foilType,
    isLocked: false,
    resetProtected: false,
  };
}

export function rollCard(tier: 'low' | 'high', luck: number, rng: Rng = Math.random): CardInstance {
  const rarity: Rarity = weightedPick(RARITIES, tier === 'high' ? HIGH_ROLL_CHANCES : LOW_ROLL_CHANCES, luck, rng);
  const pool = CARDS.filter(card => card.rarity === rarity && card.id !== 'mythicalScholar');
  const card = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  return instantiate(card, weightedPick(FOILS, FOIL_CHANCES, luck, rng));
}

// ------------------------------------------------------- one card on another

export type Interaction = 'merge' | 'feed' | 'foil' | 'protect' | 'boost' | 'insight' | 'might' | 'fuse';

/** What happens if `source` is dropped on `target`, or null if nothing does. */
export function interactionOf(source: CardInstance, target: CardInstance): Interaction | null {
  if (source.instanceId === target.instanceId || source.isLocked) return null;
  if (source.id === target.id) return 'merge';
  const omni = ['omniscience', 'omnipotence'];
  if (omni.includes(source.id) && omni.includes(target.id)) return 'fuse';
  if (source.id === 'storage') return target.resetProtected ? null : 'protect';
  if (source.isOneTimeUse && target.isOneTimeUse) return null;
  switch (source.id) {
    case 'theFaker': return 'foil';
    case 'cardBooster': return target.boosts < MAX_BOOSTS ? 'boost' : null;
    case 'omniscience': return 'insight';
    case 'omnipotence': return 'might';
  }
  return target.id === 'fallenAngel' || target.id === 'demonLord' ? 'feed' : null;
}

const better = (a: FoilType, b: FoilType) => (FOILS.indexOf(a) >= FOILS.indexOf(b) ? a : b);

export const enhancementsNeeded = (level: number) => 5 ** level;

export function combine(source: CardInstance, target: CardInstance, sacrifice: number, rng: Rng = Math.random): CardInstance {
  switch (interactionOf(source, target)) {
    case 'foil': return { ...target, foilType: weightedPick(FOILS, FAKER_CHANCES, 0, rng) };
    case 'protect': return { ...target, resetProtected: true };
    case 'boost': return { ...target, boosts: target.boosts + 1 };
    case 'insight':
      return { ...target, critRate: target.critRate + 0.05, critMultiplier: target.critMultiplier + 0.25 };
    case 'might': return { ...target, onClick: target.onClick * 1.1 };
    case 'merge':
      if (target.isOneTimeUse) return { ...target, uses: target.uses + source.uses };
      return evolve({
        ...target,
        currentCps: Math.max(target.currentCps, source.currentCps) + Math.min(target.currentCps, source.currentCps) * 0.1,
        onClick: Math.max(target.onClick, source.onClick) + Math.min(target.onClick, source.onClick) * 0.1,
        critRate: Math.max(target.critRate, source.critRate),
        critMultiplier: Math.max(target.critMultiplier, source.critMultiplier),
        level: Math.max(target.level, source.level),
        boosts: Math.max(target.boosts, source.boosts),
        foilType: better(target.foilType, source.foilType),
        isLocked: target.isLocked || source.isLocked,
        resetProtected: target.resetProtected || source.resetProtected,
        enhancements: target.enhancements + (source.enhancements + 1) * sacrifice,
      });
    case 'feed': {
      const fed = { ...target, enhancements: target.enhancements + (source.enhancements + 1) * sacrifice };
      if (target.id === 'fallenAngel') {
        fed.currentCps += source.currentCps * 0.1 * sacrifice;
        fed.onClick += source.onClick * 0.1 * sacrifice;
      } else if (source.foilType !== 'normal') {
        fed.buffs = target.buffs?.map(buff => ({ ...buff, value: buff.value * 1.2 }));
      }
      return evolve(fed);
    }
    default: return target;
  }
}

function evolve(card: CardInstance): CardInstance {
  if (card.enhancements < enhancementsNeeded(card.level)) return card;
  return { ...card, enhancements: 0, level: card.level + 1, currentCps: card.currentCps * 2, onClick: card.onClick * 2 };
}

// ----------------------------------------------------------------- formatting

const SUFFIXES = ['', 'k', 'm', 'b', 't', 'q', 'Q', 's', 'S', 'o', 'n', 'd'];

export function formatNumber(num: number): string {
  const abs = Math.abs(num);
  if (abs < 1000) return Number.isInteger(num) ? String(num) : num.toFixed(abs < 10 ? 2 : 1);
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= SUFFIXES.length) return num.toExponential(2).replace('+', '');
  return (num / 1000 ** tier).toFixed(2) + SUFFIXES[tier];
}
