// Magic Square solver.
// An n×n grid takes each number from 1 to n² once, and every row, column and both long diagonals add up to the magic
// sum n(n²+1)/2. Some cells are given. The grid is filled in reading order; after each cell the lines through it must
// still be able to reach the magic sum.

export const magicSum = (n) => (n * (n * n + 1)) / 2;

// Counts solutions up to `limit`; onSolution gets the filled grid. -1 when `budget` search steps run out.
// With `rng`, numbers are tried in a random order, so the first solution found is a random magic square.
export function searchMagic(givens, n, limit = 2, onSolution = null, budget = Infinity, rng = null) {
  const total = n * n;
  const target = magicSum(n);
  const grid = new Array(total).fill(0);
  const used = new Array(total + 1).fill(false);
  givens.forEach((v, i) => {
    if (v) {
      grid[i] = v;
      used[v] = true;
    }
  });
  const lines = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lines.push(Array.from({ length: n }, (_, k) => k * n + k));
  lines.push(Array.from({ length: n }, (_, k) => k * n + (n - 1 - k)));
  const linesOf = Array.from({ length: total }, () => []);
  lines.forEach((line, li) => line.forEach((i) => linesOf[i].push(li)));

  let count = 0;
  let nodes = 0;
  let aborted = false;

  function lineFits(li) {
    let sum = 0;
    let empty = 0;
    for (const i of lines[li]) (grid[i] ? (sum += grid[i]) : empty++);
    const need = target - sum;
    if (empty === 0) return need === 0;
    if (empty === 1) return need >= 1 && need <= total && !used[need];
    let low = 0;
    let high = 0;
    for (let v = 1, k = 0; v <= total && k < empty; v++) if (!used[v]) { low += v; k++; }
    for (let v = total, k = 0; v >= 1 && k < empty; v--) if (!used[v]) { high += v; k++; }
    return low <= need && need <= high;
  }
  const cellOk = (i) => linesOf[i].every(lineFits);

  function rec(i) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (i === total) {
      count++;
      if (onSolution) onSolution(grid.slice());
      return;
    }
    if (givens[i]) {
      if (cellOk(i)) rec(i + 1);
      return;
    }
    const order = Array.from({ length: total }, (_, k) => k + 1);
    if (rng) for (let k = total - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    for (const v of order) {
      if (used[v]) continue;
      used[v] = true;
      grid[i] = v;
      if (cellOk(i)) rec(i + 1);
      grid[i] = 0;
      used[v] = false;
      if (aborted || count >= limit) return;
    }
  }
  // a given that already breaks a line ends the search at once
  if (!givens.every((v, i) => !v || cellOk(i))) return 0;
  rec(0);
  return aborted ? -1 : count;
}

export const countMagic = (givens, n, limit = 2) => searchMagic(givens, n, limit);

export function solveMagic(givens, n) {
  let sol = null;
  searchMagic(givens, n, 1, (s) => { sol = s; });
  return sol;
}
