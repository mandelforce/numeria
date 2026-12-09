// Close Numbers rules, as pure functions. A board of numbers is shuffled. Swap two touching tiles so that every
// tile touches (up, down, left or right) a tile with the same number; they do not need to form one group. You have a
// limited number of swaps. Solve the board to score and get a new, harder one. The game ends when the swaps run out.
// Each round is built backwards: a solved board is shuffled with k swaps, so it can always be solved in k.
// An action is [a, b], two touching cells holding different numbers.
// State: { n, board[n*n], round, limit, movesLeft, score, moves, seed, solved, last: { swapped[], newRound } }
import { moveRng } from '../../utils/slide.js';

const SLACK = 2;
const ROUND_BONUS = 50;
const LEFT_BONUS = 10;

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

export function isSatisfied(board, n) {
  return board.every((v, i) => neighbors(i, n).some((j) => board[j] === v));
}

// A solved board: the grid is covered with pairs (and a stray cell joins a neighbouring pair), each pair gets a number.
function solvedBoard(n, kinds, rng) {
  const group = new Array(n * n).fill(-1);
  const members = [];
  for (let i = 0; i < n * n; i++) {
    if (group[i] >= 0) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    const options = [];
    if (c < n - 1 && group[i + 1] < 0) options.push(i + 1);
    if (r < n - 1 && group[i + n] < 0) options.push(i + n);
    if (options.length) {
      const j = options[Math.floor(rng() * options.length)];
      group[i] = group[j] = members.length;
      members.push([i, j]);
    } else {
      const g = group[neighbors(i, n).find((x) => group[x] >= 0)];
      group[i] = g;
      members[g].push(i);
    }
  }
  const board = new Array(n * n).fill(0);
  members.forEach((cells) => {
    const v = 1 + Math.floor(rng() * kinds);
    cells.forEach((i) => {
      board[i] = v;
    });
  });
  return board;
}

export function makeRound(n, seed, round) {
  const rng = moveRng(seed, 50000 + round);
  const kinds = Math.min(6, n);
  const k = Math.min(12, 3 + Math.floor(round * 0.7));
  for (let attempt = 0; attempt < 50; attempt++) {
    const board = solvedBoard(n, kinds, rng);
    let swaps = 0;
    let guard = 0;
    while (swaps < k && guard++ < 500) {
      const a = Math.floor(rng() * n * n);
      const nb = neighbors(a, n);
      const b = nb[Math.floor(rng() * nb.length)];
      if (board[a] === board[b]) continue;
      [board[a], board[b]] = [board[b], board[a]];
      swaps++;
    }
    if (swaps === k && !isSatisfied(board, n)) return { board, limit: k + SLACK };
  }
  throw new Error('Close Numbers could not build a round');
}

export function init(variant, seed) {
  const n = Number(variant);
  const { board, limit } = makeRound(n, seed, 0);
  return { n, board, round: 0, limit, movesLeft: limit, score: 0, moves: 0, seed, solved: 0, last: { swapped: [], newRound: false } };
}

export function move(state, action) {
  const { n } = state;
  if (!Array.isArray(action) || action.length !== 2 || state.movesLeft <= 0) return null;
  const [a, b] = action;
  if (!(a >= 0 && a < n * n && b >= 0 && b < n * n) || !neighbors(a, n).includes(b) || state.board[a] === state.board[b]) return null;
  const board = state.board.slice();
  [board[a], board[b]] = [board[b], board[a]];
  const movesLeft = state.movesLeft - 1;
  if (isSatisfied(board, n)) {
    const round = state.round + 1;
    const next = makeRound(n, state.seed, round);
    return {
      n,
      board: next.board,
      round,
      limit: next.limit,
      movesLeft: next.limit,
      score: state.score + ROUND_BONUS + LEFT_BONUS * movesLeft,
      moves: state.moves + 1,
      seed: state.seed,
      solved: state.solved + 1,
      last: { swapped: [], newRound: true },
    };
  }
  return { ...state, board, movesLeft, moves: state.moves + 1, last: { swapped: [a, b], newRound: false } };
}

export const isOver = (state) => state.movesLeft <= 0;

export function actions(state) {
  const out = [];
  if (state.movesLeft <= 0) return out;
  for (let a = 0; a < state.n * state.n; a++) {
    for (const b of neighbors(a, state.n)) if (b > a && state.board[a] !== state.board[b]) out.push([a, b]);
  }
  return out;
}

export const score = (state) => state.score;
export const roundsSolved = (state) => state.solved;
