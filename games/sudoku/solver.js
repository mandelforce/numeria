// Sudoku solver tools. Grid = array of 81 numbers, 0 = empty.
// Also used by Killer Sudoku later (PEERS, UNITS).

export const rowOf = (i) => Math.floor(i / 9);
export const colOf = (i) => i % 9;
export const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

// 27 units: 9 rows, 9 columns, 9 boxes
export const UNITS = (() => {
  const units = [];
  for (let r = 0; r < 9; r++) units.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) units.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
  for (let b = 0; b < 9; b++) {
    const r0 = Math.floor(b / 3) * 3;
    const c0 = (b % 3) * 3;
    const u = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) u.push((r0 + r) * 9 + c0 + c);
    units.push(u);
  }
  return units;
})();

// 20 peers per cell
export const PEERS = Array.from({ length: 81 }, (_, i) => {
  const set = new Set();
  for (let j = 0; j < 81; j++) {
    if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) set.add(j);
  }
  return [...set];
});

const PEER_MATRIX = (() => {
  const m = new Uint8Array(81 * 81);
  PEERS.forEach((list, i) => list.forEach((j) => (m[i * 81 + j] = 1)));
  return m;
})();

export const isPeer = (a, b) => PEER_MATRIX[a * 81 + b] === 1;

const ALL = 0x3fe; // bits 1..9

function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

function setup(grid) {
  const rows = new Int32Array(9);
  const cols = new Int32Array(9);
  const boxes = new Int32Array(9);
  for (let i = 0; i < 81; i++) {
    const v = grid[i];
    if (!v) continue;
    const bit = 1 << v;
    const r = rowOf(i);
    const c = colOf(i);
    const b = boxOf(i);
    if (rows[r] & bit || cols[c] & bit || boxes[b] & bit) return null; // contradiction
    rows[r] |= bit;
    cols[c] |= bit;
    boxes[b] |= bit;
  }
  return { rows, cols, boxes };
}

// Backtracking with "fewest candidates first". Stops after `limit` solutions.
// onSolution(grid) is called for each solution found.
function search(grid, limit, rng, onSolution) {
  const g = grid.slice();
  const masks = setup(g);
  if (!masks) return 0;
  const { rows, cols, boxes } = masks;
  let count = 0;

  function rec() {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
      const n = popcount(mask);
      if (n === 0) return;
      if (n < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = n;
        if (n === 1) break;
      }
    }
    if (best === -1) {
      count++;
      if (onSolution) onSolution(g);
      return;
    }
    const digits = [];
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
    if (rng) {
      for (let k = digits.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [digits[k], digits[j]] = [digits[j], digits[k]];
      }
    }
    const r = rowOf(best);
    const c = colOf(best);
    const b = boxOf(best);
    for (const d of digits) {
      const bit = 1 << d;
      g[best] = d;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      rec();
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
      g[best] = 0;
      if (count >= limit) return;
    }
  }

  rec();
  return count;
}

export function countSolutions(grid, limit = 2) {
  return search(grid, limit, null, null);
}

export function solveGrid(grid, rng = null) {
  let solution = null;
  search(grid, 1, rng, (g) => {
    solution = g.slice();
  });
  return solution;
}

// Human-style solver used to grade difficulty.
// techniques: 'naked' (naked singles only) or 'singles' (naked + hidden singles)
export function logicSolve(grid, techniques = 'singles') {
  const g = grid.slice();
  const cand = new Int32Array(81);
  const recompute = () => {
    const m = setup(g);
    if (!m) return false;
    for (let i = 0; i < 81; i++) {
      cand[i] = g[i] ? 0 : ALL & ~(m.rows[rowOf(i)] | m.cols[colOf(i)] | m.boxes[boxOf(i)]);
    }
    return true;
  };
  let steps = 0;
  if (!recompute()) return { solved: false, steps, grid: g };

  for (;;) {
    let progress = false;
    for (let i = 0; i < 81; i++) {
      if (!g[i] && popcount(cand[i]) === 1) {
        g[i] = Math.log2(cand[i]);
        steps++;
        progress = true;
      }
    }
    if (!progress && techniques === 'singles') {
      for (const unit of UNITS) {
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << d;
          let spot = -1;
          let n = 0;
          for (const i of unit) {
            if (g[i] === d) {
              n = -1;
              break;
            }
            if (!g[i] && cand[i] & bit) {
              n++;
              spot = i;
            }
          }
          if (n === 1) {
            g[spot] = d;
            steps++;
            progress = true;
            break;
          }
        }
        if (progress) break;
      }
    }
    if (!progress) break;
    if (!recompute()) return { solved: false, steps, grid: g };
  }
  return { solved: g.every((v) => v > 0), steps, grid: g };
}
