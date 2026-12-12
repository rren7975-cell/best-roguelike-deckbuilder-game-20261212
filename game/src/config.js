// config.js — every tuning knob for Salt & Sigils in one place: stage size,
// run shape, combat numbers, prices and rewards. Data files (cards, enemies,
// relics) hold their own numbers; anything shared lives here.

export const STAGE_W = 1280;
export const STAGE_H = 800;

export const RUN = {
  floors: 15,          // chart rows before the boss room
  mapCols: 7,          // columns a row of chart nodes can sit in
  startGold: 99,
  potionSlots: 3,
  handSize: 5,
  baseEnergy: 3,
  maxHand: 10,
};

export const REWARD = {
  battleGold: [10, 20],
  eliteGold: [25, 40],
  treasureGold: [30, 60],
  cardChoices: 3,
};

export const SHOP = {
  cardPrice: { common: 45, uncommon: 70, rare: 130 },
  relicPrice: [140, 190],
  potionPrice: [45, 65],
  removePrice: 75,     // grows by removeStep each use
  removeStep: 25,
};

export const REST = {
  healFrac: 0.3,       // of max HP
};

export const RARITY_WEIGHTS = [
  ['common', 62],
  ['uncommon', 30],
  ['rare', 8],
];

// Keyword glossary shown in tooltips and the help overlay.
export const KEYWORDS = {
  Block: 'Absorbs damage this turn. Fades at the start of your next turn.',
  Vulnerable: 'Takes 50% more damage from attacks. Loses 1 stack each turn.',
  Weak: 'Deals 25% less attack damage. Loses 1 stack each turn.',
  Strength: 'Each stack adds 1 damage to every attack hit.',
  Dexterity: 'Each stack adds 1 Block whenever you gain Block.',
  Brine: 'Poison of the deep: takes damage equal to stacks at turn start, then loses 1.',
  Ink: 'Marked in cartographer ink: each stack makes attacks against it deal +1.',
  Tide: 'The next card you play this turn gains +damage (attacks) or +Block (skills).',
  Exhaust: 'Removed from the battle after use instead of going to the discard pile.',
  Ethereal: 'Exhausts itself if still in hand at end of turn.',
  Retain: 'Stays in your hand at end of turn instead of being discarded.',
  Power: 'Played once; its effect lasts the whole battle.',
};
