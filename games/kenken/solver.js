// KenKen solver.
// An n×n grid holds 1..n once per row and column (a Latin square), and the grid is
// split into cages. Each cage has an operation and a target:
//   '='  one cell holding exactly the target (a given)
//   '+'  the digits add up to the target
//   '×'  the digits multiply to the target
//   '−'  two cells whose difference is the target
//   '÷'  two cells whose quotient (larger over smaller) is the target
// A digit may repeat inside a cage only when its cells share no row or column.
// cages = [{ cells: [i...], op, target }]

import { POP } from '../../utils/sums.js';

export const OPS = ['+', '−', '×', '÷'];

export function satisfies(op, target, vals) {
  switch (op) {
    case '=':
      return vals[0] === target;
    case '+':
      return vals.reduce((a, b) => a + b, 0) === target;
    case '×':
      return vals.reduce((a, b) => a * b, 1) === target;
    case '−':
      return vals.length === 2 && Math.abs(vals[0] - vals[1]) === target;
    case '÷': {
      if (vals.length !== 2) return false;
      const hi = Math.max(vals[0], vals[1]);
      const lo = Math.min(vals[0], vals[1]);
      return hi % lo === 0 && hi / lo === target;
    }
    default:
      return false;
  }
}

// Every assignment of digits to the cage's cells that meets the target and the row/column rule.
export function cageTuples(cage, n) {
  const cells = cage.cells;
  const out = [];
  const cur = [];
  (function rec(k) {
    if (k === cells.length) {
      if (satisfies(cage.op, cage.target, cur)) out.push(cur.slice());
      return;
    }
    for (let d = 1; d <= n; d++) {
      let ok = true;
      for (let j = 0; j < k; j++) {
        const sameLine = Math.floor(cells[j] / n) === Math.floor(cells[k] / n) || cells[j] % n === cells[k] % n;
        if (sameLine && cur[j] === d) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      cur[k] = d;
      rec(k + 1);
    }
  })(0);
  return out;
}

const lineCache = new Map();
function linesOf(n) {
  if (lineCache.has(n)) return lineCache.get(n);
  const lines = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lineCache.set(n, lines);
  return lines;
}

// Prepares the tuple lists once per puzzle.
export function prepare(cages, n) {
  return cages.map((cage) => ({ cells: cage.cells, tuples: cageTuples(cage, n) }));
}

// Propagates in place. Returns false on a contradiction.
//  - Latin rules: solved digits leave the rest of the line; a digit with one place left goes there
//  - cages: keep only digits that appear in some tuple that still fits every cell's candidates
export function propagate(cand, n, prepared) {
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
    for (const { cells, tuples } of prepared) {
      const k = cells.length;
      const union = new Int32Array(k);
      let any = false;
      for (const t of tuples) {
        let ok = true;
        for (let x = 0; x < k; x++) {
          if (!(cand[cells[x]] & (1 << t[x]))) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        any = true;
        for (let x = 0; x < k; x++) union[x] |= 1 << t[x];
      }
      if (!any) return false;
      for (let x = 0; x < k; x++) {
        const next = cand[cells[x]] & union[x];
        if (next !== cand[cells[x]]) {
          cand[cells[x]] = next;
          changed = true;
        }
      }
    }
  }
  return true;
}

function startCandidates(n) {
  const cand = new Int32Array(n * n);
  cand.fill(((1 << n) - 1) << 1);
  return cand;
}

// Logic only, no guessing. Returns { solved, cand }.
export function logicSolveKenKen(cages, n, known = null, prepared = prepare(cages, n)) {
  const cand = startCandidates(n);
  if (known) known.forEach((v, i) => v && (cand[i] = 1 << v));
  const ok = propagate(cand, n, prepared);
  return { solved: ok && cand.every((m) => POP[m] === 1), cand };
}

// Counts solutions up to `limit`; -1 if `budget` nodes run out.
export function searchKenKen(cages, n, known = null, limit = 2, onSolution = null, budget = Infinity) {
  const prepared = prepare(cages, n);
  let count = 0;
  let nodes = 0;
  let aborted = false;
  function rec(cand) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) {
      aborted = true;
      return;
    }
    if (!propagate(cand, n, prepared)) return;
    let best = -1;
    let bestCount = 99;
    for (let i = 0; i < n * n; i++) {
      const c = POP[cand[i]];
      if (c > 1 && c < bestCount) {
        best = i;
        bestCount = c;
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
  const start = startCandidates(n);
  if (known) known.forEach((v, i) => v && (start[i] = 1 << v));
  rec(start);
  return aborted ? -1 : count;
}

export function countKenKen(cages, n, limit = 2) {
  return searchKenKen(cages, n, null, limit);
}

export function solveKenKen(cages, n) {
  let sol = null;
  searchKenKen(cages, n, null, 1, (g) => {
    sol = g;
  });
  return sol;
}
