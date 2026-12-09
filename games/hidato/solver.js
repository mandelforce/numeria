// Hidato solver.
// An n×n grid holds the numbers 1..n². Each number touches the next one, sideways or diagonally.
// Some numbers are given, always including 1 and n². The solver builds the path from 1 upward: after k it tries
// every free neighbor for k + 1, or checks the given cell when k + 1 is a given. A cell that holds a given is
// reserved for that number, and a step is dropped when the next given is too far away to reach in time.

export function around(i, n) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
    }
  }
  return out;
}

const dist = (a, b, n) => Math.max(Math.abs(Math.floor(a / n) - Math.floor(b / n)), Math.abs((a % n) - (b % n)));

// Counts solutions up to `limit`; -1 when `budget` search steps run out. onSolution gets the filled grid.
export function searchHidato(givens, n, limit = 2, onSolution = null, budget = Infinity) {
  const total = n * n;
  const posOf = new Array(total + 1).fill(-1);
  givens.forEach((v, i) => { if (v) posOf[v] = i; });
  if (posOf[1] < 0 || posOf[total] < 0) return 0;

  // for each k: the next given number above k
  const nextGiven = new Array(total + 2).fill(total + 1);
  let last = total + 1;
  for (let k = total; k >= 0; k--) {
    nextGiven[k] = last;
    if (k >= 1 && posOf[k] >= 0) last = k;
  }

  const grid = new Array(total).fill(0);
  let count = 0;
  let nodes = 0;
  let aborted = false;

  function rec(k, cur) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (k === total) {
      count++;
      if (onSolution) onSolution(grid.slice());
      return;
    }
    const want = k + 1;
    if (posOf[want] >= 0) {
      const p = posOf[want];
      if (dist(cur, p, n) !== 1) return;
      grid[p] = want;
      rec(want, p);
      grid[p] = 0;
      return;
    }
    const g = nextGiven[want];
    const gp = posOf[g];
    for (const j of around(cur, n)) {
      if (grid[j] || givens[j]) continue;
      if (g <= total && dist(j, gp, n) > g - want) continue;
      grid[j] = want;
      rec(want, j);
      grid[j] = 0;
      if (aborted || count >= limit) return;
    }
  }

  grid[posOf[1]] = 1;
  rec(1, posOf[1]);
  return aborted ? -1 : count;
}

export function countHidato(givens, n, limit = 2) {
  return searchHidato(givens, n, limit);
}

export function solveHidato(givens, n) {
  let sol = null;
  searchHidato(givens, n, 1, (s) => { sol = s; });
  return sol;
}
