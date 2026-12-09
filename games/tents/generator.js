// Tents generator: scatter tents that do not touch, give each one a tree beside it,
// then keep the layout only if the row and column counts leave a single solution.

import { createRng, shuffle } from '../../utils/random.js';
import { layoutOf, searchTents, logicSolveTents } from './solver.js';

const CONFIG = {
  easy: { n: 6, density: 0.18, logic: true },
  medium: { n: 7, density: 0.2, logic: true },
  hard: { n: 8, density: 0.23, logic: true },
  expert: { n: 9, density: 0.25, logic: false },
};

export function generateTents(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < 600; attempt++) {
    const probe = new Array(n * n).fill(0);
    const { near, side } = layoutOf(probe, n);
    const tent = new Array(n * n).fill(0);
    const tree = new Array(n * n).fill(0);
    const target = Math.round(n * n * cfg.density);
    for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
      if (tent.reduce((a, v) => a + v, 0) >= target) break;
      if (tent[i] || tree[i] || near[i].some((j) => tent[j])) continue;
      const spots = shuffle(side[i].filter((j) => !tent[j] && !tree[j]), rng);
      if (!spots.length) continue;
      tent[i] = 1;
      tree[spots[0]] = 1;
    }
    const grid = tree;
    // A tent must not sit where a later tree landed.
    if (tent.some((v, i) => v && grid[i])) continue;
    const rowClues = Array.from({ length: n }, (_, r) => tent.slice(r * n, r * n + n).reduce((a, v) => a + v, 0));
    const colClues = Array.from({ length: n }, (_, c) => tent.reduce((a, v, i) => a + (i % n === c ? v : 0), 0));
    if (searchTents(grid, n, rowClues, colClues, 2, null, 20000) !== 1) continue;
    const result = { n, grid, rowClues, colClues, solution: tent };
    if (cfg.logic && !logicSolveTents(grid, n, rowClues, colClues).solved) {
      if (!fallback) fallback = result;
      continue;
    }
    return result;
  }
  if (fallback) return fallback;
  throw new Error('Tents generator could not build a puzzle');
}
