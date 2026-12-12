// relics.js — charted curios that bend a run. Effects are hooks checked by
// name in combat.js / state.js (hasRelic), so this file stays pure data.
// Potions live here too: one-shot bottles, three slots on the belt.

const R = (id, name, icon, text) => ({ id, name, icon, text });

export const RELICS = [
  R('tidepearl', 'Tide Pearl', 'pearl', 'Start each battle with Tide 3.'),
  R('inkpot', 'Travelling Inkpot', 'ink', 'Your first attack each battle applies 3 Ink.'),
  R('brasscompass', 'Brass Compass', 'compass', 'Draw 1 extra card on turn 1.'),
  R('saltkettle', 'Salt Kettle', 'kettle', 'Heal 2 HP after every battle.'),
  R('gildedsextant', 'Gilded Sextant', 'sextant', 'Gain 25% more gold.'),
  R('barnacleshield', 'Barnacle Shield', 'shield', 'Start each battle with 8 Block.'),
  R('stormbottle', 'Storm in a Bottle', 'bottle', 'Start each battle with 1 Strength.'),
  R('waxseal', 'Wax Seal of Passage', 'seal', 'Shop prices are 20% lower.'),
  R('coralcrown', 'Coral Crown', 'crown', 'Elites drop an extra relic.'),
  R('driftwoodcharm', 'Driftwood Charm', 'charm', 'Whenever you Exhaust a card, gain 3 Block.'),
  R('lanternofshoals', 'Lantern of Shoals', 'lantern', 'See one extra card choice after battles.'),
  R('ironanchor', 'Pocket Anchor', 'anchor', 'At end of turn, keep up to 5 Block.'),
  R('sirenconch', 'Siren Conch', 'conch', 'Enemies start battles with 1 Weak.'),
  R('captainslog', "Captain's Log", 'book', 'Rest sites also upgrade a random card.'),
  R('goldenastrolabe', 'Golden Astrolabe', 'star', 'Gain 1 max energy on turn 1 of each battle.'),
  R('brineheart', 'Brine Heart', 'heart', 'Brine on enemies ticks twice as hard.'),
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

const P = (id, name, icon, text, fx) => ({ id, name, icon, text, fx });

export const POTIONS = [
  P('gale', 'Gale Draught', 'wind', 'Gain 2 energy.', { energy: 2 }),
  P('iron', 'Iron Tonic', 'shield', 'Gain 12 Block.', { block: 12 }),
  P('venom', 'Brine Venom', 'flask', 'Apply 8 Brine to a random enemy.', { brineRandom: 8 }),
  P('swift', 'Swiftwater', 'wave', 'Draw 3 cards.', { draw: 3 }),
  P('might', 'Might of Tides', 'bolt', 'Gain 2 Strength.', { str: 2 }),
  P('mend', 'Mending Salts', 'heart', 'Heal 10 HP.', { heal: 10 }),
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
