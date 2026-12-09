// Number Match (Ten Pair) rules, as pure functions.
// The board is rows of digits 1-9, `w` wide. Take away two numbers that are equal or add up to 10, when nothing is
// left between them: along a row, wrapping from the end of one row to the start of the next, or down a column.
// A row that empties disappears. "Add numbers" copies every number still on the board to the end, a few times a stage.
// Clear the whole board to finish the stage and start a bigger one. The game ends when no pair is left and no adds remain.
// An action is [a, b] (two cells) or 'add'.
// State: { w, board[] (0 = empty), stage, adds, score, moves, seed, cleared, stages, last }
import { moveRng } from '../../utils/slide.js';

const PAIR_POINTS = 10;
const STAGE_BONUS = 100;
const ADD_BONUS = 25; // per add left when a stage is finished
const BASE_ROWS = { 7: 4, 9: 3 };

export const addsFor = (stage) => Math.max(3, 5 - Math.floor(stage / 3));

// Is there a clear way from cell a to cell b, and do the two numbers match?
export function canMatch(board, w, a, b) {
  if (a === b || !board[a] || !board[b]) return false;
  if (!(board[a] === board[b] || board[a] + board[b] === 10)) return false;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  let clear = true;
  for (let i = lo + 1; i < hi && clear; i++) if (board[i]) clear = false;
  if (clear) return true; // reading order, which includes wrapping to the next row
  if (lo % w !== hi % w) return false;
  for (let i = lo + w; i < hi; i += w) if (board[i]) return false;
  return true;
}

// The first pair that can be taken, or null.
export function findPair(board, w) {
  for (let a = 0; a < board.length; a++) {
    if (!board[a]) continue;
    let next = a + 1;
    while (next < board.length && !board[next]) next++;
    if (next < board.length && canMatch(board, w, a, next)) return [a, next];
    let down = a + w;
    while (down < board.length && !board[down]) down += w;
    if (down < board.length && canMatch(board, w, a, down)) return [a, down];
  }
  return null;
}

function makeBoard(w, seed, stage) {
  const rows = (BASE_ROWS[w] ?? 4) + Math.min(3, Math.floor(stage / 2));
  const rng = moveRng(seed, 70000 + stage);
  for (;;) {
    const board = Array.from({ length: rows * w }, () => 1 + Math.floor(rng() * 9));
    if (findPair(board, w)) return board;
  }
}

function dropEmptyRows(board, w) {
  const out = [];
  let removed = 0;
  for (let r = 0; r < board.length; r += w) {
    const row = board.slice(r, r + w);
    if (row.some(Boolean)) out.push(...row);
    else removed++;
  }
  return { board: out, removed };
}

export function init(variant, seed) {
  const w = Number(variant);
  return { w, board: makeBoard(w, seed, 0), stage: 0, adds: addsFor(0), score: 0, moves: 0, seed, cleared: 0, stages: 0, last: { pair: [], rows: 0, added: false, newStage: false } };
}

export function move(state, action) {
  const { w } = state;
  if (action === 'add') {
    if (state.adds <= 0) return null;
    const digits = state.board.filter(Boolean);
    if (!digits.length) return null;
    let tail = state.board.length;
    while (tail > 0 && !state.board[tail - 1]) tail--;
    const board = state.board.slice(0, tail).concat(digits);
    while (board.length % w) board.push(0);
    return { ...state, board, adds: state.adds - 1, moves: state.moves + 1, last: { pair: [], rows: 0, added: true, newStage: false } };
  }
  if (!Array.isArray(action) || action.length !== 2) return null;
  const [a, b] = action;
  if (!canMatch(state.board, w, a, b)) return null;
  const taken = state.board.slice();
  taken[a] = 0;
  taken[b] = 0;
  const { board, removed } = dropEmptyRows(taken, w);
  let score = state.score + PAIR_POINTS + removed * 40;
  if (!board.length) {
    const stage = state.stage + 1;
    score += STAGE_BONUS + ADD_BONUS * state.adds;
    return {
      w, board: makeBoard(w, state.seed, stage), stage, adds: addsFor(stage), score, moves: state.moves + 1, seed: state.seed,
      cleared: state.cleared + 1, stages: state.stages + 1, last: { pair: [a, b], rows: removed, added: false, newStage: true },
    };
  }
  return { ...state, board, score, moves: state.moves + 1, cleared: state.cleared + 1, last: { pair: [a, b], rows: removed, added: false, newStage: false } };
}

export const isOver = (state) => state.adds <= 0 && !findPair(state.board, state.w);

export function actions(state) {
  const out = [];
  const { w, board } = state;
  for (let a = 0; a < board.length; a++) {
    if (!board[a]) continue;
    for (let b = a + 1; b < board.length; b++) if (canMatch(board, w, a, b)) out.push([a, b]);
  }
  if (state.adds > 0) out.push('add');
  return out;
}

export const score = (state) => state.score;
export const stagesCleared = (state) => state.stages;
