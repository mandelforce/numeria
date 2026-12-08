// Sudoku generator.
// 1. Build a random complete grid.
// 2. Remove clues in symmetric pairs; keep a removal only if the puzzle still
//    has exactly one solution (checked by the solver) and, for easier levels,
//    can still be solved with the allowed human techniques.
// 3. For Hard/Expert, reject puzzles that simple techniques already solve.

import { createRng, shuffle } from '../../utils/random.js';
import { countSolutions, solveGrid, logicSolve } from './solver.js';

const CONFIG = {
  easy: { target: 38, allow: 'naked', mustExceed: null, attempts: 3 },
  medium: { target: 32, allow: 'singles', mustExceed: 'naked', attempts: 6 },
  hard: { target: 27, allow: null, mustExceed: 'naked', attempts: 8 },
  expert: { target: 23, allow: null, mustExceed: 'singles', attempts: 12 },
};

function stillValid(puzzle, cfg) {
  if (countSolutions(puzzle, 2) !== 1) return false;
  if (cfg.allow && !logicSolve(puzzle, cfg.allow).solved) return false;
  return true;
}

function carve(solution, cfg, rng) {
  const puzzle = solution.slice();
  let clues = 81;

  // Pass 1: symmetric pairs (i, 80 - i) for a balanced look.
  for (const i of shuffle(Array.from({ length: 41 }, (_, k) => k), rng)) {
    if (clues <= cfg.target) break;
    const j = 80 - i;
    const removed = i === j ? 1 : 2;
    const a = puzzle[i];
    const b = puzzle[j];
    puzzle[i] = 0;
    puzzle[j] = 0;
    if (stillValid(puzzle, cfg)) clues -= removed;
    else {
      puzzle[i] = a;
      puzzle[j] = b;
    }
  }

  // Pass 2: single cells, to reach low clue counts on harder levels.
  if (clues > cfg.target) {
    for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k), rng)) {
      if (clues <= cfg.target) break;
      if (!puzzle[i]) continue;
      const a = puzzle[i];
      puzzle[i] = 0;
      if (stillValid(puzzle, cfg)) clues -= 1;
      else puzzle[i] = a;
    }
  }
  return { puzzle, clues };
}

export function generateSudoku(level, seed) {
  const cfg = CONFIG[level] || CONFIG.easy;
  const rng = createRng(seed);
  let best = null;

  for (let attempt = 0; attempt < cfg.attempts; attempt++) {
    const solution = solveGrid(new Array(81).fill(0), rng);
    const { puzzle, clues } = carve(solution, cfg, rng);
    const tooEasy = cfg.mustExceed ? logicSolve(puzzle, cfg.mustExceed).solved : false;
    const candidate = { givens: puzzle, solution, clues };
    if (!tooEasy) return candidate;
    if (!best || clues < best.clues) best = candidate;
  }
  return best;
}
