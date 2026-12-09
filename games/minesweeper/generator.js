// Minesweeper generator: scatter mines away from a starting cell, open the area around it,
// and keep the board only if logic alone can finish it. No guessing, ever.

import { createRng, shuffle } from '../../utils/random.js';
import { neighborsOf, numbersOf, floodFrom, logicSolveMines } from './solver.js';

const CONFIG = {
  easy: { n: 8, mines: 9, advanced: false },
  medium: { n: 9, mines: 13, advanced: true },
  hard: { n: 10, mines: 19, advanced: true },
  expert: { n: 10, mines: 23, advanced: true },
};

export function generateMinesweeper(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  const nb = neighborsOf(n);
  for (let attempt = 0; attempt < 3000; attempt++) {
    const first = Math.floor(rng() * n * n);
    const banned = new Set([first, ...nb[first]]);
    const pool = shuffle(Array.from({ length: n * n }, (_, k) => k).filter((k) => !banned.has(k)), rng);
    const mines = new Array(n * n).fill(0);
    for (const i of pool.slice(0, cfg.mines)) mines[i] = 1;
    const nums = numbersOf(mines, n);
    const start = floodFrom(first, nums, n, () => false);
    if (logicSolveMines(mines, n, start, cfg.advanced).solved) return { n, count: cfg.mines, mines, start };
  }
  throw new Error('Minesweeper generator could not build a puzzle');
}
