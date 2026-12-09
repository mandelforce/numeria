// Light Up generator.
// 1. Scatter black cells and find a random valid bulb layout on the empty board.
// 2. Number the black cells from that layout; if the clues allow one solution, drop clues while it stays unique.
// Easier levels keep more clues and must be solvable without guessing.

import { createRng, shuffle } from '../../utils/random.js';
import { WHITE, BLACK, layoutOf, searchLightUp, logicSolveLightUp } from './solver.js';

const CONFIG = {
  easy: { n: 6, black: 0.2, keep: 0.7, logic: true },
  medium: { n: 7, black: 0.2, keep: 0.4, logic: true },
  hard: { n: 8, black: 0.2, keep: 0, logic: true },
  expert: { n: 9, black: 0.2, keep: 0, logic: false },
};

export function generateLightUp(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < 300; attempt++) {
    const grid = new Array(n * n).fill(WHITE);
    for (let i = 0; i < n * n; i++) if (rng() < cfg.black) grid[i] = BLACK;
    if (grid.filter((v) => v === BLACK).length < n * 2) continue;
    let bulbs = null;
    searchLightUp(grid, n, 1, (b) => { bulbs = Array.from(b); }, rng, 4000);
    if (!bulbs) continue;
    const solution = bulbs.map((v, i) => (grid[i] === WHITE && v === 1 ? 1 : 0));
    const { adj } = layoutOf(grid, n);
    const blacks = [];
    for (let i = 0; i < n * n; i++) {
      if (grid[i] === WHITE) continue;
      blacks.push(i);
      grid[i] = adj[i].filter((j) => solution[j]).length;
    }
    if (searchLightUp(grid, n, 2, null, null, 20000) !== 1) continue;
    for (const i of shuffle(blacks, rng)) {
      const keep = grid[i];
      grid[i] = BLACK;
      let ok = searchLightUp(grid, n, 2, null, null, 20000) === 1;
      if (ok && cfg.logic) ok = logicSolveLightUp(grid, n).solved;
      if (!ok || rng() < cfg.keep) grid[i] = keep;
    }
    if (cfg.logic && !logicSolveLightUp(grid, n).solved) {
      if (!fallback) fallback = { n, grid: grid.slice(), solution };
      continue;
    }
    return { n, grid, solution };
  }
  if (fallback) return fallback;
  throw new Error('Light Up generator could not build a puzzle');
}
