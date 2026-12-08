// Nonogram generator.
// 1. Random noise, smoothed a few times so the picture has blobs and shapes
//    instead of static.
// 2. Derive the clues and run line logic (each row and column solved exactly
//    on its own, repeated until nothing changes). If that fills the whole grid,
//    the picture is the only solution and needs no guessing.
// 3. Otherwise flip one cell the solver cannot decide and keep the flip if the
//    solver decides at least as many cells (hill climbing).
// 4. Harder levels must need more passes of line logic, so progress comes in
//    small steps that bounce between rows and columns.

import { createRng } from '../../utils/random.js';
import { cluesFor, lineSolve } from './solver.js';

// size: grid is size×size. smooth: blob passes (fewer = more texture).
// minSweeps: how many full passes of line logic the puzzle must need.
// maxClues: most numbers allowed in one line's clue (keeps clues readable on a phone).
const CONFIG = {
  easy: { size: 8, density: 0.55, smooth: 2, fill: [0.4, 0.66], minSweeps: 2, attempts: 40 },
  medium: { size: 10, density: 0.5, smooth: 1, fill: [0.4, 0.62], minSweeps: 4, attempts: 60 },
  hard: { size: 12, density: 0.5, smooth: 1, fill: [0.4, 0.6], minSweeps: 6, attempts: 80 },
  expert: { size: 15, density: 0.5, smooth: 1, fill: [0.4, 0.58], minSweeps: 8, maxClues: 4, attempts: 120 },
};
const MAX_FLIPS = 800;

function makeImage(cfg, rng) {
  const n = cfg.size;
  let g = Array.from({ length: n * n }, () => (rng() < cfg.density ? 1 : 0));
  for (let pass = 0; pass < cfg.smooth; pass++) {
    const next = g.slice();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        let filled = 0;
        let total = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
            total++;
            filled += g[rr * n + cc];
          }
        }
        const ratio = filled / total;
        if (ratio > 0.6) next[r * n + c] = 1;
        else if (ratio < 0.35) next[r * n + c] = 0;
      }
    }
    g = next;
  }
  return g;
}

// Rows or columns with nothing filled are allowed but dull; avoid most of them.
function emptyLines(g, n) {
  let count = 0;
  for (let r = 0; r < n; r++) if (!g.slice(r * n, r * n + n).includes(1)) count++;
  for (let c = 0; c < n; c++) {
    let any = false;
    for (let r = 0; r < n; r++) if (g[r * n + c]) any = true;
    if (!any) count++;
  }
  return count;
}

function decided(g, n) {
  const clues = cluesFor(g, n, n);
  const res = lineSolve(clues, n, n);
  const unknown = [];
  res.state.forEach((v, i) => {
    if (v === -1) unknown.push(i);
  });
  return { count: n * n - unknown.length, unknown, clues, sweeps: res.sweeps };
}

export function generateNonogram(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const n = cfg.size;
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const g = makeImage(cfg, rng);
    const fill = g.reduce((a, b) => a + b, 0) / (n * n);
    if (fill < cfg.fill[0] || fill > cfg.fill[1]) continue;
    if (emptyLines(g, n) > 1) continue;

    let cur = decided(g, n);
    for (let step = 0; step < MAX_FLIPS && cur.count < n * n; step++) {
      const i = cur.unknown[Math.floor(rng() * cur.unknown.length)];
      g[i] ^= 1;
      const next = decided(g, n);
      if (next.count >= cur.count && emptyLines(g, n) <= 1) cur = next;
      else g[i] ^= 1;
    }
    if (cur.count !== n * n) continue;
    if (cfg.maxClues && [...cur.clues.rows, ...cur.clues.cols].some((c) => c.length > cfg.maxClues)) continue;
    const candidate = { size: n, solution: g, clues: cur.clues, sweeps: cur.sweeps };
    if (cur.sweeps >= cfg.minSweeps) return candidate;
    if (!best || cur.sweeps > best.sweeps) best = candidate;
  }
  if (best) return best;
  throw new Error('Nonogram generator could not build a puzzle');
}
