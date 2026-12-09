// Cross Sums solver.
// An n×n grid of digits 1-9 with a target sum for every row and column. Cross out some digits so the digits
// that remain add up to every target. known[i]: -1 unknown, 0 stays, 1 crossed out (given cells).
// Rows are tried one at a time, each as a bitmask of kept cells (bit c = column c stays); column sums prune the search.

function rowMasks(digits, n, r, target, known) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) {
    let sum = 0;
    let ok = true;
    for (let c = 0; c < n && ok; c++) {
      const keep = (m >> c) & 1;
      const k = known ? known[r * n + c] : -1;
      if ((k === 1 && keep) || (k === 0 && !keep)) ok = false;
      else if (keep) sum += digits[r * n + c];
    }
    if (ok && sum === target) out.push(m);
  }
  return out;
}

// Counts solutions up to `limit`. onSolution receives an array with 1 where the digit is crossed out.
export function searchCross(digits, n, rowSums, colSums, known = null, limit = 2, onSolution = null) {
  const masks = Array.from({ length: n }, (_, r) => rowMasks(digits, n, r, rowSums[r], known));
  // most digits still available in each column below a given row
  const below = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
  for (let r = n - 1; r >= 0; r--) for (let c = 0; c < n; c++) below[r][c] = below[r + 1][c] + digits[r * n + c];

  const acc = new Array(n).fill(0);
  const pick = new Array(n).fill(0);
  let count = 0;

  function rec(r) {
    if (count >= limit) return;
    if (r === n) {
      if (acc.every((s, c) => s === colSums[c])) {
        count++;
        if (onSolution) {
          const sol = new Array(n * n).fill(1);
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((pick[y] >> x) & 1) sol[y * n + x] = 0;
          onSolution(sol);
        }
      }
      return;
    }
    for (const m of masks[r]) {
      let ok = true;
      for (let c = 0; c < n; c++) {
        if ((m >> c) & 1) acc[c] += digits[r * n + c];
        if (acc[c] > colSums[c] || acc[c] + below[r + 1][c] < colSums[c]) ok = false;
      }
      if (ok) {
        pick[r] = m;
        rec(r + 1);
      }
      for (let c = 0; c < n; c++) if ((m >> c) & 1) acc[c] -= digits[r * n + c];
      if (count >= limit) return;
    }
  }
  rec(0);
  return count;
}

export function countCross(digits, n, rowSums, colSums, known = null, limit = 2) {
  return searchCross(digits, n, rowSums, colSums, known, limit);
}

export function solveCross(digits, n, rowSums, colSums, known = null) {
  let sol = null;
  searchCross(digits, n, rowSums, colSums, known, 1, (s) => { sol = s; });
  return sol;
}
