// Slitherlink generator.
// 1. Grow a blob of cells with no holes and no pinch points; its outline is one closed loop.
// 2. Write every cell's count of loop sides, then remove numbers while the loop stays the only answer.
// Easier levels keep more numbers and must be solvable without guessing.

import { createRng, shuffle } from '../../utils/random.js';
import { layoutOf, searchSlitherlink, logicSolveSlitherlink } from './solver.js';

const CONFIG = {
  easy: { n: 5, keep: 0.45, logic: true },
  medium: { n: 6, keep: 0.2, logic: true },
  hard: { n: 7, keep: 0, logic: true },
  expert: { n: 8, keep: 0, logic: false },
};

function outline(inside, n) {
  const { cells, total } = layoutOf(n);
  const e = new Array(total).fill(0);
  const side = (i, k) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const nr = r + (k === 0 ? -1 : k === 1 ? 1 : 0);
    const nc = c + (k === 2 ? -1 : k === 3 ? 1 : 0);
    return nr < 0 || nr >= n || nc < 0 || nc >= n ? false : inside[nr * n + nc];
  };
  for (let i = 0; i < n * n; i++) {
    for (let k = 0; k < 4; k++) if (inside[i] !== side(i, k)) e[cells[i][k]] = 1;
  }
  return e;
}

function isSimpleLoop(inside, n) {
  const { dots, total } = layoutOf(n);
  const e = outline(inside, n);
  if (e.length !== total) return false;
  for (const list of dots) {
    const deg = list.reduce((a, x) => a + e[x], 0);
    if (deg !== 0 && deg !== 2) return false;
  }
  // No holes: every cell outside must reach the border.
  const seen = new Uint8Array(n * n);
  const stack = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    if (!inside[i] && (r === 0 || c === 0 || r === n - 1 || c === n - 1)) { seen[i] = 1; stack.push(i); }
  }
  while (stack.length) {
    const i = stack.pop();
    const r = Math.floor(i / n);
    const c = i % n;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const j = rr * n + cc;
      if (!inside[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
    }
  }
  for (let i = 0; i < n * n; i++) if (!inside[i] && !seen[i]) return false;
  return true;
}

function randomBlob(n, rng) {
  const inside = new Array(n * n).fill(false);
  inside[Math.floor(rng() * n * n)] = true;
  const target = Math.round(n * n * (0.5 + rng() * 0.15));
  let size = 1;
  for (let guard = 0; guard < 600 && size < target; guard++) {
    const frontier = [];
    for (let i = 0; i < n * n; i++) {
      if (inside[i]) continue;
      const r = Math.floor(i / n);
      const c = i % n;
      if ((r > 0 && inside[i - n]) || (r < n - 1 && inside[i + n]) || (c > 0 && inside[i - 1]) || (c < n - 1 && inside[i + 1])) frontier.push(i);
    }
    if (!frontier.length) break;
    for (const i of shuffle(frontier, rng)) {
      inside[i] = true;
      if (isSimpleLoop(inside, n)) { size++; break; }
      inside[i] = false;
    }
  }
  return size >= n * n * 0.4 ? inside : null;
}

export function generateSlitherlink(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const { n } = cfg;
  const rng = createRng(seed);
  const { cells } = layoutOf(n);
  let fallback = null;

  for (let attempt = 0; attempt < 200; attempt++) {
    const inside = randomBlob(n, rng);
    if (!inside) continue;
    const solution = outline(inside, n);
    const clues = cells.map((list) => list.reduce((a, x) => a + solution[x], 0));
    if (searchSlitherlink(clues, n, 2, null, 30000) !== 1) continue;
    for (const i of shuffle(Array.from({ length: n * n }, (_, k) => k), rng)) {
      const keep = clues[i];
      clues[i] = -1;
      let ok = rng() >= cfg.keep && searchSlitherlink(clues, n, 2, null, 30000) === 1;
      if (ok && cfg.logic) ok = logicSolveSlitherlink(clues, n).solved;
      if (!ok) clues[i] = keep;
    }
    const result = { n, clues, solution };
    if (cfg.logic && !logicSolveSlitherlink(clues, n).solved) {
      if (!fallback) fallback = result;
      continue;
    }
    return result;
  }
  if (fallback) return fallback;
  throw new Error('Slitherlink generator could not build a puzzle');
}
