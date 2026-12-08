// Binairo (also called Takuzu) solver.
// An n×n grid (n even) holds 1 (dark) or 2 (light), 0 = empty. Rules:
//   1. no more than two equal cells next to each other in a row or column
//   2. every row and column has exactly n/2 of each
//   3. no two rows are identical, and no two columns are identical

const lineCache = new Map();
function linesOf(n) {
  if (lineCache.has(n)) return lineCache.get(n);
  const lines = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lineCache.set(n, lines);
  return lines;
}

// Rules 1 and 2 by deduction, in place. Returns false on a contradiction.
export function propagate(g, n) {
  const half = n / 2;
  const lines = linesOf(n);
  let changed = true;
  while (changed) {
    changed = false;
    for (const line of lines) {
      for (let k = 0; k + 2 < n; k++) {
        const ia = line[k], ib = line[k + 1], ic = line[k + 2];
        const a = g[ia], b = g[ib], c = g[ic];
        if (a && a === b && b === c) return false;
        if (a && a === b && !c) { g[ic] = 3 - a; changed = true; }
        else if (b && b === c && !a) { g[ia] = 3 - b; changed = true; }
        else if (a && a === c && !b) { g[ib] = 3 - a; changed = true; }
      }
      let ones = 0, twos = 0;
      for (const i of line) {
        if (g[i] === 1) ones++;
        else if (g[i] === 2) twos++;
      }
      if (ones > half || twos > half) return false;
      if (ones + twos < n && (ones === half || twos === half)) {
        const fill = ones === half ? 2 : 1;
        for (const i of line) if (!g[i]) g[i] = fill;
        changed = true;
      }
    }
  }
  return true;
}

// Rule 3, on lines that are already complete.
function distinctLines(g, n) {
  for (const group of [0, 1]) {
    const seen = new Set();
    for (let a = 0; a < n; a++) {
      let key = '';
      let full = true;
      for (let b = 0; b < n; b++) {
        const v = group === 0 ? g[a * n + b] : g[b * n + a];
        if (!v) { full = false; break; }
        key += v;
      }
      if (!full) continue;
      if (seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}

// Logic only, no guessing (rules 1 and 2). Returns { solved, grid }.
export function logicSolveBinairo(givens, n) {
  const g = Array.from(givens);
  const ok = propagate(g, n);
  return { solved: ok && g.every(Boolean) && distinctLines(g, n), grid: g };
}

// Counts solutions up to `limit`; -1 if `budget` nodes run out.
// rng (optional) randomizes the value order, used to build random solved grids.
export function searchBinairo(givens, n, limit = 2, onSolution = null, budget = Infinity, rng = null) {
  let count = 0;
  let nodes = 0;
  let aborted = false;
  function rec(g) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (!propagate(g, n) || !distinctLines(g, n)) return;
    const i = g.indexOf(0);
    if (i < 0) {
      count++;
      if (onSolution) onSolution(g.slice());
      return;
    }
    const order = rng && rng() < 0.5 ? [2, 1] : [1, 2];
    for (const v of order) {
      const next = g.slice();
      next[i] = v;
      rec(next);
      if (count >= limit || aborted) return;
    }
  }
  rec(Array.from(givens));
  return aborted ? -1 : count;
}

export function countBinairo(givens, n, limit = 2) {
  return searchBinairo(givens, n, limit);
}

export function solveBinairo(givens, n) {
  let sol = null;
  searchBinairo(givens, n, 1, (g) => { sol = g; });
  return sol;
}
