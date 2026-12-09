// Slide Puzzle (the 15-puzzle), as pure functions. Numbered tiles and one gap. Slide tiles into the gap to put the
// numbers in order, with the gap last. Tapping a tile in the same row or column as the gap slides the whole line toward it
// (each tile that moves counts as one move). The score is how close you were to the fewest moves the scramble allowed:
// 1000 × (that minimum ÷ your moves). The minimum used here is the sum of every tile's distance from its home square.
// State: { n, board[n*n] (0 = the gap), moves, seed, lb, last: { moved[] } }
import { moveRng } from '../../utils/slide.js';

const MIN_DISTANCE = { 3: 10, 4: 24, 5: 40 };

export const goalFor = (n) => [...Array.from({ length: n * n - 1 }, (_, i) => i + 1), 0];

export function distance(board, n) {
  let d = 0;
  board.forEach((v, i) => {
    if (!v) return;
    const home = v - 1;
    d += Math.abs(Math.floor(i / n) - Math.floor(home / n)) + Math.abs((i % n) - (home % n));
  });
  return d;
}

export const isSolved = (board) => board.every((v, i) => v === (i === board.length - 1 ? 0 : i + 1));

export function init(variant, seed) {
  const n = Number(variant);
  const rng = moveRng(seed, -1);
  const board = goalFor(n);
  let blank = n * n - 1;
  let last = -1;
  // a random walk of the gap from the solved board: every board it reaches can be solved
  for (let step = 0; step < n * n * 60 || distance(board, n) < MIN_DISTANCE[n] || isSolved(board); step++) {
    const r = Math.floor(blank / n);
    const c = blank % n;
    const options = [];
    if (r > 0) options.push(blank - n);
    if (r < n - 1) options.push(blank + n);
    if (c > 0) options.push(blank - 1);
    if (c < n - 1) options.push(blank + 1);
    const choices = options.filter((o) => o !== last);
    const next = choices[Math.floor(rng() * choices.length)];
    board[blank] = board[next];
    board[next] = 0;
    last = blank;
    blank = next;
  }
  return { n, board, moves: 0, seed, lb: distance(board, n), last: { moved: [] } };
}

// Tap a tile in the gap's row or column: every tile between it and the gap slides one step toward the gap.
export function move(state, i) {
  const { n } = state;
  if (!Number.isInteger(i) || i < 0 || i >= n * n) return null;
  const board = state.board.slice();
  let blank = board.indexOf(0);
  if (i === blank) return null;
  const sameRow = Math.floor(i / n) === Math.floor(blank / n);
  const sameCol = i % n === blank % n;
  if (!sameRow && !sameCol) return null;
  const step = sameRow ? Math.sign(i - blank) : Math.sign(i - blank) * n;
  const moved = [];
  let count = 0;
  while (blank !== i) {
    const next = blank + step;
    board[blank] = board[next];
    board[next] = 0;
    moved.push(blank);
    blank = next;
    count++;
  }
  return { ...state, board, moves: state.moves + count, last: { moved } };
}

export const isOver = (state) => isSolved(state.board);

export function actions(state) {
  const { n } = state;
  const blank = state.board.indexOf(0);
  const out = [];
  for (let i = 0; i < n * n; i++) if (i !== blank && (Math.floor(i / n) === Math.floor(blank / n) || i % n === blank % n)) out.push(i);
  return out;
}

export const score = (state) => (isSolved(state.board) ? Math.round(1000 * Math.min(1, state.lb / Math.max(1, state.moves))) : 0);
