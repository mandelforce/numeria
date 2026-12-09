// Hashi generator.
// 1. Grow a random connected set of islands joined by 1 or 2 bridges that never cross.
// 2. Add a few extra bridges to make loops.
// 3. Number each island with its bridge count. Keep the layout only if exactly one answer exists
//    (and, on easier levels, no guessing is needed).

import { createRng } from '../../utils/random.js';
import { buildLinks, searchHashi, logicSolveHashi } from './solver.js';

const CONFIG = {
  easy: { n: 7, islands: 9, loops: 0.2, logic: true },
  medium: { n: 8, islands: 13, loops: 0.3, logic: true },
  hard: { n: 9, islands: 17, loops: 0.4, logic: true },
  expert: { n: 9, islands: 22, loops: 0.5, logic: false },
};

function layout(cfg, rng) {
  const { n } = cfg;
  const cell = new Array(n * n).fill(0); // 0 empty, 1 island, 2 horizontal bridge, 3 vertical bridge
  const islands = [];
  const bridges = []; // [a, b, count]
  const place = (r, c) => { cell[r * n + c] = 1; islands.push([r, c]); return islands.length - 1; };
  place(Math.floor(rng() * n), Math.floor(rng() * n));
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const draw = (a, b, count) => {
    const [r1, c1] = islands[a];
    const [r2, c2] = islands[b];
    const horiz = r1 === r2;
    const dr = Math.sign(r2 - r1);
    const dc = Math.sign(c2 - c1);
    for (let r = r1 + dr, c = c1 + dc; r !== r2 || c !== c2; r += dr, c += dc) cell[r * n + c] = horiz ? 2 : 3;
    bridges.push([a, b, count]);
  };
  for (let guard = 0; guard < 600 && islands.length < cfg.islands; guard++) {
    const a = Math.floor(rng() * islands.length);
    const [r, c] = islands[a];
    const [dr, dc] = dirs[Math.floor(rng() * 4)];
    let reach = 0;
    while (true) {
      const rr = r + dr * (reach + 1);
      const cc = c + dc * (reach + 1);
      if (rr < 0 || rr >= n || cc < 0 || cc >= n || cell[rr * n + cc]) break;
      reach++;
    }
    if (reach < 2) continue;
    const d = 2 + Math.floor(rng() * Math.min(reach - 1, 4));
    const b = place(r + dr * d, c + dc * d);
    draw(a, b, rng() < 0.55 ? 1 : 2);
  }
  // Extra bridges between islands that already face each other across empty cells.
  for (let a = 0; a < islands.length; a++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const [r, c] = islands[a];
      let rr = r + dr;
      let cc = c + dc;
      let gap = 0;
      while (rr < n && cc < n && !cell[rr * n + cc]) { rr += dr; cc += dc; gap++; }
      if (rr >= n || cc >= n || cell[rr * n + cc] !== 1 || gap < 1) continue;
      const b = islands.findIndex(([x, y]) => x === rr && y === cc);
      if (bridges.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) continue;
      if (rng() < cfg.loops) draw(a, b, rng() < 0.5 ? 1 : 2);
    }
  }
  return { islands, bridges };
}

export function generateHashi(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  let fallback = null;
  for (let attempt = 0; attempt < 600; attempt++) {
    const { islands, bridges } = layout(cfg, rng);
    if (islands.length < Math.max(4, cfg.islands - 3)) continue;
    const degree = islands.map(() => 0);
    for (const [a, b, k] of bridges) { degree[a] += k; degree[b] += k; }
    const numbered = islands.map(([r, c], i) => [r, c, degree[i]]);
    const { links } = buildLinks(numbered);
    const solution = links.map(([a, b]) => {
      const hit = bridges.find(([p, q]) => (p === a && q === b) || (p === b && q === a));
      return hit ? hit[2] : 0;
    });
    if (searchHashi(numbered, 2, null, 30000) !== 1) continue;
    const result = { n: cfg.n, islands: numbered, links, solution };
    if (cfg.logic && !logicSolveHashi(numbered).solved) {
      if (!fallback) fallback = result;
      continue;
    }
    return result;
  }
  if (fallback) return fallback;
  throw new Error('Hashi generator could not build a puzzle');
}
