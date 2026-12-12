// map.js — generates the branching sea-chart: RUN.floors rows of nodes
// stitched by sailing lanes, ending in the boss room. Paths are carved
// first (so a route to the boss always exists), then node types are dealt
// with pacing rules: gentle first row, a treasure mid-chart, rest sites
// before the boss, elites never on row 1.

import { RUN } from './config.js';

export const NODE_TYPES = {
  battle: { label: 'Battle', icon: 'swords' },
  elite: { label: 'Elite', icon: 'skull' },
  rest: { label: 'Harbour Rest', icon: 'anchor' },
  shop: { label: 'Chandler', icon: 'coin' },
  event: { label: 'Strange Waters', icon: 'question' },
  treasure: { label: 'Sunken Cache', icon: 'chest' },
  boss: { label: 'The Hollow Lighthouse', icon: 'lighthouse' },
};

export function generateMap(rng) {
  const rows = RUN.floors;
  const cols = RUN.mapCols;
  // Carve 5 wandering paths from row 0 to the top; nodes on any path exist.
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
  const nodeAt = (r, c) => {
    if (!grid[r][c]) {
      grid[r][c] = { id: `n${r}-${c}`, row: r, col: c, type: 'battle', next: [], prev: [] };
    }
    return grid[r][c];
  };
  for (let p = 0; p < 5; p++) {
    let col = rng.int(0, cols - 1);
    let prev = nodeAt(0, col);
    for (let r = 1; r < rows; r++) {
      col = Math.max(0, Math.min(cols - 1, col + rng.int(-1, 1)));
      const node = nodeAt(r, col);
      if (!prev.next.includes(node.id)) prev.next.push(node.id);
      if (!node.prev.includes(prev.id)) node.prev.push(prev.id);
      prev = node;
    }
  }
  const nodes = [];
  const byId = {};
  for (const row of grid) for (const n of row) if (n) { nodes.push(n); byId[n.id] = n; }

  // Boss room: every top-row node sails into it.
  const boss = { id: 'boss', row: rows, col: Math.floor(cols / 2), type: 'boss', next: [], prev: [] };
  for (const n of nodes.filter((n) => n.row === rows - 1)) {
    n.next.push('boss');
    boss.prev.push(n.id);
  }
  nodes.push(boss);
  byId.boss = boss;

  assignTypes(rng, nodes, rows);
  return { nodes, byId, rows };
}

function assignTypes(rng, nodes, rows) {
  for (const n of nodes) {
    if (n.type === 'boss') continue;
    const r = n.row;
    if (r === 0) { n.type = 'battle'; continue; }              // gentle start
    if (r === rows - 1) { n.type = 'rest'; continue; }          // breathe before the boss
    if (r === Math.floor(rows / 2)) { n.type = 'treasure'; continue; }
    const roll = rng.next();
    if (roll < 0.45) n.type = 'battle';
    else if (roll < 0.57) n.type = r >= 4 ? 'elite' : 'battle';
    else if (roll < 0.69) n.type = 'event';
    else if (roll < 0.81) n.type = 'rest';
    else if (roll < 0.92) n.type = 'shop';
    else n.type = 'battle';
  }
  // No two shops/rest in a row on the same lane feels dead; soften repeats.
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    if ((n.type === 'shop' || n.type === 'rest') &&
        n.prev.some((id) => byId[id] && byId[id].type === n.type)) {
      n.type = 'battle';
    }
  }
}

// Nodes the player may sail to next from the current position
// (position null = still at the harbour, any row-0 node).
export function reachable(map, currentId) {
  if (!currentId) return map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  return map.byId[currentId] ? [...map.byId[currentId].next] : [];
}

// True if some route from the harbour reaches the boss (test invariant).
export function hasBossPath(map) {
  const seen = new Set();
  const queue = map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  while (queue.length) {
    const id = queue.pop();
    if (id === 'boss') return true;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = map.byId[id];
    if (node) queue.push(...node.next);
  }
  return false;
}
