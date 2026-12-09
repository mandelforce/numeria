// Suguru (Tectonic) solver.
// The grid is cut into regions. A region of k cells holds the numbers 1 to k exactly once, and two cells that
// touch (including diagonally) never hold the same number.
// regions[i] is the region id of cell i. Candidate sets are bitmasks: bit d set means digit d is possible.

const cache = new WeakMap();
export function layoutOf(regions, n) {
  if (cache.has(regions)) return cache.get(regions);
  const count = Math.max(...regions) + 1;
  const members = Array.from({ length: count }, () => []);
  regions.forEach((r, i) => members[r].push(i));
  const near = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const list = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if ((dr || dc) && rr >= 0 && rr < n && cc >= 0 && cc < n) list.push(rr * n + cc);
      }
    }
    near.push(list);
  }
  // Cells that may not repeat cell i's digit: its region mates and the 8 cells around it.
  const peers = near.map((list, i) => [...new Set([...list, ...members[regions[i]].filter((j) => j !== i)])]);
  const out = { count, members, near, peers, size: members.map((m) => m.length) };
  cache.set(regions, out);
  return out;
}

const bitCount = (x) => {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
};
const lowDigit = (x) => 31 - Math.clz32(x & -x);

export function initialCandidates(regions, n, values) {
  const { size } = layoutOf(regions, n);
  const cand = new Array(n * n);
  for (let i = 0; i < n * n; i++) cand[i] = values[i] ? 1 << values[i] : ((1 << (size[regions[i]] + 1)) - 2);
  return cand;
}

// Eliminations only: digits that a solved neighbor or region mate already uses.
export function eliminate(cand, regions, n) {
  const { peers } = layoutOf(regions, n);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n * n; i++) {
      if (bitCount(cand[i]) !== 1) continue;
      for (const j of peers[i]) {
        if (cand[j] & cand[i]) {
          cand[j] &= ~cand[i];
          if (!cand[j]) return false;
          changed = true;
        }
      }
    }
  }
  return true;
}

// Eliminations plus hidden singles inside regions. Returns false on a contradiction.
export function propagate(cand, regions, n) {
  const { members, size } = layoutOf(regions, n);
  for (;;) {
    if (!eliminate(cand, regions, n)) return false;
    let changed = false;
    for (let r = 0; r < members.length; r++) {
      for (let d = 1; d <= size[r]; d++) {
        const bit = 1 << d;
        let holders = 0;
        let last = -1;
        for (const i of members[r]) if (cand[i] & bit) { holders++; last = i; }
        if (!holders) return false;
        if (holders === 1 && cand[last] !== bit) { cand[last] = bit; changed = true; }
      }
    }
    if (!changed) return true;
  }
}

export function logicSolveSuguru(regions, n, values) {
  const cand = initialCandidates(regions, n, values);
  const ok = propagate(cand, regions, n);
  return { cand, ok, solved: ok && cand.every((c) => bitCount(c) === 1) };
}

export function searchSuguru(regions, n, values, limit = 2, onSolution = null, rng = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(cand) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(cand, regions, n)) return;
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
    const digits = [];
    for (let d = 1; d <= 9; d++) if (cand[pick] & (1 << d)) digits.push(d);
    if (rng) for (let k = digits.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [digits[k], digits[j]] = [digits[j], digits[k]]; }
    for (const d of digits) {
      const next = cand.slice();
      next[pick] = 1 << d;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialCandidates(regions, n, values));
  return steps > budget ? -1 : count;
}

export function countSuguru(regions, n, values, limit = 2) {
  return searchSuguru(regions, n, values, limit);
}

export function solveSuguru(regions, n, values) {
  let found = null;
  searchSuguru(regions, n, values, 1, (s) => { found = s; });
  return found;
}
