// KenKen generator.
// 1. Random Latin square.
// 2. Split the grid into connected cages and give each an operation and target from the solution.
// 3. While the puzzle is not unique (or, for logic levels, needs guessing), reveal a cell where the
//    solutions differ as a one-cell cage, re-splitting the cage it came from.

import { createRng, shuffle } from '../../utils/random.js';
import { searchKenKen, logicSolveKenKen, prepare } from './solver.js';

// sizes: weights for cage sizes 1..4. ops: weights for + − × ÷ on two-cell cages.
const CONFIG = {
  easy: { n: 4, sizes: [0, 5, 4, 1], twoOps: [4, 3, 2, 2], bigOps: [8, 0, 2], attempts: 30 },
  medium: { n: 5, sizes: [0, 5, 4, 1], twoOps: [3, 3, 3, 3], bigOps: [6, 0, 4], attempts: 30 },
  hard: { n: 6, sizes: [0, 4, 4, 2], twoOps: [2, 3, 3, 3], bigOps: [5, 0, 5], attempts: 30 },
  expert: { n: 7, sizes: [0, 3, 4, 3], twoOps: [2, 3, 3, 3], bigOps: [4, 0, 6], attempts: 30 },
};
const BUDGET = 4000;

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

function weighted(weights, rng) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x < 0) return i;
  }
  return weights.length - 1;
}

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

// Operation and target for a set of cells, read from the solution.
function makeCage(cells, solution, cfg, rng) {
  const vals = cells.map((i) => solution[i]);
  if (cells.length === 1) return { cells, op: '=', target: vals[0] };
  if (cells.length === 2) {
    const hi = Math.max(...vals);
    const lo = Math.min(...vals);
    const weights = cfg.twoOps.slice();
    if (hi % lo !== 0) weights[3] = 0;
    const op = ['+', '−', '×', '÷'][weighted(weights, rng)];
    const target = op === '+' ? hi + lo : op === '−' ? hi - lo : op === '×' ? hi * lo : hi / lo;
    return { cells, op, target };
  }
  const op = ['+', '−', '×'][weighted(cfg.bigOps, rng)] === '×' ? '×' : '+';
  return { cells, op, target: op === '+' ? vals.reduce((a, b) => a + b, 0) : vals.reduce((a, b) => a * b, 1) };
}

function partition(n, solution, cfg, rng) {
  const owner = new Array(n * n).fill(-1);
  const cages = [];
  for (const start of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
    if (owner[start] >= 0) continue;
    const size = weighted(cfg.sizes, rng) + 1;
    const cells = [start];
    owner[start] = cages.length;
    while (cells.length < size) {
      const options = [];
      for (const c of cells) for (const nb of neighbors(c, n)) if (owner[nb] < 0 && !options.includes(nb)) options.push(nb);
      if (!options.length) break;
      const pick = options[Math.floor(rng() * options.length)];
      owner[pick] = cages.length;
      cells.push(pick);
    }
    cells.sort((a, b) => a - b);
    cages.push(makeCage(cells, solution, cfg, rng));
  }
  return cages;
}

// Pull one cell out of its cage as a given; the rest splits into connected pieces.
function reveal(cages, cell, n, solution, cfg, rng) {
  const idx = cages.findIndex((c) => c.cells.includes(cell));
  const rest = cages[idx].cells.filter((i) => i !== cell);
  const out = cages.filter((_, k) => k !== idx);
  out.push(makeCage([cell], solution, cfg, rng));
  const left = new Set(rest);
  while (left.size) {
    const first = left.values().next().value;
    const comp = [first];
    left.delete(first);
    for (let k = 0; k < comp.length; k++) {
      for (const nb of neighbors(comp[k], n)) {
        if (left.has(nb)) {
          left.delete(nb);
          comp.push(nb);
        }
      }
    }
    comp.sort((a, b) => a - b);
    out.push(makeCage(comp, solution, cfg, rng));
  }
  return out;
}

export function generateKenKen(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const n = cfg.n;
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const solution = latinSquare(n, rng);
    let cages = partition(n, solution, cfg, rng);

    let guard = 0;
    let good = false;
    while (guard++ < n * n) {
      const prepared = prepare(cages, n);
      if (logicSolveKenKen(cages, n, null, prepared).solved) {
        good = true;
        break;
      }
      let other = null;
      searchKenKen(cages, n, null, 2, (g) => {
        if (!other && g.some((v, i) => v !== solution[i])) other = g;
      }, BUDGET);
      let pick = -1;
      if (other) {
        const diff = [];
        for (let i = 0; i < n * n; i++) if (other[i] !== solution[i] && cages.find((c) => c.cells.includes(i)).cells.length > 1) diff.push(i);
        if (diff.length) pick = diff[Math.floor(rng() * diff.length)];
      }
      if (pick < 0) {
        // Unique but needs guessing: reveal a cell logic cannot settle.
        const { cand } = logicSolveKenKen(cages, n, null, prepared);
        const open = [];
        for (let i = 0; i < n * n; i++) {
          if (cand[i] !== 1 << solution[i] && cages.find((c) => c.cells.includes(i)).cells.length > 1) open.push(i);
        }
        if (!open.length) break;
        pick = open[Math.floor(rng() * open.length)];
      }
      cages = reveal(cages, pick, n, solution, cfg, rng);
    }
    if (!good) continue;

    const givens = cages.filter((c) => c.cells.length === 1).length;
    const candidate = { n, solution, cages: cages.slice().sort((a, b) => a.cells[0] - b.cells[0]) };
    if (givens <= Math.max(1, Math.round(n / 3))) return candidate;
    if (!best || givens < best.givens) best = { ...candidate, givens };
  }
  if (best) return { n: best.n, solution: best.solution, cages: best.cages };
  throw new Error('KenKen generator could not build a puzzle');
}
