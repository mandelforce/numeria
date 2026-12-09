// Drop the Number rules, as pure functions.
// A block (a power of 2) waits above the board. Tap a column to drop it; it falls to the lowest free cell. Touching
// equal blocks (up, down, left, right) merge into one block: a group of n becomes the value times 2^ceil(log2 n), so
// two make double and three or four make four times. Blocks above fall into the gap, which can start a chain, and each
// step of a chain scores more. The game ends when every column is full. An action is a column number.
// State: { w, h, board[h*w] (row 0 on top, 0 = empty), next, score, moves, seed, last: { cell, merged[], chain } }
import { moveRng } from '../../utils/slide.js';

export const SIZES = { 4: { w: 4, h: 6 }, 5: { w: 5, h: 7 }, 6: { w: 6, h: 8 } };
const BASE_POOL = [2, 2, 2, 4, 4, 8];

// Bigger blocks on the board unlock bigger new blocks, so the game keeps pace with you.
export function poolFor(maxBlock) {
  const pool = BASE_POOL.slice();
  if (maxBlock >= 128) pool.push(16);
  if (maxBlock >= 512) pool.push(32, 16);
  if (maxBlock >= 2048) pool.push(64, 32);
  return pool;
}

const nextValue = (seed, moves, maxBlock) => {
  const pool = poolFor(maxBlock);
  return pool[Math.floor(moveRng(seed, 90000 + moves)() * pool.length)];
};

export function init(variant, seed) {
  const { w, h } = SIZES[variant];
  return { w, h, board: new Array(w * h).fill(0), next: nextValue(seed, -1, 0), score: 0, moves: 0, seed, last: { cell: -1, merged: [], chain: 0 } };
}

function dropRow(board, w, h, c) {
  for (let r = h - 1; r >= 0; r--) if (!board[r * w + c]) return r;
  return -1;
}

// Groups of 2 or more touching equal blocks.
function findGroups(board, w, h) {
  const seen = new Uint8Array(board.length);
  const groups = [];
  for (let r = h - 1; r >= 0; r--) {
    for (let c = 0; c < w; c++) {
      const i = r * w + c;
      if (!board[i] || seen[i]) continue;
      const cells = [i];
      seen[i] = 1;
      for (let k = 0; k < cells.length; k++) {
        const x = cells[k];
        const xr = Math.floor(x / w);
        const xc = x % w;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = xr + dr;
          const cc = xc + dc;
          if (rr < 0 || rr >= h || cc < 0 || cc >= w) continue;
          const j = rr * w + cc;
          if (!seen[j] && board[j] === board[i]) {
            seen[j] = 1;
            cells.push(j);
          }
        }
      }
      if (cells.length >= 2) groups.push(cells);
    }
  }
  return groups;
}

function gravity(board, w, h) {
  for (let c = 0; c < w; c++) {
    let write = h - 1;
    for (let r = h - 1; r >= 0; r--) {
      const v = board[r * w + c];
      if (v) {
        board[r * w + c] = 0;
        board[write * w + c] = v;
        write--;
      }
    }
  }
}

// Resolve every merge. The group holding the block you just dropped goes first, then the lowest, leftmost group.
function resolve(board, w, h, active) {
  let score = 0;
  let chain = 0;
  const merged = [];
  for (;;) {
    const groups = findGroups(board, w, h);
    if (!groups.length) break;
    const group = groups.find((g) => g.includes(active)) || groups[0];
    const value = board[group[0]];
    const result = group.reduce((best, i) => {
      const bi = Math.floor(best / w);
      const ii = Math.floor(i / w);
      if (ii !== bi) return ii > bi ? i : best; // the lowest cell
      return Math.abs(i % w - active % w) < Math.abs(best % w - active % w) ? i : best; // then nearest the dropped column
    }, group[0]);
    const grown = value * 2 ** Math.ceil(Math.log2(group.length));
    group.forEach((i) => {
      board[i] = 0;
    });
    board[result] = grown;
    gravity(board, w, h);
    chain++;
    score += grown * chain;
    active = result;
    merged.push(result);
  }
  return { score, chain, merged, last: active };
}

export function move(state, c) {
  const { w, h } = state;
  if (!Number.isInteger(c) || c < 0 || c >= w) return null;
  const r = dropRow(state.board, w, h, c);
  if (r < 0) return null;
  const board = state.board.slice();
  const landed = r * w + c;
  board[landed] = state.next;
  const res = resolve(board, w, h, landed);
  const maxBlock = Math.max(...board);
  return {
    w, h, board,
    next: nextValue(state.seed, state.moves, maxBlock),
    score: state.score + res.score,
    moves: state.moves + 1,
    seed: state.seed,
    last: { cell: landed, merged: res.merged, chain: res.chain },
  };
}

// A drop needs a free cell in its column, so only a full board ends the game.
export const isOver = (state) => state.board.slice(0, state.w).every(Boolean);

export function actions(state) {
  const out = [];
  for (let c = 0; c < state.w; c++) if (!state.board[c]) out.push(c);
  return out;
}

export const score = (state) => state.score;
export const maxBlock = (state) => Math.max(0, ...state.board);
