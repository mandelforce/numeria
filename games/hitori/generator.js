// Hitori generator.
// 1. Choose which cells to shade: no two touching, and the unshaded cells stay connected.
// 2. Number the unshaded cells so no number repeats in a row or column.
// 3. Give each shaded cell a number that repeats one of its row or column neighbors,
//    so shading it is what removes the repeat.
// 4. Accept the grid only if it has exactly one solution (and, on easier levels, no guessing is needed).

import { createRng, shuffle } from '../../utils/random.js';
import { neighbors, searchHitori, logicSolveHitori } from './solver.js';

const CONFIG = {
  easy: { n: 5, shade: 0.2, logic: true, attempts: 400 },
  medium: { n: 6, shade: 0.2, logic: true, attempts: 400 },
  hard: { n: 7, shade: 0.2, logic: true, attempts: 400 },
  expert: { n: 8, shade: 0.2, logic: false, attempts: 400 },
};
const BUDGET = 20000;

function connected(shaded, n) {
  let start = -1;
  let total = 0;
  for (let i = 0; i < n * n; i++) if (!shaded[i]) { total++; if (start < 0) start = i; }
  const seen = new Uint8Array(n * n);
  const stack = [start];
  seen[start] = 1;
  let found = 0;
  while (stack.length) {
    const i = stack.pop();
    found++;
    for (const j of neighbors(i, n)) if (!seen[j] && !shaded[j]) { seen[j] = 1; stack.push(j); }
  }
  return found === total;
}

function shadePattern(n, density, rng) {
  const shaded = new Uint8Array(n * n);
  const target = Math.round(n * n * density);
  let count = 0;
  for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
    if (count >= target) break;
    if (neighbors(i, n).some((j) => shaded[j])) continue;
    shaded[i] = 1;
    if (connected(shaded, n)) count++;
    else shaded[i] = 0;
  }
  return shaded;
}

// Fill unshaded cells with numbers 1..n, none repeating in a row or column.
function fillUnshaded(shaded, n, rng) {
  const nums = new Array(n * n).fill(0);
  const cells = [];
  for (let i = 0; i < n * n; i++) if (!shaded[i]) cells.push(i);
  let nodes = 0;
  function rec(k) {
    if (k === cells.length) return true;
    if (++nodes > 5000) return false;
    const i = cells[k];
    const r = Math.floor(i / n);
    const c = i % n;
    for (const v of shuffle(Array.from({ length: n }, (_, x) => x + 1), rng)) {
      let clash = false;
      for (let x = 0; x < n && !clash; x++) {
        if (nums[r * n + x] === v || nums[x * n + c] === v) clash = true;
      }
      if (clash) continue;
      nums[i] = v;
      if (rec(k + 1)) return true;
      nums[i] = 0;
    }
    return false;
  }
  return rec(0) ? nums : null;
}

export function generateHitori(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const n = cfg.n;
  const rng = createRng(seed);
  let fallback = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const shaded = shadePattern(n, cfg.shade, rng);
    const nums = fillUnshaded(shaded, n, rng);
    if (!nums) continue;
    for (let i = 0; i < n * n; i++) {
      if (!shaded[i]) continue;
      const r = Math.floor(i / n);
      const c = i % n;
      const options = new Set();
      for (let x = 0; x < n; x++) {
        if (!shaded[r * n + x]) options.add(nums[r * n + x]);
        if (!shaded[x * n + c]) options.add(nums[x * n + c]);
      }
      const list = [...options];
      nums[i] = list[Math.floor(rng() * list.length)];
    }
    const solution = Array.from(shaded);
    if (cfg.logic) {
      if (logicSolveHitori(nums, n).solved) return { n, numbers: nums, solution };
    } else if (searchHitori(nums, n, null, 2, null, BUDGET) === 1) {
      return { n, numbers: nums, solution };
    }
    if (!fallback && searchHitori(nums, n, null, 2, null, BUDGET) === 1) fallback = { n, numbers: nums, solution };
  }
  if (fallback) return fallback;
  throw new Error('Hitori generator could not build a puzzle');
}
