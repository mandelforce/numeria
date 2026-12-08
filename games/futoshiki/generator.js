// Futoshiki generator.
// 1. Random Latin square, with every neighboring pair turned into an inequality.
// 2. Reveal cells where a second solution differs until the puzzle is unique.
// 3. Remove inequalities one at a time in random order, keeping a removal only if
//    the puzzle stays unique (and solvable by logic alone), down to the level's target.
// 4. On harder levels, also try removing the revealed cells.

import { createRng, shuffle } from '../../utils/random.js';
import { searchFutoshiki, logicSolveFutoshiki } from './solver.js';

// keep: stop removing signs at this many (0 = as few as possible).
// seedGivens: cells revealed up front.
const CONFIG = {
  easy: { n: 4, keep: 8, seedGivens: 3, attempts: 20 },
  medium: { n: 5, keep: 11, seedGivens: 3, attempts: 20 },
  hard: { n: 6, keep: 0, seedGivens: 2, attempts: 20 },
  expert: { n: 7, keep: 0, seedGivens: 0, attempts: 20 },
};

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

const logicOk = (lt, n, givens) => logicSolveFutoshiki(lt, n, givens).solved;

export function generateFutoshiki(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const n = cfg.n;
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const solution = latinSquare(n, rng);
    const lt = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const i = r * n + c;
        if (c + 1 < n) lt.push(solution[i] < solution[i + 1] ? [i, i + 1] : [i + 1, i]);
        if (r + 1 < n) lt.push(solution[i] < solution[i + n] ? [i, i + n] : [i + n, i]);
      }
    }
    const givens = new Array(n * n).fill(0);
    for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng).slice(0, cfg.seedGivens)) givens[i] = solution[i];

    // Reveal cells until logic alone solves it with every sign in place.
    let guard = 0;
    while (!logicOk(lt, n, givens) && guard++ < n * n) {
      const { cand } = logicSolveFutoshiki(lt, n, givens);
      const open = [];
      for (let i = 0; i < n * n; i++) if (!givens[i] && cand[i] !== 1 << solution[i]) open.push(i);
      if (!open.length) break;
      const pick = open[Math.floor(rng() * open.length)];
      givens[pick] = solution[pick];
    }
    if (!logicOk(lt, n, givens)) continue;

    // Remove signs while the puzzle stays logic-solvable.
    let signs = lt.length;
    const keepSet = new Set(lt.map((_, k) => k));
    for (const k of shuffle(Array.from({ length: lt.length }, (_, x) => x), rng)) {
      if (signs <= cfg.keep) break;
      keepSet.delete(k);
      const trial = lt.filter((_, x) => keepSet.has(x));
      if (logicOk(trial, n, givens)) signs--;
      else keepSet.add(k);
    }
    const finalLt = lt.filter((_, x) => keepSet.has(x));

    // Harder levels: try to drop revealed cells too.
    if (level === 'hard' || level === 'expert') {
      for (const i of shuffle(Array.from({ length: n * n }, (_, x) => x).filter((x) => givens[x]), rng)) {
        const v = givens[i];
        givens[i] = 0;
        if (!logicOk(finalLt, n, givens)) givens[i] = v;
      }
    }

    const givenCount = givens.filter(Boolean).length;
    const candidate = { n, solution, lt: finalLt, givens };
    if (givenCount <= cfg.seedGivens) return candidate;
    if (!best || givenCount < best.givenCount) best = { ...candidate, givenCount };
  }
  if (best) return { n: best.n, solution: best.solution, lt: best.lt, givens: best.givens };
  throw new Error('Futoshiki generator could not build a puzzle');
}
