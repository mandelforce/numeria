// Killer Sudoku solver.
// Normal Sudoku rules plus cages: each cage lists its cells and their sum,
// and no digit repeats inside a cage. givens[81] may hold a few fixed digits (0 = empty).

import { UNITS } from '../sudoku/solver.js';
import { POP, SUM, COMBOS } from '../../utils/sums.js';

const ALL = 0x3fe;

export function cageIndex(cages) {
  const cageOf = new Int16Array(81).fill(-1);
  cages.forEach((cage, k) => cage.cells.forEach((i) => (cageOf[i] = k)));
  return cageOf;
}

// Propagates constraints in place on a candidate array (bitmask per cell).
// Returns false on a contradiction.
//  - a solved digit is removed from the rest of its row, column, box and cage
//  - a digit with only one place left in a row, column or box goes there
//  - each cage keeps only the digit sets that add up to its sum, fit the cells'
//    candidates and cover them; cells are narrowed to the union of those sets
function propagate(cand, cages, cageMembers) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const unit of UNITS) {
      let solved = 0;
      for (const i of unit) {
        const m = cand[i];
        if (POP[m] === 1) {
          if (solved & m) return false;
          solved |= m;
        }
      }
      // once: digits seen in at least one cell; twice: in two or more
      let once = 0;
      let twice = 0;
      for (const i of unit) {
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
      if (once !== ALL) return false; // some digit has no place left
      const hidden = once & ~twice & ~solved; // digits with exactly one place
      if (hidden) {
        for (const i of unit) {
          const h = cand[i] & hidden;
          if (!h) continue;
          if (POP[h] > 1) return false; // one cell would need two digits
          if (cand[i] !== h) {
            cand[i] = h;
            changed = true;
          }
        }
      }
    }
    for (let k = 0; k < cages.length; k++) {
      const cells = cageMembers[k];
      let fixed = 0;
      const empty = [];
      for (const i of cells) {
        const m = cand[i];
        if (POP[m] === 1) {
          if (fixed & m) return false;
          fixed |= m;
        } else empty.push(i);
      }
      const rest = cages[k].sum - SUM[fixed];
      if (!empty.length) {
        if (rest !== 0) return false;
        continue;
      }
      if (rest < 0 || rest > 45) return false;
      let union = 0;
      for (const combo of COMBOS[empty.length][rest]) {
        if (combo & fixed) continue;
        let cover = 0;
        let ok = true;
        for (const i of empty) {
          const x = cand[i] & combo;
          if (!x) {
            ok = false;
            break;
          }
          cover |= x;
        }
        if (ok && cover === combo) union |= combo;
      }
      if (!union) return false;
      for (const i of empty) {
        const next = cand[i] & union & ~fixed;
        if (!next) return false;
        if (next !== cand[i]) {
          cand[i] = next;
          changed = true;
        }
      }
    }
  }
  return true;
}

// Counts solutions up to `limit`. Returns -1 if `budget` search nodes run out.
export function searchKiller(givens, cages, limit = 2, onSolution = null, budget = Infinity) {
  const cageMembers = cages.map((c) => c.cells);
  const start = new Int32Array(81);
  for (let i = 0; i < 81; i++) start[i] = givens[i] ? 1 << givens[i] : ALL;

  let count = 0;
  let nodes = 0;
  let aborted = false;

  function rec(cand) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) {
      aborted = true;
      return;
    }
    if (!propagate(cand, cages, cageMembers)) return;
    let best = -1;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      const k = POP[cand[i]];
      if (k > 1 && k < bestCount) {
        best = i;
        bestCount = k;
        if (k === 2) break;
      }
    }
    if (best < 0) {
      count++;
      if (onSolution) onSolution(Array.from(cand, (m) => Math.log2(m)));
      return;
    }
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      if (!(cand[best] & bit)) continue;
      const next = cand.slice();
      next[best] = bit;
      rec(next);
      if (count >= limit || aborted) return;
    }
  }

  rec(start);
  return aborted ? -1 : count;
}

export function countKillerSolutions(givens, cages, limit = 2) {
  return searchKiller(givens, cages, limit);
}

export function solveKiller(givens, cages) {
  let sol = null;
  searchKiller(givens, cages, 1, (g) => {
    sol = g;
  });
  return sol;
}
