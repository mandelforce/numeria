// Tens rules, as pure functions. Blocks 1-9 slide to the wall (no merging). A run of touching blocks in a
// row or column that adds up to exactly 10 is cleared. After every swipe one new block appears.
// State is JSON-safe: { n, board[n*n] (0 = empty), score, moves, seed, cleared, last: { spawn, cleared[] } }
import { slideLines, moveRng } from '../../utils/slide.js';

export const DIRS = ['up', 'down', 'left', 'right'];
const BAG = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9]; // small numbers are likelier, so tens stay reachable
const POINTS_PER_BLOCK = 10;
const CLEAN_SWEEP = 50;

// Cells that belong to a touching run adding up to exactly 10, in any row or column.
export function findRuns(board, n) {
  const hit = new Set();
  const scan = (cells) => {
    for (let a = 0; a < cells.length; a++) {
      let sum = 0;
      for (let b = a; b < cells.length; b++) {
        const v = board[cells[b]];
        if (v === 0) break;
        sum += v;
        if (sum === 10) for (let k = a; k <= b; k++) hit.add(cells[k]);
        if (sum >= 10) break;
      }
    }
  };
  for (let k = 0; k < n; k++) {
    scan(Array.from({ length: n }, (_, j) => k * n + j));
    scan(Array.from({ length: n }, (_, j) => j * n + k));
  }
  return [...hit].sort((x, y) => x - y);
}

function clearRuns(board, n) {
  const cells = findRuns(board, n);
  cells.forEach((i) => {
    board[i] = 0;
  });
  return cells;
}

function spawn(board, rng) {
  const empty = [];
  board.forEach((v, i) => v === 0 && empty.push(i));
  if (!empty.length) return -1;
  const i = empty[Math.floor(rng() * empty.length)];
  board[i] = BAG[Math.floor(rng() * BAG.length)];
  return i;
}

export function init(variant, seed) {
  const n = Number(variant);
  const board = Array(n * n).fill(0);
  const rng = moveRng(seed, -1);
  const count = Math.round(n * n * 0.3);
  for (let k = 0; k < count; k++) spawn(board, rng);
  clearRuns(board, n); // the opening board has no ready-made tens
  return { n, board, score: 0, moves: 0, seed, cleared: 0, last: { spawn: -1, cleared: [] } };
}

export function move(state, dir) {
  if (!DIRS.includes(dir)) return null; // slideLines treats any other value as 'down'
  const { n } = state;
  const board = state.board.slice();
  for (const line of slideLines(n, dir)) {
    const vals = line.map((i) => state.board[i]).filter((v) => v !== 0);
    line.forEach((cell, j) => {
      board[cell] = vals[j] || 0;
    });
  }
  if (board.every((v, i) => v === state.board[i])) return null;

  const rng = moveRng(state.seed, state.moves);
  const cleared = clearRuns(board, n);
  const spawned = spawn(board, rng);
  const after = clearRuns(board, n); // the new block may finish a ten
  const all = cleared.concat(after);
  let gained = all.length * POINTS_PER_BLOCK;
  let spawnedAt = spawned;
  if (all.length && board.every((v) => v === 0)) {
    gained += CLEAN_SWEEP;
    spawnedAt = spawn(board, rng); // an empty board has no move, so a lone block always appears
  }
  return {
    n,
    board,
    score: state.score + gained,
    moves: state.moves + 1,
    seed: state.seed,
    cleared: state.cleared + all.length,
    last: { spawn: spawnedAt, cleared: all },
  };
}

// A full board cannot slide, and a swipe that moves nothing is not a move, so a full board ends the game.
export const isOver = (state) => !state.board.includes(0);
export const score = (state) => state.score;
export const clearedCount = (state) => state.cleared;
