// state.js — the run itself: one mutable G holding captain, deck, gold,
// relics, potions, chart position and (during a fight) the battle. Owns
// run setup, node entry, rewards, shop/event generation, score and the
// localStorage save. Combat rules live in combat.js; drawing in render.js.

import { RUN, REWARD, SHOP, REST, RARITY_WEIGHTS } from './config.js';
import { Rng } from './rng.js';
import { DRAFT_POOL, makeCard } from './cards.js';
import { HERO_BY_ID } from './heroes.js';
import { ENEMY_BY_ID, ELITES, BOSS, encounterPool } from './enemies.js';
import { RELICS, POTIONS } from './relics.js';
import { generateMap, reachable } from './map.js';
import { startBattle } from './combat.js';

export const G = {
  screen: 'title',        // title|map|battle|reward|shop|rest|event|treasure|over|win
  seed: '',
  rng: null,
  hero: null,
  hp: 0, maxHp: 0, gold: 0,
  deck: [], relics: [], potions: [],
  map: null, position: null, visited: [],
  battle: null,
  reward: null, shop: null, event: null, restMsg: '',
  removePrice: SHOP.removePrice,
  stats: null,
  log: [],
  onFx: () => {},         // render hooks floating numbers / shakes here
  muted: false,
  helpSeen: false,
};

export function hasRelic(id) { return G.relics.includes(id); }

export function newRun(heroId, seed) {
  const hero = HERO_BY_ID[heroId];
  G.seed = String(seed);
  G.rng = new Rng(G.seed);
  G.hero = hero;
  G.maxHp = hero.hp;
  G.hp = hero.hp;
  G.gold = RUN.startGold;
  G.deck = hero.deck.map((id) => makeCard(id));
  G.relics = [hero.relic];
  G.potions = [null, null, null];
  G.map = generateMap(G.rng.fork('chart'));
  G.position = null;
  G.visited = [];
  G.battle = null;
  G.removePrice = SHOP.removePrice;
  G.stats = { floors: 0, slain: 0, drafted: 0, goldEarned: 0, turns: 0, elites: 0 };
  G.log = [`${hero.name} sets sail. Seed ${G.seed}.`];
  G.screen = 'map';
  saveRun();
}

export function currentFloor() {
  if (!G.position) return 0;
  const node = G.map.byId[G.position];
  return node ? node.row + 1 : 0;
}

export function reachableIds() {
  return reachable(G.map, G.position);
}

// Sail into a node: routes to battle / shop / rest / event / treasure.
export function enterNode(id) {
  const node = G.map.byId[id];
  if (!node || !reachableIds().includes(id)) return false;
  G.position = id;
  G.visited.push(id);
  G.stats.floors = Math.max(G.stats.floors, node.row + 1);
  const floor = node.row + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(pickEncounter(node.type, floor), node.type);
    G.screen = 'battle';
  } else if (node.type === 'shop') {
    G.shop = makeShop();
    G.screen = 'shop';
  } else if (node.type === 'rest') {
    G.restMsg = '';
    G.screen = 'rest';
  } else if (node.type === 'event') {
    G.event = makeEvent();
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    const gold = gainGold(G.rng.int(REWARD.treasureGold[0], REWARD.treasureGold[1]));
    G.reward = { gold, cards: [], relic: rollRelic(), potion: null, from: 'treasure' };
    G.screen = 'treasure';
  }
  saveRun();
  return true;
}

function pickEncounter(kind, floor) {
  const rng = G.rng;
  if (kind === 'boss') return [BOSS.id];
  if (kind === 'elite') return [rng.pick(ELITES).id];
  const pool = encounterPool(floor);
  const count = floor <= 3 ? (rng.chance(0.45) ? 2 : 1)
    : floor <= 9 ? (rng.chance(0.25) ? 3 : rng.int(1, 2))
    : rng.int(2, 3);
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(rng.pick(pool).id);
  // Early floors: never open with a wall of three brutes.
  if (floor <= 2 && ids.length > 1 && ids.every((id) => ENEMY_BY_ID[id].hp[0] >= 30)) {
    ids[0] = 'skitter';
  }
  return ids;
}

export function gainGold(n) {
  const total = hasRelic('gildedsextant') ? Math.round(n * 1.25) : n;
  G.gold += total;
  G.stats.goldEarned += total;
  return total;
}

export function rollCardChoices(count) {
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 60) {
    const rarity = G.rng.weighted(RARITY_WEIGHTS);
    const pool = DRAFT_POOL.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const card = G.rng.pick(pool);
    seen.add(card.id);
    out.push(makeCard(card.id, G.rng.chance(0.12)));
  }
  return out;
}

export function rollRelic() {
  const pool = RELICS.filter((r) => !G.relics.includes(r.id));
  return pool.length ? G.rng.pick(pool).id : null;
}

export function rollPotion() {
  return G.rng.pick(POTIONS).id;
}

export function addPotion(id) {
  const slot = G.potions.indexOf(null);
  if (slot === -1) return false;
  G.potions[slot] = id;
  return true;
}

// Called by combat flow when a battle ends in victory.
export function finishBattle() {
  const b = G.battle;
  const kind = b.kind;
  G.battle = null;
  if (hasRelic('saltkettle')) G.hp = Math.min(G.maxHp, G.hp + 2);
  if (kind === 'boss') {
    G.screen = 'win';
    clearSave();
    return;
  }
  const goldRange = kind === 'elite' ? REWARD.eliteGold : REWARD.battleGold;
  const gold = gainGold(G.rng.int(goldRange[0], goldRange[1]));
  const choices = REWARD.cardChoices + (hasRelic('lanternofshoals') ? 1 : 0);
  G.reward = {
    gold,
    cards: rollCardChoices(choices),
    relic: kind === 'elite' ? rollRelic() : null,
    extraRelic: kind === 'elite' && hasRelic('coralcrown') ? rollRelic() : null,
    potion: G.rng.chance(0.4) ? rollPotion() : null,
    from: kind,
  };
  G.screen = 'reward';
  saveRun();
}

export function takeRewardCard(inst) {
  if (inst) {
    G.deck.push(inst);
    G.stats.drafted++;
  }
  claimRewardExtras();
  G.screen = 'map';
  saveRun();
}

function claimRewardExtras() {
  const r = G.reward;
  if (!r) return;
  for (const id of [r.relic, r.extraRelic]) {
    if (id && !G.relics.includes(id)) G.relics.push(id);
  }
  if (r.potion) addPotion(r.potion);
  G.reward = null;
}

export function claimTreasure() {
  claimRewardExtras();
  G.screen = 'map';
  saveRun();
}

// ---- shop ----
function makeShop() {
  const discount = hasRelic('waxseal') ? 0.8 : 1;
  const price = (n) => Math.max(1, Math.round(n * discount));
  const cards = rollCardChoices(5).map((inst) => ({
    inst,
    price: price(Math.round(SHOP.cardPrice[inst.id && rarityOf(inst)] * G.rng.int(90, 110) / 100)),
    sold: false,
  }));
  const relicId = rollRelic();
  return {
    cards,
    relic: relicId ? { id: relicId, price: price(G.rng.int(SHOP.relicPrice[0], SHOP.relicPrice[1])), sold: false } : null,
    potion: { id: rollPotion(), price: price(G.rng.int(SHOP.potionPrice[0], SHOP.potionPrice[1])), sold: false },
    removePrice: price(G.removePrice),
    removed: false,
  };
}
function rarityOf(inst) {
  const def = DRAFT_POOL.find((c) => c.id === inst.id);
  return def ? def.rarity : 'common';
}

export function buyShopCard(i) {
  const item = G.shop.cards[i];
  if (!item || item.sold || G.gold < item.price) return false;
  G.gold -= item.price;
  item.sold = true;
  G.deck.push(item.inst);
  G.stats.drafted++;
  saveRun();
  return true;
}
export function buyShopRelic() {
  const item = G.shop.relic;
  if (!item || item.sold || G.gold < item.price) return false;
  G.gold -= item.price;
  item.sold = true;
  G.relics.push(item.id);
  saveRun();
  return true;
}
export function buyShopPotion() {
  const item = G.shop.potion;
  if (!item || item.sold || G.gold < item.price || !addPotion(item.id)) return false;
  G.gold -= item.price;
  item.sold = true;
  saveRun();
  return true;
}
export function removeCardAt(deckIndex) {
  if (G.shop.removed || G.gold < G.shop.removePrice) return false;
  if (deckIndex < 0 || deckIndex >= G.deck.length) return false;
  G.gold -= G.shop.removePrice;
  G.deck.splice(deckIndex, 1);
  G.shop.removed = true;
  G.removePrice += SHOP.removeStep;
  saveRun();
  return true;
}

// ---- rest ----
export function restHeal() {
  const amt = Math.round(G.maxHp * REST.healFrac);
  G.hp = Math.min(G.maxHp, G.hp + amt);
  let msg = `You mend sails and wounds. +${amt} HP.`;
  if (hasRelic('captainslog')) {
    const plain = G.deck.filter((c) => !c.up);
    if (plain.length) {
      const c = G.rng.pick(plain);
      c.up = true;
      msg += ' The log inspires an upgrade.';
    }
  }
  G.restMsg = msg;
  saveRun();
  return msg;
}
export function restUpgrade(deckIndex) {
  const card = G.deck[deckIndex];
  if (!card || card.up) return false;
  card.up = true;
  G.restMsg = 'The card is re-inked, stronger than before.';
  saveRun();
  return true;
}

// ---- events: small choices with teeth ----
const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of the Ninth Wave',
    text: 'A barnacled shrine hums with the tide. An offering bowl waits, green with old coins.',
    choices: [
      { label: 'Offer 40 gold', hint: 'Gain a relic', can: () => G.gold >= 40,
        apply: () => { G.gold -= 40; const r = rollRelic(); if (r) G.relics.push(r); return r ? 'The wave accepts. Something glints in the bowl.' : 'The wave accepts, and gives back only calm.'; } },
      { label: 'Pray', hint: 'Heal 12 HP', can: () => true,
        apply: () => { G.hp = Math.min(G.maxHp, G.hp + 12); return 'Salt on your lips, strength in your knees. +12 HP.'; } },
      { label: 'Sail on', hint: 'Nothing happens', can: () => true, apply: () => 'You tip your hat to the ninth wave and go.' },
    ],
  },
  {
    id: 'wreck', title: 'A Fresh Wreck',
    text: 'A cargo brig, still settling. Crates bob in the swell; something moves below deck.',
    choices: [
      { label: 'Dive for cargo', hint: 'Gain 70 gold, lose 8 HP', can: () => true,
        apply: () => { gainGold(70); G.hp = Math.max(1, G.hp - 8); return 'Rich salvage, and a splintered rib for your trouble.'; } },
      { label: 'Search the cabin', hint: 'Draft a card', can: () => true,
        apply: () => { const c = rollCardChoices(1)[0]; G.deck.push(c); G.stats.drafted++; return 'A waterproof chart-case. Inside: a new sigil.'; } },
      { label: 'Leave it', hint: 'Nothing happens', can: () => true, apply: () => 'Some wrecks are warnings. You sail on.' },
    ],
  },
  {
    id: 'cartographer', title: 'The Other Cartographer',
    text: 'A rival chart-maker flags you down. "Trade you," she says. "One of yours, re-inked better. Or coin for coin."',
    choices: [
      { label: 'Trade charts', hint: 'Upgrade 2 random cards', can: () => true,
        apply: () => { const plain = G.rng.shuffle(G.deck.filter((c) => !c.up)); plain.slice(0, 2).forEach((c) => { c.up = true; }); return 'Her marginalia is infuriatingly good.'; } },
      { label: 'Sell a chart', hint: 'Gain 55 gold', can: () => true,
        apply: () => { gainGold(55); return 'She pays in clean coin and worse secrets.'; } },
      { label: 'Race her', hint: 'Lose 6 HP, gain a potion', can: () => true,
        apply: () => { G.hp = Math.max(1, G.hp - 6); addPotion(rollPotion()); return 'You lose the race and win a bottle. Fair.'; } },
    ],
  },
  {
    id: 'whale', title: 'The Charted Whale',
    text: 'A whale surfaces alongside, its back tattooed with coastlines no living sailor drew.',
    choices: [
      { label: 'Copy the tattoo', hint: 'Gain max HP +6', can: () => true,
        apply: () => { G.maxHp += 6; G.hp += 6; return 'The new coastline settles into your bones. +6 max HP.'; } },
      { label: 'Feed it charts', hint: 'Remove a card from your deck', can: () => G.deck.length > 5,
        apply: () => { const i = G.rng.int(0, G.deck.length - 1); G.deck.splice(i, 1); return 'It eats the page you hated most. Generous whale.'; } },
      { label: 'Wave politely', hint: 'Heal 6 HP', can: () => true,
        apply: () => { G.hp = Math.min(G.maxHp, G.hp + 6); return 'It waves back, somehow. +6 HP.'; } },
    ],
  },
];

function makeEvent() {
  const ev = G.rng.pick(EVENTS);
  return { ...ev, resolved: '' };
}
export function chooseEvent(i) {
  const choice = G.event.choices[i];
  if (!choice || !choice.can() || G.event.resolved) return;
  G.event.resolved = choice.apply();
  saveRun();
}

export function leaveToMap() {
  G.screen = 'map';
  saveRun();
}

export function score() {
  const s = G.stats;
  return s.floors * 100 + s.slain * 25 + s.elites * 150 + s.drafted * 10 +
    s.goldEarned + (G.screen === 'win' ? 1000 : 0) + Math.max(0, G.hp) * 2;
}

// ---- save / continue (browser only; guarded for headless tests) ----
const SAVE_KEY = 'salt-and-sigils-run';
export function saveRun() {
  try {
    if (typeof localStorage === 'undefined' || !G.hero) return;
    if (G.screen === 'battle' || G.screen === 'over' || G.screen === 'win') return;
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      seed: G.seed, heroId: G.hero.id, hp: G.hp, maxHp: G.maxHp, gold: G.gold,
      deck: G.deck, relics: G.relics, potions: G.potions,
      position: G.position, visited: G.visited, removePrice: G.removePrice,
      stats: G.stats, rngState: G.rng.state,
    }));
  } catch { /* storage unavailable: the run simply will not persist */ }
}
export function loadSave() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function continueRun() {
  const s = loadSave();
  if (!s) return false;
  newRun(s.heroId, s.seed);
  G.hp = s.hp; G.maxHp = s.maxHp; G.gold = s.gold;
  G.deck = s.deck; G.relics = s.relics; G.potions = s.potions;
  G.position = s.position; G.visited = s.visited;
  G.removePrice = s.removePrice; G.stats = s.stats;
  G.rng.state = s.rngState;
  G.screen = 'map';
  return true;
}
export function clearSave() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY);
  } catch { /* ignore */ }
}
