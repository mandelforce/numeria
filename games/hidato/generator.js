// Hidato generator.
// 1. Walk a random path through every cell of the grid (always going to the neighbor with the fewest exits first).
// 2. Number the cells along the path, which gives a full solution.
// 3. Remove numbers one at a time, keeping 1 and the last number, and keep a removal only if the solver still
//    finds exactly one solution. Stop when the level's share of given numbers is reached.

import { createRng, shuffle } from '../../utils/random.js';
import { around, searchHidato } from './solver.js';

const CONFIG = {
  easy: { n: 5, keep: 0.5 },
  medium: { n: 6, keep: 0.42 },
  hard: { n: 7, keep: 0.36 },
  expert: { n: 8, keep: 0 }, // removes as many as stay unique
};
const BUDGET = 40000; // keeps generation fast on a phone; a removal that needs more search is simply not made

function randomPath(n, rng) {
  const total = n * n;
  for (let attempt = 0; attempt < 200; attempt++) {
    const order = new Array(total).fill(-1); // order[cell] = number - 1
    const start = Math.floor(rng() * total);
    let nodes = 0;
    const free = (j) => around(j, n).filter((x) => order[x] < 0).length;
    function rec(k, cur) {
      order[cur] = k;
      if (k === total - 1) return true;
      if (++nodes > 4000) return false;
      const options = shuffle(around(cur, n).filter((j) => order[j] < 0), rng).sort((a, b) => free(a) - free(b));
      for (const j of options) if (rec(k + 1, j)) return true;
      order[cur] = -1;
      return false;
    }
    if (rec(0, start)) return order.map((k) => k + 1);
  }
  throw new Error('Hidato generator could not build a path');
}

export function generateHidato(level, seed) {
  const { n, keep } = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const solution = randomPath(n, rng);
  const givens = solution.slice();
  const target = Math.round(n * n * keep);
  let count = n * n;
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => i), rng);
  for (const i of cells) {
    if (count <= target) break;
    if (solution[i] === 1 || solution[i] === n * n) continue;
    const saved = givens[i];
    givens[i] = 0;
    if (searchHidato(givens, n, 2, null, BUDGET) === 1) count--;
    else givens[i] = saved;
  }
  return { n, givens, solution };
}
