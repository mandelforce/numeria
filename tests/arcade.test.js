// Rules of the arcade games (2048, Tens) and the registry contract for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import { listGames, listArcadeGames, listPuzzleGames, getGame } from '../core/registry.js';
import { slideLine, move as moveMerge, init as initMerge, isOver as overMerge } from '../games/merge/engine.js';
import { findRuns, move as moveTens, init as initTens, isOver as overTens } from '../games/tens/engine.js';
import { slideLines } from '../utils/slide.js';

const DIRS = ['up', 'down', 'left', 'right'];

test('registry: arcade games are listed apart from puzzle games', () => {
  assert.equal(listPuzzleGames().length, 17);
  assert.deepEqual(listArcadeGames().map((g) => g.id), ['merge', 'tens']);
  assert.equal(listGames().length, 19);
  for (const g of listArcadeGames()) {
    assert.equal(g.generatePuzzle, undefined);
    for (const v of g.variants) {
      for (const lang of ['en', 'pt-BR']) {
        for (const key of [`${g.id}.variant.${v}`, `${g.id}.variantDesc.${v}`]) assert.ok(g.strings[lang][key], `${g.id} lacks ${lang} ${key}`);
      }
    }
    for (const lang of ['en', 'pt-BR']) {
      for (const key of ['name', 'desc', 'rules', 'extra', 'boardLabel']) assert.ok(g.strings[lang][`${g.id}.${key}`], `${g.id} lacks ${lang} ${key}`);
    }
  }
});

test('slideLines: each line starts at the wall the tiles move toward', () => {
  assert.deepEqual(slideLines(3, 'left')[1], [3, 4, 5]);
  assert.deepEqual(slideLines(3, 'right')[1], [5, 4, 3]);
  assert.deepEqual(slideLines(3, 'up')[2], [2, 5, 8]);
  assert.deepEqual(slideLines(3, 'down')[2], [8, 5, 2]);
});

test('2048: a line merges each pair once, from the wall', () => {
  assert.deepEqual(slideLine([2, 2, 2, 2]).out, [4, 4, 0, 0]);
  assert.deepEqual(slideLine([2, 2, 2, 0]).out, [4, 2, 0, 0]);
  assert.deepEqual(slideLine([4, 0, 4, 8]).out, [8, 8, 0, 0]);
  assert.deepEqual(slideLine([2, 4, 2, 4]).out, [2, 4, 2, 4]);
  assert.equal(slideLine([2, 2, 4, 4]).gained, 12);
});

test('2048: a swipe that changes nothing is not a move; a move adds one tile and points', () => {
  const s = { n: 4, board: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], score: 0, moves: 0, seed: 5, reached: false, last: {} };
  assert.equal(moveMerge(s, 'left'), null);
  assert.equal(moveMerge(s, 'up'), null);
  const next = moveMerge(s, 'right');
  assert.equal(next.board[3], 2);
  assert.equal(next.board.filter(Boolean).length, 2);
  assert.equal(next.moves, 1);
  const merge = moveMerge({ ...s, board: [2, 2, 0, 0, ...Array(12).fill(0)] }, 'left');
  assert.equal(merge.board[0], 4);
  assert.equal(merge.score, 4);
});

test('2048: game over only when full with no equal neighbours; reaching 2048 sets the milestone once', () => {
  const full = (rows) => ({ n: 4, board: rows.flat(), score: 0, moves: 0, seed: 1, reached: false, last: {} });
  assert.equal(overMerge(full([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])), true);
  assert.equal(overMerge(full([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]])), false);
  const near = { ...full([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]) };
  const won = moveMerge(near, 'left');
  assert.equal(won.reached, true);
  assert.equal(won.last.milestone, true);
  assert.equal(moveMerge({ ...won, board: [2048, 2, ...Array(14).fill(0)] }, 'down').last.milestone, false);
});

test('Tens: touching runs that add to exactly 10 are found, gaps break a run', () => {
  const n = 5;
  const board = Array(n * n).fill(0);
  [3, 2, 5].forEach((v, j) => { board[j] = v; });          // row 0: 3 2 5
  assert.deepEqual(findRuns(board, n), [0, 1, 2]);
  const gap = Array(n * n).fill(0);
  [3, 2, 0, 5].forEach((v, j) => { gap[j] = v; });          // a gap: nothing
  assert.deepEqual(findRuns(gap, n), []);
  const col = Array(n * n).fill(0);
  [4, 6].forEach((v, k) => { col[k * n + 2] = v; });        // column 2: 4 over 6
  assert.deepEqual(findRuns(col, n), [2, 7]);
  const over = Array(n * n).fill(0);
  [6, 5].forEach((v, j) => { over[j] = v; });               // 11 is not 10
  assert.deepEqual(findRuns(over, n), []);
});

test('Tens: swiping slides blocks without merging and clears a ten, scoring 10 per block', () => {
  const n = 5;
  const board = Array(n * n).fill(0);
  board[1] = 4; board[3] = 6;                                // 4 _ 6 in row 0, swipe left packs them
  const state = { n, board, score: 0, moves: 0, seed: 11, cleared: 0, last: {} };
  const next = moveTens(state, 'left');
  assert.equal(next.last.cleared.length >= 2, true);
  assert.equal(next.score >= 20, true);
  assert.equal(next.board[0] === 0 && next.board[1] === 0 || next.last.cleared.length > 2, true);
  assert.equal(moveTens({ ...state, board: [1, ...Array(24).fill(0)] }, 'left'), null, 'nothing moved');
});

test('Tens: a full board ends the game; the opening board has no ready tens', () => {
  assert.equal(overTens({ board: Array(25).fill(1) }), true);
  assert.equal(overTens({ board: [0, ...Array(24).fill(1)] }), false);
  for (const v of ['5', '6', '7']) assert.deepEqual(findRuns(initTens(v, 99).board, Number(v)), []);
});

test('every arcade game: same seed and moves give the same game, state survives JSON', () => {
  for (const g of listArcadeGames()) {
    for (const variant of g.variants) {
      const play = () => {
        let s = g.init(variant, 4242);
        for (let i = 0; i < 40 && !g.isOver(s); i++) {
          const next = DIRS.map((d) => g.move(s, d)).find(Boolean);
          if (!next) break;
          s = JSON.parse(JSON.stringify(next));
        }
        return s;
      };
      const a = play();
      assert.deepEqual(play(), a, `${g.id} ${variant} is not deterministic`);
      assert.ok(g.score(a) >= 0);
    }
  }
});

test('every arcade game: random play never throws and always ends or keeps a legal move', () => {
  for (const g of listArcadeGames()) {
    for (const variant of g.variants) {
      let s = g.init(variant, 7);
      let steps = 0;
      while (!g.isOver(s) && steps < 3000) {
        const legal = DIRS.map((d) => g.move(s, d)).filter(Boolean);
        assert.ok(legal.length > 0, `${g.id} ${variant}: not over but no move at step ${steps}`);
        s = legal[steps % legal.length];
        steps++;
      }
    }
  }
  assert.ok(getGame('merge') && getGame('tens'));
});
