import windowSpec from '../../art/window.json';
import type { Buff, Card, FoilType, Rarity } from './types';

export const REALMS = windowSpec.realms;
/** Card ids as they sit in the Great Window, top row first. */
export const WINDOW: string[][] = windowSpec.rows.map(row => row.map(pane => pane.id));

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'];
export const FOILS: FoilType[] = ['normal', 'holo', 'reverse-holo', 'full-art', 'phantom'];

export const LOW_ROLL_CHANCES: Record<Rarity, number> = {
  common: 0.75, uncommon: 0.24, rare: 0.01, epic: 0, legendary: 0, mythical: 0,
};
export const HIGH_ROLL_CHANCES: Record<Rarity, number> = {
  common: 0, uncommon: 0, rare: 0.6, epic: 0.385, legendary: 0.01, mythical: 0.005,
};
export const RECYCLE_REWARDS: Record<Rarity, number> = {
  common: 0, uncommon: 0, rare: 1, epic: 2, legendary: 5, mythical: 10,
};
export const FOIL_CHANCES: Record<FoilType, number> = {
  normal: 0.984, holo: 0.01, 'reverse-holo': 0.005, 'full-art': 0.001, phantom: 0,
};
export const FAKER_CHANCES: Record<FoilType, number> = {
  normal: 0.2, holo: 0.3, 'reverse-holo': 0.3, 'full-art': 0.1, phantom: 0.1,
};
export const FOIL_BONUSES: Record<FoilType, number> = {
  normal: 1, holo: 1.25, 'reverse-holo': 1.5, 'full-art': 2, phantom: 4,
};

export const PACK_SIZE = 8;
export const HIGH_ROLL_COST = 10;
export const BASE_PACK_COST = 1;
export const DECK_SIZE = 6;
export const MAX_INVENTORY = 32;
export const MAX_BOOSTS = 50;
export const PRESTIGE_MIN = 10_000_000;

export interface SetBonus {
  name: string;
  required: number;
  /** Applied while the set is active. Celestial has none: it pays out on a timer. */
  buff?: Buff;
  text: string;
}

export const SET_BONUSES: SetBonus[] = [
  { name: 'Homestead', required: 3, buff: { type: 'cps', value: 2 }, text: 'All CPS x3' },
  { name: 'Craftsmanship', required: 3, buff: { type: 'onClick', value: 5 }, text: 'Click power +500%' },
  { name: 'Commerce', required: 3, buff: { type: 'cps', value: 1 }, text: 'All CPS x2' },
  { name: 'Grove', required: 3, buff: { type: 'cps', value: 1 }, text: 'All CPS x2' },
  { name: 'Chivalry', required: 2, buff: { type: 'onClick', value: 3 }, text: 'Click power +300%' },
  { name: 'Prayer Ritual', required: 3, buff: { type: 'critMultiplier', value: 2 }, text: 'Crits hit x3 harder' },
  { name: 'Holy', required: 4, buff: { type: 'luck', value: 1 }, text: 'Luck +1' },
  { name: 'Mystic', required: 3, buff: { type: 'luck', value: 2 }, text: 'Luck +2' },
  { name: 'Yin and Yang', required: 2, buff: { type: 'cps', value: 10 }, text: 'All CPS x11' },
  { name: 'Celestial', required: 3, text: '1 mystical cookie every 10 seconds' },
  { name: 'Death Meadow', required: 3, buff: { type: 'sacrificeMultiplier', value: 7 }, text: 'Merging and feeding count +7' },
  { name: 'Infernal', required: 2, buff: { type: 'onClick', value: 2 }, text: 'Click power +200%' },
];

export interface NamedBond {
  pair: [string, string];
  name: string;
  buff: Buff;
  text: string;
}

/**
 * Any two cards that touch in the Great Window bond when they sit side by side
 * in the deck. These pairs also carry a name and an extra buff.
 */
export const NAMED_BONDS: NamedBond[] = [
  { pair: ['constellation', 'astrologist'], name: 'Charting the Sky', buff: { type: 'luck', value: 1 }, text: 'Luck +1' },
  { pair: ['pilgrim', 'cookieAngel'], name: 'Answered Prayer', buff: { type: 'critRate', value: 0.1 }, text: 'Crit chance +10%' },
  { pair: ['cookieGoddess', 'springGoddess'], name: 'Two Dawns', buff: { type: 'cps', value: 1 }, text: 'All CPS x2' },
  { pair: ['cookieGoddess', 'mythicalScholar'], name: 'Revelation', buff: { type: 'cps', value: 2 }, text: 'All CPS x3' },
  { pair: ['crystalCave', 'alchemist'], name: 'Reagents', buff: { type: 'onClick', value: 1 }, text: 'Click power +100%' },
  { pair: ['alchemist', 'scholar'], name: 'Shared Notes', buff: { type: 'luck', value: 1 }, text: 'Luck +1' },
  { pair: ['mythicalScholar', 'oldGod'], name: 'Forbidden Reading', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['godsgarden', 'latetowork'], name: 'The Discovery', buff: { type: 'critMultiplier', value: 0.5 }, text: 'Crits hit x1.5 harder' },
  { pair: ['leyLine', 'cookiePortal'], name: 'Open Gate', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['squire', 'knight'], name: 'Oath of Service', buff: { type: 'onClick', value: 0.5 }, text: 'Click power +50%' },
  { pair: ['knight', 'queen'], name: 'Royal Guard', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['queen', 'excalibur'], name: 'Right to Rule', buff: { type: 'cps', value: 1 }, text: 'All CPS x2' },
  { pair: ['priest', 'apostle'], name: 'Good News', buff: { type: 'critMultiplier', value: 0.3 }, text: 'Crits hit x1.3 harder' },
  { pair: ['bank', 'vault'], name: 'Compound Interest', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['watchmaker', 'designer'], name: 'Fine Tolerances', buff: { type: 'onClick', value: 0.5 }, text: 'Click power +50%' },
  { pair: ['factory', 'cookieRobot'], name: 'Assembly Line', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['cookieStand', 'nightMarket'], name: 'Late Trade', buff: { type: 'luck', value: 1 }, text: 'Luck +1' },
  { pair: ['factory', 'grandma'], name: 'Trade Secret', buff: { type: 'cps', value: 0.3 }, text: 'All CPS x1.3' },
  { pair: ['baker', 'grandma'], name: 'Family Recipe', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['mine', 'goldenMine'], name: 'Mother Lode', buff: { type: 'onClick', value: 0.5 }, text: 'Click power +50%' },
  { pair: ['wheatFields', 'harvestGolem'], name: 'Iron Harvest', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
  { pair: ['forestGuardian', 'goldenGarden'], name: 'Tended Grove', buff: { type: 'sacrificeMultiplier', value: 1 }, text: 'Merging and feeding count +1' },
  { pair: ['grandma', 'demonLord'], name: 'Grandmapocalypse', buff: { type: 'cps', value: 2 }, text: 'All CPS x3' },
  { pair: ['rain', 'sorrow'], name: 'Weeping Sky', buff: { type: 'critMultiplier', value: 0.5 }, text: 'Crits hit x1.5 harder' },
  { pair: ['skeleton', 'berserker'], name: 'Bone and Fury', buff: { type: 'onClick', value: 0.5 }, text: 'Click power +50%' },
  { pair: ['demonPrince', 'demonLord'], name: 'Bloodline', buff: { type: 'onClick', value: 1 }, text: 'Click power +100%' },
  { pair: ['demonLord', 'fallenAngel'], name: 'The Pact', buff: { type: 'sacrificeMultiplier', value: 1 }, text: 'Merging and feeding count +1' },
  { pair: ['fallenAngel', 'emberAngel'], name: 'Last Warmth', buff: { type: 'critRate', value: 0.1 }, text: 'Crit chance +10%' },
  { pair: ['vengeance', 'destruction'], name: 'No Survivors', buff: { type: 'cps', value: 0.5 }, text: 'All CPS x1.5' },
];

export const CARDS: Card[] = [
  // Heavens
  {
    id: 'constellation', name: "Constellation", rarity: 'epic', set: 'Celestial', isOneTimeUse: false,
    cps: 15000, onClick: 3000, critRate: 0.05, critMultiplier: 5,
    description: "A constellation of cookie stars.",
    buffs: [{ type: 'cps', value: 0.15 }],
  },
  {
    id: 'astrologist', name: "Astrologist", rarity: 'epic', set: 'Celestial', isOneTimeUse: false,
    cps: 10000, onClick: 2000, critRate: 0.05, critMultiplier: 5,
    description: "An astrologist who can read the cookie stars.",
    buffs: [{ type: 'cps', value: 0.1 }],
  },
  {
    id: 'galaxy', name: "Galaxy", rarity: 'epic', set: 'Celestial', isOneTimeUse: false,
    cps: 50000, onClick: 10000, critRate: 0.05, critMultiplier: 5,
    description: "A galaxy full of cookie stars.",
    buffs: [{ type: 'cps', value: 0.2 }],
  },
  {
    id: 'pilgrim', name: "Pilgrim", rarity: 'rare', set: 'Holy', isOneTimeUse: false,
    cps: 600, onClick: 200, critRate: 0.05, critMultiplier: 5,
    description: "One bite a day, all the way to the top of the Window.",
    ability: "All CPS +8% for every card to its right.",
  },
  {
    id: 'cookieAngel', name: "Cookie Angel", rarity: 'epic', set: 'Holy', isOneTimeUse: false,
    cps: 20000, onClick: 5000, critRate: 0.25, critMultiplier: 25,
    description: "An angel that grants an immense amount of cookies.",
    buffs: [{ type: 'critMultiplier', value: 0.5 }],
  },
  {
    id: 'cookieGoddess', name: "Cookie Goddess", rarity: 'mythical', set: 'Holy', isOneTimeUse: false,
    cps: 1000000, onClick: 125000, critRate: 0.1, critMultiplier: 10,
    description: "A cookie goddess that has full control over the cookie dimension.",
    buffs: [{ type: 'critRate', value: 0.5 }, { type: 'critMultiplier', value: 1 }],
  },
  {
    id: 'springGoddess', name: "Spring Goddess", rarity: 'legendary', set: 'Holy', isOneTimeUse: false,
    cps: 80000, onClick: 15000, critRate: 0.05, critMultiplier: 5,
    description: "Her sister got the throne. She got the garden.",
    ability: "Bonded cards make x2.5 instead of x1.5.",
  },
  {
    id: 'omniscience', name: "Omniscience", rarity: 'legendary', set: '', isOneTimeUse: true,
    cps: 0, onClick: 0, critRate: 0.1, critMultiplier: 10,
    description: "An eye that has already seen your next roll.",
    ability: "Use on a card: +5% crit chance and +0.25 crit multiplier. Use on Omnipotence to call the Cookie Goddess.",
  },
  {
    id: 'omnipotence', name: "Omnipotence", rarity: 'legendary', set: '', isOneTimeUse: true,
    cps: 0, onClick: 0, critRate: 0.05, critMultiplier: 5,
    description: "A second sun, on a leash.",
    ability: "Use on a card: +10% click power. Use on Omniscience to call the Cookie Goddess.",
  },
  {
    id: 'yin', name: "Yin", rarity: 'legendary', set: 'Yin and Yang', isOneTimeUse: false,
    cps: 50000, onClick: 5000, critRate: 0.05, critMultiplier: 10,
    description: "One of the two great primordial forces.",
  },
  {
    id: 'yang', name: "Yang", rarity: 'legendary', set: 'Yin and Yang', isOneTimeUse: false,
    cps: 50000, onClick: 5000, critRate: 0.05, critMultiplier: 10,
    description: "One of the two great primordial forces.",
  },
  // Mystic
  {
    id: 'storage', name: "Storage", rarity: 'legendary', set: '', isOneTimeUse: true,
    cps: 0, onClick: 0, critRate: 0, critMultiplier: 0,
    description: "A chest that remembers what you put in it.",
    ability: "Use on a card: it stays with you when you prestige.",
  },
  {
    id: 'cardBooster', name: "Card Booster", rarity: 'uncommon', set: '', isOneTimeUse: true,
    cps: 0, onClick: 0, critRate: 0.05, critMultiplier: 5,
    description: "Light, folded into the shape of a promise.",
    ability: "Use on a card: its output x1.25. Stacks up to 50 times.",
    buffs: [{ type: 'cps', value: 0.2 }],
  },
  {
    id: 'crystalCave', name: "Crystal Cave", rarity: 'epic', set: 'Mystic', isOneTimeUse: false,
    cps: 20000, onClick: 4000, critRate: 0.05, critMultiplier: 5,
    description: "A cave full of cookie crystals.",
    ability: "Every 10th click drops a crystal for 10 seconds. Ruby: clicks x3. Sapphire: CPS x2. Amber: +25% crit chance.",
    buffs: [{ type: 'onClick', value: 0.2 }],
  },
  {
    id: 'alchemist', name: "Alchemist", rarity: 'legendary', set: 'Mystic', isOneTimeUse: false,
    cps: 40000, onClick: 8000, critRate: 0.1, critMultiplier: 10,
    description: "Turning flour into gold, mostly.",
    ability: "Clicks can make a mystical cookie, or double what the click earned. Luck helps both.",
    buffs: [{ type: 'critRate', value: 0.05 }],
  },
  {
    id: 'scholar', name: "Scholar", rarity: 'legendary', set: 'Mystic', isOneTimeUse: false,
    cps: 100000, onClick: 10000, critRate: 0.05, critMultiplier: 5,
    description: "A scholar studying the ancient cookie texts.",
    ability: "Keep it in your deck. After a few minutes of study it breaks through into a mythical card.",
  },
  {
    id: 'mythicalScholar', name: "Mythical Scholar", rarity: 'mythical', set: 'Mystic', isOneTimeUse: false,
    cps: 10000000, onClick: 1000000, critRate: 0.05, critMultiplier: 5,
    description: "A scholar who has unlocked the secrets of the cookie universe.",
    ability: "Cannot be rolled. Only a Scholar's breakthrough reveals this card.",
    buffs: [{ type: 'cps', value: 10 }],
  },
  {
    id: 'oldGod', name: "Old God", rarity: 'legendary', set: 'Mystic', isOneTimeUse: false,
    cps: 60000, onClick: 12000, critRate: 0.05, critMultiplier: 5,
    description: "Drawn by someone who was never seen again.",
    ability: "Silences the buffs of the card to its right, and makes that card x4.",
  },
  {
    id: 'godsgarden', name: "God's Garden", rarity: 'legendary', set: 'Prayer Ritual', isOneTimeUse: false,
    cps: 50000, onClick: 20000, critRate: 0.05, critMultiplier: 5,
    description: "A garden that grows cookies at an incredible rate.",
    buffs: [{ type: 'cps', value: 0.1 }],
  },
  {
    id: 'latetowork', name: "Curious Discovery", rarity: 'rare', set: 'Prayer Ritual', isOneTimeUse: false,
    cps: 500, onClick: 250, critRate: 0.05, critMultiplier: 5,
    description: "A cookie collector stumbles upon a mysterious cookie field.",
  },
  {
    id: 'leyLine', name: "Ley Line", rarity: 'epic', set: '', isOneTimeUse: false,
    cps: 18000, onClick: 4000, critRate: 0.05, critMultiplier: 5,
    description: "The seam that runs under every pane of the Window.",
    ability: "All CPS and click power +25% for every bond in your deck.",
  },
  {
    id: 'cookiePortal', name: "Cookie Portal", rarity: 'epic', set: '', isOneTimeUse: false,
    cps: 20000, onClick: 1000, critRate: 0.05, critMultiplier: 5,
    description: "A portal that connects to a dimension filled with cookies.",
    buffs: [{ type: 'cps', value: 0.4 }],
  },
  // Kingdom
  {
    id: 'oldKeep', name: "Old Keep", rarity: 'uncommon', set: '', isOneTimeUse: false,
    cps: 15, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "The first castle, before anyone thought to add frosting.",
    ability: "Holds the wall: makes x5 at either end of your unlocked deck.",
  },
  {
    id: 'mirrorLake', name: "Mirror Lake", rarity: 'rare', set: '', isOneTimeUse: false,
    cps: 500, onClick: 200, critRate: 0.05, critMultiplier: 5,
    description: "The chapel in the water is older than the one on the shore.",
    ability: "Repeats the buffs of the card to its left.",
  },
  {
    id: 'acolyte', name: "Acolyte", rarity: 'uncommon', set: 'Holy', isOneTimeUse: false,
    cps: 10, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "Keeps the altar candles lit through the snow.",
    buffs: [{ type: 'critMultiplier', value: 0.1 }],
  },
  {
    id: 'squire', name: "Squire", rarity: 'uncommon', set: 'Chivalry', isOneTimeUse: false,
    cps: 10, onClick: 4, critRate: 0.05, critMultiplier: 5,
    description: "Not a knight yet. The sword disagrees.",
    buffs: [{ type: 'onClick', value: 0.15 }],
  },
  {
    id: 'knight', name: "Knight", rarity: 'rare', set: 'Chivalry', isOneTimeUse: false,
    cps: 1000, onClick: 500, critRate: 0.05, critMultiplier: 5,
    description: "A knight who serves the cookie nation.",
    buffs: [{ type: 'onClick', value: 0.3 }],
  },
  {
    id: 'queen', name: "Queen", rarity: 'mythical', set: '', isOneTimeUse: false,
    cps: 5000000, onClick: 1000000, critRate: 0.05, critMultiplier: 5,
    description: "The steadfast ruler of the cookie kingdom.",
    buffs: [{ type: 'cps', value: 1}, { type: 'onClick', value: 1}],
  },
  {
    id: 'excalibur', name: "Excalibur", rarity: 'legendary', set: 'Chivalry', isOneTimeUse: false,
    cps: 50000, onClick: 50000, critRate: 0.1, critMultiplier: 25,
    description: "A legendary sword which creates cookies on each swing.",
    buffs: [{ type: 'critMultiplier', value: 1 }],
  },
  {
    id: 'priest', name: "Priest", rarity: 'rare', set: 'Holy', isOneTimeUse: false,
    cps: 500, onClick: 200, critRate: 0.1, critMultiplier: 10,
    description: "A priest who believes in the power of cookies.",
    buffs: [{ type: 'critMultiplier', value: 0.1 }],
  },
  {
    id: 'apostle', name: "Apostle", rarity: 'epic', set: 'Holy', isOneTimeUse: false,
    cps: 5000, onClick: 2000, critRate: 0.1, critMultiplier: 10,
    description: "An apostle that spreads the cookie gospel.",
    buffs: [{ type: 'critMultiplier', value: 0.1 }],
  },
  {
    id: 'cathedral', name: "Cathedral", rarity: 'uncommon', set: 'Prayer Ritual', isOneTimeUse: false,
    cps: 10, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "An ancient temple where cookies are worshipped.",
  },
  {
    id: 'cookieCastle', name: "Cookie Castle", rarity: 'rare', set: '', isOneTimeUse: false,
    cps: 2000, onClick: 100, critRate: 0.05, critMultiplier: 5,
    description: "A majestic castle that bakes cookies in large quantities.",
    buffs: [{ type: 'cps', value: 0.3 }],
  },
  // Forge
  {
    id: 'fortuneCoin', name: "Fortune Coin", rarity: 'uncommon', set: 'Commerce', isOneTimeUse: false,
    cps: 5, onClick: 1, critRate: 0.05, critMultiplier: 5,
    description: "It has landed on its edge exactly once.",
    ability: "Flips every 10 seconds. Heads: all CPS x3. Tails: all CPS halved.",
  },
  {
    id: 'bank', name: "Bank", rarity: 'uncommon', set: 'Commerce', isOneTimeUse: false,
    cps: 20, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "A financial institution that invests in cookie futures.",
    buffs: [{ type: 'cps', value: 0.2 }],
  },
  {
    id: 'vault', name: "Vault", rarity: 'rare', set: 'Commerce', isOneTimeUse: false,
    cps: 800, onClick: 150, critRate: 0.05, critMultiplier: 5,
    description: "Shelves of cookies that nobody is allowed to eat.",
    ability: "All CPS +5% for every digit in your cookie count.",
  },
  {
    id: 'watchmaker', name: "Watchmaker", rarity: 'epic', set: 'Craftsmanship', isOneTimeUse: false,
    cps: 9000, onClick: 3000, critRate: 0.05, critMultiplier: 5,
    description: "She has never once been late, or on time.",
    ability: "Every timer in your deck runs twice as fast.",
  },
  {
    id: 'designer', name: "Designer", rarity: 'rare', set: 'Craftsmanship', isOneTimeUse: false,
    cps: 1000, onClick: 125, critRate: 0.05, critMultiplier: 5,
    description: "A designer that can change the appearance of any card.",
  },
  {
    id: 'factory', name: "Factory", rarity: 'uncommon', set: 'Craftsmanship', isOneTimeUse: false,
    cps: 10, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "An industrial factory that mass-produces cookies.",
  },
  {
    id: 'cookieRobot', name: "Cookie Robot", rarity: 'epic', set: 'Craftsmanship', isOneTimeUse: false,
    cps: 5000, onClick: 5000, critRate: 0.05, critMultiplier: 5,
    description: "A robot designed to farm cookies at an incredible rate.",
  },
  {
    id: 'theFaker', name: "The Faker", rarity: 'rare', set: '', isOneTimeUse: true,
    cps: 0, onClick: 0, critRate: 0, critMultiplier: 0,
    description: "He swears it is an original.",
    ability: "Use on a card to repaint its foil. The only way to get a phantom foil.",
  },
  {
    id: 'cookieStand', name: "Cookie Stand", rarity: 'common', set: 'Commerce', isOneTimeUse: false,
    cps: 1, onClick: 0.5, critRate: 0.05, critMultiplier: 5,
    description: "Forty cookies a tray, and she has eaten one.",
    buffs: [{ type: 'onClick', value: 0.15 }],
  },
  {
    id: 'nightMarket', name: "Night Market", rarity: 'uncommon', set: 'Commerce', isOneTimeUse: false,
    cps: 12, onClick: 2, critRate: 0.05, critMultiplier: 5,
    description: "Everything is cheaper once the lanterns are lit.",
    ability: "Cookie packs cost 15% less while this is in your deck.",
  },
  {
    id: 'museum', name: "Museum", rarity: 'rare', set: 'Commerce', isOneTimeUse: false,
    cps: 900, onClick: 120, critRate: 0.05, critMultiplier: 5,
    description: "One of everything, behind velvet rope.",
    ability: "All CPS +15% for every different realm in your deck.",
  },
  // Hearth
  {
    id: 'moonGarden', name: "Moon Garden", rarity: 'rare', set: 'Grove', isOneTimeUse: false,
    cps: 700, onClick: 180, critRate: 0.05, critMultiplier: 5,
    description: "The flowers only open when somebody gets lucky.",
    ability: "Every crit also bakes half a second of your CPS.",
  },
  {
    id: 'mine', name: "Mine", rarity: 'uncommon', set: '', isOneTimeUse: false,
    cps: 2, onClick: 0.5, critRate: 0.05, critMultiplier: 5,
    description: "A deep mine filled with cookie ores.",
    buffs: [{ type: 'onClick', value: 0.2 }],
  },
  {
    id: 'goldenMine', name: "Golden Mine", rarity: 'rare', set: '', isOneTimeUse: false,
    cps: 500, onClick: 150, critRate: 0.05, critMultiplier: 5,
    description: "A mine filled with golden cookie ores, producing a large amount of cookies.",
    buffs: [{ type: 'onClick', value: 0.3 }],
  },
  {
    id: 'deliveryboy', name: "Delivery Boy", rarity: 'common', set: '', isOneTimeUse: false,
    cps: 0.5, onClick: 0.5, critRate: 0.05, critMultiplier: 5,
    description: "A delivery boy who delivers cookies to your doorstep.",
    buffs: [{ type: 'onClick', value: 0.1 }],
  },
  {
    id: 'baker', name: "Baker", rarity: 'common', set: 'Homestead', isOneTimeUse: false,
    cps: 3, onClick: 0.2, critRate: 0.05, critMultiplier: 5,
    description: "First up, last out. The ovens know her by name.",
  },
  {
    id: 'grandma', name: "Grandma", rarity: 'common', set: 'Homestead', isOneTimeUse: false,
    cps: 2, onClick: 0.1, critRate: 0.05, critMultiplier: 5,
    description: "A sweet old lady who bakes cookies with love.",
  },
  {
    id: 'wheatFields', name: "Fields", rarity: 'common', set: '', isOneTimeUse: false,
    cps: 5, onClick: 0.2, critRate: 0.05, critMultiplier: 5,
    description: "A field of premium cookie wheat.",
    buffs: [{ type: 'cps', value: 0.1 }],
  },
  {
    id: 'harvestGolem', name: "Harvest Golem", rarity: 'uncommon', set: '', isOneTimeUse: false,
    cps: 8, onClick: 1, critRate: 0.05, critMultiplier: 5,
    description: "Wound up a century ago and still bringing in the wheat.",
    ability: "Clicks the cookie for you once every second.",
  },
  {
    id: 'farm', name: "Farm", rarity: 'common', set: 'Homestead', isOneTimeUse: false,
    cps: 1, onClick: 0.5, critRate: 0.05, critMultiplier: 5,
    description: "A small farm that grows cookies on trees.",
  },
  {
    id: 'forestGuardian', name: "Forest Guardian", rarity: 'epic', set: 'Grove', isOneTimeUse: false,
    cps: 20000, onClick: 5000, critRate: 0.05, critMultiplier: 5,
    description: "The sacrifice loving guardian of the cookie forest.",
    buffs: [{ type: 'sacrificeMultiplier', value: 1.1 }],
  },
  {
    id: 'goldenGarden', name: "Golden Garden", rarity: 'epic', set: 'Grove', isOneTimeUse: false,
    cps: 12000, onClick: 2000, critRate: 0.05, critMultiplier: 5,
    description: "Nobody planted it, and nobody has seen it stop.",
    ability: "Grows while in your deck: all CPS +1% every 3 seconds, up to +100%.",
  },
  // Underworld
  {
    id: 'rain', name: "Rain", rarity: 'rare', set: 'Death Meadow', isOneTimeUse: false,
    cps: 1000, onClick: 120, critRate: 0.05, critMultiplier: 5,
    description: "Tears of sorrow that fall from the sky.",
  },
  {
    id: 'sorrow', name: "Sorrow", rarity: 'epic', set: '', isOneTimeUse: false,
    cps: 10000, onClick: 2000, critRate: 0.05, critMultiplier: 5,
    description: "A sorrowful angel that lives their life in mourning.",
    buffs: [{ type: 'sacrificeMultiplier', value: 1.1 }],
  },
  {
    id: 'skeleton', name: "Skeleton Clicker", rarity: 'common', set: 'Homestead', isOneTimeUse: false,
    cps: 2, onClick: 0.1, critRate: 0.05, critMultiplier: 5,
    description: "A spooky skeleton that clicks cookies for you.",
  },
  {
    id: 'berserker', name: "Berserker", rarity: 'epic', set: 'Infernal', isOneTimeUse: false,
    cps: 5000, onClick: 6000, critRate: 0.05, critMultiplier: 5,
    description: "Do not stop clicking. He will notice.",
    ability: "Each click adds rage: +2% click power, up to 50 stacks. Rage drains when you stop.",
  },
  {
    id: 'demonPrince', name: "Demon Prince", rarity: 'epic', set: 'Infernal', isOneTimeUse: false,
    cps: 12000, onClick: 5000, critRate: 0.05, critMultiplier: 5,
    description: "Works alone, and says so often.",
    ability: "Click power +60% for every empty unlocked deck slot.",
  },
  {
    id: 'demonLord', name: "Demon Lord", rarity: 'mythical', set: 'Infernal', isOneTimeUse: false,
    cps: 1000000, onClick: 200000, critRate: 0.05, critMultiplier: 5,
    description: "A demon lord who seeks eternal cookie dominion.",
    ability: "Feed it any card. A foiled one permanently strengthens its click buff by 20%.",
    buffs: [{ type: 'onClick', value: 1 }],
  },
  {
    id: 'fallenAngel', name: "Fallen Angel", rarity: 'legendary', set: '', isOneTimeUse: false,
    cps: 100000, onClick: 20000, critRate: 0.05, critMultiplier: 5,
    description: "An angel that has fallen from grace.",
    ability: "Feed it any card to absorb 10% of that card's output.",
    buffs: [{ type: 'sacrificeMultiplier', value: 1.1 }],
  },
  {
    id: 'emberAngel', name: "Ember Angel", rarity: 'rare', set: '', isOneTimeUse: false,
    cps: 800, onClick: 250, critRate: 0.05, critMultiplier: 5,
    description: "She gave up heaven for a small warm fire.",
    ability: "The cards on both sides of it gain +15% crit chance.",
  },
  {
    id: 'vengeance', name: "Vengeance", rarity: 'epic', set: 'Death Meadow', isOneTimeUse: false,
    cps: 5000, onClick: 2000, critRate: 0.05, critMultiplier: 5,
    description: "The wrath of the forsaken.",
  },
  {
    id: 'destruction', name: "Destruction", rarity: 'epic', set: 'Death Meadow', isOneTimeUse: false,
    cps: 10000, onClick: 1500, critRate: 0.05, critMultiplier: 5,
    description: "The destroyer of worlds.",
  },
  {
    id: 'afterlife', name: "Afterlife", rarity: 'epic', set: '', isOneTimeUse: false,
    cps: 15000, onClick: 2500, critRate: 0.05, critMultiplier: 5,
    description: "Every crumb ends up here eventually.",
    ability: "Recycled cards leave souls behind. All CPS +1% per soul, up to 100.",
  },
];

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(CARDS.map(c => [c.id, c]));
