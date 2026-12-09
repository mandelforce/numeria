// Triples rules (a Threes-style slider), as pure functions.
// A swipe moves every tile one step. A 1 and a 2 that meet make a 3; two equal tiles of 3 or more make
// their double. After each move a new tile slides in from the opposite edge, in a line that moved. The next
// tile is always shown. Cards come from a shuffled deck of four 1s, four 2s and four 3s.
// State is JSON-safe: { n, board[n*n], score, moves, seed, deck[], last: { spawn, merged[] } }; deck[0] is the next tile.
import { slideLines, moveRng } from '../../utils/slide.js';
import { shuffle } from '../../utils/random.js';

export const DIRS = ['up', 'down', 'left', 'right'];
const DECK = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

export function combine(a, b) {
  if ((a === 1 && b === 2) || (a === 2 && b === 1)) return 3;
  if (a === b && a >= 3) return a * 2;
  return 0;
}

// Tiles of 3 or more are worth 3^(steps up from 3, plus 1): 3 -> 3, 6 -> 9, 12 -> 27 ...
export const tileScore = (v) => (v >= 3 ? 3 ** (Math.log2(v / 3) + 1) : 0);
export const score = (state) => state.board.reduce((s, v) => s + tileScore(v), 0);
export const maxTile = (state) => Math.max(0, ...state.board);

const freshDeck = (seed, k) => shuffle(DECK, moveRng(seed, 100000 + k));

export function init(variant, seed) {
  const n = Number(variant);
  const rng = moveRng(seed, -1);
  const board = Array(n * n).fill(0);
  let deck = freshDeck(seed, 0);
  let refills = 1;
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => i), rng);
  const count = Math.round(n * n * 0.56);
  for (let k = 0; k < count; k++) {
    board[cells[k]] = deck[0];
    deck = deck.slice(1);
    if (!deck.length) deck = freshDeck(seed, refills++);
  }
  return { n, board, score: 0, moves: 0, seed, deck, refills, last: { spawn: -1, merged: [] } };
}

// One step of a swipe. Returns the new board and which lines moved, or null when nothing moves.
function step(board, n, dir) {
  const next = board.slice();
  const movedLines = [];
  const merged = [];
  slideLines(n, dir).forEach((line, li) => {
    let moved = false;
    for (let j = 1; j < n; j++) {
      const from = line[j];
      const to = line[j - 1];
      if (!next[from]) continue;
      if (!next[to]) {
        next[to] = next[from];
        next[from] = 0;
        moved = true;
      } else {
        const sum = combine(next[to], next[from]);
        if (sum) {
          next[to] = sum;
          next[from] = 0;
          merged.push(to);
          moved = true;
        }
      }
    }
    if (moved) movedLines.push(li);
  });
  return movedLines.length ? { board: next, movedLines, merged } : null;
}

export function move(state, dir) {
  if (!DIRS.includes(dir)) return null; // slideLines treats any other value as 'down'
  const { n } = state;
  const res = step(state.board, n, dir);
  if (!res) return null;
  const board = res.board;
  // the new tile enters at the far edge of one of the lines that moved, which is always empty now
  const rng = moveRng(state.seed, state.moves);
  const lines = slideLines(n, dir);
  const li = res.movedLines[Math.floor(rng() * res.movedLines.length)];
  const entry = lines[li][n - 1];
  board[entry] = state.deck[0];
  let deck = state.deck.slice(1);
  let refills = state.refills;
  if (!deck.length) deck = freshDeck(state.seed, refills++);
  return {
    n,
    board,
    score: board.reduce((sum, v) => sum + tileScore(v), 0),
    moves: state.moves + 1,
    seed: state.seed,
    deck,
    refills,
    last: { spawn: entry, merged: res.merged },
  };
}

export const isOver = (state) => DIRS.every((d) => step(state.board, state.n, d) === null);
export const next = (state) => state.deck[0];
