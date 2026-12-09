// Hashi (Bridges) solver.
// Islands carry a number. Join islands that face each other in a row or column with 1 or 2 bridges so that
// every island touches exactly its number of bridges, bridges never cross, and all islands end up connected.
// islands: [[row, col, number], ...]. A link is a pair of islands that face each other with at least one cell between.
// A link's value is 0, 1 or 2 bridges. Domains are bitmasks over those three values.

const cache = new WeakMap();
export function buildLinks(islands) {
  if (cache.has(islands)) return cache.get(islands);
  const links = [];
  const byCell = new Map(islands.map(([r, c], i) => [r * 100 + c, i]));
  islands.forEach(([r, c], i) => {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      let rr = r + dr;
      let cc = c + dc;
      let steps = 1;
      while (rr < 100 && cc < 100 && rr < 99 && cc < 99) {
        const j = byCell.get(rr * 100 + cc);
        if (j !== undefined) {
          if (steps >= 2) links.push([i, j]);
          break;
        }
        if (steps > 40) break;
        rr += dr;
        cc += dc;
        steps++;
      }
    }
  });
  const horizontal = links.map(([a, b]) => islands[a][0] === islands[b][0]);
  const cross = links.map(() => []);
  for (let x = 0; x < links.length; x++) {
    for (let y = x + 1; y < links.length; y++) {
      if (horizontal[x] === horizontal[y]) continue;
      const h = horizontal[x] ? x : y;
      const v = horizontal[x] ? y : x;
      const [ha, hb] = links[h];
      const [va, vb] = links[v];
      const row = islands[ha][0];
      const col = islands[va][1];
      const c1 = Math.min(islands[ha][1], islands[hb][1]);
      const c2 = Math.max(islands[ha][1], islands[hb][1]);
      const r1 = Math.min(islands[va][0], islands[vb][0]);
      const r2 = Math.max(islands[va][0], islands[vb][0]);
      if (col > c1 && col < c2 && row > r1 && row < r2) { cross[x].push(y); cross[y].push(x); }
    }
  }
  const at = islands.map(() => []);
  links.forEach(([a, b], l) => { at[a].push(l); at[b].push(l); });
  const out = { links, cross, at, horizontal };
  cache.set(islands, out);
  return out;
}

const lo = (m) => (m & 1 ? 0 : m & 2 ? 1 : 2);
const hi = (m) => (m & 4 ? 2 : m & 2 ? 1 : 0);

export function initialDomains(islands, known = null) {
  const { links } = buildLinks(islands);
  return links.map((_, l) => (known && known[l] >= 0 ? 1 << known[l] : 7));
}

export function propagate(dom, islands) {
  const { links, cross, at } = buildLinks(islands);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < islands.length; i++) {
      const need = islands[i][2];
      let sMin = 0;
      let sMax = 0;
      for (const l of at[i]) { sMin += lo(dom[l]); sMax += hi(dom[l]); }
      if (sMin > need || sMax < need) return false;
      for (const l of at[i]) {
        const a = lo(dom[l]);
        const b = hi(dom[l]);
        const newHi = Math.min(b, need - (sMin - a));
        const newLo = Math.max(a, need - (sMax - b));
        let m = dom[l];
        for (let v = 0; v <= 2; v++) if (v < newLo || v > newHi) m &= ~(1 << v);
        if (!m) return false;
        if (m !== dom[l]) { dom[l] = m; changed = true; }
      }
    }
    for (let l = 0; l < links.length; l++) {
      if (lo(dom[l]) === 0) continue;
      for (const o of cross[l]) {
        if (dom[o] !== 1) {
          if (!(dom[o] & 1)) return false;
          dom[o] = 1;
          changed = true;
        }
      }
    }
    // Two islands that need only one bridge each cannot join each other (they would be cut off from the rest).
    if (islands.length > 2) {
      for (let l = 0; l < links.length; l++) {
        const [a, b] = links[l];
        if (islands[a][2] === 1 && islands[b][2] === 1 && dom[l] & 6) {
          dom[l] &= 1;
          if (!dom[l]) return false;
          changed = true;
        }
      }
    }
  }
  // Connectivity: possible bridges must still join everything; a finished group must not be cut off.
  const parent = islands.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  links.forEach(([a, b], l) => { if (hi(dom[l]) > 0) parent[find(a)] = find(b); });
  const root = find(0);
  for (let i = 1; i < islands.length; i++) if (find(i) !== root) return false;
  const p2 = islands.map((_, i) => i);
  const f2 = (x) => { while (p2[x] !== x) { p2[x] = p2[p2[x]]; x = p2[x]; } return x; };
  links.forEach(([a, b], l) => { if (lo(dom[l]) > 0) p2[f2(a)] = f2(b); });
  const size = new Map();
  const open = new Map();
  for (let i = 0; i < islands.length; i++) {
    const r = f2(i);
    size.set(r, (size.get(r) || 0) + 1);
    let have = 0;
    for (const l of at[i]) have += lo(dom[l]);
    if (have !== islands[i][2]) open.set(r, true);
  }
  for (const [r, s] of size) if (s < islands.length && !open.get(r)) return false;
  return true;
}

export function logicSolveHashi(islands, known = null) {
  const dom = initialDomains(islands, known);
  const ok = propagate(dom, islands);
  return { dom, ok, solved: ok && dom.every((m) => m === 1 || m === 2 || m === 4) };
}

export function searchHashi(islands, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(dom) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(dom, islands)) return;
    let pick = -1;
    let best = 9;
    for (let l = 0; l < dom.length; l++) {
      const k = (dom[l] & 1) + ((dom[l] >> 1) & 1) + ((dom[l] >> 2) & 1);
      if (k > 1 && k < best) { best = k; pick = l; }
    }
    if (pick < 0) {
      count++;
      if (onSolution) onSolution(dom.map((m) => lo(m)));
      return;
    }
    for (let v = 0; v <= 2; v++) {
      if (!(dom[pick] & (1 << v))) continue;
      const next = dom.slice();
      next[pick] = 1 << v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialDomains(islands));
  return steps > budget ? -1 : count;
}

export function countHashi(islands, limit = 2) {
  return searchHashi(islands, limit);
}

export function solveHashi(islands) {
  let found = null;
  searchHashi(islands, 1, (s) => { found = s; });
  return found;
}
