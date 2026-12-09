// Merge Ten rules, as pure functions. Tap a number that touches an equal number (up, down, left, right):
// the whole touching group merges into the tapped cell as the next number up, and the other cells of the
// group are refilled with small new numbers. Reach 10, then keep going. A refill never leaves the board
// without a move, so the game is endless (the 'timed' variant is a 5×5 board against a 5-minute clock,
// which the arcade shell runs). State is JSON-safe: { n, board[n*n], score, moves, seed, reached, last: { spawn[], merged[], milestone } }
import { moveRng } from '../../utils/slide.js';

export const TARGET = 10;
const BAG = [1, 1, 1, 2, 2, 3];

const pickValue = (rng) => BAG[Math.floor(rng() * BAG.length)];

function neighbors(i, n) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

// The cells that touch cell i through equal numbers, including i.
export function groupOf(board, n, i) {
  const v = board[i];
  const seen = new Set([i]);
  const stack = [i];
  while (stack.length) {
    for (const j of neighbors(stack.pop(), n)) {
      if (!seen.has(j) && board[j] === v) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return [...seen].sort((a, b) => a - b);
}

export function isOver(state) {
  const { n, board } = state;
  for (let i = 0; i < n * n; i++) if (neighbors(i, n).some((j) => board[j] === board[i])) return false;
  return true;
}

// The board size of a variant: '4', '5', '6', or 'timed' (5 × 5).
export const sizeOf = (variant) => (variant === 'timed' ? 5 : Number(variant));

export function init(variant, seed) {
  const n = sizeOf(variant);
  const rng = moveRng(seed, -1);
  let board;
  do board = Array.from({ length: n * n }, () => pickValue(rng));
  while (isOver({ n, board })); // the opening board always has a move
  return { n, board, score: 0, moves: 0, seed, reached: false, last: { spawn: [], merged: [], milestone: false } };
}

export function move(state, i) {
  const { n } = state;
  if (!Number.isInteger(i) || i < 0 || i >= n * n) return null;
  const group = groupOf(state.board, n, i);
  if (group.length < 2) return null;
  const board = state.board.slice();
  const value = board[i] + 1;
  const rng = moveRng(state.seed, state.moves);
  const spawn = [];
  for (const j of group) {
    if (j === i) board[j] = value;
    else {
      board[j] = pickValue(rng);
      spawn.push(j);
    }
  }
  // a refill must not leave the board without a move
  if (isOver({ n, board })) board[spawn[0]] = board[neighbors(spawn[0], n)[0]];
  const reachedNow = !state.reached && value >= TARGET;
  return {
    n,
    board,
    score: state.score + group.length * value,
    moves: state.moves + 1,
    seed: state.seed,
    reached: state.reached || reachedNow,
    last: { spawn, merged: [i], milestone: reachedNow },
  };
}

export function actions(state) {
  const out = [];
  for (let i = 0; i < state.n * state.n; i++) if (groupOf(state.board, state.n, i).length > 1) out.push(i);
  return out;
}

export const score = (state) => state.score;
export const maxValue = (state) => Math.max(0, ...state.board);
