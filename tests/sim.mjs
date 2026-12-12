// sim.mjs — headless logic test (Node, no DOM): content counts, map
// invariants across seeds, and full AI-played runs to prove win/lose are
// reachable and nothing crashes. Run: node tests/sim.mjs

import { CARDS, DRAFT_POOL, cardDef, cardCost } from '../game/src/cards.js';
import { ENEMIES, ELITES } from '../game/src/enemies.js';
import { RELICS } from '../game/src/relics.js';
import { HEROES } from '../game/src/heroes.js';
import { generateMap, hasBossPath } from '../game/src/map.js';
import { Rng } from '../game/src/rng.js';
import {
  G, newRun, enterNode, reachableIds, takeRewardCard, claimTreasure,
  restHeal, chooseEvent, leaveToMap,
} from '../game/src/state.js';
import { playCard, endTurn, intentOf, usePotion } from '../game/src/combat.js';
import { finishBattle } from '../game/src/state.js';

let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);
  if (!ok) failures++;
};

check('card pool >= 36 draftable', DRAFT_POOL.length >= 36, `(${DRAFT_POOL.length} draftable, ${CARDS.length} total)`);
check('enemies >= 12', ENEMIES.length >= 12, `(${ENEMIES.length})`);
check('elites >= 3', ELITES.length >= 3, `(${ELITES.length})`);
check('relics >= 12', RELICS.length >= 12, `(${RELICS.length})`);
check('heroes == 3, 10-card decks', HEROES.length === 3 && HEROES.every((h) => h.deck.length === 10));

let mapOk = 0;
for (let s = 0; s < 300; s++) {
  const map = generateMap(new Rng(`map-${s}`));
  if (hasBossPath(map) && map.nodes.some((n) => n.type === 'boss')) mapOk++;
}
check('map always reaches boss (300 seeds)', mapOk === 300, `(${mapOk}/300)`);

// Greedy captain: block big intents, otherwise hit the weakest enemy,
// prefer cheap cards first so energy is rarely wasted.
function fightBattle(rng) {
  let guard = 0;
  while (G.battle && !G.battle.over && guard++ < 400) {
    const b = G.battle;
    const incoming = b.enemies.reduce((sum, e) => {
      const m = intentOf(e);
      return sum + (m.kind === 'attack' ? (m.dmg + e.str) * (m.hits || 1) : 0);
    }, 0);
    let played = false;
    const order = b.hand.map((inst, i) => ({ inst, i }))
      .filter(({ inst }) => cardCost(inst) <= b.energy)
      .sort((a, z) => cardCost(a.inst) - cardCost(z.inst));
    for (const { inst, i } of order) {
      const def = cardDef(inst);
      const wantBlock = incoming > b.block + 4 && def.type === 'skill';
      const wantHit = def.type === 'attack' || def.type === 'power' || incoming <= b.block + 4;
      if (!wantBlock && !wantHit) continue;
      let target = 0;
      b.enemies.forEach((e, j) => { if (e.hp < b.enemies[target].hp) target = j; });
      if (playCard(i, target)) { played = true; break; }
    }
    if (!played) endTurn();
    if (G.hp < G.maxHp * 0.4) {
      const slot = G.potions.findIndex(Boolean);
      if (slot >= 0) usePotion(slot);
    }
  }
  return G.battle ? G.battle.over : null;
}

function playRun(seed, heroId) {
  const rng = new Rng(`ai-${seed}`);
  newRun(heroId, seed);
  let guard = 0;
  while (guard++ < 300) {
    if (G.screen === 'win' || G.screen === 'over') return G.screen;
    if (G.screen === 'map') {
      const options = reachableIds().map((id) => G.map.byId[id]);
      if (!options.length) return 'stuck-map';
      const hurt = G.hp < G.maxHp * 0.45;
      const pick = options.find((n) => hurt && n.type === 'rest') ||
        options.find((n) => n.type === 'treasure') ||
        options.find((n) => n.type === 'boss') ||
        rng.pick(options.filter((n) => n.type !== 'elite' || G.hp > G.maxHp * 0.7)) ||
        options[0];
      enterNode(pick.id);
    } else if (G.screen === 'battle') {
      const result = fightBattle(rng);
      if (result === 'win') finishBattle();
      else if (result === 'lose') { G.battle = null; G.screen = 'over'; }
      else return 'stuck-battle';
    } else if (G.screen === 'reward') {
      const rank = { rare: 3, uncommon: 2, common: 1 };
      const best = [...G.reward.cards].sort((a, z) => rank[cardDef(z).rarity] - rank[cardDef(a).rarity])[0];
      takeRewardCard(best);
    } else if (G.screen === 'treasure') claimTreasure();
    else if (G.screen === 'shop') leaveToMap();
    else if (G.screen === 'rest') { restHeal(); leaveToMap(); }
    else if (G.screen === 'event') { chooseEvent(0); leaveToMap(); }
    else return `stuck-${G.screen}`;
  }
  return 'stuck-guard';
}

const outcomes = {}; const floors = [];
const t0 = Date.now();
for (let s = 0; s < 200; s++) {
  const hero = HEROES[s % HEROES.length].id;
  const result = playRun(`run-${s}`, hero);
  outcomes[result] = (outcomes[result] || 0) + 1; floors.push(G.stats.floors);
}
console.log('run outcomes:', outcomes, 'avg floor', (floors.reduce((a,b)=>a+b,0)/floors.length).toFixed(1), `in ${Date.now() - t0}ms`);
check('no stuck runs', !Object.keys(outcomes).some((k) => k.startsWith('stuck')));
check('victory reachable', (outcomes.win || 0) > 0, `(${outcomes.win || 0} wins)`);
check('defeat reachable', (outcomes.over || 0) > 0, `(${outcomes.over || 0} deaths)`);

if (failures) { console.error(`${failures} failures`); process.exit(1); }
console.log('ALL TESTS PASSED');
