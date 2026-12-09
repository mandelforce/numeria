// Number Link solver.
// An n×n grid has pairs of numbered endpoints. Join each pair with a path through touching cells so that no paths cross
// or share a cell and every cell is used. ends[c] = [a, b] are the two cells of color c (1-based colors). A solution is an
// array of colors, one per cell (0 never appears once solved). Paths are grown from one endpoint of each color toward the
// other, always extending the color with the fewest choices, and dead cells (empty ones that can no longer be reached by a
// path on two sides) prune the search.

function neighborsOf(i, n) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  if (r < n - 1) out.push(i + n);
  return out;
}

// Counts solutions up to `limit`; onSolution gets the color of every cell. -1 when `budget` steps run out.
export function searchNumberLink(n, ends, limit = 2, onSolution = null, budget = Infinity) {
  const total = n * n;
  const colors = ends.length;
  const nb = Array.from({ length: total }, (_, i) => neighborsOf(i, n));
  const grid = new Array(total).fill(0);
  const head = new Array(colors + 1).fill(-1); // current end of each growing path
  const goal = new Array(colors + 1).fill(-1);
  const done = new Array(colors + 1).fill(false);
  ends.forEach(([a, b], k) => {
    const c = k + 1;
    grid[a] = c;
    grid[b] = c;
    head[c] = a;
    goal[c] = b;
  });
  let count = 0;
  let nodes = 0;
  let aborted = false;
  let remaining = colors;

  // can a cell still be part of some path? an empty cell needs two neighbours that are empty, or the head or goal of an unfinished color
  function alive(i) {
    let open = 0;
    for (const j of nb[i]) {
      if (!grid[j]) open++;
      else {
        const c = grid[j];
        if (!done[c] && (j === head[c] || j === goal[c])) open++;
      }
    }
    return open >= 2;
  }

  function rec() {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (remaining === 0) {
      if (grid.every(Boolean)) {
        count++;
        if (onSolution) onSolution(grid.slice());
      }
      return;
    }
    // the unfinished color with the fewest ways to grow
    let bestColor = 0;
    let bestMoves = null;
    for (let c = 1; c <= colors; c++) {
      if (done[c]) continue;
      const moves = nb[head[c]].filter((j) => !grid[j] || j === goal[c]);
      if (!moves.length) return;
      if (!bestMoves || moves.length < bestMoves.length) {
        bestMoves = moves;
        bestColor = c;
        if (moves.length === 1) break;
      }
    }
    const c = bestColor;
    const from = head[c];
    for (const j of bestMoves) {
      if (j === goal[c]) {
        done[c] = true;
        remaining--;
        // finishing a path may strand cells; check the neighbours of the cells it freed
        let ok = true;
        for (const x of nb[from].concat(nb[j])) if (!grid[x] && !alive(x)) ok = false;
        if (ok) rec();
        done[c] = false;
        remaining++;
      } else {
        grid[j] = c;
        head[c] = j;
        let ok = true;
        for (const x of nb[j].concat(nb[from])) if (!grid[x] && !alive(x)) { ok = false; break; }
        if (ok) rec();
        grid[j] = 0;
        head[c] = from;
      }
      if (aborted || count >= limit) return;
    }
  }
  rec();
  return aborted ? -1 : count;
}

export const countNumberLink = (n, ends, limit = 2) => searchNumberLink(n, ends, limit);

export function solveNumberLink(n, ends) {
  let sol = null;
  searchNumberLink(n, ends, 1, (s) => { sol = s; });
  return sol;
}
