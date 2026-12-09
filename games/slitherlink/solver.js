// Slitherlink solver.
// An n×n grid of cells with (n+1)×(n+1) dots. Draw lines along the cell edges to make ONE closed loop that never
// crosses or branches. A number in a cell says how many of its four sides are part of the loop.
// Edges are numbered: horizontal ones first (row r of dots, column c: r*n + c), then vertical ones.
// clues[i] is -1 for a blank cell, otherwise 0..3. State arrays use -1 unknown, 0 no line, 1 line.

const cache = new Map();
export function layoutOf(n) {
  if (cache.has(n)) return cache.get(n);
  const nH = (n + 1) * n;
  const total = nH * 2;
  const H = (r, c) => r * n + c;
  const V = (r, c) => nH + r * (n + 1) + c;
  const cells = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push([H(r, c), H(r + 1, c), V(r, c), V(r, c + 1)]);
  const dots = [];
  const ends = new Array(total);
  for (let r = 0; r <= n; r++) {
    for (let c = 0; c <= n; c++) {
      const list = [];
      if (c > 0) list.push(H(r, c - 1));
      if (c < n) list.push(H(r, c));
      if (r > 0) list.push(V(r - 1, c));
      if (r < n) list.push(V(r, c));
      dots.push(list);
    }
  }
  const dot = (r, c) => r * (n + 1) + c;
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) ends[H(r, c)] = [dot(r, c), dot(r, c + 1)];
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) ends[V(r, c)] = [dot(r, c), dot(r + 1, c)];
  const out = { n, nH, total, H, V, cells, dots, ends };
  cache.set(n, out);
  return out;
}

// Returns false when a rule is broken. Fills in every move that is forced.
export function propagate(e, clues, n) {
  const { cells, dots, ends, total } = layoutOf(n);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n * n; i++) {
      const need = clues[i];
      if (need < 0) continue;
      let ones = 0;
      let unk = 0;
      for (const x of cells[i]) { if (e[x] === 1) ones++; else if (e[x] === -1) unk++; }
      if (ones > need || ones + unk < need) return false;
      if (unk && ones === need) { for (const x of cells[i]) if (e[x] === -1) e[x] = 0; changed = true; }
      else if (unk && ones + unk === need) { for (const x of cells[i]) if (e[x] === -1) e[x] = 1; changed = true; }
    }
    for (const list of dots) {
      let ones = 0;
      let unk = 0;
      for (const x of list) { if (e[x] === 1) ones++; else if (e[x] === -1) unk++; }
      if (ones > 2) return false;
      if (ones === 2 && unk) { for (const x of list) if (e[x] === -1) e[x] = 0; changed = true; }
      else if (ones === 1) {
        if (!unk) return false;
        if (unk === 1) { for (const x of list) if (e[x] === -1) e[x] = 1; changed = true; }
      } else if (ones === 0 && unk === 1) { for (const x of list) if (e[x] === -1) e[x] = 0; changed = true; }
    }
    if (changed) continue;
    // A closed loop must be the whole loop.
    let onesTotal = 0;
    for (let x = 0; x < total; x++) if (e[x] === 1) onesTotal++;
    if (!onesTotal) continue;
    const seen = new Uint8Array(total);
    const dotCount = dots.length;
    for (let x = 0; x < total; x++) {
      if (e[x] !== 1 || seen[x]) continue;
      // Walk the component.
      let edgesIn = 0;
      let closed = true;
      const stack = [x];
      seen[x] = 1;
      const dotSeen = new Uint8Array(dotCount);
      while (stack.length) {
        const cur = stack.pop();
        edgesIn++;
        for (const d of ends[cur]) {
          if (dotSeen[d]) continue;
          dotSeen[d] = 1;
          let deg = 0;
          for (const y of dots[d]) {
            if (e[y] !== 1) continue;
            deg++;
            if (!seen[y]) { seen[y] = 1; stack.push(y); }
          }
          if (deg !== 2) closed = false;
        }
      }
      if (closed) {
        if (edgesIn !== onesTotal) return false;
        for (let y = 0; y < total; y++) if (e[y] === -1) { e[y] = 0; changed = true; }
      }
    }
  }
  return true;
}

export function logicSolveSlitherlink(clues, n, known = null) {
  const { total } = layoutOf(n);
  const e = new Int8Array(total).fill(-1);
  if (known) for (let i = 0; i < total; i++) if (known[i] >= 0) e[i] = known[i];
  const ok = propagate(e, clues, n);
  let solved = ok;
  for (let i = 0; i < total; i++) if (e[i] === -1) solved = false;
  return { e, ok, solved };
}

export function searchSlitherlink(clues, n, limit = 2, onSolution = null, budget = Infinity) {
  const { dots, ends, total } = layoutOf(n);
  let count = 0;
  let steps = 0;
  function rec(e) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(e, clues, n)) return;
    // Prefer to extend a loose end of the line; otherwise take the first open edge.
    let pick = -1;
    for (let x = 0; x < total && pick < 0; x++) {
      if (e[x] !== -1) continue;
      for (const d of ends[x]) {
        let ones = 0;
        for (const y of dots[d]) if (e[y] === 1) ones++;
        if (ones === 1) { pick = x; break; }
      }
    }
    if (pick < 0) pick = e.indexOf(-1);
    if (pick < 0) {
      if (e.includes(1)) {
        count++;
        if (onSolution) onSolution(e);
      }
      return;
    }
    for (const v of [1, 0]) {
      const next = Int8Array.from(e);
      next[pick] = v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(new Int8Array(total).fill(-1));
  return steps > budget ? -1 : count;
}

export function countSlitherlink(clues, n, limit = 2) {
  return searchSlitherlink(clues, n, limit);
}

export function solveSlitherlink(clues, n) {
  let found = null;
  searchSlitherlink(clues, n, 1, (e) => { found = Array.from(e); });
  return found;
}
