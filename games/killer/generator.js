// Killer Sudoku generator.
// 1. Random complete Sudoku grid.
// 2. Partition it into connected cages; a cage only grows into a cell whose
//    digit it does not already contain. Cage sizes follow the level.
// 3. Check uniqueness with the solver. While a second solution exists, pick a
//    cell where the two solutions differ and either split its cage in two or
//    reveal that cell as a given.
// 4. Merge neighbouring cages one pair at a time, keeping a merge only if the
//    puzzle stays unique, until the level's cage count is reached. Lone cells
//    are merged first. Like removing clues from a Sudoku, every check runs on a
//    puzzle that is already tight, so proofs stay fast.

import { createRng, shuffle } from '../../utils/random.js';
import { solveGrid } from '../sudoku/solver.js';
import { searchKiller } from './solver.js';

// target: number of cages to merge down to. maxSize: largest cage.
// singles: lone-cell cages allowed at the end. givens: digits that may stay
// revealed if the starting cages are ambiguous.
const BASE = { sizes: [1, 2, 2, 2, 3], singles: 81, givens: 20 };
const CONFIG = {
  easy: { target: 36, maxSize: 3, singles: 6, givens: 6, attempts: 6 },
  medium: { target: 30, maxSize: 4, singles: 3, givens: 2, attempts: 6 },
  hard: { target: 26, maxSize: 5, singles: 1, givens: 0, attempts: 8 },
  expert: { target: 23, maxSize: 6, singles: 0, givens: 0, attempts: 8 },
};
// Search budget for one uniqueness check while merging. A merge that cannot be
// proven unique within it is simply rejected, so every kept puzzle is proven.
const BUDGET = 700;
const MAX_REPAIRS = 40;

function neighbours(i) {
  const r = Math.floor(i / 9);
  const c = i % 9;
  const out = [];
  if (r > 0) out.push(i - 9);
  if (r < 8) out.push(i + 9);
  if (c > 0) out.push(i - 1);
  if (c < 8) out.push(i + 1);
  return out;
}

function makeCages(solution, cfg, rng) {
  const cageOf = new Int16Array(81).fill(-1);
  const cages = [];
  for (const start of shuffle([...Array(81).keys()], rng)) {
    if (cageOf[start] >= 0) continue;
    const target = cfg.sizes[Math.floor(rng() * cfg.sizes.length)];
    const id = cages.length;
    const cells = [start];
    let used = 1 << solution[start];
    cageOf[start] = id;
    while (cells.length < target) {
      const options = [];
      for (const c of cells) {
        for (const nb of neighbours(c)) {
          if (cageOf[nb] < 0 && !(used & (1 << solution[nb])) && !options.includes(nb)) options.push(nb);
        }
      }
      if (!options.length) break;
      const nb = options[Math.floor(rng() * options.length)];
      cells.push(nb);
      cageOf[nb] = id;
      used |= 1 << solution[nb];
    }
    cages.push(cells);
  }

  // Merge extra lone cells into a neighbouring cage where the digit fits.
  let singles = cages.filter((c) => c.length === 1).length;
  for (let k = 0; k < cages.length && singles > cfg.singles; k++) {
    if (cages[k].length !== 1) continue;
    const i = cages[k][0];
    for (const nb of shuffle(neighbours(i), rng)) {
      const other = cageOf[nb];
      if (other === k || cages[other].length === 0 || cages[other].length >= 7) continue;
      if (cages[other].some((j) => solution[j] === solution[i])) continue;
      cages[other].push(i);
      cageOf[i] = other;
      cages[k] = [];
      singles--;
      break;
    }
  }
  return cages.filter((c) => c.length);
}

function toCages(cells, solution) {
  return cells.map((list) => ({
    cells: list.slice().sort((a, b) => a - b),
    sum: list.reduce((s, i) => s + solution[i], 0),
  }));
}

// Split a cage into two connected parts. Returns [a, b] or null.
function splitCage(cells, rng) {
  if (cells.length < 2) return null;
  const set = new Set(cells);
  for (const start of shuffle(cells, rng)) {
    const half = Math.ceil(cells.length / 2);
    const part = [start];
    const seen = new Set([start]);
    for (let q = 0; q < part.length && part.length < half; q++) {
      for (const nb of shuffle(neighbours(part[q]), rng)) {
        if (set.has(nb) && !seen.has(nb) && part.length < half) {
          seen.add(nb);
          part.push(nb);
        }
      }
    }
    const rest = cells.filter((i) => !seen.has(i));
    if (!rest.length) continue;
    // rest must be connected
    const restSet = new Set(rest);
    const stack = [rest[0]];
    const reach = new Set([rest[0]]);
    while (stack.length) {
      for (const nb of neighbours(stack.pop())) {
        if (restSet.has(nb) && !reach.has(nb)) {
          reach.add(nb);
          stack.push(nb);
        }
      }
    }
    if (reach.size === rest.length) return [part, rest];
  }
  return null;
}

function isUnique(givens, cells, solution) {
  return searchKiller(givens, toCages(cells, solution), 2, null, BUDGET) === 1;
}

// Steps 1-3: small starting cages, made unique by splits and givens.
function startingCages(solution, rng) {
  let cells = makeCages(solution, BASE, rng);
  const givens = new Array(81).fill(0);
  let givenCount = 0;
  for (let round = 0; round < MAX_REPAIRS; round++) {
    let other = null;
    const count = searchKiller(
      givens,
      toCages(cells, solution),
      2,
      (g) => {
        if (!other && g.some((v, i) => v !== solution[i])) other = g;
      },
      BUDGET * 4,
    );
    if (count === 1) return { cells, givens };
    if (count !== 2 || !other) return null;
    const diff = [];
    for (let i = 0; i < 81; i++) if (other[i] !== solution[i]) diff.push(i);
    const i = diff[Math.floor(rng() * diff.length)];
    const k = cells.findIndex((list) => list.includes(i));
    const parts = splitCage(cells[k], rng);
    if (parts) cells = [...cells.slice(0, k), ...parts, ...cells.slice(k + 1)];
    else if (givenCount < BASE.givens) {
      givens[i] = solution[i];
      givenCount++;
    } else return null;
  }
  return null;
}

function cageNeighbours(cells) {
  const owner = new Int16Array(81);
  cells.forEach((list, k) => list.forEach((i) => (owner[i] = k)));
  const pairs = new Set();
  for (let i = 0; i < 81; i++) {
    for (const nb of neighbours(i)) {
      const a = owner[i];
      const b = owner[nb];
      if (a < b) pairs.add(a * 100 + b);
    }
  }
  return [...pairs].map((p) => [Math.floor(p / 100), p % 100]);
}

export function generateKiller(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const solution = solveGrid(new Array(81).fill(0), rng);
    const start = startingCages(solution, rng);
    if (!start) continue;
    let { cells } = start;
    const { givens } = start;
    if (givens.filter(Boolean).length > cfg.givens) continue;

    // Step 4: merge while unique. Pairs involving a lone cell go first.
    // Merging only removes information, so a merge that broke uniqueness
    // once would break it again later: remember failures and skip them.
    const failed = new Set();
    const keyOf = (a, b) => {
      const x = Math.min(...cells[a]);
      const y = Math.min(...cells[b]);
      return x < y ? `${x}.${cells[a].length}|${y}.${cells[b].length}` : `${y}.${cells[b].length}|${x}.${cells[a].length}`;
    };
    let progress = true;
    while (progress && cells.length > cfg.target) {
      progress = false;
      const pairs = shuffle(cageNeighbours(cells), rng).sort(
        (p, q) => Math.min(cells[p[0]].length, cells[p[1]].length) - Math.min(cells[q[0]].length, cells[q[1]].length),
      );
      for (const [a, b] of pairs) {
        const merged = [...cells[a], ...cells[b]];
        if (merged.length > cfg.maxSize) continue;
        const digits = new Set(merged.map((i) => solution[i]));
        if (digits.size !== merged.length) continue;
        const key = keyOf(a, b);
        if (failed.has(key)) continue;
        const next = cells.filter((_, k) => k !== a && k !== b);
        next.push(merged);
        if (!isUnique(givens, next, solution)) {
          failed.add(key);
          continue;
        }
        cells = next;
        progress = true;
        break;
      }
    }

    const singles = cells.filter((c) => c.length === 1).length;
    const candidate = { givens, solution, cages: toCages(cells, solution) };
    if (cells.length <= cfg.target + 2 && singles <= cfg.singles) return candidate;
    const score = cells.length + singles * 2;
    if (!best || score < best.score) best = { ...candidate, score };
  }
  if (best) return { givens: best.givens, solution: best.solution, cages: best.cages };
  throw new Error('Killer Sudoku generator could not build a puzzle');
}
