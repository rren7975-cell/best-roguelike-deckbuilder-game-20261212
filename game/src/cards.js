// cards.js — the full card pool as data. Combat interprets the fx bag:
//   dmg/hits   attack damage per hit        block   gain Block
//   draw       draw cards                   energy  gain energy
//   str/dex    gain Strength / Dexterity    vuln/weak/brine/ink  apply status
//   tide       next card this turn is stronger
//   heal/selfDmg, exhaust/ethereal/retain flags, power = lasting effect id,
//   special    one of the few hand-coded effects in combat.js.
// Card text is generated from fx, so the printed numbers can never drift
// from what the card actually does. `up` overrides fx when upgraded (+).

const C = (id, name, cost, type, rarity, target, motif, fx, up, kw = []) =>
  ({ id, name, cost, type, rarity, target, motif, fx, up, kw });

export const CARDS = [
  // ---- starter staples ----
  C('cutlass', 'Cutlass Stroke', 1, 'attack', 'starter', 'enemy', 'blade',
    { dmg: 6 }, { dmg: 9 }),
  C('brace', 'Brace the Hull', 1, 'skill', 'starter', 'self', 'shield',
    { block: 6 }, { block: 9 }, ['Block']),
  // ---- captain signatures ----
  C('surge', 'Surge Sigil', 1, 'attack', 'starter', 'enemy', 'wave',
    { dmg: 5, tide: 3 }, { dmg: 7, tide: 4 }, ['Tide']),
  C('undertow', 'Undertow', 1, 'skill', 'starter', 'enemy', 'wave',
    { weak: 2, block: 4 }, { weak: 3, block: 6 }, ['Weak', 'Block']),
  C('inkdart', 'Ink Dart', 0, 'attack', 'starter', 'enemy', 'ink',
    { dmg: 3, ink: 2 }, { dmg: 5, ink: 3 }, ['Ink']),
  C('chartguard', 'Chart Guard', 1, 'skill', 'starter', 'self', 'chart',
    { block: 6, retain: true }, { block: 9, retain: true }, ['Block', 'Retain']),
  C('gale', 'Twin Gale', 1, 'attack', 'starter', 'enemy', 'wind',
    { dmg: 4, hits: 2 }, { dmg: 6, hits: 2 }),
  C('staticveil', 'Static Veil', 1, 'skill', 'starter', 'self', 'bolt',
    { block: 3, str: 1 }, { block: 5, str: 2 }, ['Block', 'Strength']),

  // ---- commons ----
  C('harpoon', 'Harpoon Throw', 1, 'attack', 'common', 'enemy', 'harpoon',
    { dmg: 8 }, { dmg: 11 }),
  C('spray', 'Salt Spray', 1, 'attack', 'common', 'all', 'wave',
    { dmg: 4 }, { dmg: 6 }),
  C('brineflask', 'Brine Flask', 1, 'skill', 'common', 'enemy', 'flask',
    { brine: 4 }, { brine: 6 }, ['Brine']),
  C('netcast', 'Cast the Net', 1, 'attack', 'common', 'enemy', 'net',
    { dmg: 3, weak: 2 }, { dmg: 5, weak: 3 }, ['Weak']),
  C('sidestep', 'Sidestep', 1, 'skill', 'common', 'self', 'wind',
    { block: 7 }, { block: 10 }, ['Block']),
  C('readwind', 'Read the Wind', 0, 'skill', 'common', 'self', 'wind',
    { draw: 1 }, { draw: 2 }, ['Exhaust']),
  C('saltsting', 'Salt Sting', 0, 'attack', 'common', 'enemy', 'drop',
    { dmg: 3, brine: 2 }, { dmg: 4, brine: 3 }, ['Brine']),
  C('rigging', 'Check the Rigging', 1, 'skill', 'common', 'self', 'rope',
    { block: 4, draw: 1 }, { block: 7, draw: 1 }, ['Block']),
  C('broadside', 'Broadside', 2, 'attack', 'common', 'all', 'cannon',
    { dmg: 7 }, { dmg: 10 }),
  C('lunge', 'Boarding Lunge', 1, 'attack', 'common', 'enemy', 'blade',
    { dmg: 7, vuln: 1 }, { dmg: 9, vuln: 2 }, ['Vulnerable']),
  C('patchsails', 'Patch the Sails', 1, 'skill', 'common', 'self', 'sail',
    { heal: 4, exhaust: true }, { heal: 7, exhaust: true }, ['Exhaust']),
  C('keelhaul', 'Keelhaul', 2, 'attack', 'common', 'enemy', 'anchor',
    { dmg: 12 }, { dmg: 16 }),
  C('fogbank', 'Fog Bank', 1, 'skill', 'common', 'self', 'fog',
    { block: 9, ethereal: true }, { block: 13, ethereal: true }, ['Block', 'Ethereal']),
  C('markroute', 'Mark the Route', 1, 'skill', 'common', 'enemy', 'chart',
    { ink: 3, draw: 1 }, { ink: 4, draw: 1 }, ['Ink']),

  // ---- uncommons ----
  C('riptide', 'Riptide', 1, 'attack', 'uncommon', 'enemy', 'wave',
    { special: 'riptide', base: 4 }, { special: 'riptide', base: 7 }, ['Tide']),
  C('whirlpool', 'Whirlpool', 2, 'attack', 'uncommon', 'all', 'spiral',
    { dmg: 5, weak: 1 }, { dmg: 7, weak: 2 }, ['Weak']),
  C('deepbrine', 'Deep Brine', 2, 'skill', 'uncommon', 'enemy', 'flask',
    { brine: 8 }, { brine: 11 }, ['Brine']),
  C('sailcloth', 'Reinforced Sailcloth', 1, 'power', 'uncommon', 'self', 'sail',
    { power: 'sailcloth', amt: 2 }, { power: 'sailcloth', amt: 3 }, ['Power', 'Block']),
  C('stormglass', 'Stormglass Heart', 1, 'power', 'uncommon', 'self', 'bolt',
    { power: 'stormglass', amt: 1 }, { power: 'stormglass', amt: 1, innate: true }, ['Power', 'Strength']),
  C('inkwell', 'Bottomless Inkwell', 1, 'power', 'uncommon', 'self', 'ink',
    { power: 'inkwell', amt: 1 }, { power: 'inkwell', amt: 1, costDown: true }, ['Power', 'Ink']),
  C('tempest', 'Tempest Flurry', 2, 'attack', 'uncommon', 'enemy', 'wind',
    { dmg: 5, hits: 3 }, { dmg: 7, hits: 3 }),
  C('secondwind', 'Second Wind', 0, 'skill', 'uncommon', 'self', 'wind',
    { energy: 2, draw: 1, exhaust: true }, { energy: 2, draw: 2, exhaust: true }, ['Exhaust']),
  C('braceimpact', 'Brace for Impact', 2, 'skill', 'uncommon', 'self', 'shield',
    { block: 14 }, { block: 19 }, ['Block']),
  C('harpoonline', 'Harpoon Line', 1, 'attack', 'uncommon', 'enemy', 'harpoon',
    { dmg: 6, ink: 2 }, { dmg: 8, ink: 3 }, ['Ink']),
  C('squall', 'Squall Line', 1, 'attack', 'uncommon', 'all', 'bolt',
    { dmg: 3, vuln: 1 }, { dmg: 5, vuln: 1 }, ['Vulnerable']),
  C('ballast', 'Shift Ballast', 1, 'skill', 'uncommon', 'self', 'anchor',
    { block: 6, str: 1 }, { block: 9, str: 1 }, ['Block', 'Strength']),
  C('crosscurrent', 'Crosscurrent', 0, 'skill', 'uncommon', 'self', 'wave',
    { tide: 4 }, { tide: 6 }, ['Tide']),
  C('deadreckoning', 'Dead Reckoning', 1, 'skill', 'uncommon', 'self', 'chart',
    { draw: 3, exhaust: true }, { draw: 3 }, ['Exhaust']),
  C('riposte', 'Riposte', 1, 'attack', 'uncommon', 'enemy', 'blade',
    { special: 'riposte' }, { special: 'riposte', plus: 4 }, ['Block']),
  C('brineward', 'Brine Ward', 1, 'skill', 'uncommon', 'self', 'drop',
    { block: 5, dex: 1 }, { block: 8, dex: 1 }, ['Block', 'Dexterity']),

  // ---- rares ----
  C('maelstrom', 'Maelstrom', 3, 'attack', 'rare', 'all', 'spiral',
    { dmg: 13, vuln: 2 }, { dmg: 17, vuln: 3 }, ['Vulnerable']),
  C('leviathan', 'Leviathan Strike', 3, 'attack', 'rare', 'enemy', 'anchor',
    { dmg: 24 }, { dmg: 32 }),
  C('kingtide', 'King Tide', 2, 'skill', 'rare', 'self', 'wave',
    { energy: 2, draw: 2 }, { energy: 2, draw: 3 }),
  C('perfectchart', 'The Perfect Chart', 2, 'power', 'rare', 'self', 'chart',
    { power: 'perfectchart', amt: 1 }, { power: 'perfectchart', amt: 1, costDown: true }, ['Power']),
  C('saltcrown', 'Crown of Salt', 2, 'power', 'rare', 'self', 'crown',
    { str: 3, power: 'saltcrown', amt: 3 }, { str: 4, power: 'saltcrown', amt: 4 }, ['Power', 'Strength']),
  C('drownedbell', 'Toll the Drowned Bell', 2, 'skill', 'rare', 'all', 'bell',
    { brine: 6, weak: 2 }, { brine: 8, weak: 3 }, ['Brine', 'Weak']),
  C('inkstorm', 'Inkstorm', 2, 'attack', 'rare', 'enemy', 'ink',
    { dmg: 5, hits: 2, ink: 3 }, { dmg: 7, hits: 2, ink: 4 }, ['Ink']),
  C('unsinkable', 'Unsinkable', 2, 'skill', 'rare', 'self', 'shield',
    { block: 20, retain: true }, { block: 26, retain: true }, ['Block', 'Retain']),
  C('finalsounding', 'Final Sounding', 2, 'attack', 'rare', 'enemy', 'bell',
    { special: 'execute', base: 11 }, { special: 'execute', base: 15 }, ['Vulnerable']),
  C('stormsurge', 'Storm Surge', 1, 'attack', 'rare', 'enemy', 'bolt',
    { special: 'flurry', base: 4 }, { special: 'flurry', base: 6 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const DRAFT_POOL = CARDS.filter((c) => c.rarity !== 'starter');

// A card instance in a deck/hand: definition id + upgrade flag + uid.
let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, up: upgraded };
}
export function cardDef(inst) { return CARD_BY_ID[inst.id]; }
export function cardFx(inst) {
  const def = cardDef(inst);
  return inst.up ? { ...def.fx, ...def.up } : { ...def.fx };
}
export function cardCost(inst) {
  const fx = cardFx(inst);
  return Math.max(0, cardDef(inst).cost - (fx.costDown ? 1 : 0));
}
export function cardName(inst) {
  return cardDef(inst).name + (inst.up ? '+' : '');
}

// Printed rules text, generated from fx so numbers always match behavior.
export function describeFx(fx, def) {
  const parts = [];
  if (fx.special === 'riptide') parts.push(`Deal ${fx.base}, +3 per Tide.`);
  else if (fx.special === 'riposte') parts.push(`Deal damage equal to your Block${fx.plus ? ` + ${fx.plus}` : ''}.`);
  else if (fx.special === 'execute') parts.push(`Deal ${fx.base}. Double vs Vulnerable.`);
  else if (fx.special === 'flurry') parts.push(`Deal ${fx.base} per card played (max 5).`);
  else if (fx.dmg) {
    const hits = fx.hits || 1;
    const all = def.target === 'all' ? ' to ALL' : '';
    parts.push(hits > 1 ? `Deal ${fx.dmg} damage ${hits} times${all}.` : `Deal ${fx.dmg} damage${all}.`);
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.brine) parts.push(`Apply ${fx.brine} Brine.`);
  if (fx.ink) parts.push(`Apply ${fx.ink} Ink.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.str && !fx.power) parts.push(`Gain ${fx.str} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.tide) parts.push(`Tide ${fx.tide}: next card stronger.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} energy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.power === 'sailcloth') parts.push(`At the start of your turn, gain ${fx.amt} Block.`);
  if (fx.power === 'stormglass') parts.push('At the start of your turn, gain 1 Strength.');
  if (fx.power === 'inkwell') parts.push('Your attacks apply 1 Ink.');
  if (fx.power === 'perfectchart') parts.push('Draw 1 extra card each turn.');
  if (fx.power === 'saltcrown') parts.push(`Gain ${fx.amt} Strength.`);
  if (fx.retain) parts.push('Retain.');
  if (fx.ethereal) parts.push('Ethereal.');
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
export function cardText(inst) {
  return describeFx(cardFx(inst), cardDef(inst));
}
