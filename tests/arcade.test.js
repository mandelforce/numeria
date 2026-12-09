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
import { runsThrough, move as moveTendo, init as initTendo, isOver as overTendo, actions as actionsTendo } from '../games/tendo/engine.js';
import { isSatisfied, makeRound, move as moveCN, init as initCN, isOver as overCN, actions as actionsCN } from '../games/closenumbers/engine.js';
import { canMatch, findPair, addsFor, move as moveNM, init as initNM, isOver as overNM, actions as actionsNM } from '../games/numbermatch/engine.js';
import { poolFor, move as moveDN, init as initDN, isOver as overDN, actions as actionsDN, SIZES } from '../games/dropnumber/engine.js';
import { findGroups, reachable, move as moveM4, init as initM4, isOver as overM4 } from '../games/match4/engine.js';

const DIRS = ['up', 'down', 'left', 'right'];
const legal = (g, s) => (g.actions ? g.actions(s) : DIRS).map((a) => g.move(s, a)).filter(Boolean);

test('registry: arcade games are listed apart from puzzle games', () => {
  assert.equal(listPuzzleGames().length, 26);
  assert.deepEqual(listArcadeGames().map((g) => g.id), ['merge', 'tens', 'mergeten', 'match4', 'triples', 'tendo', 'closenumbers', 'numbermatch', 'dropnumber', 'game24', 'countdown', 'slidepuzzle', 'equation', 'bullscows']);
  assert.equal(listGames().length, 40);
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

test('Tendo: dice that touch and add to 10 are cleared; only an empty cell takes a die', () => {
  const n = 4;
  const board = Array(n * n).fill(0);
  board[0] = 4; board[1] = 3;                                // 4 3 _ : a 3 placed next makes 10
  const state = { n, board, tray: [3, 6, 2], trays: 1, score: 0, moves: 0, seed: 8, cleared: 0, last: {} };
  assert.equal(moveTendo(state, [0, 0]), null, 'cell 0 is taken');
  assert.equal(moveTendo(state, [3, 5]), null, 'no such tray slot');
  assert.equal(moveTendo({ ...state, tray: [0, 6, 2] }, [0, 5]), null, 'that die was already used');
  const next = moveTendo(state, [0, 2]);                      // 4 + 3 + 3 = 10
  assert.deepEqual(next.last.cleared, [0, 1, 2]);
  assert.equal(next.score, 30 + 50, 'three dice cleared, and the board is empty, so the sweep bonus');
  assert.equal(next.cleared, 3);
  assert.deepEqual(next.tray.map(Boolean), [false, true, true], 'the used die is gone from the tray');
  const last = moveTendo({ ...next, board: board.slice(), tray: [0, 0, 5] }, [2, 15]);
  assert.equal(last.tray.filter(Boolean).length, 3, 'an empty tray is refilled with three dice');
  assert.ok(last.tray.every((v) => v >= 1 && v <= 6));
});

test('Tendo: the opening board has no ready tens; a full board ends the game', () => {
  for (const v of ['4', '5', '6']) {
    const s = initTendo(v, 77);
    assert.equal(s.tray.length, 3);
    assert.ok(actionsTendo(s).length > 0);
  }
  assert.equal(overTendo({ board: Array(16).fill(1) }), true);
  assert.equal(overTendo({ board: [0, ...Array(15).fill(1)] }), false);
});

test('Close Numbers: a tile needs an equal neighbour; swaps must touch and differ', () => {
  assert.equal(isSatisfied([1, 1, 2, 2], 2), true);
  assert.equal(isSatisfied([1, 2, 2, 1], 2), false, 'equal tiles only touch diagonally');
  assert.equal(isSatisfied([1, 1, 1, 2], 2), false, 'the lone 2 has no partner');
  const state = { n: 3, board: [1, 2, 1, 3, 3, 2, 1, 2, 1], round: 0, limit: 5, movesLeft: 5, score: 0, moves: 0, seed: 3, solved: 0, last: {} };
  assert.equal(moveCN(state, [0, 4]), null, 'diagonal cells do not touch');
  assert.equal(moveCN(state, [3, 4]), null, 'equal tiles: nothing to swap');
  assert.equal(moveCN(state, [0, 99]), null);
  const next = moveCN(state, [0, 1]);
  assert.deepEqual(next.board.slice(0, 2), [2, 1]);
  assert.equal(next.movesLeft, 4);
  assert.equal(moveCN({ ...state, movesLeft: 0 }, [0, 1]), null, 'out of swaps');
  assert.equal(overCN({ movesLeft: 0 }), true);
});

test('Close Numbers: every round is unsolved at the start and can be solved within its swap limit', () => {
  for (const n of [4, 5]) {
    for (let round = 0; round < 3; round++) {
      const { board, limit } = makeRound(n, 1234 + round, round);
      assert.equal(isSatisfied(board, n), false);
      const k = limit - 2;
      // depth-limited search: is there a way to satisfy the board in k swaps?
      const seen = new Map();
      const solvable = (b, left) => {
        if (isSatisfied(b, n)) return true;
        if (!left) return false;
        const key = b.join('');
        if ((seen.get(key) ?? -1) >= left) return false;
        seen.set(key, left);
        return actionsCN({ n, board: b }).some(([x, y]) => {
          const c = b.slice();
          [c[x], c[y]] = [c[y], c[x]];
          return solvable(c, left - 1);
        });
      };
      if (n === 4 || k <= 4) assert.equal(solvable(board, k), true, `n=${n} round ${round} is not solvable in ${k}`);
    }
  }
});

test('Close Numbers: solving a board scores and starts a harder round with a fresh swap budget', () => {
  let s = initCN('4', 5);
  const first = s.limit;
  // play the round backwards with a search, to reach the solved state through the real move function
  const solve = (state, left) => {
    for (const a of actionsCN(state)) {
      const next = moveCN(state, a);
      if (next.last.newRound) return next;
      if (left > 1) {
        const deeper = solve(next, left - 1);
        if (deeper) return deeper;
      }
    }
    return null;
  };
  const after = solve(s, first - 2);
  assert.ok(after, 'the round could be solved through move()');
  assert.equal(after.round, 1);
  assert.equal(after.solved, 1);
  assert.ok(after.score >= 50, 'solving a board earns the round bonus');
  assert.equal(after.movesLeft, after.limit);
  assert.equal(isSatisfied(after.board, 4), false, 'the new board starts unsolved');
});

test('Tendo: only runs through the die you place are cleared; dice dropped by the game stay put', () => {
  const n = 5;
  const board = Array(n * n).fill(0);
  [4, 6].forEach((v, j) => { board[10 + j] = v; });          // a ready-made ten in row 2 that nobody touched
  board[0] = 2;
  assert.deepEqual(runsThrough(board, n, 0), [], 'placing at 0 does not clear the unrelated ten');
  assert.deepEqual(runsThrough(board, n, 10), [10, 11]);
  const col = Array(n * n).fill(0);
  [3, 3, 4].forEach((v, k) => { col[k * n + 1] = v; });      // a column 3 3 4 = 10, placed die in the middle
  assert.deepEqual(runsThrough(col, n, 6), [1, 6, 11]);
  const state = { n, board, tray: [1, 2, 3], trays: 1, score: 0, moves: 0, seed: 5, cleared: 0, last: {} };
  const next = moveTendo(state, [0, 24]);
  assert.equal(next.board[10], 4, 'a ten elsewhere is not cleared');
  assert.equal(next.last.cleared.length, 0);
  // finishing the tray drops extra dice onto the board
  const last = moveTendo({ ...state, tray: [0, 0, 5] }, [2, 24]);
  assert.ok(last.last.dropped.length >= 2, 'dice drop when the tray refills');
  assert.ok(last.last.dropped.every((i) => last.board[i] > 0));
});

test('Tendo: no game lasts forever, because the drops grow as the game goes on', () => {
  for (const v of ['4', '5', '6']) {
    let s = initTendo(v, 123);
    let moves = 0;
    while (!overTendo(s) && moves < 1000) {
      s = moveTendo(s, actionsTendo(s)[0]);
      moves++;
    }
    assert.ok(overTendo(s), `${v}: still going after ${moves} moves`);
  }
});

test('Number Match: equal numbers and numbers adding to 10 match; anything else does not', () => {
  const w = 4;
  const b = [1, 9, 5, 5, 3, 3, 2, 8, 0, 0, 0, 0];
  assert.equal(canMatch(b, w, 0, 1), true, '1 + 9');
  assert.equal(canMatch(b, w, 2, 3), true, '5 and 5');
  assert.equal(canMatch(b, w, 4, 5), true, '3 and 3');
  assert.equal(canMatch(b, w, 6, 7), true, '2 + 8');
  assert.equal(canMatch(b, w, 0, 2), false, 'a 5 is in the way of nothing, but 1 and 5 do not match');
  assert.equal(canMatch(b, w, 1, 1), false, 'a cell is not a pair with itself');
  assert.equal(canMatch(b, w, 8, 9), false, 'empty cells');
});

test('Number Match: the path must be clear along a row (wrapping to the next row) or down a column', () => {
  const w = 3;
  // 4 . 6        row 0: 4 _ 6   -> 4 and 6 touch across the gap
  // 7 2 5        row 1
  // 9 . 1        row 2
  const b = [4, 0, 6, 7, 2, 5, 9, 0, 1];
  assert.equal(canMatch(b, w, 0, 2), true, 'across an empty cell in a row');
  assert.equal(canMatch(b, w, 2, 3), false, '6 and 7 do not match, though they touch across the wrap');
  assert.equal(canMatch([6, 0, 4, 7, 2, 5, 9, 0, 1], w, 2, 3), false);
  assert.equal(canMatch([1, 2, 9, 7, 2, 5, 9, 0, 1], w, 2, 3), false, '9 and 7');
  assert.equal(canMatch([1, 2, 3, 7, 2, 5, 9, 0, 1], w, 2, 3), true, '3 + 7 across the end of the row');
  assert.equal(canMatch([5, 1, 1, 2, 2, 8, 5, 0, 1], w, 0, 6), false, 'down the column the 2 is in the way');
  assert.equal(canMatch([5, 1, 1, 0, 2, 8, 5, 0, 1], w, 0, 6), true, 'a clear column');
  assert.equal(canMatch([5, 1, 1, 0, 2, 8, 5, 0, 1], w, 0, 8), false, 'diagonals never count');
});

test('Number Match: taking a pair scores, a row that empties disappears, a cleared board starts the next stage', () => {
  const w = 3;
  const start = { w, board: [4, 6, 0, 3, 3, 1, 2, 0, 0], stage: 0, adds: 5, score: 0, moves: 0, seed: 11, cleared: 0, stages: 0, last: {} };
  const a = moveNM(start, [0, 1]);
  assert.equal(a.score, 10 + 40, 'a pair plus the emptied row');
  assert.equal(a.board.length, 6, 'the empty row is gone');
  assert.deepEqual(a.board, [3, 3, 1, 2, 0, 0]);
  assert.equal(moveNM(start, [0, 3]), null, '4 and 3 do not match');
  const last = { w, board: [5, 5, 0], stage: 0, adds: 2, score: 0, moves: 0, seed: 11, cleared: 0, stages: 0, last: {} };
  const next = moveNM(last, [0, 1]);
  assert.equal(next.stage, 1);
  assert.equal(next.stages, 1);
  assert.equal(next.adds, addsFor(1));
  assert.equal(next.score, 10 + 40 + 100 + 25 * 2, 'pair, row, stage bonus and the adds left');
  assert.ok(next.board.length >= w && findPair(next.board, w), 'the next board has a move');
  assert.equal(next.last.newStage, true);
});

test('Number Match: Add numbers copies what is left to the end, then runs out', () => {
  const w = 4;
  const s = { w, board: [1, 0, 2, 0, 3, 0, 0, 0], stage: 0, adds: 1, score: 0, moves: 0, seed: 1, cleared: 0, stages: 0, last: {} };
  const a = moveNM(s, 'add');
  assert.deepEqual(a.board.filter(Boolean), [1, 2, 3, 1, 2, 3]);
  assert.equal(a.board.length % w, 0);
  assert.equal(a.adds, 0);
  assert.equal(a.score, 0, 'adding costs nothing and scores nothing');
  assert.equal(moveNM(a, 'add'), null, 'no adds left');
  assert.equal(moveNM(s, 'nonsense'), null);
  assert.ok(addsFor(0) >= addsFor(20) && addsFor(20) >= 3, 'adds shrink to a floor of 3');
});

test('Number Match: the game ends only with no pair left and no adds; hints always find a real pair', () => {
  const w = 3;
  // 1 3 5 / 2 4 7: no equal or 10-sum pair along the reading order or down any column
  const stuck = (adds) => ({ w, board: [1, 3, 5, 2, 4, 7], stage: 0, adds, score: 0, moves: 0, seed: 1, cleared: 0, stages: 0, last: {} });
  assert.equal(findPair(stuck(0).board, w) === null, true, 'this layout has no pair');
  assert.equal(overNM(stuck(0)), true);
  assert.equal(overNM(stuck(1)), false, 'an add is still a move');
  for (const v of ['7', '9']) {
    const s = initNM(v, 31);
    const pair = findPair(s.board, s.w);
    assert.ok(pair && canMatch(s.board, s.w, pair[0], pair[1]), 'a hint is a legal pair');
    assert.ok(actionsNM(s).some((a) => Array.isArray(a) && a[0] === pair[0] && a[1] === pair[1]));
    assert.equal(s.board.length, (v === '9' ? 3 : 4) * Number(v));
  }
});

const dn = (w, h, rows, next = 2, extra = {}) => ({ w, h, board: rows.flat(), next, score: 0, moves: 0, seed: 7, last: {}, ...extra });

test('Drop the Number: a block falls to the lowest free cell of its column', () => {
  const s = dn(3, 3, [[0, 0, 0], [0, 0, 0], [4, 0, 0]], 8);
  const a = moveDN(s, 0);
  assert.equal(a.board[3], 8, 'lands on the 4 below it');
  assert.equal(a.board[6], 4);
  const b = moveDN(s, 1);
  assert.equal(b.board[7], 8, 'an empty column: all the way down');
  assert.equal(moveDN(s, 3), null, 'no such column');
  assert.equal(moveDN(s, -1), null);
  assert.equal(moveDN(dn(3, 2, [[4, 0, 0], [8, 0, 0]], 2), 0), null, 'a full column cannot take a block');
});

test('Drop the Number: touching equal blocks merge, three or four make four times, bigger groups more', () => {
  // 2 lands next to a 2: they merge into a 4 at the lower cell
  const pair = moveDN(dn(3, 3, [[0, 0, 0], [0, 0, 0], [2, 0, 0]], 2), 0);
  assert.equal(pair.board[6], 4, 'the dropped block and the 2 below it make a 4, on the lower cell');
  assert.equal(pair.board[3], 0);
  assert.equal(pair.score, 4);
  // three in a row: 2 _ 2 and a 2 dropped in between
  const three = moveDN(dn(3, 2, [[0, 0, 0], [2, 0, 2]], 2), 1);
  assert.equal(three.board[3 + 0] + three.board[3 + 1] + three.board[3 + 2], 8, 'three 2s make one 8');
  assert.equal(three.board.filter(Boolean).length, 1);
  // a block that matches nothing just sits there
  const none = moveDN(dn(3, 3, [[0, 0, 0], [0, 0, 0], [2, 0, 0]], 4), 1);
  assert.equal(none.board.filter(Boolean).length, 2);
  assert.equal(none.score, 0);
});

test('Drop the Number: blocks above fall into a gap and chains score more at every step', () => {
  // column 0 (top to bottom): 4, 2.  Dropping a 2 beside the lower 2 merges them into a 4, the 4 above falls
  // onto it and merges again into an 8.
  const s = dn(2, 3, [[0, 0], [4, 0], [2, 0]], 2);
  const r = moveDN(s, 1);
  assert.equal(r.last.chain, 2);
  assert.equal(Math.max(...r.board), 8);
  assert.equal(r.board.filter(Boolean).length, 1);
  assert.equal(r.score, 4 * 1 + 8 * 2, 'the second step of the chain counts double');
  assert.ok(r.last.merged.length === 2);
});

test('Drop the Number: the game ends only when every column is full; the next block is shown and seeded', () => {
  assert.equal(overDN(dn(2, 2, [[2, 4], [8, 16]])), true);
  assert.equal(overDN(dn(2, 2, [[2, 0], [8, 16]])), false);
  assert.deepEqual(actionsDN(dn(3, 2, [[2, 0, 4], [8, 16, 2]])), [1]);
  for (const v of Object.keys(SIZES)) {
    const a = initDN(v, 55);
    assert.equal(a.board.length, SIZES[v].w * SIZES[v].h);
    assert.ok([2, 4, 8].includes(a.next));
    assert.deepEqual(initDN(v, 55), a, 'same seed, same game');
    const m = moveDN(a, 0);
    assert.ok(poolFor(Math.max(...m.board)).includes(m.next), 'the next block comes from the pool');
  }
  assert.deepEqual(poolFor(2), poolFor(64));
  assert.ok(poolFor(128).includes(16) && !poolFor(127).includes(16), 'bigger blocks unlock bigger drops');
  assert.ok(poolFor(2048).includes(64));
});

test('Drop the Number: no game lasts forever', () => {
  for (const v of Object.keys(SIZES)) {
    let s = initDN(v, 9);
    let k = 0;
    while (!overDN(s) && k < 3000) {
      s = moveDN(s, actionsDN(s)[k % actionsDN(s).length]);
      k++;
    }
    assert.ok(overDN(s), `${v} columns: still going after ${k} drops`);
  }
});

import { goalFor, distance, isSolved as slideSolved, init as initSlide, move as moveSlide, score as scoreSlide, actions as actionsSlide } from '../games/slidepuzzle/engine.js';
import { validEquation, evalSide, mark, makeSecret, init as initEq, move as moveEq, isOver as overEq, MAX_GUESSES } from '../games/equation/engine.js';

test('Slide Puzzle: distance counts how far every tile is from home; the goal has the gap last', () => {
  assert.deepEqual(goalFor(3), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.equal(distance(goalFor(4), 4), 0);
  assert.equal(distance([1, 2, 3, 4, 5, 6, 0, 7, 8], 3), 2, 'tiles 7 and 8 are one step from home each');
  assert.equal(slideSolved(goalFor(5)), true);
  assert.equal(slideSolved([2, 1, 3, 4, 5, 6, 7, 8, 0]), false);
});

test('Slide Puzzle: tapping slides a tile, or a whole line of tiles, into the gap; other taps do nothing', () => {
  const s = { n: 3, board: [1, 2, 3, 4, 0, 5, 7, 8, 6], moves: 0, seed: 1, lb: 4, last: {} };
  const a = moveSlide(s, 5);                 // the 5 right of the gap slides left
  assert.deepEqual(a.board, [1, 2, 3, 4, 5, 0, 7, 8, 6]);
  assert.equal(a.moves, 1);
  const b = moveSlide({ ...s, board: [1, 2, 3, 0, 4, 5, 7, 8, 6] }, 5); // two tiles slide at once: 5 and 4 move left
  assert.deepEqual(b.board, [1, 2, 3, 4, 5, 0, 7, 8, 6]);
  assert.equal(b.moves, 2, 'each tile that moves counts');
  assert.equal(moveSlide(s, 0), null, 'a corner, not in the gap row or column');
  assert.equal(moveSlide(s, 4), null, 'the gap itself');
  assert.equal(moveSlide(s, 20), null);
  const col = moveSlide({ ...s, board: [1, 0, 3, 4, 2, 5, 7, 8, 6] }, 7); // column slide: 2 and 8 move up
  assert.deepEqual(col.board, [1, 2, 3, 4, 8, 5, 7, 0, 6]);
  assert.equal(col.moves, 2);
  assert.deepEqual(actionsSlide(s).sort(), [1, 3, 5, 7]);
});

test('Slide Puzzle: every scramble can be solved with real moves, and the score is the efficiency against the minimum', () => {
  for (const v of ['3', '4', '5']) {
    const s = initSlide(v, 21);
    assert.equal(s.board.length, Number(v) ** 2);
    assert.equal(slideSolved(s.board), false);
    assert.equal(s.lb, distance(s.board, s.n));
    assert.deepEqual(initSlide(v, 21), s, 'same seed, same scramble');
  }
  // breadth-first search over the 3x3 scrambles: a solution exists and is at least as long as the minimum distance
  for (const seed of [3, 17, 99]) {
    const start = initSlide('3', seed);
    const key = (b) => b.join('');
    const prev = new Map([[key(start.board), null]]);
    let frontier = [start];
    let solution = null;
    while (frontier.length && !solution) {
      const next = [];
      for (const st of frontier) {
        for (const i of actionsSlide(st)) {
          const blank = st.board.indexOf(0);
          if (Math.abs(i - blank) !== 1 && Math.abs(i - blank) !== 3) continue; // single-tile moves only
          const t = moveSlide(st, i);
          const k = key(t.board);
          if (prev.has(k)) continue;
          prev.set(k, { from: key(st.board), tile: i });
          if (slideSolved(t.board)) { solution = k; break; }
          next.push(t);
        }
        if (solution) break;
      }
      frontier = next;
    }
    assert.ok(solution, `seed ${seed}: the scramble is solvable`);
    const path = [];
    for (let k = solution; prev.get(k); k = prev.get(k).from) path.push(prev.get(k).tile);
    path.reverse();
    assert.ok(path.length >= start.lb, 'no solution beats the distance bound');
    let state = start;
    for (const tile of path) state = moveSlide(state, tile);
    assert.equal(slideSolved(state.board), true, 'replaying the path through move() solves it');
    assert.equal(state.moves, path.length);
    assert.equal(scoreSlide(state), Math.round(1000 * Math.min(1, start.lb / path.length)));
  }
  assert.equal(scoreSlide(initSlide('4', 5)), 0, 'an unsolved board scores nothing');
});

test('Equation Guess: only true equations of the right length are valid guesses', () => {
  for (const ok of ['12+34=46', '9*7=63', '1+2*3=7', '8/2+1=5', '100-1=99', '21/3=7']) assert.equal(validEquation(ok, ok.length), true, ok);
  for (const bad of ['1+2*3=9', '6/4=1.5', '01+2=3', '1+2=03', '8/0=0', '1++2=3', '12=12=12', '+1+2=3', '1+2=', '1+2=3+0', '5-9=-4']) assert.equal(validEquation(bad, bad.length), false, bad);
  assert.equal(validEquation('12+34=46', 7), false, 'wrong length');
  assert.equal(validEquation(12, 2), false);
  const half = evalSide('1/2+1/2');
  assert.deepEqual(half, [1, 1], 'exact fractions: 1/2 + 1/2 is exactly 1');
});

test('Equation Guess: feedback counts each character once, like Wordle', () => {
  assert.equal(mark('12+34=46', '12+34=46'), 'gggggggg');
  assert.equal(mark('11+22=33', '21+12=33'), 'yggygggg');
  assert.equal(mark('9*7=63', '7*9=63'), 'ygyggg');
  assert.equal(mark('12+34=46', '56-78=09').length, 8, 'unrelated guesses still get full feedback');
  assert.equal(mark('1+1=2', '1+2=3').length, 5);
  assert.ok([...mark('22+3=25', '2+22=24')].filter((m) => m === 'y').length <= 2, 'a character is not marked more often than it occurs');
});

test('Equation Guess: every generated secret is a valid equation of the right length', () => {
  for (const len of [6, 8, 10]) {
    for (let index = 0; index < 25; index++) {
      const secret = makeSecret(len, 1234, index, index % 6);
      assert.equal(secret.length, len);
      assert.ok(validEquation(secret, len), `${secret} is not a true equation`);
    }
    assert.equal(makeSecret(len, 5, 3, 2), makeSecret(len, 5, 3, 2), 'same seed, same equation');
  }
});

test('Equation Guess: solving scores more for fewer tries; six misses cost a life; three lives end the game', () => {
  const s = initEq('8', 40);
  assert.equal(s.lives, 3);
  assert.equal(moveEq(s, '1+1=3'), null, 'not a true equation, no guess used');
  assert.equal(moveEq(s, '1+1=2'), null, 'wrong length');
  const win = moveEq(s, s.secret);
  assert.equal(win.last.kind, 'solved');
  assert.equal(win.solved, 1);
  assert.equal(win.score, 100 + 25 * (MAX_GUESSES - 1), 'solved on the first try');
  assert.equal(win.guesses.length, 0, 'a new round starts');
  assert.notEqual(win.secret, s.secret);
  // a wrong but valid guess is recorded with its marks
  const other = ['12+34=46', '9*8-2=70', '7*7-1=48', '6+6+6=18'].find((t) => t.length === 8 && t !== s.secret && validEquation(t, 8));
  const one = moveEq(s, other);
  assert.equal(one.guesses.length, 1);
  assert.equal(one.guesses[0].marks.length, 8);
  assert.equal(one.last.kind, 'guess');
  // miss six times: life lost, the answer is revealed, new round
  let t = s;
  for (let k = 0; k < MAX_GUESSES; k++) t = moveEq(t, other);
  assert.equal(t.lives, 2);
  assert.equal(t.last.kind, 'failed');
  assert.equal(t.last.answer, s.secret);
  assert.equal(t.guesses.length, 0);
  // run out of lives
  let g = s;
  for (let life = 0; life < 3; life++) for (let k = 0; k < MAX_GUESSES; k++) g = moveEq(g, g.secret === other ? '6+6+6=18' : other);
  assert.equal(overEq(g), true);
  assert.equal(moveEq(g, g.secret), null, 'no guesses after the game is over');
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

import { score_ as clues, validGuess, makeSecret as codeFor, init as initBC, move as moveBC, isOver as overBC, MAX_GUESSES as BC_MAX } from '../games/bullscows/engine.js';

test('Bulls and Cows: bulls are right digit and place, cows are right digit in the wrong place', () => {
  assert.deepEqual(clues('7305', '1234'), { bulls: 0, cows: 1 });
  assert.deepEqual(clues('7305', '7305'), { bulls: 4, cows: 0 });
  assert.deepEqual(clues('7305', '5037'), { bulls: 0, cows: 4 });
  assert.deepEqual(clues('7305', '7350'), { bulls: 2, cows: 2 });
  assert.deepEqual(clues('1234', '5678'), { bulls: 0, cows: 0 });
  assert.deepEqual(clues('123', '132'), { bulls: 1, cows: 2 });
});

test('Bulls and Cows: a guess needs the right length and different digits', () => {
  assert.equal(validGuess('1234', 4), true);
  assert.equal(validGuess('0123', 4), true, 'a leading zero is fine');
  assert.equal(validGuess('1123', 4), false, 'a repeated digit');
  assert.equal(validGuess('123', 4), false);
  assert.equal(validGuess('12a4', 4), false);
  assert.equal(validGuess(1234, 4), false);
  for (const len of [3, 4, 5]) for (let k = 0; k < 30; k++) {
    const c = codeFor(len, 9, k);
    assert.equal(c.length, len);
    assert.equal(new Set(c).size, len, 'the code has different digits');
    assert.equal(validGuess(c, len), true);
    assert.equal(codeFor(len, 9, k), c, 'same seed, same code');
  }
});

test('Bulls and Cows: solving scores more for fewer guesses; a full set of misses costs a life; three lives end the game', () => {
  const s = initBC('4', 11);
  assert.equal(moveBC(s, '1123'), null, 'repeated digit, no guess used');
  assert.equal(moveBC(s, '12'), null);
  const win = moveBC(s, s.secret);
  assert.equal(win.last.kind, 'solved');
  assert.equal(win.score, 100 + 25 * (BC_MAX[4] - 1), 'cracked on the first guess');
  assert.notEqual(win.secret, s.secret);
  const wrong = ['1234', '5678'].find((g) => g !== s.secret);
  const one = moveBC(s, wrong);
  assert.equal(one.guesses.length, 1);
  assert.deepEqual({ bulls: one.guesses[0].bulls, cows: one.guesses[0].cows }, clues(s.secret, wrong));
  let t = s;
  for (let k = 0; k < BC_MAX[4]; k++) t = moveBC(t, wrong);
  assert.equal(t.lives, 2);
  assert.equal(t.last.kind, 'failed');
  assert.equal(t.last.answer, s.secret);
  let g = s;
  for (let life = 0; life < 3; life++) for (let k = 0; k < BC_MAX[4]; k++) g = moveBC(g, g.secret === wrong ? '9876' : wrong);
  assert.equal(overBC(g), true);
  assert.equal(moveBC(g, g.secret), null);
});

test('Bulls and Cows: the guess limit is fair, because a sensible player can crack every code within it', () => {
  // the player always guesses a code that agrees with every clue so far
  const every = (len) => {
    const out = [];
    const rec = (prefix) => { if (prefix.length === len) return out.push(prefix); for (const d of '0123456789') if (!prefix.includes(d)) rec(prefix + d); };
    rec('');
    return out;
  };
  for (const len of [3, 4]) {
    const all = every(len);
    let worst = 0, total = 0;
    for (const secret of all) {
      let candidates = all, tries = 0;
      for (;;) {
        const guess = candidates[0];
        tries++;
        if (guess === secret) break;
        const clue = clues(secret, guess);
        candidates = candidates.filter((c) => { const r = clues(c, guess); return r.bulls === clue.bulls && r.cows === clue.cows; });
      }
      worst = Math.max(worst, tries);
      total += tries;
    }
    assert.ok(worst <= BC_MAX[len], `${len} digits: the worst code needs ${worst} guesses, the limit is ${BC_MAX[len]}`);
    assert.ok(total / all.length < BC_MAX[len] - 1.5, `${len} digits: an average code needs ${(total / all.length).toFixed(2)} guesses`);
  }
  // five digits: a sample of codes
  const all5 = [];
  const rec = (p) => { if (p.length === 5) return all5.push(p); for (const d of '0123456789') if (!p.includes(d)) rec(p + d); };
  rec('');
  for (let k = 0; k < 25; k++) {
    const secret = all5[(k * 1213) % all5.length];
    let candidates = all5, tries = 0;
    for (;;) {
      const guess = candidates[0];
      tries++;
      if (guess === secret) break;
      const clue = clues(secret, guess);
      candidates = candidates.filter((c) => { const r = clues(c, guess); return r.bulls === clue.bulls && r.cows === clue.cows; });
    }
    assert.ok(tries <= BC_MAX[5], `5 digits: code ${secret} needs ${tries} guesses`);
  }
});

test('sliding games refuse an unknown direction instead of sliding down', () => {
  for (const [id, init, move, variant] of [['merge', initMerge, moveMerge, '4'], ['tens', initTens, moveTens, '5'], ['triples', initTriples, moveTriples, '4']]) {
    const state = init(variant, 7);
    for (const bad of [null, 'foo', 0, ['down']]) assert.equal(move(state, bad), null, `${id} accepted ${JSON.stringify(bad)}`);
  }
});

test('Close Numbers lists no actions once its moves are used up', () => {
  assert.deepEqual(actionsCN({ ...initCN('5', 3), movesLeft: 0 }), []);
});

test('a lower-is-better extra keeps the lowest finished run', async () => {
  const { Store } = await import('../core/storage.js');
  const { noteArcadeScore, recordArcadeEnd, getArcadeStats } = await import('../core/arcade.js');
  Store.remove('arcade');
  noteArcadeScore('slidepuzzle', '3', 0, 120, true); // moves while playing are not a best
  assert.equal(getArcadeStats('slidepuzzle', '3').bestExtra, 0);
  recordArcadeEnd('slidepuzzle', '3', { score: 500, extra: 40, previousBest: 0, extraLow: true });
  recordArcadeEnd('slidepuzzle', '3', { score: 400, extra: 60, previousBest: 500, extraLow: true });
  assert.equal(getArcadeStats('slidepuzzle', '3').bestExtra, 40);
  recordArcadeEnd('merge', '4', { score: 10, extra: 64, previousBest: 0 });
  recordArcadeEnd('merge', '4', { score: 10, extra: 32, previousBest: 10 });
  assert.equal(getArcadeStats('merge', '4').bestExtra, 64);
});

test('Merge Ten timed: a 5 x 5 board with a 5-minute limit, and never over by itself', () => {
  const g = getGame('mergeten');
  assert.ok(g.variants.includes('timed'));
  assert.equal(g.timeLimit('timed'), 300);
  assert.equal(g.timeLimit('5'), 0);
  let s = initTen('timed', 5);
  assert.equal(s.n, 5);
  assert.equal(s.board.length, 25);
  for (let k = 0; k < 300; k++) {
    const a = g.actions(s);
    assert.ok(a.length, 'a move always exists');
    s = moveTen(s, a[k % a.length]);
  }
  assert.equal(overTen(s), false);
});
