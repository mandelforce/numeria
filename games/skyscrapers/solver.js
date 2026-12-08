// Skyscrapers solver.
// An n×n grid holds heights 1..n, each once per row and column (a Latin square).
// A clue outside the grid is how many buildings you can see from that side:
// a taller building hides every shorter one behind it.
// clues = { top[n], bottom[n], left[n], right[n] } with 0 = no clue.
// givens[n*n] may fix some heights (0 = empty).

import { POP } from '../../utils/sums.js';

export function visible(heights) {
  let max = 0;
  let count = 0;
  for (const v of heights) {
    if (v > max) {
      max = v;
      count++;
    }
  }
  return count;
}

export function cluesFor(grid, n) {
  const top = [];
  const bottom = [];
  const left = [];
  const right = [];
  for (let c = 0; c < n; c++) {
    const col = [];
    for (let r = 0; r < n; r++) col.push(grid[r * n + c]);
    top.push(visible(col));
    bottom.push(visible(col.slice().reverse()));
  }
  for (let r = 0; r < n; r++) {
    const row = grid.slice(r * n, r * n + n);
    left.push(visible(row));
    right.push(visible(row.slice().reverse()));
  }
  return { top, bottom, left, right };
}

// Lines: each row and column as cell indices, read from its "start" side
// (left for rows, top for columns), with the clue pair at both ends.
export function linesOf(clues, n) {
  const lines = [];
  for (let r = 0; r < n; r++) {
    lines.push({ cells: Array.from({ length: n }, (_, c) => r * n + c), a: clues.left[r], b: clues.right[r] });
  }
  for (let c = 0; c < n; c++) {
    lines.push({ cells: Array.from({ length: n }, (_, r) => r * n + c), a: clues.top[c], b: clues.bottom[c] });
  }
  return lines;
}

// All permutations of 1..n, grouped by [front clue][back clue]; index 0 = "any".
const PERM_CACHE = new Map();
function permsFor(n) {
  if (PERM_CACHE.has(n)) return PERM_CACHE.get(n);
  const table = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => []));
  const cur = [];
  const used = new Array(n + 1).fill(false);
  (function rec() {
    if (cur.length === n) {
      const p = Uint8Array.from(cur);
      const a = visible(cur);
      const b = visible(cur.slice().reverse());
      table[a][b].push(p);
      table[a][0].push(p);
      table[0][b].push(p);
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (used[v]) continue;
      used[v] = true;
      cur.push(v);
      rec();
      cur.pop();
      used[v] = false;
    }
  })();
  PERM_CACHE.set(n, table);
  return table;
}

// Propagates in place. Returns false on a contradiction.
//  - Latin rules: solved heights leave the rest of the line; a height with one
//    place left in a line goes there
//  - every line with a clue keeps only heights that appear, at that position,
//    in some ordering that matches the clues and the current candidates
function propagate(cand, n, lines, perms) {
  const all = ((1 << n) - 1) << 1;
  let changed = true;
  while (changed) {
    changed = false;
    for (const line of lines) {
      const cells = line.cells;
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
      if (!line.a && !line.b) continue;
      const union = new Int32Array(n);
      let any = false;
      for (const p of perms[line.a][line.b]) {
        let ok = true;
        for (let k = 0; k < n; k++) {
          if (!(cand[cells[k]] & (1 << p[k]))) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        any = true;
        for (let k = 0; k < n; k++) union[k] |= 1 << p[k];
      }
      if (!any) return false;
      for (let k = 0; k < n; k++) {
        const i = cells[k];
        const next = cand[i] & union[k];
        if (next !== cand[i]) {
          if (!next) return false;
          cand[i] = next;
          changed = true;
        }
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
export function logicSolveSkyscrapers(clues, n, givens = null) {
  const cand = startCandidates(givens, n);
  const ok = propagate(cand, n, linesOf(clues, n), permsFor(n));
  return { solved: ok && cand.every((m) => POP[m] === 1), cand };
}

// Counts solutions up to `limit`; -1 if `budget` nodes run out.
export function searchSkyscrapers(clues, n, givens = null, limit = 2, onSolution = null, budget = Infinity) {
  const lines = linesOf(clues, n);
  const perms = permsFor(n);
  let count = 0;
  let nodes = 0;
  let aborted = false;
  function rec(cand) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) {
      aborted = true;
      return;
    }
    if (!propagate(cand, n, lines, perms)) return;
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

export function countSkyscraperSolutions(clues, n, givens = null, limit = 2) {
  return searchSkyscrapers(clues, n, givens, limit);
}

export function solveSkyscrapers(clues, n, givens = null) {
  let sol = null;
  searchSkyscrapers(clues, n, givens, 1, (g) => {
    sol = g;
  });
  return sol;
}
