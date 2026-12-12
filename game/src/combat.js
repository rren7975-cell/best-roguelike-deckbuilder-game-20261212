// combat.js — battle rules: draw, energy, playing cards, statuses, enemy
// intents and the enemy turn. Pure logic over G.battle (no DOM); every
// visible consequence is reported through G.onFx so render.js can float
// damage numbers and shake sprites. That split is what lets the headless
// test simulate thousands of battles in Node.

import { RUN } from './config.js';
import { cardDef, cardFx, cardCost } from './cards.js';
import { ENEMY_BY_ID } from './enemies.js';
import { POTION_BY_ID } from './relics.js';
import { G, hasRelic } from './state.js';

function fx(type, data = {}) { G.onFx(type, data); }
function log(msg) { G.log.push(msg); if (G.log.length > 60) G.log.shift(); }

export function spawnEnemy(id, floor) {
  const def = ENEMY_BY_ID[id];
  const scale = def.tier >= 10 ? 1 : 1 + Math.max(0, floor - 1) * 0.03;
  const hp = Math.round(G.rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    id, name: def.name, shape: def.shape, hue: def.hue,
    hp, maxHp: hp, block: 0,
    str: 0, vuln: 0, weak: 0, brine: 0, ink: 0,
    moveIdx: G.rng.int(0, def.moves.length - 1),
    phase2: false, flash: 0,
  };
}

export function intentOf(enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  const moves = enemy.phase2 && def.phase2 ? def.phase2 : def.moves;
  return moves[enemy.moveIdx % moves.length];
}

export function startBattle(enemyIds, kind) {
  const floor = G.position ? G.map.byId[G.position].row + 1 : 1;
  const b = {
    kind, floor, turn: 0, over: null,
    enemies: enemyIds.map((id) => spawnEnemy(id, floor)),
    drawPile: G.rng.shuffle([...G.deck]),
    hand: [], discard: [], exhaustPile: [],
    energy: 0, maxEnergy: RUN.baseEnergy,
    block: 0, str: 0, dex: 0, vuln: 0, weak: 0, brine: 0,
    tide: 0, powers: {}, cardsPlayed: 0, attacksPlayed: 0,
    firstTideUsed: false, tailwindUsed: false,
  };
  G.battle = b;
  // Opening relic / passive hooks.
  if (hasRelic('barnacleshield')) b.block += 8;
  if (hasRelic('stormbottle')) b.str += 1;
  if (hasRelic('tidepearl')) b.tide += 3;
  if (hasRelic('sirenconch')) for (const e of b.enemies) e.weak += 1;
  if (G.hero.id === 'ivo') for (const e of b.enemies) e.ink += 2;
  log(kind === 'boss' ? 'The Hollow Lighthouse turns its light on you.'
    : kind === 'elite' ? 'An elite horror blocks the lane!'
    : 'Reef-spirits rise from the swell.');
  startTurn(true);
}

function startTurn(first = false) {
  const b = G.battle;
  b.turn++;
  G.stats.turns++;
  b.cardsPlayed = 0;
  b.attacksPlayed = 0;
  b.firstTideUsed = false;
  b.tailwindUsed = false;
  // Brine ticks on you, then statuses decay.
  if (b.brine > 0) { hurtPlayer(b.brine, 'brine'); b.brine--; }
  if (b.vuln > 0) b.vuln--;
  if (b.weak > 0) b.weak--;
  if (!first) b.block = hasRelic('ironanchor') ? Math.min(b.block, 5) : 0;
  b.maxEnergy = RUN.baseEnergy + (first && hasRelic('goldenastrolabe') ? 1 : 0);
  b.energy = b.maxEnergy;
  // Powers.
  if (b.powers.sailcloth) gainBlock(b.powers.sailcloth);
  if (b.powers.stormglass) { b.str += b.powers.stormglass; fx('buff', { who: 'hero', text: `+${b.powers.stormglass} STR` }); }
  let draw = RUN.handSize + (b.powers.perfectchart || 0);
  if (first && hasRelic('brasscompass')) draw += 1;
  drawCards(draw);
  fx('banner', { text: `Turn ${b.turn}` });
  checkOver();
}

export function drawCards(n) {
  const b = G.battle;
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= RUN.maxHand) break;
    if (b.drawPile.length === 0) {
      if (b.discard.length === 0) break;
      b.drawPile = G.rng.shuffle(b.discard);
      b.discard = [];
      log('Discard shuffled back into the draw pile.');
    }
    b.hand.push(b.drawPile.pop());
  }
}

function gainBlock(n) {
  const b = G.battle;
  const total = n + b.dex;
  b.block += total;
  fx('block', { who: 'hero', amount: total });
}

function hurtPlayer(amount, source = 'attack') {
  const b = G.battle;
  let dmg = amount;
  if (source === 'attack' && b.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(b.block, dmg);
  b.block -= blocked;
  const through = dmg - blocked;
  if (through > 0) {
    G.hp -= through;
    fx('damage', { who: 'hero', amount: through });
  } else if (dmg > 0) {
    fx('blocked', { who: 'hero', amount: dmg });
  }
  if (G.hp <= 0) { G.hp = 0; b.over = 'lose'; }
  return through;
}

// Damage one enemy; returns HP actually lost. Ink and Vulnerable apply here
// so every source (cards, brine, potions) agrees.
export function hurtEnemy(enemy, base, opts = {}) {
  const b = G.battle;
  let dmg = base;
  if (opts.attack) {
    dmg += enemy.ink;
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  enemy.flash = 1;
  fx(through > 0 ? 'damage' : 'blocked', { who: enemy, amount: through > 0 ? through : dmg });
  if (enemy.hp <= 0 && b.enemies.includes(enemy)) {
    b.enemies.splice(b.enemies.indexOf(enemy), 1);
    G.stats.slain++;
    if (b.kind === 'elite') G.stats.elites++;
    fx('death', { who: enemy });
    log(`${enemy.name} dissolves into foam.`);
  }
  checkOver();
  return through;
}

function checkOver() {
  const b = G.battle;
  if (!b || b.over) return;
  if (G.hp <= 0) b.over = 'lose';
  else if (b.enemies.length === 0) b.over = 'win';
}

export function canPlay(inst) {
  const b = G.battle;
  return b && !b.over && cardCost(inst) <= b.energy;
}

// Play hand[handIdx] at enemies[targetIdx] (target ignored for self/all).
export function playCard(handIdx, targetIdx = 0) {
  const b = G.battle;
  if (!b || b.over) return false;
  const inst = b.hand[handIdx];
  if (!inst || !canPlay(inst)) return false;
  const def = cardDef(inst);
  const fxBag = cardFx(inst);
  b.energy -= cardCost(inst);
  b.hand.splice(handIdx, 1);
  b.cardsPlayed++;
  if (def.type === 'attack') b.attacksPlayed++;
  log(`Played ${def.name}${inst.up ? '+' : ''}.`);
  fx('play', { card: inst });

  const tideBonus = b.tide;
  const targets = def.target === 'all' ? [...b.enemies]
    : def.target === 'enemy' ? [b.enemies[targetIdx] || b.enemies[0]].filter(Boolean)
    : [];

  // Attacks (including specials) resolve hit by hit.
  let hits = fxBag.hits || 1;
  if (fxBag.special === 'flurry') hits = Math.max(1, Math.min(5, b.cardsPlayed));
  let baseDmg = specialDamage(fxBag);
  if (fxBag.special === 'execute' && targets[0] && targets[0].vuln > 0) baseDmg *= 2;
  if (baseDmg !== null) {
    for (const enemy of targets) {
      for (let h = 0; h < hits && b.enemies.includes(enemy); h++) {
        let dmg = baseDmg + b.str + (h === 0 ? tideBonus : 0);
        if (b.weak > 0) dmg = Math.floor(dmg * 0.75);
        hurtEnemy(enemy, Math.max(0, dmg), { attack: true });
      }
      if (b.powers.inkwell) enemy.ink += b.powers.inkwell;
      if (hasRelic('inkpot') && b.attacksPlayed === 1) enemy.ink += 3;
    }
  }
  // Statuses land after damage so Vulnerable does not boost its own card.
  for (const enemy of targets) {
    if (!b.enemies.includes(enemy)) continue;
    if (fxBag.vuln) enemy.vuln += fxBag.vuln;
    if (fxBag.weak) enemy.weak += fxBag.weak;
    if (fxBag.brine) enemy.brine += fxBag.brine;
    if (fxBag.ink) enemy.ink += fxBag.ink;
  }
  if (fxBag.block) gainBlock(fxBag.block + (def.type === 'skill' ? tideBonus : 0));
  if (fxBag.str) b.str += fxBag.str;
  if (fxBag.dex) b.dex += fxBag.dex;
  if (fxBag.energy) b.energy += fxBag.energy;
  if (fxBag.heal) { G.hp = Math.min(G.maxHp, G.hp + fxBag.heal); fx('heal', { who: 'hero', amount: fxBag.heal }); }
  if (fxBag.draw) drawCards(fxBag.draw);
  if (fxBag.power) {
    b.powers[fxBag.power] = (b.powers[fxBag.power] || 0) + (fxBag.amt || 1);
    fx('buff', { who: 'hero', text: def.name });
  }
  // Tide is spent by this card, then this card may grant fresh Tide.
  b.tide = 0;
  if (fxBag.tide) {
    let tide = fxBag.tide;
    if (G.hero.id === 'mara' && !b.firstTideUsed) tide *= 2;
    b.firstTideUsed = true;
    b.tide += tide;
    fx('buff', { who: 'hero', text: `Tide ${b.tide}` });
  }
  // Sef's Tailwind.
  if (G.hero.id === 'sef' && b.cardsPlayed === 3 && !b.tailwindUsed) {
    b.tailwindUsed = true;
    b.str += 1;
    fx('buff', { who: 'hero', text: '+1 STR (Tailwind)' });
  }
  // Where does the card go?
  if (def.type === 'power' || fxBag.exhaust) {
    b.exhaustPile.push(inst);
    if (hasRelic('driftwoodcharm')) gainBlock(3);
  } else {
    b.discard.push(inst);
  }
  checkOver();
  return true;
}

function specialDamage(fxBag) {
  const b = G.battle;
  if (fxBag.special === 'riptide') return fxBag.base + b.tide * 3;
  if (fxBag.special === 'riposte') return b.block + (fxBag.plus || 0);
  if (fxBag.special === 'execute') return fxBag.base; // doubling below via vuln check
  if (fxBag.special === 'flurry') return fxBag.base;  // hits computed in playCard? see note
  return fxBag.dmg ?? null;
}

export function usePotion(slot) {
  const b = G.battle;
  const id = G.potions[slot];
  if (!b || b.over || !id) return false;
  const potion = POTION_BY_ID[id];
  G.potions[slot] = null;
  const f = potion.fx;
  if (f.energy) b.energy += f.energy;
  if (f.block) gainBlock(f.block);
  if (f.draw) drawCards(f.draw);
  if (f.str) b.str += f.str;
  if (f.heal) { G.hp = Math.min(G.maxHp, G.hp + f.heal); fx('heal', { who: 'hero', amount: f.heal }); }
  if (f.brineRandom && b.enemies.length) {
    const enemy = G.rng.pick(b.enemies);
    enemy.brine += f.brineRandom;
    fx('buff', { who: enemy, text: `Brine ${f.brineRandom}` });
  }
  log(`Drank ${potion.name}.`);
  checkOver();
  return true;
}

export function endTurn() {
  const b = G.battle;
  if (!b || b.over) return;
  // Discard hand (Retain stays, Ethereal exhausts).
  const keep = [];
  for (const inst of b.hand) {
    const f = cardFx(inst);
    if (f.retain) keep.push(inst);
    else if (f.ethereal) { b.exhaustPile.push(inst); if (hasRelic('driftwoodcharm')) gainBlock(3); }
    else b.discard.push(inst);
  }
  b.hand = keep;
  b.tide = 0;
  fx('banner', { text: 'Enemy turn' });
  enemyTurn();
  if (!b.over) startTurn();
}

function enemyTurn() {
  const b = G.battle;
  for (const enemy of [...b.enemies]) {
    if (b.over) return;
    if (!b.enemies.includes(enemy)) continue;
    // Brine ticks at the start of the enemy's turn.
    if (enemy.brine > 0) {
      const tick = enemy.brine * (hasRelic('brineheart') ? 2 : 1);
      enemy.brine--;
      hurtEnemy(enemy, tick, { attack: false });
      if (!b.enemies.includes(enemy)) continue;
    }
    enemy.block = 0;
    const move = intentOf(enemy);
    enemy.moveIdx++;
    act(enemy, move);
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    // Boss phase change.
    const def = ENEMY_BY_ID[enemy.id];
    if (def.phase2 && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2) {
      enemy.phase2 = true;
      enemy.moveIdx = 0;
      enemy.str += 2;
      fx('banner', { text: 'The light turns red!' });
      log('The Hollow Lighthouse cracks open. The light turns red.');
    }
  }
  checkOver();
}

function act(enemy, move) {
  const b = G.battle;
  fx('enemyAct', { who: enemy, move });
  if (move.kind === 'attack') {
    const hits = move.hits || 1;
    for (let h = 0; h < hits && !b.over; h++) {
      let dmg = move.dmg + enemy.str;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      hurtPlayer(Math.max(0, dmg), 'attack');
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.block;
    fx('block', { who: enemy, amount: move.block });
  } else if (move.kind === 'buff') {
    enemy.str += move.str;
    fx('buff', { who: enemy, text: `+${move.str} STR` });
  } else if (move.kind === 'debuff') {
    if (move.weak) b.weak += move.weak;
    if (move.vuln) b.vuln += move.vuln;
    if (move.brine) b.brine += move.brine;
    fx('debuff', { who: 'hero', move });
  } else if (move.kind === 'summon') {
    if (b.enemies.length < 3) {
      const ally = spawnEnemy(move.summon, b.floor);
      b.enemies.push(ally);
      fx('summon', { who: ally });
      log(`${enemy.name} calls a ${ally.name}!`);
    }
  } else if (move.kind === 'charge') {
    fx('buff', { who: enemy, text: 'Charging…' });
    log(`${enemy.name} is winding up something terrible.`);
  }
}
