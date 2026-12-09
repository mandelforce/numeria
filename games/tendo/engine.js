// Tendo rules, as pure functions. Three dice wait in a tray. Put a die on any empty cell. Dice that touch in a row or
// column and add up to exactly 10 are cleared. When the tray is empty, three new dice arrive. The game ends when the
// board is full. An action is [trayIndex, cell].
// State: { n, board[n*n] (0 = empty, else pips 1-6), tray[3] (0 = used), trays, score, moves, seed, cleared, last }
import { moveRng } from '../../utils/slide.js';
import { findRuns } from '../tens/engine.js';

// Cells of touching runs, in the row and column of `cell`, that include `cell` and add up to exactly 10.
export function runsThrough(board, n, cell) {
  const hit = new Set();
  const r = Math.floor(cell / n);
  const c = cell % n;
  const scan = (cells, at) => {
    for (let a = 0; a <= at; a++) {
      let sum = 0;
      for (let b = a; b < cells.length; b++) {
        const v = board[cells[b]];
        if (!v) break;
        sum += v;
        if (sum >= 10) {
          if (sum === 10 && b >= at) for (let k = a; k <= b; k++) hit.add(cells[k]);
          break;
        }
      }
    }
  };
  scan(Array.from({ length: n }, (_, j) => r * n + j), c);
  scan(Array.from({ length: n }, (_, j) => j * n + c), r);
  return [...hit].sort((x, y) => x - y);
}

const TRAY = 3;
// Each time the tray is refilled, this many dice drop onto random empty cells, so the board fills up.
const PRESSURE = { 4: 1, 5: 2, 6: 2 };
const RAMP = 6; // one more dropped die for every RAMP trays played, so no game lasts forever
const POINTS_PER_DIE = 10;
const CLEAN_SWEEP = 50;

function roll(seed, k) {
  const rng = moveRng(seed, 200000 + k);
  return Array.from({ length: TRAY }, () => 1 + Math.floor(rng() * 6));
}

function drop(board, n, rng, count) {
  const placed = [];
  for (let k = 0; k < count; k++) {
    const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!empty.length) break;
    const i = empty[Math.floor(rng() * empty.length)];
    board[i] = 1 + Math.floor(rng() * 6);
    placed.push(i);
  }
  return placed;
}

export function init(variant, seed) {
  const n = Number(variant);
  const board = Array(n * n).fill(0);
  const rng = moveRng(seed, -1);
  const count = Math.max(2, Math.round(n * n * 0.2));
  for (let k = 0; k < count; k++) {
    const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    board[empty[Math.floor(rng() * empty.length)]] = 1 + Math.floor(rng() * 6);
  }
  for (const i of findRuns(board, n)) board[i] = 0; // no ready-made tens on the opening board
  return { n, board, tray: roll(seed, 0), trays: 1, score: 0, moves: 0, seed, cleared: 0, last: { placed: -1, cleared: [], dropped: [] } };
}

export function move(state, action) {
  const { n } = state;
  if (!Array.isArray(action) || action.length !== 2) return null;
  const [t, cell] = action;
  if (!(t >= 0 && t < TRAY) || !state.tray[t] || !(cell >= 0 && cell < n * n) || state.board[cell]) return null;

  const board = state.board.slice();
  board[cell] = state.tray[t];
  const cleared = runsThrough(board, n, cell);
  cleared.forEach((i) => {
    board[i] = 0;
  });
  let gained = cleared.length * POINTS_PER_DIE;
  if (cleared.length && board.every((v) => !v)) gained += CLEAN_SWEEP;

  let tray = state.tray.slice();
  tray[t] = 0;
  let trays = state.trays;
  let dropped = [];
  if (tray.every((v) => !v)) {
    tray = roll(state.seed, trays);
    dropped = drop(board, n, moveRng(state.seed, 300000 + trays), (PRESSURE[n] ?? 2) + Math.floor(trays / RAMP));
    trays++;
  }
  return {
    n,
    board,
    tray,
    trays,
    score: state.score + gained,
    moves: state.moves + 1,
    seed: state.seed,
    cleared: state.cleared + cleared.length,
    last: { placed: cell, cleared, dropped },
  };
}

// Every die fits in any empty cell, so only a full board ends the game.
export const isOver = (state) => !state.board.includes(0);

export function actions(state) {
  const out = [];
  state.tray.forEach((v, t) => {
    if (v) state.board.forEach((b, cell) => !b && out.push([t, cell]));
  });
  return out;
}

export const score = (state) => state.score;
export const clearedCount = (state) => state.cleared;
