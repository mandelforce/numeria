// Suguru generator.
// 1. Cut the grid into random regions of 1 to 5 cells.
// 2. Fill it with a random valid solution.
// 3. Remove numbers while the solution stays unique (and, on easier levels, solvable by logic alone).

import { createRng, shuffle } from '../../utils/random.js';
import { layoutOf, searchSuguru, logicSolveSuguru } from './solver.js';

const CONFIG = {
  easy: { n: 5, keep: 0.55, logic: true },
  medium: { n: 6, keep: 0.3, logic: true },
  hard: { n: 7, keep: 0, logic: true },
  expert: { n: 8, keep: 0, logic: false },
};

function cutRegions(n, rng) {
  const regions = new Array(n * n).fill(-1);
  let id = 0;
  for (const seed of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
    if (regions[seed] >= 0) continue;
    const roll = rng();
    const target = roll < 0.6 ? 5 : roll < 0.9 ? 4 : 3; // mostly big regions: small neighbors rarely fit together
    const cells = [seed];
    regions[seed] = id;
    while (cells.length < target) {
      const frontier = [];
      for (const i of cells) {
        const r = Math.floor(i / n);
        const c = i % n;
        if (r > 0 && regions[i - n] < 0) frontier.push(i - n);
        if (r < n - 1 && regions[i + n] < 0) frontier.push(i + n);
        if (c > 0 && regions[i - 1] < 0) frontier.push(i - 1);
        if (c < n - 1 && regions[i + 1] < 0) frontier.push(i + 1);
      }
      if (!frontier.length) break;
      const pick = frontier[Math.floor(rng() * frontier.length)];
      regions[pick] = id;
      cells.push(pick);
    }
    id++;
  }
  // Fold one-cell regions into a neighbor that still has room.
  const sizes = new Map();
  regions.forEach((r) => sizes.set(r, (sizes.get(r) || 0) + 1));
  for (let i = 0; i < n * n; i++) {
    if (sizes.get(regions[i]) !== 1) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    const around = [];
    if (r > 0) around.push(i - n);
    if (r < n - 1) around.push(i + n);
    if (c > 0) around.push(i - 1);
    if (c < n - 1) around.push(i + 1);
    const room = shuffle(around.filter((j) => sizes.get(regions[j]) < 5), rng);
    if (!room.length) continue;
    sizes.set(regions[i], 0);
    regions[i] = regions[room[0]];
    sizes.set(regions[i], sizes.get(regions[i]) + 1);
  }
  // Renumber so ids are 0..k-1.
  const map = new Map();
  return regions.map((r) => { if (!map.has(r)) map.set(r, map.size); return map.get(r); });
}

export function generateSuguru(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < 1500; attempt++) {
    const regions = cutRegions(n, rng);
    const { size } = layoutOf(regions, n);
    if (size.filter((s) => s === 1).length > 2) continue;
    let solution = null;
    searchSuguru(regions, n, new Array(n * n).fill(0), 1, (s) => { solution = s; }, rng, 30000);
    if (!solution) continue;
    const givens = solution.slice();
    for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
      if (size[regions[i]] === 1) continue; // a one-cell region is always 1; keep it as a given
      const keep = givens[i];
      givens[i] = 0;
      let ok = rng() >= cfg.keep && searchSuguru(regions, n, givens, 2, null, null, 20000) === 1;
      if (ok && cfg.logic) ok = logicSolveSuguru(regions, n, givens).solved;
      if (!ok) givens[i] = keep;
    }
    const result = { n, regions, givens, solution };
    if (cfg.logic && !logicSolveSuguru(regions, n, givens).solved) {
      if (!fallback) fallback = result;
      continue;
    }
    return result;
  }
  if (fallback) return fallback;
  throw new Error('Suguru generator could not build a puzzle');
}
