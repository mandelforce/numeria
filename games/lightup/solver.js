// Light Up solver.
// The layout cache depends only on which cells are black, so numbers may change freely afterwards.
// grid[i]: -1 white cell, 0..4 black cell with that number, 5 black cell with no number.
// Place bulbs on white cells so that every white cell is lit, no bulb lights another bulb,
// and each numbered black cell touches exactly that many bulbs. A bulb lights its row and column until a black cell.
// State arrays use -1 unknown, 0 no bulb, 1 bulb (black cells are ignored).

export const WHITE = -1;
export const BLACK = 5;
export const isBlack = (v) => v >= 0;

const cache = new WeakMap();
export function layoutOf(grid, n) {
  if (cache.has(grid)) return cache.get(grid);
  const see = new Array(n * n).fill(null);
  const adj = new Array(n * n).fill(null);
  const blacks = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    if (grid[i] === WHITE) {
      const out = [];
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let rr = r + dr;
        let cc = c + dc;
        while (rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr * n + cc] === WHITE) {
          out.push(rr * n + cc);
          rr += dr;
          cc += dc;
        }
      }
      see[i] = out;
    } else {
      const list = [];
      if (r > 0 && grid[i - n] === WHITE) list.push(i - n);
      if (r < n - 1 && grid[i + n] === WHITE) list.push(i + n);
      if (c > 0 && grid[i - 1] === WHITE) list.push(i - 1);
      if (c < n - 1 && grid[i + 1] === WHITE) list.push(i + 1);
      adj[i] = list;
      blacks.push(i);
    }
  }
  const out = { see, adj, blacks };
  cache.set(grid, out);
  return out;
}

// Applies every forced move. Returns false when the state breaks a rule.
export function propagate(b, grid, n) {
  const { see, adj, blacks } = layoutOf(grid, n);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n * n; i++) {
      if (grid[i] !== WHITE) continue;
      if (b[i] === 1) {
        for (const j of see[i]) {
          if (b[j] === 1) return false;
          if (b[j] === -1) { b[j] = 0; changed = true; }
        }
      }
    }
    for (let i = 0; i < n * n; i++) {
      if (grid[i] !== WHITE) continue;
      let lit = b[i] === 1 || see[i].some((j) => b[j] === 1);
      if (lit) continue;
      let only = b[i] === -1 ? i : -1;
      let count = b[i] === -1 ? 1 : 0;
      for (const j of see[i]) if (b[j] === -1) { count++; only = j; }
      if (!count) return false;
      if (count === 1) { b[only] = 1; changed = true; }
    }
    for (const i of blacks) {
      if (grid[i] === BLACK) continue;
      let ones = 0;
      let unk = 0;
      for (const j of adj[i]) { if (b[j] === 1) ones++; else if (b[j] === -1) unk++; }
      const need = grid[i];
      if (ones > need || ones + unk < need) return false;
      if (unk && ones === need) { for (const j of adj[i]) if (b[j] === -1) b[j] = 0; changed = true; }
      else if (unk && ones + unk === need) { for (const j of adj[i]) if (b[j] === -1) b[j] = 1; changed = true; }
    }
  }
  return true;
}

export function initialState(grid, n, known = null) {
  const b = new Int8Array(n * n).fill(-1);
  if (known) for (let i = 0; i < n * n; i++) if (grid[i] === WHITE && known[i] >= 0) b[i] = known[i];
  return b;
}

export function logicSolveLightUp(grid, n, known = null) {
  const b = initialState(grid, n, known);
  const ok = propagate(b, grid, n);
  let solved = ok;
  for (let i = 0; i < n * n; i++) if (grid[i] === WHITE && b[i] === -1) solved = false;
  return { b, ok, solved };
}

// Counts solutions up to `limit`. With `rng`, branches are tried in random order (to find a random solution).
export function searchLightUp(grid, n, limit = 2, onSolution = null, rng = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(b) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(b, grid, n)) return;
    let pick = -1;
    for (let i = 0; i < n * n; i++) if (grid[i] === WHITE && b[i] === -1) { pick = i; break; }
    if (pick < 0) {
      count++;
      if (onSolution) onSolution(b);
      return;
    }
    const order = rng && rng() < 0.5 ? [0, 1] : [1, 0];
    for (const v of order) {
      const next = Int8Array.from(b);
      next[pick] = v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialState(grid, n));
  return steps > budget ? -1 : count;
}

export function countLightUp(grid, n, limit = 2) {
  return searchLightUp(grid, n, limit);
}

export function solveLightUp(grid, n) {
  let found = null;
  searchLightUp(grid, n, 1, (b) => { found = Array.from(b, (v, i) => (grid[i] === WHITE ? v : 0)); });
  return found;
}
