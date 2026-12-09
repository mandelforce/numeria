// Minesweeper logic.
// mines[i] is 1 for a mine. A puzzle is "guess-free": starting from the opened area, the numbers always
// show at least one cell that is certainly safe or certainly a mine, all the way to the end.
// Known-state arrays use -1 hidden, 0 revealed (safe), 1 known mine.

const cache = new Map();
export function neighborsOf(n) {
  if (cache.has(n)) return cache.get(n);
  const out = [];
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
    out.push(list);
  }
  cache.set(n, out);
  return out;
}

export function numbersOf(mines, n) {
  const nb = neighborsOf(n);
  return mines.map((m, i) => (m ? -1 : nb[i].reduce((a, j) => a + (mines[j] ? 1 : 0), 0)));
}

// Cells that open up when `i` is revealed: i itself, and everything a zero spreads to.
export function floodFrom(i, nums, n, isOpen) {
  const nb = neighborsOf(n);
  const out = [];
  const seen = new Set([i]);
  const queue = [i];
  for (let k = 0; k < queue.length; k++) {
    const cur = queue[k];
    if (!isOpen(cur)) out.push(cur);
    if (nums[cur] !== 0) continue;
    for (const j of nb[cur]) if (!seen.has(j)) { seen.add(j); queue.push(j); }
  }
  return out;
}

// Finds forced moves from what is on the board. Returns [{ i, mine, rule, src, other }].
//   rule 'done'   a number already has all its mines
//   rule 'rest'   a number has exactly as many hidden neighbors as mines left
//   rule 'subset' two numbers, one's hidden cells inside the other's
//   rule 'count'  the mine counter says all (or none) of the hidden cells are mines
export function deduce(known, nums, n, total, advanced = true) {
  const nb = neighborsOf(n);
  const found = new Map();
  const add = (i, mine, rule, src, other = -1) => { if (!found.has(i)) found.set(i, { i, mine, rule, src, other }); };
  const front = [];
  let hidden = 0;
  let mineCount = 0;
  for (let i = 0; i < n * n; i++) {
    if (known[i] === -1) hidden++;
    else if (known[i] === 1) mineCount++;
  }
  for (let i = 0; i < n * n; i++) {
    if (known[i] !== 0 || nums[i] <= 0) continue;
    const unk = [];
    let flagged = 0;
    for (const j of nb[i]) { if (known[j] === -1) unk.push(j); else if (known[j] === 1) flagged++; }
    if (!unk.length) continue;
    const left = nums[i] - flagged;
    if (left === 0) { for (const j of unk) add(j, false, 'done', i); continue; }
    if (left === unk.length) { for (const j of unk) add(j, true, 'rest', i); continue; }
    front.push({ i, unk, left });
  }
  if (advanced) {
    for (const a of front) {
      for (const b of front) {
        if (a === b || a.unk.length >= b.unk.length) continue;
        if (!a.unk.every((j) => b.unk.includes(j))) continue;
        const diff = b.unk.filter((j) => !a.unk.includes(j));
        const rd = b.left - a.left;
        if (rd === 0) for (const j of diff) add(j, false, 'subset', b.i, a.i);
        else if (rd === diff.length) for (const j of diff) add(j, true, 'subset', b.i, a.i);
      }
    }
    if (hidden) {
      const left = total - mineCount;
      if (left === 0 || left === hidden) {
        for (let i = 0; i < n * n; i++) if (known[i] === -1) add(i, left !== 0, 'count', -1);
      }
    }
  }
  return [...found.values()];
}

// Plays the puzzle by logic alone from the opened cells. `solved` is true when every safe cell gets revealed.
export function logicSolveMines(mines, n, start, advanced = true) {
  const nums = numbersOf(mines, n);
  const total = mines.reduce((a, v) => a + v, 0);
  const known = new Int8Array(n * n).fill(-1);
  for (const i of start) known[i] = 0;
  let moved = true;
  while (moved) {
    moved = false;
    for (const d of deduce(known, nums, n, total, advanced)) {
      if (known[d.i] !== -1) continue;
      if (d.mine !== !!mines[d.i]) return { known, solved: false, wrong: true };
      if (d.mine) known[d.i] = 1;
      else for (const j of floodFrom(d.i, nums, n, (x) => known[x] === 0)) known[j] = 0;
      moved = true;
    }
  }
  let solved = true;
  for (let i = 0; i < n * n; i++) if (!mines[i] && known[i] !== 0) solved = false;
  return { known, solved };
}

export function solveMines(puzzle) {
  const { known } = logicSolveMines(puzzle.solution, puzzle.n, puzzle.start, true);
  return Array.from(known, (v) => (v === 1 ? 1 : 0));
}
