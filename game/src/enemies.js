// enemies.js — reef-spirits, tide-wraiths and worse. Each enemy is a body
// (hp range, silhouette, palette) plus an intent pattern it cycles through;
// the intent is always shown before it acts, so every turn is a planning
// puzzle. Move kinds: attack (dmg x hits), defend (block), buff (str),
// debuff (weak/vuln/brine on you), summon (call an ally), charge (wind up).
// `tier` gates which floors an enemy can appear on; elites and the boss sit
// apart with their own patterns (the boss changes pattern at half HP).

const E = (id, name, hp, tier, shape, hue, moves) =>
  ({ id, name, hp, tier, shape, hue, moves });

export const ENEMIES = [
  E('skitter', 'Reef Skitter', [18, 24], 1, 'crab', '#e76f51', [
    { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 4, hits: 2 }, { kind: 'defend', block: 6 },
  ]),
  E('gullwraith', 'Gull Wraith', [16, 21], 1, 'gull', '#e9e4d8', [
    { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 7 },
  ]),
  E('kelpling', 'Kelpling', [22, 28], 1, 'kelp', '#40916c', [
    { kind: 'defend', block: 8 }, { kind: 'attack', dmg: 6 }, { kind: 'buff', str: 2 },
  ]),
  E('barnacle', 'Barnacle Brute', [34, 42], 1, 'shell', '#8d6e63', [
    { kind: 'attack', dmg: 8 }, { kind: 'defend', block: 10 }, { kind: 'attack', dmg: 10 },
  ]),
  E('lanternfish', 'Lanternfish', [20, 26], 1, 'fish', '#f4a259', [
    { kind: 'debuff', vuln: 1 }, { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 5, hits: 2 },
  ]),
  E('saltshade', 'Salt Shade', [26, 33], 2, 'shade', '#a8dadc', [
    { kind: 'attack', dmg: 7 }, { kind: 'debuff', brine: 3 }, { kind: 'attack', dmg: 6, hits: 2 },
  ]),
  E('coralsting', 'Coral Stinger', [28, 35], 2, 'jelly', '#ef476f', [
    { kind: 'debuff', brine: 4 }, { kind: 'attack', dmg: 8 }, { kind: 'defend', block: 8 },
  ]),
  E('drownedchoir', 'Drowned Chorister', [30, 38], 2, 'shade', '#6d8ea0', [
    { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'debuff', weak: 2 },
  ]),
  E('hullborer', 'Hull Borer', [40, 50], 2, 'worm', '#bc6c25', [
    { kind: 'charge' }, { kind: 'attack', dmg: 15 }, { kind: 'attack', dmg: 8 }, { kind: 'defend', block: 12 },
  ]),
  E('mistral', 'Mistral Sprite', [24, 30], 2, 'sprite', '#90e0ef', [
    { kind: 'attack', dmg: 4, hits: 3 }, { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 8 },
  ]),
  E('anchorwight', 'Anchor Wight', [48, 58], 3, 'anchor', '#5e548e', [
    { kind: 'attack', dmg: 11 }, { kind: 'defend', block: 14 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'buff', str: 2 },
  ]),
  E('tidehowler', 'Tide Howler', [42, 52], 3, 'wolf', '#457b9d', [
    { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 9, hits: 2 }, { kind: 'attack', dmg: 12 },
  ]),
  E('glasssquid', 'Glass Squid', [38, 47], 3, 'squid', '#caf0f8', [
    { kind: 'attack', dmg: 6, hits: 3 }, { kind: 'debuff', brine: 5 }, { kind: 'defend', block: 10 },
  ]),
  E('reefcaller', 'Reef Caller', [36, 45], 3, 'kelp', '#2a9d8f', [
    { kind: 'summon', summon: 'skitter' }, { kind: 'attack', dmg: 8 }, { kind: 'buff', str: 3 },
  ]),
];

export const ELITES = [
  E('captainwreck', 'The Wreck Captain', [78, 88], 9, 'captain', '#9d4edd', [
    { kind: 'attack', dmg: 10 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 6, hits: 3 }, { kind: 'debuff', weak: 2 },
  ]),
  E('motherkelp', 'Mother of Kelp', [92, 104], 9, 'kelp', '#1b4332', [
    { kind: 'summon', summon: 'kelpling' }, { kind: 'attack', dmg: 12 }, { kind: 'defend', block: 16 }, { kind: 'debuff', brine: 5 },
  ]),
  E('bellringer', 'The Bellringer', [84, 96], 9, 'bell', '#e0a458', [
    { kind: 'charge' }, { kind: 'attack', dmg: 21 }, { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'debuff', vuln: 2 },
  ]),
];

export const BOSS = {
  id: 'hollowlighthouse',
  name: 'The Hollow Lighthouse',
  hp: [165, 165],
  tier: 10,
  shape: 'lighthouse',
  hue: '#f1fa8c',
  moves: [
    { kind: 'attack', dmg: 11, hits: 2 },
    { kind: 'debuff', weak: 2, vuln: 1 },
    { kind: 'summon', summon: 'gullwraith' },
    { kind: 'attack', dmg: 17 },
    { kind: 'defend', block: 18 },
  ],
  // Below half HP the light turns: harder hits, no more hiding.
  phase2: [
    { kind: 'attack', dmg: 8, hits: 3 },
    { kind: 'buff', str: 3 },
    { kind: 'attack', dmg: 23 },
    { kind: 'debuff', brine: 6 },
    { kind: 'attack', dmg: 12, hits: 2 },
  ],
};

export const ENEMY_BY_ID = Object.fromEntries(
  [...ENEMIES, ...ELITES, BOSS].map((e) => [e.id, e]),
);

// Which enemies can crew a battle on a given floor (1-based). Later floors
// unlock nastier tiers and bigger packs; scaling is in state.js.
export function encounterPool(floor) {
  const maxTier = floor <= 5 ? 1 : floor <= 10 ? 2 : 3;
  return ENEMIES.filter((e) => e.tier <= maxTier);
}
