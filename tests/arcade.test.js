// Rules of the arcade games (2048, Tens) and the registry contract for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import { listGames, listArcadeGames, listPuzzleGames, getGame } from '../core/registry.js';
import { slideLine, move as moveMerge, init as initMerge, isOver as overMerge } from '../games/merge/engine.js';
import { findRuns, move as moveTens, init as initTens, isOver as overTens } from '../games/tens/engine.js';
import { slideLines } from '../utils/slide.js';
import { groupOf, move as moveTen, init as initTen, isOver as overTen } from '../games/mergeten/engine.js';
import { combine, tileScore, score as scoreTriples, move as moveTriples, init as initTriples, isOver as overTriples } from '../games/triples/engine.js';
import { findGroups, reachable, move as moveM4, init as initM4, isOver as overM4 } from '../games/match4/engine.js';

const DIRS = ['up', 'down', 'left', 'right'];
const legal = (g, s) => (g.actions ? g.actions(s) : DIRS).map((a) => g.move(s, a)).filter(Boolean);

test('registry: arcade games are listed apart from puzzle games', () => {
  assert.equal(listPuzzleGames().length, 20);
  assert.deepEqual(listArcadeGames().map((g) => g.id), ['merge', 'tens', 'mergeten', 'match4', 'triples']);
  assert.equal(listGames().length, 25);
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
          const next = legal(g, s)[0];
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
        const moves = legal(g, s);
        assert.ok(moves.length > 0, `${g.id} ${variant}: not over but no move at step ${steps}`);
        s = moves[steps % moves.length];
        steps++;
      }
    }
  }
  assert.ok(getGame('merge') && getGame('tens'));
});

test('Merge Ten: a touching group merges into the tapped cell as the next number', () => {
  const n = 4;
  const board = [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 3, 2, 1, 2, 3, 1];
  assert.deepEqual(groupOf(board, n, 0), [0, 1]);
  const state = { n, board, score: 0, moves: 0, seed: 3, reached: false, last: {} };
  assert.equal(moveTen(state, 2), null, 'a lone number cannot merge');
  const next = moveTen(state, 1);
  assert.equal(next.board[1], 2);
  assert.equal(next.score, 4, 'two numbers merged into a 2');
  assert.deepEqual(next.last.spawn, [0]);
  assert.ok(next.board[0] >= 1 && next.board[0] <= 3, 'the freed cell refills with a small number');
  assert.equal(moveTen(state, 99), null);
});

test('Merge Ten: making a 10 sets the milestone once; no equal neighbours means game over', () => {
  const near = { n: 3, board: [9, 9, 1, 2, 3, 2, 3, 1, 3], score: 0, moves: 0, seed: 1, reached: false, last: {} };
  const won = moveTen(near, 0);
  assert.equal(won.board[0], 10);
  assert.equal(won.last.milestone, true);
  assert.equal(moveTen({ ...won, board: [10, 10, ...won.board.slice(2)] }, 0).last.milestone, false);
  assert.equal(overTen({ n: 2, board: [1, 2, 2, 1] }), true);
  assert.equal(overTen({ n: 2, board: [1, 1, 2, 3] }), false);
  for (const v of ['4', '5', '6']) assert.equal(overTen(initTen(v, 12)), false);
});

test('Match 4: groups of 4 or more touching equal numbers are found', () => {
  const n = 5;
  const board = Array(n * n).fill(0);
  [0, 1, 2, 3].forEach((i) => { board[i] = 2; });          // four in a row
  [10, 11, 12].forEach((i) => { board[i] = 3; });          // only three
  assert.deepEqual(findGroups(board, n), [0, 1, 2, 3]);
  board[15] = 3;                                            // makes four with the column below 10
  assert.deepEqual(findGroups(board, n), [0, 1, 2, 3, 10, 11, 12, 15]);
});

test('Match 4: a number walks only through empty cells; blocked or invalid moves are refused', () => {
  const n = 3;
  const board = [1, 2, 0, 3, 3, 0, 0, 0, 0];
  assert.deepEqual([...reachable(board, n, 1)].sort(), [2, 5, 8, 7, 6].sort());
  const state = { n, board, score: 0, moves: 0, seed: 1, cleared: 0, last: {} };
  assert.equal(moveM4(state, [0, 8]), null, 'cell 0 is boxed in by 1 and 3');
  assert.equal(moveM4(state, [1, 4]), null, 'target is not empty');
  assert.equal(moveM4(state, [2, 5]), null, 'nothing to move');
  assert.equal(moveM4(state, 'x'), null);
  const next = moveM4(state, [1, 7]);
  assert.equal(next.board[7] !== 0 || next.last.cleared.length > 0, true);
  assert.equal(next.board[1], 0 + (next.last.spawn.includes(1) ? next.board[1] : 0));
});

test('Match 4: lining up four clears them for 40 points, and a full board ends the game', () => {
  const n = 4;
  const board = Array(n * n).fill(0);
  [0, 1, 2].forEach((i) => { board[i] = 1; });
  board[7] = 1;
  board[15] = 2; // a bystander, so the board is not left empty
  const state = { n, board, score: 0, moves: 0, seed: 4, cleared: 0, last: {} };
  const next = moveM4(state, [7, 3]);
  assert.deepEqual(next.last.cleared, [0, 1, 2, 3]);
  assert.equal(next.score, 40);
  assert.equal(next.cleared, 4);
  assert.equal(next.last.spawn.length, 0, 'a clearing move spawns nothing');
  const alone = moveM4({ ...state, board: board.map((v, i) => (i === 15 ? 0 : v)) }, [7, 3]);
  assert.ok(alone.board.some(Boolean), 'an emptied board gets new numbers, so a move always exists');
  assert.equal(overM4({ board: Array(16).fill(1) }), true);
  assert.equal(overM4({ board: [0, ...Array(15).fill(1)] }), false);
  for (const v of ['5', '6', '7']) assert.deepEqual(findGroups(initM4(v, 21).board, Number(v)), []);
});

test('Triples: only 1+2 and equal tiles of 3 or more combine', () => {
  assert.equal(combine(1, 2), 3);
  assert.equal(combine(2, 1), 3);
  assert.equal(combine(1, 1), 0);
  assert.equal(combine(2, 2), 0);
  assert.equal(combine(3, 3), 6);
  assert.equal(combine(12, 12), 24);
  assert.equal(combine(3, 6), 0);
  assert.deepEqual([3, 6, 12, 24].map(tileScore), [3, 9, 27, 81]);
  assert.equal(tileScore(1) + tileScore(2), 0);
});

test('Triples: a swipe moves every tile one step, a gap shifts the line, a merge needs a touching pair', () => {
  const state = (rows) => ({ n: 4, board: rows.flat(), score: 0, moves: 0, seed: 1, deck: [1, 2, 3], refills: 1, last: {} });
  const left = moveTriples(state([[0, 3, 3, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
  assert.deepEqual(left.board.slice(0, 3), [3, 3, 0], 'the pair shifts first, it does not merge in the same move');
  assert.equal(left.last.merged.length, 0);
  const merge = moveTriples(state([[3, 3, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
  assert.equal(merge.board[0], 6);
  assert.deepEqual(merge.last.merged, [0]);
  const oneTwo = moveTriples(state([[1, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
  assert.equal(oneTwo.board[0], 3);
  assert.equal(moveTriples(state([[1, 1, 1, 1], [2, 2, 2, 2], [1, 1, 1, 1], [2, 2, 2, 2]]), 'left'), null, 'full rows of non-combining tiles cannot move');
  assert.equal(overTriples(state([[1, 1, 1, 1], [2, 2, 2, 2], [1, 1, 1, 1], [2, 2, 2, 2]])), false, 'up and down still merge 1 with 2');
});

test('Triples: the new tile always enters an empty edge cell and comes from the shown deck', () => {
  for (const v of ['4', '5']) {
    let s = initTriples(v, 33);
    for (let i = 0; i < 200 && !overTriples(s); i++) {
      const shown = s.deck[0];
      const next = ['left', 'up', 'right', 'down'].map((d) => moveTriples(s, d)).filter(Boolean)[i % 2];
      if (!next) break;
      const before = s.board.filter(Boolean).length;
      assert.equal(next.board.filter(Boolean).length, before + 1 - next.last.merged.length, 'a tile was lost or overwritten');
      assert.equal(next.board[next.last.spawn], shown, 'the entering tile is the one that was shown');
      assert.equal(scoreTriples(next), next.score);
      s = next;
    }
  }
  assert.equal(initTriples('4', 5).board.filter(Boolean).length, 9);
});
