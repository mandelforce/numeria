// Binairo generator.
// 1. Build a random solved grid with the randomized solver.
// 2. Remove cells in random order, keeping a removal only if the puzzle stays
//    unique (and, on easier levels, solvable by deduction alone),
//    until the level's number of givens is reached.

import { createRng, shuffle } from '../../utils/random.js';
import { searchBinairo, logicSolveBinairo } from './solver.js';

// keep: stop removing at this fraction of cells given (0 = as few as possible).
const CONFIG = {
  easy: { n: 6, keep: 0.42, logic: true },
  medium: { n: 8, keep: 0.4, logic: true },
  hard: { n: 10, keep: 0.3, logic: false },
  expert: { n: 10, keep: 0, logic: false },
};
const BUDGET = 4000;

function acceptable(givens, n, cfg) {
  if (cfg.logic) return logicSolveBinairo(givens, n).solved;
  return searchBinairo(givens, n, 2, null, BUDGET) === 1;
}

export function generateBinairo(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const n = cfg.n;
  const rng = createRng(seed);

  let solution = null;
  for (let tries = 0; tries < 20 && !solution; tries++) {
    searchBinairo(new Array(n * n).fill(0), n, 1, (g) => { solution = g; }, 5000, rng);
  }
  if (!solution) throw new Error('Binairo generator could not build a grid');

  const givens = solution.slice();
  let remaining = n * n;
  const floor = Math.ceil(n * n * cfg.keep);
  for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
    if (remaining <= floor) break;
    const v = givens[i];
    givens[i] = 0;
    if (acceptable(givens, n, cfg)) remaining--;
    else givens[i] = v;
  }
  return { n, givens, solution };
}
