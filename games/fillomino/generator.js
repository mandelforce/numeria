// Fillomino generator.
// 1. Cut the grid into random groups of cells (up to the level's biggest size) and write each group's size in it.
// 2. Reveal cells until the puzzle has one solution, then take numbers away while it stays that way.

import { createRng, shuffle } from '../../utils/random.js';
import { sidesOf, searchFillomino, logicSolveFillomino } from './solver.js';

const CONFIG = {
  easy: { n: 5, max: 5, keep: 0.5, logic: true },
  medium: { n: 6, max: 6, keep: 0.25, logic: true },
  hard: { n: 6, max: 6, keep: 0, logic: false },
  expert: { n: 7, max: 6, keep: 0, logic: false },
};

function tile(n, max, rng) {
  const side = sidesOf(n);
  const group = new Array(n * n).fill(-1);
  let id = 0;
  for (const start of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
    if (group[start] >= 0) continue;
    const target = 1 + Math.floor(rng() * max);
    const cells = [start];
    group[start] = id;
    while (cells.length < target) {
      const frontier = [];
      for (const i of cells) for (const j of side[i]) if (group[j] < 0) frontier.push(j);
      if (!frontier.length) break;
      const pick = frontier[Math.floor(rng() * frontier.length)];
      group[pick] = id;
      cells.push(pick);
    }
    id++;
  }
  // Touching groups of the same size would read as one bigger group: merge them, or give up.
  for (let guard = 0; guard < 50; guard++) {
    const sizes = new Map();
    group.forEach((g) => sizes.set(g, (sizes.get(g) || 0) + 1));
    let merged = false;
    for (let i = 0; i < n * n && !merged; i++) {
      for (const j of side[i]) {
        if (group[i] !== group[j] && sizes.get(group[i]) === sizes.get(group[j])) {
          const from = group[j];
          for (let k = 0; k < n * n; k++) if (group[k] === from) group[k] = group[i];
          merged = true;
          break;
        }
      }
    }
    if (!merged) {
      const final = new Map();
      group.forEach((g) => final.set(g, (final.get(g) || 0) + 1));
      return Math.max(...final.values()) <= max ? group.map((g) => final.get(g)) : null;
    }
  }
  return null;
}

export function generateFillomino(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n, max } = cfg;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < 400; attempt++) {
    const solution = tile(n, max, rng);
    if (!solution) continue;
    const givens = new Array(n * n).fill(0);
    shuffle(Array.from({ length: n * n }, (_, k) => k), rng).slice(0, Math.round(n * n * 0.4)).forEach((i) => { givens[i] = solution[i]; });
    // Reveal cells where another solution differs until the answer is unique.
    let ok = false;
    for (let round = 0; round < 40 && !ok; round++) {
      const found = [];
      const c = searchFillomino(n, max, givens, 2, (s) => found.push(s), 3000);
      if (c === -1) break;
      if (found.length === 1) { ok = true; break; }
      const diff = [];
      for (let i = 0; i < n * n; i++) if (!givens[i] && found[0][i] !== found[1][i]) diff.push(i);
      if (!diff.length) break;
      const i = diff[Math.floor(rng() * diff.length)];
      givens[i] = solution[i];
    }
    if (!ok) continue;
    for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
      if (!givens[i]) continue;
      const keep = givens[i];
      givens[i] = 0;
      let still = rng() >= cfg.keep && searchFillomino(n, max, givens, 2, null, 3000) === 1;
      if (still && cfg.logic) still = logicSolveFillomino(n, max, givens).solved;
      if (!still) givens[i] = keep;
    }
    const result = { n, max, givens, solution };
    if (cfg.logic && !logicSolveFillomino(n, max, givens).solved) {
      if (!fallback) fallback = result;
      continue;
    }
    return result;
  }
  if (fallback) return fallback;
  throw new Error('Fillomino generator could not build a puzzle');
}
