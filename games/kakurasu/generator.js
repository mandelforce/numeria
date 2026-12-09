// Kakurasu generator.
// Shade random cells, read off the row and column clues, then check the solver. If the clues allow several
// answers, a cell where two answers differ becomes a given (shaded or empty) and the check repeats, which always
// ends with exactly one solution. Easier levels get a few extra givens.

import { createRng } from '../../utils/random.js';
import { searchKakurasu } from './solver.js';

const CONFIG = {
  easy: { n: 4, extra: 3, maxGivens: 8 },
  medium: { n: 5, extra: 2, maxGivens: 9 },
  hard: { n: 6, extra: 1, maxGivens: 10 },
  expert: { n: 7, extra: 0, maxGivens: 11 },
};

export function generateKakurasu(level, seed) {
  const { n, extra, maxGivens } = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);

  for (let attempt = 0; attempt < 400; attempt++) {
    const solution = Array.from({ length: n * n }, () => (rng() < 0.5 ? 1 : 0));
    const rowClues = Array.from({ length: n }, (_, r) => {
      let s = 0;
      for (let c = 0; c < n; c++) if (solution[r * n + c]) s += c + 1;
      return s;
    });
    const colClues = Array.from({ length: n }, (_, c) => {
      let s = 0;
      for (let r = 0; r < n; r++) if (solution[r * n + c]) s += r + 1;
      return s;
    });
    if ([...rowClues, ...colClues].some((s) => s === 0)) continue; // every line has something to find

    const known = new Array(n * n).fill(-1);
    let givens = 0;
    for (;;) {
      const found = [];
      searchKakurasu(n, rowClues, colClues, known, 2, (s) => found.push(s));
      if (found.length < 2) break;
      const other = found.find((s) => s.some((v, i) => v !== solution[i]));
      const differ = [];
      other.forEach((v, i) => v !== solution[i] && known[i] === -1 && differ.push(i));
      const i = differ[Math.floor(rng() * differ.length)];
      known[i] = solution[i];
      if (++givens > maxGivens) break;
    }
    if (givens > maxGivens) continue;

    const free = [];
    known.forEach((v, i) => v === -1 && free.push(i));
    for (let k = 0; k < extra && free.length; k++) {
      const i = free.splice(Math.floor(rng() * free.length), 1)[0];
      known[i] = solution[i];
    }
    return { n, rowClues, colClues, givens: known, solution };
  }
  throw new Error('Kakurasu generator could not build a puzzle');
}
