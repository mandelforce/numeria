// Fillomino solver.
// Write a number in every cell so that each group of touching cells with the same number has exactly that
// many cells. (A 3 belongs to a group of three 3s, a 1 stands alone, and so on.)
// cand[i] is a bitmask of the numbers cell i may still hold; bit d set means d is possible.

const cache = new Map();
export function sidesOf(n) {
  if (cache.has(n)) return cache.get(n);
  const out = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const s = [];
    if (r > 0) s.push(i - n);
    if (r < n - 1) s.push(i + n);
    if (c > 0) s.push(i - 1);
    if (c < n - 1) s.push(i + 1);
    out.push(s);
  }
  cache.set(n, out);
  return out;
}

const bitCount = (x) => {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
};
const lowDigit = (x) => 31 - Math.clz32(x & -x);

export function initialCandidates(n, max, values) {
  const all = (1 << (max + 1)) - 2;
  return Array.from({ length: n * n }, (_, i) => (values[i] ? 1 << values[i] : all));
}

// Groups of touching cells that are all fixed to the same number.
export function groups(cand, n) {
  const side = sidesOf(n);
  const seen = new Uint8Array(n * n);
  const out = [];
  for (let i = 0; i < n * n; i++) {
    if (seen[i] || bitCount(cand[i]) !== 1) continue;
    const cells = [i];
    seen[i] = 1;
    for (let k = 0; k < cells.length; k++) for (const j of side[cells[k]]) if (!seen[j] && cand[j] === cand[i]) { seen[j] = 1; cells.push(j); }
    out.push({ v: lowDigit(cand[i]), cells });
  }
  return out;
}

export function propagate(cand, n, max) {
  const side = sidesOf(n);
  let changed = true;
  while (changed) {
    changed = false;
    for (const { v, cells } of groups(cand, n)) {
      const bit = 1 << v;
      if (cells.length > v) return false;
      const frontier = new Set();
      for (const i of cells) for (const j of side[i]) if (cand[j] !== bit && cand[j] & bit) frontier.add(j);
      if (cells.length === v) {
        let any = false;
        for (const j of frontier) { cand[j] &= ~bit; if (!cand[j]) return false; any = true; }
        if (any) { changed = true; break; }
      } else {
        if (!frontier.size) return false;
        // A change can fix a cell and join two groups, so start over with fresh groups.
        if (frontier.size === 1) { cand[[...frontier][0]] = bit; changed = true; break; }
      }
    }
    // A number only fits where enough room for its whole group exists.
    for (let d = 2; d <= max; d++) {
      const bit = 1 << d;
      for (let i = 0; i < n * n; i++) {
        if (!(cand[i] & bit)) continue;
        const seen = new Uint8Array(n * n);
        const stack = [i];
        seen[i] = 1;
        let room = 0;
        while (stack.length && room < d) {
          const x = stack.pop();
          room++;
          for (const j of side[x]) if (!seen[j] && cand[j] & bit) { seen[j] = 1; stack.push(j); }
        }
        if (room < d) {
          cand[i] &= ~bit;
          if (!cand[i]) return false;
          changed = true;
        }
      }
    }
  }
  return true;
}

export function logicSolveFillomino(n, max, values) {
  const cand = initialCandidates(n, max, values);
  const ok = propagate(cand, n, max);
  return { cand, ok, solved: ok && cand.every((c) => bitCount(c) === 1) };
}

export function searchFillomino(n, max, values, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(cand) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(cand, n, max)) return;
    let pick = -1;
    let best = 99;
    for (let i = 0; i < n * n; i++) {
      const k = bitCount(cand[i]);
      if (k > 1 && k < best) { best = k; pick = i; }
    }
    if (pick < 0) {
      count++;
      if (onSolution) onSolution(cand.map(lowDigit));
      return;
    }
    for (let d = 1; d <= max; d++) {
      if (!(cand[pick] & (1 << d))) continue;
      const next = cand.slice();
      next[pick] = 1 << d;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialCandidates(n, max, values));
  return steps > budget ? -1 : count;
}

export function countFillomino(n, max, values, limit = 2) {
  return searchFillomino(n, max, values, limit);
}

export function solveFillomino(n, max, values) {
  let found = null;
  searchFillomino(n, max, values, 1, (s) => { found = s; });
  return found;
}
