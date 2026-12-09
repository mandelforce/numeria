// Tents solver.
// grid[i]: 1 tree, 0 empty. rowClues / colClues: how many tents each row and column holds.
// Every tree gets its own tent right next to it (up, down, left or right), and no two tents touch,
// not even diagonally. State arrays use -1 unknown, 0 grass, 1 tent (trees are ignored).

const cache = new WeakMap();
export function layoutOf(grid, n) {
  if (cache.has(grid)) return cache.get(grid);
  const near = []; // 8 neighbors
  const side = []; // 4 neighbors
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const a = [];
    const s = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if ((!dr && !dc) || rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        a.push(rr * n + cc);
        if (!dr || !dc) s.push(rr * n + cc);
      }
    }
    near.push(a);
    side.push(s);
  }
  const trees = [];
  for (let i = 0; i < n * n; i++) if (grid[i] === 1) trees.push(i);
  const out = { near, side, trees };
  cache.set(grid, out);
  return out;
}

export function initialState(grid, n, known = null) {
  const { side } = layoutOf(grid, n);
  const b = new Int8Array(n * n).fill(-1);
  for (let i = 0; i < n * n; i++) {
    if (grid[i] === 1) continue;
    if (!side[i].some((j) => grid[j] === 1)) b[i] = 0; // a tent must touch a tree
    else if (known && known[i] >= 0) b[i] = known[i];
  }
  return b;
}

// Can every tree get its own tent from the cells still allowed to hold one?
function matchable(b, grid, n) {
  const { side, trees } = layoutOf(grid, n);
  const owner = new Map();
  const tryTree = (t, seen) => {
    for (const c of side[t]) {
      if (grid[c] === 1 || b[c] === 0 || seen.has(c)) continue;
      seen.add(c);
      if (!owner.has(c) || tryTree(owner.get(c), seen)) { owner.set(c, t); return true; }
    }
    return false;
  };
  for (const t of trees) if (!tryTree(t, new Set())) return false;
  return true;
}

export function propagate(b, grid, n, rowClues, colClues) {
  const { near, side, trees } = layoutOf(grid, n);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n * n; i++) {
      if (b[i] !== 1) continue;
      for (const j of near[i]) {
        if (b[j] === 1) return false;
        if (b[j] === -1) { b[j] = 0; changed = true; }
      }
    }
    for (let k = 0; k < n; k++) {
      for (const [clue, cells] of [
        [rowClues[k], Array.from({ length: n }, (_, x) => k * n + x)],
        [colClues[k], Array.from({ length: n }, (_, x) => x * n + k)],
      ]) {
        let ones = 0;
        let unk = 0;
        for (const j of cells) { if (grid[j] === 1) continue; if (b[j] === 1) ones++; else if (b[j] === -1) unk++; }
        if (ones > clue || ones + unk < clue) return false;
        if (unk && ones === clue) { for (const j of cells) if (grid[j] !== 1 && b[j] === -1) b[j] = 0; changed = true; }
        else if (unk && ones + unk === clue) { for (const j of cells) if (grid[j] !== 1 && b[j] === -1) b[j] = 1; changed = true; }
      }
    }
    for (const t of trees) {
      let tent = 0;
      let unk = 0;
      let last = -1;
      for (const j of side[t]) { if (grid[j] === 1) continue; if (b[j] === 1) tent++; else if (b[j] === -1) { unk++; last = j; } }
      if (!tent && !unk) return false;
      if (!tent && unk === 1) { b[last] = 1; changed = true; }
    }
  }
  return matchable(b, grid, n);
}

export function logicSolveTents(grid, n, rowClues, colClues, known = null) {
  const b = initialState(grid, n, known);
  const ok = propagate(b, grid, n, rowClues, colClues);
  let solved = ok;
  for (let i = 0; i < n * n; i++) if (grid[i] !== 1 && b[i] === -1) solved = false;
  return { b, ok, solved };
}

export function searchTents(grid, n, rowClues, colClues, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(b) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(b, grid, n, rowClues, colClues)) return;
    let pick = -1;
    for (let i = 0; i < n * n; i++) if (grid[i] !== 1 && b[i] === -1) { pick = i; break; }
    if (pick < 0) {
      count++;
      if (onSolution) onSolution(b);
      return;
    }
    for (const v of [1, 0]) {
      const next = Int8Array.from(b);
      next[pick] = v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialState(grid, n));
  return steps > budget ? -1 : count;
}

export function countTents(grid, n, rowClues, colClues, limit = 2) {
  return searchTents(grid, n, rowClues, colClues, limit);
}

export function solveTents(grid, n, rowClues, colClues) {
  let found = null;
  searchTents(grid, n, rowClues, colClues, 1, (b) => { found = Array.from(b, (v, i) => (grid[i] === 1 ? 0 : v === 1 ? 1 : 0)); });
  return found;
}
