// Nonogram solver tools.
// Grid: w×h array, 1 = filled, 0 = empty. Clues: arrays of block lengths per
// row (left to right) and per column (top to bottom). An empty line has clue [].
// Working state for the solver: -1 unknown, 0 empty, 1 filled.

export function lineClue(cells) {
  const out = [];
  let run = 0;
  for (const c of cells) {
    if (c === 1) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  if (run) out.push(run);
  return out;
}

export function cluesFor(grid, w, h) {
  const rows = [];
  const cols = [];
  for (let r = 0; r < h; r++) rows.push(lineClue(grid.slice(r * w, r * w + w)));
  for (let c = 0; c < w; c++) {
    const col = [];
    for (let r = 0; r < h; r++) col.push(grid[r * w + c]);
    cols.push(lineClue(col));
  }
  return { rows, cols };
}

// Exact line deduction. Given the clue and the current line (-1/0/1), returns
// a new line where every cell that is the same in ALL valid placements is
// fixed, or null if no placement fits.
export function solveLine(clue, line) {
  const L = line.length;
  const k = clue.length;

  // emptyUpTo[i] = no filled cell in line[0..i)
  // fwd[i][j]: line[0..i) can hold blocks 0..j-1, with cell i-1 not part of
  //            a block that continues (i.e. line[0..i) is a complete prefix).
  const fwd = Array.from({ length: L + 1 }, () => new Uint8Array(k + 1));
  const bwd = Array.from({ length: L + 2 }, () => new Uint8Array(k + 2));
  const noEmpty = (s, e) => {
    for (let x = s; x < e; x++) if (line[x] === 0) return false;
    return true;
  };

  fwd[0][0] = 1;
  for (let i = 1; i <= L; i++) {
    for (let j = 0; j <= k; j++) {
      // cell i-1 empty
      if (line[i - 1] !== 1 && fwd[i - 1][j]) {
        fwd[i][j] = 1;
        continue;
      }
      // block j-1 ends at cell i-1
      if (j > 0) {
        const len = clue[j - 1];
        const s = i - len;
        if (s < 0 || !noEmpty(s, i)) continue;
        if (s === 0) {
          if (j === 1) fwd[i][j] = 1;
        } else if (line[s - 1] !== 1 && fwd[s - 1][j - 1]) fwd[i][j] = 1;
      }
    }
  }
  if (!fwd[L][k]) return null;

  // bwd[i][j]: line[i..L) can hold blocks j..k-1 (complete suffix)
  bwd[L][k] = 1;
  bwd[L + 1][k] = 1;
  for (let i = L - 1; i >= 0; i--) {
    for (let j = k; j >= 0; j--) {
      if (line[i] !== 1 && bwd[i + 1][j]) {
        bwd[i][j] = 1;
        continue;
      }
      if (j < k) {
        const len = clue[j];
        const e = i + len;
        if (e > L || !noEmpty(i, e)) continue;
        if (e === L) {
          if (j === k - 1) bwd[i][j] = 1;
        } else if (line[e] !== 1 && bwd[e + 1][j + 1]) bwd[i][j] = 1;
      }
    }
  }

  const canEmpty = new Uint8Array(L);
  const canFill = new Uint8Array(L);
  // a cell can be empty if some split puts blocks 0..j-1 before it and j..k-1 after it
  for (let p = 0; p < L; p++) {
    if (line[p] === 1) continue;
    for (let j = 0; j <= k; j++) {
      if (fwd[p][j] && bwd[p + 1][j]) {
        canEmpty[p] = 1;
        break;
      }
    }
  }
  // a cell can be filled if some block j can sit on [s, s+len) covering it
  for (let j = 0; j < k; j++) {
    const len = clue[j];
    for (let s = 0; s + len <= L; s++) {
      const e = s + len;
      if (!noEmpty(s, e)) continue;
      const before = s === 0 ? j === 0 : line[s - 1] !== 1 && fwd[s - 1][j];
      if (!before) continue;
      const after = e === L ? j === k - 1 : line[e] !== 1 && bwd[e + 1][j + 1];
      if (!after) continue;
      for (let x = s; x < e; x++) canFill[x] = 1;
    }
  }

  const out = line.slice();
  for (let p = 0; p < L; p++) {
    if (canFill[p] && !canEmpty[p]) out[p] = 1;
    else if (!canFill[p] && canEmpty[p]) out[p] = 0;
    else if (!canFill[p] && !canEmpty[p]) return null;
  }
  return out;
}

// Repeats line deduction over rows and columns until nothing changes.
// Returns { state, solved, contradiction, sweeps }.
export function lineSolve(clues, w, h, start = null) {
  const state = start ? start.slice() : new Array(w * h).fill(-1);
  const dirtyRows = new Uint8Array(h).fill(1);
  const dirtyCols = new Uint8Array(w).fill(1);
  let sweeps = 0;
  let changed = true;
  while (changed) {
    changed = false;
    sweeps++;
    for (let r = 0; r < h; r++) {
      if (!dirtyRows[r]) continue;
      dirtyRows[r] = 0;
      const line = state.slice(r * w, r * w + w);
      if (!line.includes(-1)) continue;
      const res = solveLine(clues.rows[r], line);
      if (!res) return { state, solved: false, contradiction: true, sweeps };
      for (let c = 0; c < w; c++) {
        if (res[c] !== line[c]) {
          state[r * w + c] = res[c];
          dirtyCols[c] = 1;
          changed = true;
        }
      }
    }
    for (let c = 0; c < w; c++) {
      if (!dirtyCols[c]) continue;
      dirtyCols[c] = 0;
      const line = [];
      for (let r = 0; r < h; r++) line.push(state[r * w + c]);
      if (!line.includes(-1)) continue;
      const res = solveLine(clues.cols[c], line);
      if (!res) return { state, solved: false, contradiction: true, sweeps };
      for (let r = 0; r < h; r++) {
        if (res[r] !== line[r]) {
          state[r * w + c] = res[r];
          dirtyRows[r] = 1;
          changed = true;
        }
      }
    }
  }
  return { state, solved: !state.includes(-1), contradiction: false, sweeps };
}

// Full solver: line logic plus backtracking on undecided cells.
// Counts solutions up to `limit`; calls onSolution(grid) for each.
export function searchNonogram(clues, w, h, limit = 2, onSolution = null) {
  let count = 0;
  function rec(start) {
    if (count >= limit) return;
    const res = lineSolve(clues, w, h, start);
    if (res.contradiction) return;
    if (res.solved) {
      count++;
      if (onSolution) onSolution(res.state.slice());
      return;
    }
    const i = res.state.indexOf(-1);
    for (const v of [1, 0]) {
      const next = res.state.slice();
      next[i] = v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(null);
  return count;
}

export function countNonogramSolutions(clues, w, h, limit = 2) {
  return searchNonogram(clues, w, h, limit, null);
}

export function solveNonogram(clues, w, h) {
  let sol = null;
  searchNonogram(clues, w, h, 1, (g) => {
    sol = g;
  });
  return sol;
}
