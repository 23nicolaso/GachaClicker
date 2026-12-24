export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical';
export type FoilType = 'normal' | 'holo' | 'reverse-holo' | 'full-art' | 'phantom';
export type BuffType = 'cps' | 'critRate' | 'critMultiplier' | 'onClick' | 'sacrificeMultiplier' | 'luck';

export interface Buff {
  type: BuffType;
  value: number;
}

export interface Card {
  id: string;
  name: string;
  rarity: Rarity;
  cps: number;
  onClick: number;
  critRate: number;
  critMultiplier: number;
  isOneTimeUse: boolean;
  set: string;
  description: string;
  ability?: string;
  buffs?: Buff[];
}

/** A card the player owns. This is what gets saved, so fields may be added but not renamed. */
export interface CardInstance extends Card {
  instanceId: string;
  level: number;
  enhancements: number;
  currentCps: number;
  boosts: number;
  uses: number;
  foilType: FoilType;
  isLocked: boolean;
  resetProtected: boolean;
}

export type Deck = (CardInstance | null)[];
export type Crystal = 'ruby' | 'sapphire' | 'amber';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  reward: number;
  achieved: boolean;
  redeemed: boolean;
}

export interface GameState {
  cookies: number;
  mystical: number;
  inventory: CardInstance[];
  deck: Deck;
  activeSlots: number;
  packCost: number;
  autoMerge: boolean;
  achievements: Achievement[];
  /** Every card id ever owned. Survives prestige: this is the Great Window. */
  discovered: string[];
  souls: number;
  scholarTimer: number | null;
  celestialTimer: number;
  rage: number;
  gardenSeconds: number;
  coin: { side: 'heads' | 'tails' | null; left: number };
  crystal: { kind: Crystal; left: number } | null;
  crystalClicks: number;
}
