// Kakuro generator.
// 1. Random symmetric pattern of black and white cells. Every white cell sits
//    in an across run and a down run of 2..maxRun cells, and all white cells
//    are connected.
// 2. Fill the white cells with digits, no repeats inside a run.
// 3. Derive the clues and run a human-style solver on them. While it cannot
//    deduce every cell, change the digit in one unreached cell and keep the
//    change if the solver reaches at least as many cells (hill climbing).
//    A complete deduction with sound rules proves the solution is unique;
//    generatePuzzle double-checks with the exhaustive solver.
// 4. Harder levels must not be solvable with the basic rules alone.

import { createRng, shuffle } from '../../utils/random.js';
import { cluesFromFill, logicSolveKakuro } from './solver.js';

// n is the full grid size including the clue row and column.
// logic: rules the puzzle must be solvable with. avoid: rules that must NOT be enough.
const CONFIG = {
  easy: { n: 7, black: 0.18, maxRun: 4, minWhite: 0.5, logic: 'basic', attempts: 25 },
  medium: { n: 8, black: 0.16, maxRun: 5, minWhite: 0.52, logic: 'combos', avoid: 'basic', attempts: 25 },
  hard: { n: 9, black: 0.15, maxRun: 6, minWhite: 0.55, logic: 'combos', avoid: 'basic', attempts: 20 },
  expert: { n: 10, black: 0.15, maxRun: 6, minWhite: 0.55, logic: 'combos', avoid: 'basic', attempts: 30, repairs: 1500 },
};

const DEFAULT_REPAIRS = 600;

const idx = (r, c, n) => r * n + c;

// Every white cell must be in an across run and a down run of length >= 2.
function tidy(white, n) {
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 1; r < n; r++) {
      for (let c = 1; c < n; c++) {
        const i = idx(r, c, n);
        if (!white[i]) continue;
        const left = c > 1 && white[i - 1];
        const right = c < n - 1 && white[i + 1];
        const up = r > 1 && white[i - n];
        const down = r < n - 1 && white[i + n];
        if ((!left && !right) || (!up && !down)) {
          white[i] = false;
          changed = true;
        }
      }
    }
  }
}

// Break runs longer than maxRun by blackening a cell (and its mirror).
function capRuns(white, n, maxRun, rng) {
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 50) {
    changed = false;
    for (const dir of ['a', 'd']) {
      for (let line = 1; line < n; line++) {
        let run = [];
        for (let k = 1; k <= n; k++) {
          const i = k < n ? (dir === 'a' ? idx(line, k, n) : idx(k, line, n)) : -1;
          if (i >= 0 && white[i]) {
            run.push(i);
            continue;
          }
          if (run.length > maxRun) {
            // cut somewhere in the middle so both halves keep length >= 2
            const cut = run[2 + Math.floor(rng() * (run.length - 4))];
            const r = Math.floor(cut / n);
            const c = cut % n;
            white[cut] = false;
            white[idx(n - r, n - c, n)] = false;
            changed = true;
          }
          run = [];
        }
      }
    }
    tidy(white, n);
  }
}

function whiteCount(white) {
  return white.reduce((s, w) => s + (w ? 1 : 0), 0);
}

function connected(white, n) {
  const start = white.findIndex(Boolean);
  if (start < 0) return false;
  const seen = new Uint8Array(n * n);
  const stack = [start];
  seen[start] = 1;
  let count = 1;
  while (stack.length) {
    const i = stack.pop();
    const neighbours = [i - n, i + n];
    if (i % n > 0) neighbours.push(i - 1);
    if (i % n < n - 1) neighbours.push(i + 1);
    for (const j of neighbours) {
      if (j < 0 || j >= n * n || seen[j] || !white[j]) continue;
      seen[j] = 1;
      count++;
      stack.push(j);
    }
  }
  return count === whiteCount(white);
}

function makePattern(cfg, rng) {
  const { n } = cfg;
  for (let tries = 0; tries < 300; tries++) {
    const white = new Array(n * n).fill(false);
    for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) white[idx(r, c, n)] = true;
    for (let r = 1; r < n; r++) {
      for (let c = 1; c < n; c++) {
        const mr = n - r;
        const mc = n - c;
        if (idx(r, c, n) > idx(mr, mc, n)) continue;
        if (rng() < cfg.black) {
          white[idx(r, c, n)] = false;
          white[idx(mr, mc, n)] = false;
        }
      }
    }
    tidy(white, n);
    capRuns(white, n, cfg.maxRun, rng);
    const inner = (n - 1) * (n - 1);
    if (whiteCount(white) < inner * cfg.minWhite) continue;
    if (!connected(white, n)) continue;
    return white;
  }
  return null;
}

// Cells of the across and down run through i.
function runPeers(white, n, i) {
  const peers = [];
  for (let j = i - 1; white[j] && j % n !== 0; j--) peers.push(j);
  for (let j = i + 1; j % n !== 0 && white[j]; j++) peers.push(j);
  for (let j = i - n; j > 0 && white[j]; j -= n) peers.push(j);
  for (let j = i + n; j < n * n && white[j]; j += n) peers.push(j);
  return peers;
}

function fill(white, n, rng) {
  const cells = [];
  for (let i = 0; i < n * n; i++) if (white[i]) cells.push(i);
  const peers = new Map(cells.map((i) => [i, runPeers(white, n, i)]));
  const vals = new Array(n * n).fill(0);
  let steps = 0;
  function rec(k) {
    if (k === cells.length) return true;
    if (++steps > 100000) return false;
    const i = cells[k];
    let used = 0;
    for (const j of peers.get(i)) if (vals[j]) used |= 1 << vals[j];
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)) {
      if (used & (1 << d)) continue;
      vals[i] = d;
      if (rec(k + 1)) return true;
    }
    vals[i] = 0;
    return false;
  }
  return rec(0) ? { vals, peers } : null;
}

// How many cells the human-style solver can deduce from these clues.
function deduced(white, values, n, level) {
  const blocks = cluesFromFill(white, values, n);
  const res = logicSolveKakuro(blocks, n, level);
  const known = res.values || [];
  let count = 0;
  const unknown = [];
  for (let i = 0; i < n * n; i++) {
    if (!white[i]) continue;
    if (known[i]) count++;
    else unknown.push(i);
  }
  return { count, unknown, blocks };
}

// Change digits in cells the solver cannot reach until it can deduce every
// cell. A full deduction from sound rules proves the solution is unique.
function makeDeducible(white, values, peers, n, rng, level, maxRepairs) {
  const total = whiteCount(white);
  let cur = deduced(white, values, n, level);
  for (let step = 0; step < maxRepairs; step++) {
    if (cur.count === total) return cur.blocks;
    const i = cur.unknown[Math.floor(rng() * cur.unknown.length)];
    let used = 0;
    for (const j of peers.get(i)) used |= 1 << values[j];
    const options = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== values[i] && !(used & (1 << d)));
    if (!options.length) continue;
    const old = values[i];
    values[i] = options[Math.floor(rng() * options.length)];
    const next = deduced(white, values, n, level);
    if (next.count >= cur.count) cur = next;
    else values[i] = old;
  }
  return null;
}

export function generateKakuro(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const { n } = cfg;
  let fallback = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const white = makePattern(cfg, rng);
    if (!white) continue;
    const filled = fill(white, n, rng);
    if (!filled) continue;
    const values = filled.vals;
    const blocks = makeDeducible(white, values, filled.peers, n, rng, cfg.logic, cfg.repairs || DEFAULT_REPAIRS);
    if (!blocks) continue;
    const solution = values.map((v, i) => (white[i] ? v : 0));
    const candidate = { n, blocks, solution };
    // Harder levels should need combination reasoning, not just singles.
    if (cfg.avoid && logicSolveKakuro(blocks, n, cfg.avoid).solved) {
      if (!fallback) fallback = candidate;
      continue;
    }
    return candidate;
  }
  if (fallback) return fallback;
  throw new Error('Kakuro generator could not build a puzzle');
}
