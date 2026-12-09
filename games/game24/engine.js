// 24 Game: four numbers, use each exactly once with + − × ÷ to make 24. Fractions along the way are fine.
// Rounds are picked by how many ways reach 24: early rounds have many, later ones only a few.
import { frac, countSolutions, rngFor } from '../../utils/arith.js';
import { createArithEngine } from '../../utils/arith-engine.js';

const TARGET = 24;
const bandFor = (level) => (level < 3 ? [8, Infinity] : level < 7 ? [3, 8] : [1, 3]);

export function makeRound(variant, seed, index, level) {
  const max = Number(variant);
  const rng = rngFor(seed, index);
  const [lo, hi] = bandFor(level);
  let fallback = null;
  for (let attempt = 0; attempt < 300; attempt++) {
    const values = Array.from({ length: 4 }, () => 1 + Math.floor(rng() * max));
    const count = countSolutions(values.map((v) => frac(v)), frac(TARGET), false, 60);
    if (count < 1) continue;
    if (!fallback) fallback = values;
    if (count >= lo && count <= hi) return { tiles: values.map((v) => frac(v)), target: frac(TARGET) };
  }
  if (!fallback) fallback = [3, 3, 8, 8];
  return { tiles: fallback.map((v) => frac(v)), target: frac(TARGET) };
}

export const engine = createArithEngine({ makeRound, intOnly: false, useAll: true });
