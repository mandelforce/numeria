// Nurikabe solver.
// clues[i]: 0 for no clue, otherwise the size of the island that contains the cell.
// Cells are sea or land. Every island (a group of land cells) holds exactly one clue and has that many cells,
// the sea is one connected area, and no 2×2 block is all sea.
// State arrays use -1 unknown, 0 land, 1 sea.

const cache = new WeakMap();
export function layoutOf(clues, n) {
  if (cache.has(clues)) return cache.get(clues);
  const side = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const s = [];
    if (r > 0) s.push(i - n);
    if (r < n - 1) s.push(i + n);
    if (c > 0) s.push(i - 1);
    if (c < n - 1) s.push(i + 1);
    side.push(s);
  }
  const blocks = [];
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) blocks.push([r * n + c, r * n + c + 1, (r + 1) * n + c, (r + 1) * n + c + 1]);
  const clueCells = [];
  for (let i = 0; i < n * n; i++) if (clues[i]) clueCells.push(i);
  const out = { side, blocks, clueCells };
  cache.set(clues, out);
  return out;
}

export function initialState(clues, n, known = null) {
  const b = new Int8Array(n * n).fill(-1);
  for (let i = 0; i < n * n; i++) {
    if (clues[i]) b[i] = 0;
    else if (known && known[i] >= 0) b[i] = known[i];
  }
  return b;
}

// Groups of land cells: comp[i] = id or -1.
function landGroups(b, side, n) {
  const comp = new Int16Array(n * n).fill(-1);
  const groups = [];
  for (let i = 0; i < n * n; i++) {
    if (b[i] !== 0 || comp[i] >= 0) continue;
    const id = groups.length;
    const cells = [i];
    comp[i] = id;
    for (let k = 0; k < cells.length; k++) for (const j of side[cells[k]]) if (b[j] === 0 && comp[j] < 0) { comp[j] = id; cells.push(j); }
    groups.push(cells);
  }
  return { comp, groups };
}

export function propagate(b, clues, n) {
  const { side, blocks, clueCells } = layoutOf(clues, n);
  let changed = true;
  while (changed) {
    changed = false;
    for (const blk of blocks) {
      let sea = 0;
      let unk = -1;
      for (const j of blk) { if (b[j] === 1) sea++; else if (b[j] === -1) unk = j; }
      if (sea === 4) return false;
      if (sea === 3 && unk >= 0) { b[unk] = 0; changed = true; }
    }
    const { comp, groups } = landGroups(b, side, n);
    // Each group holds at most one clue and never grows past it.
    const need = groups.map((cells) => {
      let size = 0;
      let count = 0;
      for (const j of cells) if (clues[j]) { size = clues[j]; count++; }
      return { size, count };
    });
    // Cells turned to land during this pass have no group yet; they are treated as clue-free.
    const clued = (x) => comp[x] >= 0 && need[comp[x]].count > 0;
    for (let g = 0; g < groups.length; g++) {
      const { size, count } = need[g];
      if (count > 1 || (count === 1 && groups[g].length > size)) return false;
      if (count === 1 && groups[g].length === size) {
        for (const j of groups[g]) for (const k of side[j]) if (b[k] === -1) { b[k] = 1; changed = true; }
      } else {
        const open = new Set();
        for (const j of groups[g]) for (const k of side[j]) if (b[k] === -1) open.add(k);
        if (count === 1 && !open.size) return false;
        if (count === 1 && open.size === 1) { b[[...open][0]] = 0; changed = true; }
      }
    }
    // A cell touching two different groups must be sea.
    for (let i = 0; i < n * n; i++) {
      if (b[i] !== -1) continue;
      const seen = new Set();
      for (const j of side[i]) if (b[j] === 0 && clued(j)) seen.add(comp[j]);
      if (seen.size > 1) { b[i] = 1; changed = true; }
    }
    // Reach: which cells could still belong to some island.
    const reach = new Uint8Array(n * n);
    for (const c of clueCells) {
      const g = comp[c];
      const used = groups[g].length;
      const room = clues[c] - used;
      if (room < 0) return false;
      const dist = new Int16Array(n * n).fill(-1);
      const queue = [];
      for (const j of groups[g]) { dist[j] = 0; queue.push(j); }
      for (let k = 0; k < queue.length; k++) {
        const i = queue[k];
        reach[i] = 1;
        if (dist[i] >= room) continue;
        for (const j of side[i]) {
          if (dist[j] >= 0 || b[j] === 1) continue;
          if (b[j] === 0 && clued(j)) continue;
          if (side[j].some((x) => b[x] === 0 && comp[x] !== g && clued(x))) continue;
          dist[j] = dist[i] + 1;
          queue.push(j);
        }
      }
    }
    for (let i = 0; i < n * n; i++) {
      if (reach[i]) continue;
      if (b[i] === -1) { b[i] = 1; changed = true; }
      else if (b[i] === 0) return false;
    }
    if (changed) continue;
    // The sea must stay in one piece.
    let start = -1;
    let seaCount = 0;
    for (let i = 0; i < n * n; i++) if (b[i] === 1) { seaCount++; if (start < 0) start = i; }
    if (seaCount > 1) {
      const seen = new Uint8Array(n * n);
      const stack = [start];
      seen[start] = 1;
      let found = 0;
      while (stack.length) {
        const i = stack.pop();
        if (b[i] === 1) found++;
        for (const j of side[i]) if (!seen[j] && b[j] !== 0) { seen[j] = 1; stack.push(j); }
      }
      if (found < seaCount) return false;
    }
  }
  return true;
}

function complete(b, clues, n) {
  const { side } = layoutOf(clues, n);
  const { groups } = landGroups(b, side, n);
  for (const cells of groups) {
    const cl = cells.filter((j) => clues[j]);
    if (cl.length !== 1 || clues[cl[0]] !== cells.length) return false;
  }
  return true;
}

export function logicSolveNurikabe(clues, n, known = null) {
  const b = initialState(clues, n, known);
  const ok = propagate(b, clues, n);
  let solved = ok;
  for (let i = 0; i < n * n; i++) if (b[i] === -1) solved = false;
  return { b, ok, solved };
}

export function searchNurikabe(clues, n, limit = 2, onSolution = null, budget = Infinity) {
  let count = 0;
  let steps = 0;
  function rec(b) {
    if (count >= limit || steps++ > budget) return;
    if (!propagate(b, clues, n)) return;
    let pick = -1;
    for (let i = 0; i < n * n; i++) if (b[i] === -1) { pick = i; break; }
    if (pick < 0) {
      if (complete(b, clues, n)) {
        count++;
        if (onSolution) onSolution(b);
      }
      return;
    }
    for (const v of [0, 1]) {
      const next = Int8Array.from(b);
      next[pick] = v;
      rec(next);
      if (count >= limit) return;
    }
  }
  rec(initialState(clues, n));
  return steps > budget ? -1 : count;
}

export function countNurikabe(clues, n, limit = 2) {
  return searchNurikabe(clues, n, limit);
}

export function solveNurikabe(clues, n) {
  let found = null;
  searchNurikabe(clues, n, 1, (b) => { found = Array.from(b); });
  return found;
}
