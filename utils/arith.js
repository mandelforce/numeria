// Exact arithmetic for the "reach the target" games (24 Game, Countdown), and a solver.
// A number is a fraction [n, d] with d > 0, always in lowest terms, so 8 ÷ (3 − 8 ÷ 3) comes out exactly 24.
import { moveRng } from './slide.js';

export const OPS = ['+', '-', '*', '/'];
export const OP_SIGNS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function frac(n, d = 1) {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(Math.abs(n), d) || 1;
  return [n / g, d / g];
}
export const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
export const isInt = (a) => a[1] === 1;
export const text = (a) => (a[1] === 1 ? String(a[0]) : `${a[0]}/${a[1]}`);

// a op b, or null when it is not allowed. With intOnly (Countdown) a result must be a positive whole number.
export function apply(a, b, op, intOnly = false) {
  let r;
  if (op === '+') r = frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  else if (op === '-') r = frac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  else if (op === '*') r = frac(a[0] * b[0], a[1] * b[1]);
  else if (op === '/') r = b[0] === 0 ? null : frac(a[0] * b[1], a[1] * b[0]);
  if (!r) return null;
  if (intOnly && (r[1] !== 1 || r[0] <= 0)) return null;
  return r;
}

// Every way to combine two of the tiles: [i, op, j, result].
export function combos(tiles, intOnly = false) {
  const out = [];
  for (let i = 0; i < tiles.length; i++) {
    for (let j = 0; j < tiles.length; j++) {
      if (i === j) continue;
      for (const op of OPS) {
        if ((op === '+' || op === '*') && j < i) continue; // a + b and b + a are the same move
        const r = apply(tiles[i], tiles[j], op, intOnly);
        if (r) out.push([i, op, j, r]);
      }
    }
  }
  return out;
}

const keyOf = (tiles) => tiles.map(text).sort().join(',');

// An expression that makes `target`, such as "(8 − 2) × 4", or null. With useAll (the 24 Game) every number must be
// used; otherwise (Countdown) any of them may be left out.
export function findSolution(values, target, intOnly = false, useAll = false) {
  const failed = new Set();
  function search(items) {
    const hit = useAll ? (items.length === 1 && eq(items[0].v, target) ? items[0] : null) : items.find((it) => eq(it.v, target));
    if (hit) return hit.e;
    if (items.length < 2) return null;
    const key = keyOf(items.map((it) => it.v));
    if (failed.has(key)) return null;
    for (const [i, op, j, r] of combos(items.map((it) => it.v), intOnly)) {
      const e = `(${items[i].e} ${OP_SIGNS[op]} ${items[j].e})`;
      const rest = items.filter((_, k) => k !== i && k !== j);
      const found = search([{ v: r, e }, ...rest]);
      if (found) return found;
    }
    failed.add(key);
    return null;
  }
  const hit = search(values.map((v) => ({ v, e: text(v) })));
  return hit ? hit.replace(/^\((.*)\)$/, '$1') : null;
}

// How many different ways reach the target (capped), used to tell easy sets from hard ones.
export function countSolutions(values, target, intOnly = false, cap = 60) {
  let count = 0;
  function walk(tiles) {
    if (count >= cap) return;
    if (tiles.length === 1) {
      if (eq(tiles[0], target)) count++;
      return;
    }
    for (const [i, , j, r] of combos(tiles, intOnly)) walk([r, ...tiles.filter((_, k) => k !== i && k !== j)]);
  }
  walk(values);
  return count;
}

export const rngFor = (seed, round) => moveRng(seed, 120000 + round);
