// Skyscrapers generator.
// 1. Random Latin square (each height once per row and column).
// 2. Compute all 4n clues. If even all of them allow a second solution,
//    reveal heights where the solutions differ until there is one.
// 3. Remove clues one at a time in random order, keeping a removal only if the
//    puzzle stays unique (and, on easier levels, solvable by logic alone),
//    until the level's clue target is reached.

import { createRng, shuffle } from '../../utils/random.js';
import { cluesFor, searchSkyscrapers, logicSolveSkyscrapers } from './solver.js';

// n: grid size. keep: stop removing clues at this many (0 = as few as possible).
// logic: must be solvable without guessing (all levels use this).
const CONFIG = {
  easy: { n: 4, keep: 11, logic: true, attempts: 20 },
  medium: { n: 5, keep: 12, logic: true, attempts: 20 },
  hard: { n: 6, keep: 0, logic: true, attempts: 20 },
  expert: { n: 7, keep: 0, logic: true, attempts: 16 },
};
const BUDGET = 3000;
const SIDES = ['top', 'bottom', 'left', 'right'];

function latinSquare(n, rng) {
  const g = new Array(n * n).fill(0);
  const rowUsed = new Int32Array(n);
  const colUsed = new Int32Array(n);
  function rec(i) {
    if (i === n * n) return true;
    const r = Math.floor(i / n);
    const c = i % n;
    for (const v of shuffle(Array.from({ length: n }, (_, k) => k + 1), rng)) {
      const bit = 1 << v;
      if (rowUsed[r] & bit || colUsed[c] & bit) continue;
      g[i] = v;
      rowUsed[r] |= bit;
      colUsed[c] |= bit;
      if (rec(i + 1)) return true;
      rowUsed[r] &= ~bit;
      colUsed[c] &= ~bit;
    }
    g[i] = 0;
    return false;
  }
  rec(0);
  return g;
}

function acceptable(clues, n, givens, cfg) {
  if (cfg.logic) return logicSolveSkyscrapers(clues, n, givens).solved;
  return searchSkyscrapers(clues, n, givens, 2, null, BUDGET) === 1;
}

export function generateSkyscrapers(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const n = cfg.n;
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const solution = latinSquare(n, rng);
    const full = cluesFor(solution, n);
    const clues = { top: full.top.slice(), bottom: full.bottom.slice(), left: full.left.slice(), right: full.right.slice() };
    const givens = new Array(n * n).fill(0);

    // Step 2: make the full-clue puzzle acceptable, revealing heights if needed.
    let guard = 0;
    while (!acceptable(clues, n, givens, cfg) && guard++ < n * n) {
      let other = null;
      searchSkyscrapers(clues, n, givens, 2, (g) => {
        if (!other && g.some((v, i) => v !== solution[i])) other = g;
      }, BUDGET);
      let pick = -1;
      if (other) {
        const diff = [];
        for (let i = 0; i < n * n; i++) if (other[i] !== solution[i] && !givens[i]) diff.push(i);
        if (diff.length) pick = diff[Math.floor(rng() * diff.length)];
      }
      if (pick < 0) {
        // Unique but needs guessing: reveal a cell logic cannot settle.
        const { cand } = logicSolveSkyscrapers(clues, n, givens);
        const open = [];
        for (let i = 0; i < n * n; i++) if (!givens[i] && cand[i] !== 1 << solution[i]) open.push(i);
        if (!open.length) break;
        pick = open[Math.floor(rng() * open.length)];
      }
      givens[pick] = solution[pick];
    }
    if (!acceptable(clues, n, givens, cfg)) continue;

    // Step 3: remove clues while the puzzle stays acceptable.
    const slots = [];
    for (const side of SIDES) for (let k = 0; k < n; k++) slots.push([side, k]);
    let remaining = slots.length;
    for (const [side, k] of shuffle(slots, rng)) {
      if (remaining <= cfg.keep) break;
      const v = clues[side][k];
      clues[side][k] = 0;
      if (acceptable(clues, n, givens, cfg)) remaining--;
      else clues[side][k] = v;
    }

    const givenCount = givens.filter(Boolean).length;
    const candidate = { n, solution, clues, givens };
    if (givenCount === 0) return candidate;
    if (!best || givenCount < best.givenCount) best = { ...candidate, givenCount };
  }
  if (best) return { n: best.n, solution: best.solution, clues: best.clues, givens: best.givens };
  throw new Error('Skyscrapers generator could not build a puzzle');
}
