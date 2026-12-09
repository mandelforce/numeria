// 2048 rules, as pure functions. State is JSON-safe:
// { n, board[n*n] (0 = empty), score, moves, seed, reached, last: { spawn, merged[], milestone } }
import { slideLines, moveRng } from '../../utils/slide.js';

export const TARGET = 2048;
export const DIRS = ['up', 'down', 'left', 'right'];

function spawn(board, rng) {
  const empty = [];
  board.forEach((v, i) => v === 0 && empty.push(i));
  if (!empty.length) return -1;
  const i = empty[Math.floor(rng() * empty.length)];
  board[i] = rng() < 0.9 ? 2 : 4;
  return i;
}

export function init(variant, seed) {
  const n = Number(variant);
  const board = Array(n * n).fill(0);
  const rng = moveRng(seed, -1);
  spawn(board, rng);
  spawn(board, rng);
  return { n, board, score: 0, moves: 0, seed, reached: false, last: { spawn: -1, merged: [], milestone: false } };
}

// Slide and merge one line. Returns the new values, the points gained and which positions merged.
export function slideLine(values) {
  const tiles = values.filter((v) => v !== 0);
  const out = [];
  const merged = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) {
      out.push(tiles[i] * 2);
      merged.push(out.length - 1);
      gained += tiles[i] * 2;
      i++;
    } else out.push(tiles[i]);
  }
  while (out.length < values.length) out.push(0);
  return { out, gained, merged };
}

export function move(state, dir) {
  if (!DIRS.includes(dir)) return null; // slideLines treats any other value as 'down'
  const { n } = state;
  const board = state.board.slice();
  let gained = 0;
  const merged = [];
  for (const line of slideLines(n, dir)) {
    const res = slideLine(line.map((i) => state.board[i]));
    line.forEach((cell, j) => {
      board[cell] = res.out[j];
    });
    res.merged.forEach((j) => merged.push(line[j]));
    gained += res.gained;
  }
  if (board.every((v, i) => v === state.board[i])) return null;
  const spawned = spawn(board, moveRng(state.seed, state.moves));
  const reachedNow = !state.reached && board.some((v) => v >= TARGET);
  return {
    n,
    board,
    score: state.score + gained,
    moves: state.moves + 1,
    seed: state.seed,
    reached: state.reached || reachedNow,
    last: { spawn: spawned, merged, milestone: reachedNow },
  };
}

export function isOver(state) {
  const { n, board } = state;
  if (board.includes(0)) return false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = board[r * n + c];
      if (c + 1 < n && board[r * n + c + 1] === v) return false;
      if (r + 1 < n && board[(r + 1) * n + c] === v) return false;
    }
  }
  return true;
}

export const score = (state) => state.score;
export const maxTile = (state) => Math.max(0, ...state.board);
