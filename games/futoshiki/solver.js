// Futoshiki solver.
// An n×n grid holds 1..n once per row and column (a Latin square), and some
// neighboring cells carry an inequality sign.
// lt = [[a, b], ...] means the digit in cell a is smaller than the digit in cell b.
// givens[n*n] may fix some digits (0 = empty).

import { POP } from '../../utils/sums.js';

const lineCache = new Map();
function linesOf(n) {
  if (lineCache.has(n)) return lineCache.get(n);
  const lines = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lineCache.set(n, lines);
  return lines;
}

const hiBit = (m) => 31 - Math.clz32(m);
const loBit = (m) => 31 - Math.clz32(m & -m);

// Propagates in place. Returns false on a contradiction.
//  - Latin rules: solved digits leave the rest of the line; a digit with one place left goes there
//  - inequalities: a < b trims a below the largest b and b above the smallest a
export function propagate(cand, n, lt) {
  const all = ((1 << n) - 1) << 1;
  const lines = linesOf(n);
  let changed = true;
  while (changed) {
    changed = false;
    for (const cells of lines) {
      let solved = 0;
      for (const i of cells) {
        if (POP[cand[i]] === 1) {
          if (solved & cand[i]) return false;
          solved |= cand[i];
        }
      }
      let once = 0;
      let twice = 0;
      for (const i of cells) {
        let m = cand[i];
        if (POP[m] !== 1) {
          const next = m & ~solved;
          if (!next) return false;
          if (next !== m) {
            cand[i] = next;
            changed = true;
            m = next;
          }
        }
        twice |= once & m;
        once |= m;
      }
      if (once !== all) return false;
      const hidden = once & ~twice & ~solved;
      if (hidden) {
        for (const i of cells) {
          const h = cand[i] & hidden;
          if (!h) continue;
          if (POP[h] > 1) return false;
          if (cand[i] !== h) {
            cand[i] = h;
            changed = true;
          }
        }
      }
    }
    for (const [a, b] of lt) {
      const newA = cand[a] & ((1 << hiBit(cand[b])) - 1);
      const newB = cand[b] & ~((1 << (loBit(cand[a]) + 1)) - 1);
      if (!newA || !newB) return false;
      if (newA !== cand[a]) {
        cand[a] = newA;
        changed = true;
      }
      if (newB !== cand[b]) {
        cand[b] = newB;
        changed = true;
      }
    }
  }
  return true;
}

function startCandidates(givens, n) {
  const all = ((1 << n) - 1) << 1;
  const cand = new Int32Array(n * n);
  for (let i = 0; i < n * n; i++) cand[i] = givens && givens[i] ? 1 << givens[i] : all;
  return cand;
}

// Logic only, no guessing. Returns { solved, cand }.
export function logicSolveFutoshiki(lt, n, givens = null) {
  const cand = startCandidates(givens, n);
  const ok = propagate(cand, n, lt);
  return { solved: ok && cand.every((m) => POP[m] === 1), cand };
}

// Counts solutions up to `limit`; -1 if `budget` nodes run out.
export function searchFutoshiki(lt, n, givens = null, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let nodes = 0;
  let aborted = false;
  function rec(cand) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) {
      aborted = true;
      return;
    }
    if (!propagate(cand, n, lt)) return;
    let best = -1;
    let bestCount = 99;
    for (let i = 0; i < n * n; i++) {
      const k = POP[cand[i]];
      if (k > 1 && k < bestCount) {
        best = i;
        bestCount = k;
      }
    }
    if (best < 0) {
      count++;
      if (onSolution) onSolution(Array.from(cand, (m) => Math.log2(m)));
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (!(cand[best] & (1 << v))) continue;
      const next = cand.slice();
      next[best] = 1 << v;
      rec(next);
      if (count >= limit || aborted) return;
    }
  }
  rec(startCandidates(givens, n));
  return aborted ? -1 : count;
}

export function countFutoshiki(lt, n, givens = null, limit = 2) {
  return searchFutoshiki(lt, n, givens, limit);
}

export function solveFutoshiki(lt, n, givens = null) {
  let sol = null;
  searchFutoshiki(lt, n, givens, 1, (g) => {
    sol = g;
  });
  return sol;
}
