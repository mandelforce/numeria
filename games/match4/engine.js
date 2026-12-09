// Match 4 rules, as pure functions. Numbers 1-4 sit on a grid. Move a number to an empty cell it can reach
// through empty cells (up, down, left, right). Four or more equal numbers that touch are cleared. A move that
// clears nothing lets new numbers appear. The game ends when the board is full.
// An action is [from, to]. State: { n, board[n*n] (0 = empty), score, moves, seed, cleared, last: { spawn[], cleared[] } }
import { moveRng } from '../../utils/slide.js';

export const KINDS = 4;
const MIN_GROUP = 4;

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

const spawnCount = (n) => (n >= 6 ? 3 : 2);

// Cells in touching groups of 4 or more equal numbers.
export function findGroups(board, n) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < n * n; i++) {
    if (!board[i] || seen.has(i)) continue;
    const group = [i];
    seen.add(i);
    for (let k = 0; k < group.length; k++) {
      for (const j of neighbors(group[k], n)) {
        if (!seen.has(j) && board[j] === board[i]) {
          seen.add(j);
          group.push(j);
        }
      }
    }
    if (group.length >= MIN_GROUP) out.push(...group);
  }
  return out.sort((a, b) => a - b);
}

// Empty cells a number at `from` can walk to.
export function reachable(board, n, from) {
  const seen = new Set();
  const stack = neighbors(from, n).filter((j) => !board[j]);
  stack.forEach((j) => seen.add(j));
  while (stack.length) {
    for (const j of neighbors(stack.pop(), n)) {
      if (!board[j] && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen;
}

function spawn(board, rng, count) {
  const placed = [];
  for (let k = 0; k < count; k++) {
    const empty = [];
    board.forEach((v, i) => !v && empty.push(i));
    if (!empty.length) break;
    const i = empty[Math.floor(rng() * empty.length)];
    board[i] = 1 + Math.floor(rng() * KINDS);
    placed.push(i);
  }
  return placed;
}

function clearGroups(board, n) {
  const cells = findGroups(board, n);
  cells.forEach((i) => {
    board[i] = 0;
  });
  return cells;
}

const points = (count) => (count ? count * 10 + (count - MIN_GROUP) * 10 : 0);

export function init(variant, seed) {
  const n = Number(variant);
  const board = Array(n * n).fill(0);
  spawn(board, moveRng(seed, -1), spawnCount(n) + 2);
  clearGroups(board, n);
  return { n, board, score: 0, moves: 0, seed, cleared: 0, last: { spawn: [], cleared: [] } };
}

export function move(state, action) {
  const { n } = state;
  if (!Array.isArray(action) || action.length !== 2) return null;
  const [from, to] = action;
  if (!(from >= 0 && from < n * n && to >= 0 && to < n * n) || !state.board[from] || state.board[to]) return null;
  if (!reachable(state.board, n, from).has(to)) return null;

  const board = state.board.slice();
  board[to] = board[from];
  board[from] = 0;
  const rng = moveRng(state.seed, state.moves);
  let cleared = clearGroups(board, n);
  let spawned = [];
  if (!cleared.length) {
    spawned = spawn(board, rng, spawnCount(n));
    cleared = clearGroups(board, n); // new numbers can line up on their own
  }
  if (board.every((v) => !v)) spawned = spawned.concat(spawn(board, rng, spawnCount(n))); // an empty board has no move
  return {
    n,
    board,
    score: state.score + points(cleared.length),
    moves: state.moves + 1,
    seed: state.seed,
    cleared: state.cleared + cleared.length,
    last: { spawn: spawned.filter((i) => board[i]), cleared },
  };
}

export const isOver = (state) => !state.board.includes(0);

export function actions(state) {
  const out = [];
  state.board.forEach((v, from) => {
    if (v) for (const to of reachable(state.board, state.n, from)) out.push([from, to]);
  });
  return out;
}

export const score = (state) => state.score;
export const clearedCount = (state) => state.cleared;
