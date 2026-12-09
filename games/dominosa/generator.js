// Dominosa generator.
// 1. Cover the grid with a random set of dominoes (touching pairs of cells).
// 2. Give each domino a different pairing of two numbers from 0..n, in a random direction, so the whole set is used once.
// 3. Keep the grid only if the solver finds exactly one way to cover it. A random grid is unique only a few percent of the
//    time, but the solver is so quick that trying thousands is still instant.

import { createRng, shuffle } from '../../utils/random.js';
import { dims, searchDominosa } from './solver.js';

const CONFIG = { easy: 3, medium: 4, hard: 5, expert: 6 };

function randomTiling(rows, cols, rng) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const partner = new Array(rows * cols).fill(-1);
    let ok = true;
    for (let i = 0; i < rows * cols && ok; i++) {
      if (partner[i] >= 0) continue;
      const r = Math.floor(i / cols);
      const c = i % cols;
      const options = [];
      if (c < cols - 1 && partner[i + 1] < 0) options.push(i + 1);
      if (r < rows - 1 && partner[i + cols] < 0) options.push(i + cols);
      if (!options.length) ok = false;
      else {
        const j = options[Math.floor(rng() * options.length)];
        partner[i] = j;
        partner[j] = i;
      }
    }
    if (ok) return partner;
  }
  throw new Error('Dominosa generator could not tile the grid');
}

export function generateDominosa(level, seed) {
  const n = CONFIG[level] ?? CONFIG.easy;
  const { rows, cols } = dims(n);
  const rng = createRng(seed);
  const pairs = [];
  for (let a = 0; a <= n; a++) for (let b = a; b <= n; b++) pairs.push([a, b]);

  for (let attempt = 0; attempt < 40000; attempt++) {
    const partner = randomTiling(rows, cols, rng);
    const order = shuffle(pairs, rng);
    const numbers = new Array(rows * cols).fill(0);
    let k = 0;
    for (let i = 0; i < rows * cols; i++) {
      if (partner[i] <= i) continue;
      let [a, b] = order[k++];
      if (rng() < 0.5) [a, b] = [b, a];
      numbers[i] = a;
      numbers[partner[i]] = b;
    }
    if (searchDominosa(numbers, n, 2) === 1) return { n, rows, cols, numbers, solution: partner };
  }
  throw new Error('Dominosa generator could not build a puzzle');
}
