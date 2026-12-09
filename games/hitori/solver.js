// Hitori solver.
// An n×n grid of numbers. Shade some cells so that:
//   1. no number repeats among the unshaded cells of any row or column
//   2. no two shaded cells touch (up, down, left or right)
//   3. all unshaded cells form one connected area
//   4. a cell is shaded only to remove a repeat: some cell in its row or column with the same number stays unshaded
//      (without this rule almost every puzzle could be solved in many ways)
// State arrays use -1 unknown, 0 unshaded, 1 shaded.

export function neighbors(i, n) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

// Cells in the same row or column with the same number, for each cell.
const twinCache = new WeakMap();
export function twinsOf(nums, n) {
  if (twinCache.has(nums)) return twinCache.get(nums);
  const twins = nums.map((v, i) => {
    const out = [];
    const r = Math.floor(i / n);
    const c = i % n;
    for (let k = 0; k < n; k++) {
      const a = r * n + k;
      const b = k * n + c;
      if (a !== i && nums[a] === v) out.push(a);
      if (b !== i && nums[b] === v) out.push(b);
    }
    return out;
  });
  twinCache.set(nums, twins);
  return twins;
}

// True when every cell that is not shaded (state 0 or -1) that is currently 0 sits in one connected area.
function zerosConnected(state, n, extraShaded = -1) {
  let start = -1;
  let zeros = 0;
  for (let i = 0; i < n * n; i++) if (state[i] === 0 && i !== extraShaded) { zeros++; if (start < 0) start = i; }
  if (zeros <= 1) return true;
  const seen = new Uint8Array(n * n);
  const stack = [start];
  seen[start] = 1;
  let found = 0;
  while (stack.length) {
    const i = stack.pop();
    if (state[i] === 0) found++;
    for (const j of neighbors(i, n)) {
      if (!seen[j] && state[j] !== 1 && j !== extraShaded) {
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return found === zeros;
}

// Propagates in place. Returns false on a contradiction.
export function propagate(state, nums, n) {
  const twins = twinsOf(nums, n);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n * n; i++) {
      if (state[i] === 1) {
        for (const j of neighbors(i, n)) {
          if (state[j] === 1) return false;
          if (state[j] === -1) { state[j] = 0; changed = true; }
        }
      } else if (state[i] === 0) {
        for (const j of twins[i]) {
          if (state[j] === 0) return false;
          if (state[j] === -1) { state[j] = 1; changed = true; }
        }
      }
    }
    // Rule 4: a shaded cell needs an unshaded twin; a cell with no twin is never shaded.
    for (let i = 0; i < n * n; i++) {
      if (state[i] === 0) continue;
      const t = twins[i];
      if (!t.length) {
        if (state[i] === 1) return false;
        state[i] = 0;
        changed = true;
      } else if (state[i] === 1) {
        let possible = 0;
        let last = -1;
        for (const j of t) if (state[j] !== 1) { possible++; last = j; }
        if (!possible) return false;
        if (possible === 1 && state[last] === -1) { state[last] = 0; changed = true; }
      }
    }
    if (!zerosConnected(state, n)) return false;
    // A cell whose shading would cut the unshaded area in two must stay unshaded.
    for (let i = 0; i < n * n; i++) {
      if (state[i] === -1 && !zerosConnected(state, n, i)) {
        state[i] = 0;
        changed = true;
      }
    }
  }
  return true;
}

function valid(state, nums, n) {
  const twins = twinsOf(nums, n);
  for (let i = 0; i < n * n; i++) {
    if (state[i] === 1 && neighbors(i, n).some((j) => state[j] === 1)) return false;
    if (state[i] === 1 && !twins[i].some((j) => state[j] === 0)) return false;
    if (state[i] === 0 && twins[i].some((j) => state[j] === 0)) return false;
  }
  return zerosConnected(state, n);
}

// Logic only, no guessing. Returns { solved, state }.
export function logicSolveHitori(nums, n, known = null) {
  const state = new Int8Array(n * n).fill(-1);
  if (known) known.forEach((v, i) => { if (v !== -1) state[i] = v; });
  const ok = propagate(state, nums, n);
  return { solved: ok && state.every((v) => v !== -1) && valid(state, nums, n), state };
}

// Counts solutions up to `limit`; -1 if `budget` nodes run out.
export function searchHitori(nums, n, known = null, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let nodes = 0;
  let aborted = false;
  function rec(state) {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (!propagate(state, nums, n)) return;
    const i = state.indexOf(-1);
    if (i < 0) {
      if (valid(state, nums, n)) {
        count++;
        if (onSolution) onSolution(Array.from(state));
      }
      return;
    }
    for (const v of [1, 0]) {
      const next = state.slice();
      next[i] = v;
      rec(next);
      if (count >= limit || aborted) return;
    }
  }
  const start = new Int8Array(n * n).fill(-1);
  if (known) known.forEach((v, i) => { if (v !== -1) start[i] = v; });
  rec(start);
  return aborted ? -1 : count;
}

export function countHitori(nums, n, limit = 2) {
  return searchHitori(nums, n, null, limit);
}

export function solveHitori(nums, n) {
  let sol = null;
  searchHitori(nums, n, null, 1, (s) => { sol = s; });
  return sol;
}
