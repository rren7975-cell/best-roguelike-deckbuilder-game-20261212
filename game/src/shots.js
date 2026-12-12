// shots.js — deterministic screenshot scenes (?shot=cover|map|reward|boss).
// Each scene builds a real run through the game's own state functions, then
// stages a representative mid-run moment (drafted deck, relics, statuses,
// intents) and freezes it: UI.shotMode stills the ambient animation so the
// headless camera catches a clean frame. Nothing here runs in normal play.

import { makeCard } from './cards.js';
import { G, newRun } from './state.js';
import { startBattle } from './combat.js';
import { UI, render } from './render.js';

// Pretend the voyage has reached `row`: mark a lane of visited nodes and
// stand on the last one, so floor tags and the chart path look earned.
function sailTo(row) {
  let node = G.map.nodes.find((n) => n.row === 0);
  const path = [node];
  while (node.row < row) {
    const next = G.map.byId[node.next[0]];
    if (!next) break;
    node = next;
    path.push(node);
  }
  G.visited = path.map((n) => n.id);
  G.position = node.id;
  G.stats.floors = node.row + 1;
  return node;
}

function stageCover(seed) {
  newRun('mara', seed);
  sailTo(4);
  G.hp = 58; G.gold = 143;
  G.relics = ['tidepearl', 'barnacleshield', 'saltkettle', 'lanternofshoals'];
  G.potions = ['gale', null, 'iron'];
  G.deck.push(makeCard('broadside'), makeCard('brineflask'), makeCard('harpoon', true),
    makeCard('crosscurrent'), makeCard('squall'));
  G.stats.slain = 9; G.stats.drafted = 5;
  startBattle(['coralsting', 'lanternfish'], 'battle');
  const b = G.battle;
  b.turn = 3; b.energy = 3; b.maxEnergy = 3; b.block = 9; b.tide = 6;
  b.hand = [makeCard('surge'), makeCard('broadside'), makeCard('brace'),
    makeCard('brineflask'), makeCard('harpoon', true)];
  b.drawPile = b.drawPile.slice(0, 8);
  b.discard = [makeCard('cutlass'), makeCard('cutlass'), makeCard('undertow'),
    makeCard('brace'), makeCard('spray'), makeCard('cutlass')];
  b.exhaustPile = [makeCard('readwind')];
  const [sting, fish] = b.enemies;
  sting.hp = 19; sting.maxHp = 32; sting.brine = 4; sting.vuln = 2; sting.moveIdx = 1; // attack 9
  fish.hp = 14; fish.maxHp = 23; fish.weak = 1; fish.ink = 3; fish.moveIdx = 2;      // attack 5x2
  G.screen = 'battle';
  G.log = ['Played Surge Sigil.', 'Tide 6 — your next card hits harder.', 'Coral Stinger is winding up.'];
}

function stageMap(seed) {
  newRun('ivo', seed);
  sailTo(6);
  G.hp = 49; G.gold = 187;
  G.relics = ['inkpot', 'gildedsextant', 'sirenconch'];
  G.potions = ['swift', null, null];
  G.deck.push(makeCard('inkstorm'), makeCard('markroute'), makeCard('whirlpool'),
    makeCard('deadreckoning'), makeCard('harpoonline', true), makeCard('fogbank'));
  G.stats.slain = 14; G.stats.drafted = 6; G.stats.elites = 1;
  G.screen = 'map';
}

function stageReward(seed) {
  newRun('sef', seed);
  sailTo(7);
  G.hp = 63; G.gold = 96;
  G.relics = ['brasscompass', 'stormbottle', 'driftwoodcharm'];
  G.potions = [null, 'might', null];
  G.deck.push(makeCard('tempest'), makeCard('ballast'), makeCard('squall'), makeCard('rigging'));
  G.reward = {
    gold: 34,
    cards: [makeCard('maelstrom'), makeCard('crosscurrent', true), makeCard('inkstorm')],
    relic: 'ironanchor', extraRelic: null, potion: 'venom', from: 'elite',
  };
  G.screen = 'reward';
}

function stageBoss(seed) {
  newRun('mara', seed);
  sailTo(14);
  G.position = 'boss';
  G.visited.push('boss');
  G.hp = 41; G.maxHp = 78; G.gold = 212;
  G.relics = ['tidepearl', 'barnacleshield', 'stormbottle', 'ironanchor', 'brineheart', 'goldenastrolabe'];
  G.potions = ['gale', 'mend', null];
  G.deck.push(makeCard('maelstrom'), makeCard('riptide', true), makeCard('kingtide'),
    makeCard('sailcloth'), makeCard('deepbrine'), makeCard('unsinkable'),
    makeCard('crosscurrent'), makeCard('squall', true), makeCard('harpoon', true));
  G.stats.slain = 31; G.stats.drafted = 9; G.stats.elites = 2; G.stats.floors = 15;
  startBattle(['hollowlighthouse'], 'boss');
  const b = G.battle;
  b.turn = 6; b.energy = 3; b.maxEnergy = 3; b.block = 14; b.str = 2; b.tide = 4;
  b.hand = [makeCard('riptide', true), makeCard('maelstrom'), makeCard('unsinkable'),
    makeCard('surge', true), makeCard('kingtide')];
  b.drawPile = b.drawPile.slice(0, 9);
  b.discard = [makeCard('cutlass'), makeCard('brace'), makeCard('squall', true),
    makeCard('crosscurrent'), makeCard('harpoon', true), makeCard('brace'), makeCard('spray')];
  b.exhaustPile = [makeCard('secondwind'), makeCard('patchsails')];
  const boss = b.enemies[0];
  boss.hp = 88; boss.phase2 = true; boss.moveIdx = 0; // attack 10x3
  boss.brine = 6; boss.ink = 4; boss.vuln = 2; boss.str = 3;
  G.screen = 'battle';
  G.log = ['The Hollow Lighthouse cracks open. The light turns red.', 'Brine eats at the masonry.'];
  UI.selected = 0; // Riptide+ raised, boss targeted
}

const SCENES = { cover: stageCover, map: stageMap, reward: stageReward, boss: stageBoss };

export function stageShot(name, seed) {
  const scene = SCENES[name];
  if (!scene) return false;
  UI.shotMode = true;
  scene(seed || '7');
  render();
  // Frozen combat feedback so the frame shows damage landing.
  if (name === 'boss') addFloater(830, 250, '-26', 'dmg');
  if (name === 'cover') addFloater(700, 240, '-11', 'dmg');
  return true;
}

function addFloater(x, y, text, cls) {
  const div = document.createElement('div');
  div.className = `floater ${cls}`;
  div.textContent = text;
  div.style.left = `${x}px`;
  div.style.top = `${y}px`;
  document.querySelector('#floaters').appendChild(div);
}
