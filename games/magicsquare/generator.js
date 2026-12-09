// Magic Square generator.
// Find a random magic square, then add given cells until the solver finds exactly one solution. Each added given is a
// cell where two different solutions disagree, so it always makes progress. Then givens are taken away one at a time
// while the puzzle stays unique, which leaves the fewest. Easier levels get a few back.

import { createRng, shuffle } from '../../utils/random.js';
import { searchMagic } from './solver.js';

const CONFIG = {
  easy: { n: 3, extra: 2 },
  medium: { n: 3, extra: 0 },
  hard: { n: 4, extra: 3 },
  expert: { n: 4, extra: 0 },
};
const BUDGET = 80000;

export function generateMagic(level, seed) {
  const { n, extra } = CONFIG[level] || CONFIG.easy;
  const total = n * n;
  const rng = createRng(seed);

  for (let attempt = 0; attempt < 20; attempt++) {
    let solution = null;
    searchMagic(new Array(total).fill(0), n, 1, (s) => { solution = s; }, Infinity, rng);
    const givens = new Array(total).fill(0);
    for (;;) {
      const found = [];
      const res = searchMagic(givens, n, 2, (s) => found.push(s), BUDGET);
      if (res < 0) {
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
    for (const i of shuffle(Array.from({ length: total }, (_, k) => k), rng)) {
      if (!givens[i]) continue;
      const saved = givens[i];
      givens[i] = 0;
      if (searchMagic(givens, n, 2, null, BUDGET) !== 1) givens[i] = saved;
    }
    const open = [];
    givens.forEach((v, i) => !v && open.push(i));
    for (let k = 0; k < extra && open.length; k++) {
      const i = open.splice(Math.floor(rng() * open.length), 1)[0];
      givens[i] = solution[i];
    }
    return { n, givens, solution };
  }
  throw new Error('Magic Square generator could not build a puzzle');
}
