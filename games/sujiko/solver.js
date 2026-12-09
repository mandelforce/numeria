// Sujiko solver.
// An n×n grid takes each number from 1 to n² once. A circle sits where four cells meet and shows the sum of
// those four cells. Some cells are given. The grid is filled in reading order, and a circle is checked as soon as
// its last cell (the lower right one) is placed. circles[r * (n - 1) + c] is the circle below and right of cell (r, c).

// Counts solutions up to `limit`; onSolution gets the filled grid. -1 when `budget` search steps run out.
export function searchSujiko(givens, n, circles, limit = 2, onSolution = null, budget = Infinity) {
  const total = n * n;
  const grid = new Array(total).fill(0);
  const used = new Array(total + 1).fill(false);
  givens.forEach((v, i) => {
    if (v) {
      grid[i] = v;
      used[v] = true;
    }
  });
  let count = 0;
  let nodes = 0;
  let aborted = false;

  // Is the circle whose upper left cell is (r, c) still reachable? Empty cells hold at least 1 and at most n².
  function circleFits(r, c) {
    if (r < 0 || c < 0 || r > n - 2 || c > n - 2) return true;
    const i = r * n + c;
    const cells = [grid[i], grid[i + 1], grid[i + n], grid[i + n + 1]];
    let sum = 0;
    let empty = 0;
    for (const v of cells) (v ? (sum += v) : empty++);
    const target = circles[r * (n - 1) + c];
    if (empty === 0) return sum === target;
    // the empty cells take distinct numbers nobody else uses: bound the sum by the smallest and the largest ones
    let low = 0;
    let high = 0;
    for (let v = 1, k = 0; v <= total && k < empty; v++) if (!used[v]) { low += v; k++; }
    for (let v = total, k = 0; v >= 1 && k < empty; v--) if (!used[v]) { high += v; k++; }
    return sum + low <= target && sum + high >= target;
  }
  // after cell (r, c) is set, every circle it belongs to must still be able to reach its sum
  const circleOk = (r, c) => circleFits(r - 1, c - 1) && circleFits(r - 1, c) && circleFits(r, c - 1) && circleFits(r, c);

  function rec(i) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (i === total) {
      count++;
      if (onSolution) onSolution(grid.slice());
      return;
    }
    const r = Math.floor(i / n);
    const c = i % n;
    if (givens[i]) {
      if (circleOk(r, c)) rec(i + 1);
      return;
    }
    for (let v = 1; v <= total; v++) {
      if (used[v]) continue;
      used[v] = true;
      grid[i] = v;
      if (circleOk(r, c)) rec(i + 1);
      grid[i] = 0;
      used[v] = false;
      if (aborted || count >= limit) return;
    }
  }
  rec(0);
  return aborted ? -1 : count;
}

export function countSujiko(givens, n, circles, limit = 2) {
  return searchSujiko(givens, n, circles, limit);
}

export function solveSujiko(givens, n, circles) {
  let sol = null;
  searchSujiko(givens, n, circles, 1, (s) => { sol = s; });
  return sol;
}
