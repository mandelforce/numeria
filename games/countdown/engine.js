// Countdown: six numbers (some big, some small) and a three digit target. Use + − × ÷ on any of the numbers, each at
// most once, to make the target. Every step must stay a positive whole number. You do not have to use every number.
// A round is built backwards from a random walk over the numbers, so the target can always be reached.
import { frac, apply, combos, rngFor } from '../../utils/arith.js';
import { createArithEngine } from '../../utils/arith-engine.js';

const BIG = [25, 50, 75, 100];
const SMALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function pickSome(pool, count, rng) {
  const a = pool.slice();
  const out = [];
  for (let k = 0; k < count && a.length; k++) out.push(a.splice(Math.floor(rng() * a.length), 1)[0]);
  return out;
}

export function makeRound(variant, seed, index, level) {
  const n = Number(variant);
  const rng = rngFor(seed, index);
  for (let attempt = 0; attempt < 300; attempt++) {
    // early rounds lean on big numbers, later ones on small ones
    const bigCount = Math.min(n, level < 3 ? 2 + Math.floor(rng() * 2) : level < 8 ? 1 + Math.floor(rng() * 2) : Math.floor(rng() * 2));
    const numbers = pickSome(BIG, bigCount, rng).concat(pickSome(SMALL, n - bigCount, rng));
    // random walk: keep combining two numbers; every result is a target that can be reached
    let items = numbers.map((v) => ({ v: frac(v), uses: 1 }));
    const reachable = [];
    while (items.length > 1) {
      const options = combos(items.map((it) => it.v), true);
      if (!options.length) break;
      const [i, op, j] = options[Math.floor(rng() * options.length)];
      const r = apply(items[i].v, items[j].v, op, true);
      const made = { v: r, uses: items[i].uses + items[j].uses };
      reachable.push(made);
      items = [made, ...items.filter((_, k) => k !== i && k !== j)];
    }
    const minUses = Math.min(n, 3 + Math.floor(level / 2));
    const good = reachable.filter((m) => m.v[0] >= 101 && m.v[0] <= 999 && m.uses >= minUses && !numbers.includes(m.v[0]));
    if (good.length) return { tiles: numbers.map((v) => frac(v)), target: good[Math.floor(rng() * good.length)].v };
  }
  // Never reached in practice; both fallbacks can be solved (952 needs the 3, so five numbers aim for 750).
  return { tiles: [100, 75, 50, 25, 6, 3].slice(0, n).map((v) => frac(v)), target: frac(n >= 6 ? 952 : 750) };
}

export const engine = createArithEngine({ makeRound, intOnly: true, useAll: false });
