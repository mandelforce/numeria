// Cross Sums generator.
// Pick random digits and a random set of digits to keep, read off the row and column sums, then check the solver.
// If the puzzle has several answers, one cell where two answers differ is shown as a given (crossed out or kept)
// and the check repeats. That always ends with exactly one solution. Harder levels show fewer extra givens.

import { createRng } from '../../utils/random.js';
import { searchCross } from './solver.js';

const CONFIG = {
  easy: { n: 4, extra: 3, maxGivens: 7 },
  medium: { n: 5, extra: 2, maxGivens: 8 },
  hard: { n: 6, extra: 1, maxGivens: 9 },
  expert: { n: 7, extra: 0, maxGivens: 10 },
};

export function generateCross(level, seed) {
  const { n, extra, maxGivens } = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);

  for (let attempt = 0; attempt < 300; attempt++) {
    const digits = Array.from({ length: n * n }, () => 1 + Math.floor(rng() * 9));
    const solution = Array.from({ length: n * n }, () => (rng() < 0.42 ? 1 : 0)); // 1 = crossed out
    const rowKeeps = Array.from({ length: n }, (_, r) => solution.slice(r * n, r * n + n).filter((v) => !v).length);
    const colKeeps = Array.from({ length: n }, (_, c) => solution.filter((v, i) => i % n === c && !v).length);
    if ([...rowKeeps, ...colKeeps].some((k) => k === 0 || k === n)) continue; // every line keeps some and loses some
    const rowSums = Array.from({ length: n }, (_, r) => digits.reduce((s, d, i) => s + (Math.floor(i / n) === r && !solution[i] ? d : 0), 0));
    const colSums = Array.from({ length: n }, (_, c) => digits.reduce((s, d, i) => s + (i % n === c && !solution[i] ? d : 0), 0));

    const known = new Array(n * n).fill(-1);
    let givens = 0;
    for (;;) {
      const found = [];
      searchCross(digits, n, rowSums, colSums, known, 2, (s) => found.push(s));
      if (found.length < 2) break;
      const other = found.find((s) => s.some((v, i) => v !== solution[i]));
      const differ = [];
      other.forEach((v, i) => v !== solution[i] && known[i] === -1 && differ.push(i));
      const i = differ[Math.floor(rng() * differ.length)];
      known[i] = solution[i];
      if (++givens > maxGivens) break;
    }
    if (givens > maxGivens) continue;

    // easier levels get a few more givens as a head start
    const free = [];
    known.forEach((v, i) => v === -1 && free.push(i));
    for (let k = 0; k < extra && free.length; k++) {
      const i = free.splice(Math.floor(rng() * free.length), 1)[0];
      known[i] = solution[i];
    }
    return { n, digits, rowSums, colSums, givens: known, solution };
  }
  throw new Error('Cross Sums generator could not build a puzzle');
}
