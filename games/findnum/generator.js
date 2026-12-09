// Find the Number generator. The numbers 1..N are split into pages of 25 (a 5×5 grid each).
// Each page holds the next 25 numbers in a shuffled order, so a page is finished before the next one opens.
// Harder levels add more pages and "clutter": digits drawn at different sizes and angles.

import { createRng, shuffle } from '../../utils/random.js';

export const PAGE = 25;
const CONFIG = {
  easy: { pages: 1, clutter: 0 },
  medium: { pages: 2, clutter: 0.4 },
  hard: { pages: 3, clutter: 0.8 },
  expert: { pages: 4, clutter: 1 },
};

export function generateFindNum(level, seed) {
  const { pages, clutter } = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  const layout = [];
  for (let p = 0; p < pages; p++) {
    const nums = Array.from({ length: PAGE }, (_, k) => p * PAGE + k + 1);
    layout.push(...shuffle(nums, rng));
  }
  const style = layout.map(() => ({
    r: Math.round((rng() * 2 - 1) * 28 * clutter) || 0, // || 0 avoids -0, which JSON would turn into 0
    s: Math.round(100 + (rng() * 2 - 1) * 22 * clutter),
  }));
  const order = new Array(layout.length);
  layout.forEach((num, i) => { order[num - 1] = i; });
  return { total: layout.length, layout, style, solution: order };
}
