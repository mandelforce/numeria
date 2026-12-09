// Dominosa solver.
// A grid of (n+1) rows by (n+2) columns holds the numbers 0..n. Cover it with dominoes (two touching cells) so that every
// pairing of two numbers (including a number with itself) is used exactly once. partner[i] is the cell that cell i is
// joined to. The grid is covered cell by cell, always starting at the first uncovered cell and pairing it with the cell to
// its right or below, so each tiling is found once.

export const dims = (n) => ({ rows: n + 1, cols: n + 2 });
const pairKey = (a, b, n) => (a < b ? a * (n + 1) + b : b * (n + 1) + a);

// Counts solutions up to `limit`. onSolution gets partner[]. -1 when `budget` steps run out.
export function searchDominosa(numbers, n, limit = 2, onSolution = null, budget = Infinity, known = null) {
  const { rows, cols } = dims(n);
  const total = rows * cols;
  const partner = new Array(total).fill(-1);
  const used = new Uint8Array((n + 1) * (n + 1));
  let count = 0;
  let nodes = 0;
  let aborted = false;

  // cells already joined (givens) are placed first
  if (known) {
    for (let i = 0; i < total; i++) {
      const j = known[i];
      if (j > i) {
        partner[i] = j;
        partner[j] = i;
        used[pairKey(numbers[i], numbers[j], n)] = 1;
      }
    }
  }

  function rec(from) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    let i = from;
    while (i < total && partner[i] >= 0) i++;
    if (i === total) {
      count++;
      if (onSolution) onSolution(partner.slice());
      return;
    }
    const r = Math.floor(i / cols);
    const c = i % cols;
    const options = [];
    if (c < cols - 1 && partner[i + 1] < 0) options.push(i + 1);
    if (r < rows - 1 && partner[i + cols] < 0) options.push(i + cols);
    for (const j of options) {
      const k = pairKey(numbers[i], numbers[j], n);
      if (used[k]) continue;
      used[k] = 1;
      partner[i] = j;
      partner[j] = i;
      rec(i + 1);
      partner[i] = -1;
      partner[j] = -1;
      used[k] = 0;
      if (aborted || count >= limit) return;
    }
  }
  rec(0);
  return aborted ? -1 : count;
}

export const countDominosa = (numbers, n, limit = 2, known = null) => searchDominosa(numbers, n, limit, null, Infinity, known);

export function solveDominosa(numbers, n, known = null) {
  let sol = null;
  searchDominosa(numbers, n, 1, (p) => { sol = p; }, Infinity, known);
  return sol;
}
