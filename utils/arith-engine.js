// The rules shared by the 24 Game and Countdown, as pure functions. A round deals numbers and a target. Pick two
// numbers and an operation: they are replaced by the result. Reach the target to score and get a new round. Reset puts
// the round back for free; Skip costs a life and shows a solution. The game ends when the lives run out.
// An action is [i, op, j], 'reset' or 'skip'.
// State: { tiles[[n, d]], start[], target [n, d], index, solved, lives, score, moves, seed, last }
// index counts the rounds dealt (it seeds them); solved counts the rounds won (it sets the difficulty).
import { apply, combos, eq, findSolution, OPS } from './arith.js';

export const LIVES = 3;
const ROUND_POINTS = 100;
const LEVEL_POINTS = 25;

// config: { makeRound(variant, seed, index, level) -> { tiles, target }, intOnly, useAll }
export function createArithEngine({ makeRound, intOnly = false, useAll = false }) {
  const reached = (tiles, target) => (useAll ? tiles.length === 1 && eq(tiles[0], target) : tiles.some((t) => eq(t, target)));
  const deal = (state, index, solved) => makeRound(state.variant, state.seed, index, solved);

  function init(variant, seed) {
    const round = makeRound(variant, seed, 0, 0);
    return { variant, tiles: round.tiles, start: round.tiles, target: round.target, index: 0, solved: 0, lives: LIVES, score: 0, moves: 0, seed, last: { kind: 'start' } };
  }

  function move(state, action) {
    if (state.lives <= 0) return null;
    if (action === 'reset') {
      if (JSON.stringify(state.tiles) === JSON.stringify(state.start)) return null;
      return { ...state, tiles: state.start, moves: state.moves + 1, last: { kind: 'reset' } };
    }
    if (action === 'skip') {
      const solution = findSolution(state.start, state.target, intOnly, useAll);
      const lives = state.lives - 1;
      const base = { ...state, lives, moves: state.moves + 1 };
      if (lives <= 0) return { ...base, last: { kind: 'skip', solution } };
      const round = deal(state, state.index + 1, state.solved);
      return { ...base, tiles: round.tiles, start: round.tiles, target: round.target, index: state.index + 1, last: { kind: 'skip', solution } };
    }
    if (!Array.isArray(action) || action.length !== 3) return null;
    const [i, op, j] = action;
    const n = state.tiles.length;
    if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= n || j >= n || i === j || !OPS.includes(op)) return null;
    const result = apply(state.tiles[i], state.tiles[j], op, intOnly);
    if (!result) return null;
    const lo = Math.min(i, j);
    const hi = Math.max(i, j);
    const tiles = [];
    state.tiles.forEach((t, k) => {
      if (k === lo) tiles.push(result);
      else if (k !== hi) tiles.push(t);
    });
    if (reached(tiles, state.target)) {
      const solved = state.solved + 1;
      const round = deal(state, state.index + 1, solved);
      return {
        ...state, tiles: round.tiles, start: round.tiles, target: round.target, index: state.index + 1, solved,
        score: state.score + ROUND_POINTS + LEVEL_POINTS * Math.min(state.solved, 12), moves: state.moves + 1, last: { kind: 'solved' },
      };
    }
    return { ...state, tiles, moves: state.moves + 1, last: { kind: combos(tiles, intOnly).length ? 'move' : 'stuck' } };
  }

  const isOver = (state) => state.lives <= 0;

  function actions(state) {
    if (state.lives <= 0) return [];
    const out = combos(state.tiles, intOnly).map(([i, op, j]) => [i, op, j]);
    if (JSON.stringify(state.tiles) !== JSON.stringify(state.start)) out.push('reset');
    out.push('skip');
    return out;
  }

  return { init, move, isOver, actions, score: (state) => state.score, solvedCount: (state) => state.solved };
}
