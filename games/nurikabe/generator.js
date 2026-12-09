// Nurikabe generator.
// 1. Start with all sea and turn cells into land, always keeping the sea connected, until no 2×2 sea block is left.
// 2. Each group of land is an island: put its size on one random cell.
// 3. Keep the layout if the clues alone give one solution (and, on easier levels, no guessing is needed).

import { createRng, shuffle } from '../../utils/random.js';
import { layoutOf, searchNurikabe, logicSolveNurikabe } from './solver.js';

const CONFIG = {
  easy: { n: 5, maxIsland: 5, logic: true },
  medium: { n: 6, maxIsland: 6, logic: true },
  hard: { n: 7, maxIsland: 7, logic: true },
  expert: { n: 8, maxIsland: 8, logic: false },
};

function seaConnected(sea, n, side) {
  let start = -1;
  let total = 0;
  for (let i = 0; i < n * n; i++) if (sea[i]) { total++; if (start < 0) start = i; }
  if (!total) return false;
  const seen = new Uint8Array(n * n);
  const stack = [start];
  seen[start] = 1;
  let found = 0;
  while (stack.length) {
    const i = stack.pop();
    found++;
    for (const j of side[i]) if (sea[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
  }
  return found === total;
}

function randomLayout(n, rng, maxIsland) {
  const probe = new Array(n * n).fill(0);
  const { side, blocks } = layoutOf(probe, n);
  const sea = new Array(n * n).fill(true);
  for (let guard = 0; guard < 400; guard++) {
    const full = blocks.filter((blk) => blk.every((j) => sea[j]));
    if (!full.length) break;
    const blk = full[Math.floor(rng() * full.length)];
    let done = false;
    for (const i of shuffle(blk, rng)) {
      sea[i] = false;
      if (seaConnected(sea, n, side)) { done = true; break; }
      sea[i] = true;
    }
    if (!done) return null;
  }
  if (blocks.some((blk) => blk.every((j) => sea[j]))) return null;
  // Island groups.
  const seen = new Array(n * n).fill(-1);
  const islands = [];
  for (let i = 0; i < n * n; i++) {
    if (sea[i] || seen[i] >= 0) continue;
    const cells = [i];
    seen[i] = islands.length;
    for (let k = 0; k < cells.length; k++) for (const j of side[cells[k]]) if (!sea[j] && seen[j] < 0) { seen[j] = islands.length; cells.push(j); }
    if (cells.length > maxIsland) return null;
    islands.push(cells);
  }
  return { sea, islands };
}

export function generateNurikabe(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < 400; attempt++) {
    const layout = randomLayout(n, rng, cfg.maxIsland);
    if (!layout) continue;
    const { sea, islands } = layout;
    if (islands.length < 3) continue;
    const solution = sea.map((v) => (v ? 1 : 0));
    for (let tries = 0; tries < 12; tries++) {
      const clues = new Array(n * n).fill(0);
      for (const cells of islands) clues[cells[Math.floor(rng() * cells.length)]] = cells.length;
      if (searchNurikabe(clues, n, 2, null, 20000) !== 1) continue;
      const result = { n, clues, solution };
      if (cfg.logic && !logicSolveNurikabe(clues, n).solved) {
        if (!fallback) fallback = result;
        continue;
      }
      return result;
    }
  }
  if (fallback) return fallback;
  throw new Error('Nurikabe generator could not build a puzzle');
}
