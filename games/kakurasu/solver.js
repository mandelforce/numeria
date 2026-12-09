// Kakurasu solver.
// An n×n grid. Shade cells so that, in each row, the column numbers (1..n) of the shaded cells add up to the
// row clue, and in each column the row numbers (1..n) of the shaded cells add up to the column clue.
// known[i]: -1 unknown, 0 empty, 1 shaded (given cells). Rows are tried one at a time as bitmasks (bit c = shaded
// in column c), and the column sums prune the search.

function rowMasks(n, r, target, known) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) {
    let sum = 0;
    let ok = true;
    for (let c = 0; c < n && ok; c++) {
      const on = (m >> c) & 1;
      const k = known ? known[r * n + c] : -1;
      if ((k === 1 && !on) || (k === 0 && on)) ok = false;
      else if (on) sum += c + 1;
    }
    if (ok && sum === target) out.push(m);
  }
  return out;
}

// Counts solutions up to `limit`. onSolution receives an array with 1 where the cell is shaded.
export function searchKakurasu(n, rowClues, colClues, known = null, limit = 2, onSolution = null) {
  const masks = Array.from({ length: n }, (_, r) => rowMasks(n, r, rowClues[r], known));
  // the most a column can still gain from the rows below row r
  const below = new Array(n + 1).fill(0);
  for (let r = n - 1; r >= 0; r--) below[r] = below[r + 1] + (r + 1);

  const acc = new Array(n).fill(0);
  const pick = new Array(n).fill(0);
  let count = 0;

  function rec(r) {
    if (count >= limit) return;
    if (r === n) {
      if (acc.every((s, c) => s === colClues[c])) {
        count++;
        if (onSolution) {
          const sol = new Array(n * n).fill(0);
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((pick[y] >> x) & 1) sol[y * n + x] = 1;
          onSolution(sol);
        }
      }
      return;
    }
    for (const m of masks[r]) {
      let ok = true;
      for (let c = 0; c < n; c++) {
        if ((m >> c) & 1) acc[c] += r + 1;
        if (acc[c] > colClues[c] || acc[c] + below[r + 1] < colClues[c]) ok = false;
      }
      if (ok) {
        pick[r] = m;
        rec(r + 1);
      }
      for (let c = 0; c < n; c++) if ((m >> c) & 1) acc[c] -= r + 1;
      if (count >= limit) return;
    }
  }
  rec(0);
  return count;
}

export function countKakurasu(n, rowClues, colClues, known = null, limit = 2) {
  return searchKakurasu(n, rowClues, colClues, known, limit);
}

export function solveKakurasu(n, rowClues, colClues, known = null) {
  let sol = null;
  searchKakurasu(n, rowClues, colClues, known, 1, (s) => { sol = s; });
  return sol;
}
