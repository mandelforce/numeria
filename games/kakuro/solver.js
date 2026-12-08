// Kakuro solver tools.
// Layout: an N×N grid. blocks[i] is null for a white cell, or [down, across]
// for a black cell (0 = no clue in that direction). Row 0 and column 0 are
// always black. Values are digits 1..9, 0 = empty.

import { popcount, maskSum, maskDigits, COMBOS, runCandidates } from '../../utils/sums.js';

// Re-exported so existing imports from this file keep working.
export { popcount, maskSum, maskDigits, COMBOS, runCandidates };

// ---------- layout ----------
// Returns { n, runs: [{ cells, sum, dir, clue }], cellRuns: [[across, down] | null] }
export function deriveRuns(blocks, n) {
  const runs = [];
  const cellRuns = blocks.map((b) => (b ? null : [-1, -1]));
  for (let i = 0; i < n * n; i++) {
    const b = blocks[i];
    if (!b) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    const [down, across] = b;
    if (across) {
      const cells = [];
      for (let cc = c + 1; cc < n && !blocks[r * n + cc]; cc++) cells.push(r * n + cc);
      const id = runs.length;
      runs.push({ cells, sum: across, dir: 'a', clue: i });
      cells.forEach((j) => (cellRuns[j][0] = id));
    }
    if (down) {
      const cells = [];
      for (let rr = r + 1; rr < n && !blocks[rr * n + c]; rr++) cells.push(rr * n + c);
      const id = runs.length;
      runs.push({ cells, sum: down, dir: 'd', clue: i });
      cells.forEach((j) => (cellRuns[j][1] = id));
    }
  }
  return { n, runs, cellRuns };
}

// Clues from a pattern (true = white) and a filled grid.
export function cluesFromFill(white, values, n) {
  const blocks = new Array(n * n).fill(null);
  for (let i = 0; i < n * n; i++) {
    if (white[i]) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    let across = 0;
    for (let cc = c + 1; cc < n && white[r * n + cc]; cc++) across += values[r * n + cc];
    let down = 0;
    for (let rr = r + 1; rr < n && white[rr * n + c]; rr++) down += values[rr * n + c];
    blocks[i] = [down, across];
  }
  return blocks;
}

// ---------- exhaustive search ----------
// Calls onSolution(values) for each solution; stops after `limit`.
// Returns the number of solutions found, or -1 if `budget` search nodes ran out.
export function searchSolutions(blocks, n, limit = 2, onSolution = null, budget = Infinity) {
  const { runs, cellRuns } = deriveRuns(blocks, n);
  const whites = [];
  for (let i = 0; i < n * n; i++) if (!blocks[i]) whites.push(i);
  for (const i of whites) if (cellRuns[i][0] < 0 || cellRuns[i][1] < 0) return 0;

  const vals = new Array(n * n).fill(0);
  const used = new Int32Array(runs.length);
  const runCand = new Int32Array(runs.length);
  let count = 0;
  let nodes = 0;
  let aborted = false;

  function rec(depth) {
    if (aborted) return;
    if (++nodes > budget) {
      aborted = true;
      return;
    }
    if (depth === whites.length) {
      count++;
      if (onSolution) onSolution(vals.slice());
      return;
    }
    for (let r = 0; r < runs.length; r++) {
      runCand[r] = runCandidates(runs[r].cells.length, runs[r].sum, used[r]);
    }
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (const i of whites) {
      if (vals[i]) continue;
      const [a, d] = cellRuns[i];
      const m = runCand[a] & runCand[d];
      const k = popcount(m);
      if (k === 0) return;
      if (k < bestCount) {
        best = i;
        bestMask = m;
        bestCount = k;
        if (k === 1) break;
      }
    }
    const [a, d] = cellRuns[best];
    for (let dg = 1; dg <= 9; dg++) {
      const bit = 1 << dg;
      if (!(bestMask & bit)) continue;
      vals[best] = dg;
      used[a] |= bit;
      used[d] |= bit;
      rec(depth + 1);
      used[a] &= ~bit;
      used[d] &= ~bit;
      vals[best] = 0;
      if (count >= limit || aborted) return;
    }
  }

  rec(0);
  return aborted ? -1 : count;
}

export function countKakuroSolutions(blocks, n, limit = 2) {
  return searchSolutions(blocks, n, limit, null);
}

export function solveKakuro(blocks, n) {
  let solution = null;
  searchSolutions(blocks, n, 1, (v) => {
    solution = v;
  });
  return solution;
}

// ---------- human-style solver for grading ----------
// level 'basic':  run candidates from placed digits + naked singles
// level 'combos': also filters each run's combinations against the cells'
//                 candidates, and uses hidden singles inside a run
export function logicSolveKakuro(blocks, n, level = 'combos') {
  const { runs, cellRuns } = deriveRuns(blocks, n);
  const vals = new Array(n * n).fill(0);
  const cand = new Int32Array(n * n);
  const whites = [];
  for (let i = 0; i < n * n; i++) if (!blocks[i]) {
    whites.push(i);
    cand[i] = 0x3fe;
  }

  const usedOf = (run) => run.cells.reduce((m, j) => (vals[j] ? m | (1 << vals[j]) : m), 0);

  for (let guard = 0; guard < 500; guard++) {
    let progress = false;

    // 1. run candidates from placed digits
    for (const run of runs) {
      const u = usedOf(run);
      const rc = runCandidates(run.cells.length, run.sum, u);
      for (const j of run.cells) if (!vals[j]) cand[j] &= rc;
    }

    // 2. combination filtering + hidden singles
    if (level === 'combos') {
      for (const run of runs) {
        const u = usedOf(run);
        const empty = run.cells.filter((j) => !vals[j]);
        if (!empty.length) continue;
        const k = empty.length;
        const s = run.sum - maskSum(u);
        if (s < 0 || s > 45) return { solved: false };
        let union = 0;
        let required = 0x3fe;
        let any = false;
        for (const combo of COMBOS[k][s] || []) {
          if (combo & u) continue;
          if (!empty.every((j) => cand[j] & combo)) continue;
          let cover = 0;
          for (const j of empty) cover |= cand[j] & combo;
          if (cover !== combo) continue;
          union |= combo;
          required &= combo;
          any = true;
        }
        if (!any) return { solved: false };
        for (const j of empty) {
          const before = cand[j];
          cand[j] &= union;
          if (cand[j] !== before) progress = true;
        }
        for (let dg = 1; dg <= 9; dg++) {
          const bit = 1 << dg;
          if (!(required & bit)) continue;
          const spots = empty.filter((j) => cand[j] & bit);
          if (spots.length === 1 && popcount(cand[spots[0]]) > 1) {
            cand[spots[0]] = bit;
            progress = true;
          }
        }
      }
    }

    // 3. naked singles
    for (const i of whites) {
      if (vals[i]) continue;
      if (cand[i] === 0) return { solved: false };
      if (popcount(cand[i]) === 1) {
        vals[i] = Math.log2(cand[i]);
        progress = true;
        // remove from peers
        for (const rid of cellRuns[i]) {
          for (const j of runs[rid].cells) if (j !== i && !vals[j]) cand[j] &= ~cand[i];
        }
      }
    }
    if (!progress) break;
  }
  return { solved: whites.every((i) => vals[i]), values: vals };
}
