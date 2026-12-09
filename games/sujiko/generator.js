// Sujiko generator.
// Shuffle 1..n², read off the circle sums, then add given cells until the solver finds exactly one solution.
// Each added given is a cell where two different solutions disagree, so it always makes progress. Then givens are
// taken away one at a time while the puzzle stays unique, which leaves the fewest. Easier levels get a few back.

import { createRng, shuffle } from '../../utils/random.js';
import { searchSujiko } from './solver.js';

const CONFIG = {
  easy: { n: 3, extra: 2 },
  medium: { n: 3, extra: 0 },
  hard: { n: 4, extra: 3 },
  expert: { n: 4, extra: 0 },
};
const BUDGET = 60000; // a search that needs more than this is treated as "not unique yet", which keeps generation fast

export function generateSujiko(level, seed) {
  const { n, extra } = CONFIG[level] || CONFIG.easy;
  const total = n * n;
  const rng = createRng(seed);

  for (let attempt = 0; attempt < 40; attempt++) {
    const solution = shuffle(Array.from({ length: total }, (_, i) => i + 1), rng);
    const circles = [];
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const i = r * n + c;
        circles.push(solution[i] + solution[i + 1] + solution[i + n] + solution[i + n + 1]);
      }
    }
    const givens = new Array(total).fill(0);
    // a few starting givens keep the first searches short on the bigger grid
    if (n > 3) for (const i of shuffle(Array.from({ length: total }, (_, k) => k), rng).slice(0, 3)) givens[i] = solution[i];
    for (;;) {
      const found = [];
      const res = searchSujiko(givens, n, circles, 2, (s) => found.push(s), BUDGET);
      if (res < 0) {
        // too hard to judge in budget: add a given at random and look again
        const open = givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        const i = open[Math.floor(rng() * open.length)];
        givens[i] = solution[i];
        continue;
      }
      if (found.length < 2) break;
      const other = found.find((s) => s.some((v, i) => v !== solution[i]));
      const differ = [];
      other.forEach((v, i) => v !== solution[i] && !givens[i] && differ.push(i));
      const i = differ[Math.floor(rng() * differ.length)];
      givens[i] = solution[i];
    }

    // fewest givens that still leave one solution
    for (const i of shuffle(Array.from({ length: total }, (_, k) => k), rng)) {
      if (!givens[i]) continue;
      const saved = givens[i];
      givens[i] = 0;
      if (searchSujiko(givens, n, circles, 2, null, BUDGET) !== 1) givens[i] = saved;
    }
    // easier levels get a few givens back
    const open = [];
    givens.forEach((v, i) => !v && open.push(i));
    for (let k = 0; k < extra && open.length; k++) {
      const i = open.splice(Math.floor(rng() * open.length), 1)[0];
      givens[i] = solution[i];
    }
    return { n, givens, circles, solution };
  }
  throw new Error('Sujiko generator could not build a puzzle');
}
