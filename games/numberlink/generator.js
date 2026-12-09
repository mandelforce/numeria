// Number Link generator.
// 1. Walk one path through every cell of the grid (always going to the neighbour with the fewest exits first).
// 2. Cut that path into pieces. Each piece becomes one colour; its two end cells are the numbered pair.
// 3. Keep the puzzle only if the solver finds exactly one way to join every pair and fill every cell.
// 4. Paths never run alongside themselves, so a drawn path is unambiguous.
// More pairs make a puzzle much more likely to be unique, so harder levels use bigger grids with a few pairs fewer
// per cell, not fewer pairs outright.

import { createRng, shuffle } from '../../utils/random.js';
import { searchNumberLink } from './solver.js';

const CONFIG = {
  easy: { n: 5, pairs: 5 },
  medium: { n: 6, pairs: 6 },
  hard: { n: 7, pairs: 8 },
  expert: { n: 8, pairs: 10 },
};
const MIN_PIECE = 3;
const BUDGET = 60000;
const CUTS_PER_PATH = 60;

function neighbors(i, n) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

function hamiltonianPath(n, rng) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const order = new Array(n * n).fill(-1);
    let nodes = 0;
    const free = (j) => neighbors(j, n).filter((x) => order[x] < 0).length;
    function rec(k, cur) {
      order[cur] = k;
      if (k === n * n - 1) return true;
      if (++nodes > 3000) return false;
      const options = shuffle(neighbors(cur, n).filter((j) => order[j] < 0), rng).sort((a, b) => free(a) - free(b));
      for (const j of options) if (rec(k + 1, j)) return true;
      order[cur] = -1;
      return false;
    }
    if (rec(0, Math.floor(rng() * n * n))) {
      const path = [];
      order.forEach((k, i) => { path[k] = i; });
      return path;
    }
  }
  return null;
}

// Paths that run alongside themselves are legal, but they are hard to read on screen. Keep only solutions where every
// end touches exactly one cell of its own colour and every other cell touches exactly two.
function neverTouches(n, ends, solution) {
  const isEnd = new Set(ends.flat());
  return solution.every((colour, i) => neighbors(i, n).filter((j) => solution[j] === colour).length === (isEnd.has(i) ? 1 : 2));
}

export function generateNumberLink(level, seed) {
  const { n, pairs } = CONFIG[level] || CONFIG.easy;
  const total = n * n;
  const rng = createRng(seed);
  for (let attempt = 0; attempt < 600; attempt++) {
    const path = hamiltonianPath(n, rng);
    if (!path) continue;
    // building a path is the slow part, so try many different ways of cutting each one into pieces
    for (let cutTry = 0; cutTry < CUTS_PER_PATH; cutTry++) {
      const cuts = [];
      let guard = 0;
      while (cuts.length < pairs - 1 && guard++ < 400) {
        const p = MIN_PIECE + Math.floor(rng() * (total - 2 * MIN_PIECE + 1));
        if ([...cuts, 0, total].every((q) => Math.abs(q - p) >= MIN_PIECE)) cuts.push(p);
      }
      if (cuts.length < pairs - 1) continue;
      const bounds = [0, ...cuts.sort((a, b) => a - b), total];
      const colors = shuffle(Array.from({ length: pairs }, (_, k) => k + 1), rng);
      const ends = new Array(pairs);
      const solution = new Array(total).fill(0);
      for (let s = 0; s < pairs; s++) {
        const color = colors[s];
        for (let k = bounds[s]; k < bounds[s + 1]; k++) solution[path[k]] = color;
        ends[color - 1] = [path[bounds[s]], path[bounds[s + 1] - 1]];
      }
      if (!neverTouches(n, ends, solution)) continue;
      if (searchNumberLink(n, ends, 2, null, BUDGET) === 1) return { n, ends, solution };
    }
  }
  throw new Error('Number Link generator could not build a puzzle');
}
