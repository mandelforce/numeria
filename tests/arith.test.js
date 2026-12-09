// Exact arithmetic, the solver, and the rules of the 24 Game and Countdown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import { frac, apply, combos, findSolution, countSolutions, eq, text } from '../utils/arith.js';
import { engine as e24, makeRound as round24 } from '../games/game24/engine.js';
import { engine as ecd, makeRound as roundCD } from '../games/countdown/engine.js';

const f = (...n) => n.map((x) => frac(x));
const evaluate = (expr) => Function(`"use strict"; return (${expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')});`)();

test('fractions stay exact and in lowest terms', () => {
  assert.deepEqual(frac(6, 4), [3, 2]);
  assert.deepEqual(frac(3, -6), [-1, 2]);
  assert.deepEqual(apply(frac(8), frac(3), '/'), [8, 3]);
  assert.deepEqual(apply(frac(3), apply(frac(8), frac(3), '/'), '-'), [1, 3]);
  assert.deepEqual(apply(frac(8), apply(frac(3), apply(frac(8), frac(3), '/'), '-'), '/'), [24, 1], '8 ÷ (3 − 8 ÷ 3) is exactly 24');
  assert.equal(apply(frac(5), frac(0), '/'), null, 'no dividing by zero');
  assert.equal(text(frac(8, 3)), '8/3');
  assert.equal(text(frac(-4)), '-4');
  assert.ok(eq(frac(2, 4), frac(1, 2)));
});

test('Countdown arithmetic only allows positive whole numbers', () => {
  assert.equal(apply(frac(3), frac(8), '-', true), null, 'a negative');
  assert.equal(apply(frac(5), frac(5), '-', true), null, 'zero');
  assert.equal(apply(frac(7), frac(2), '/', true), null, 'a fraction');
  assert.deepEqual(apply(frac(8), frac(2), '/', true), [4, 1]);
  assert.deepEqual(apply(frac(7), frac(2), '/', false), [7, 2]);
  assert.deepEqual(apply(frac(3), frac(8), '-', false), [-5, 1]);
  assert.ok(combos(f(3, 8), true).every(([i, op, j]) => !(op === '-' && i === 0)), '3 − 8 is not offered');
});

test('the solver finds real solutions, and the 24 Game needs every number', () => {
  const hard = findSolution(f(3, 3, 8, 8), frac(24), false, true);
  assert.ok(hard, 'the famous hard set has a solution');
  assert.ok(Math.abs(evaluate(hard) - 24) < 1e-9, `${hard} is not 24`); // floating point here; the game itself is exact
  assert.equal((hard.match(/\d+/g) || []).length, 4, 'all four numbers are used');
  assert.equal(findSolution(f(1, 1, 1, 1), frac(24), false, true), null, '1 1 1 1 cannot make 24');
  assert.ok(findSolution(f(3, 3, 8, 8), frac(24), false, false).length < hard.length + 1, 'without the use-all rule a shorter answer is allowed');
  const cd = findSolution(f(100, 75, 50, 6, 3, 25), frac(952), true, false);
  assert.ok(cd, 'a Countdown target from the classic set');
  assert.ok(Math.abs(evaluate(cd) - 952) < 1e-9);
  assert.ok(countSolutions(f(1, 2, 3, 4), frac(24)) > countSolutions(f(3, 3, 8, 8), frac(24)), 'an easy set has more ways than the hard one');
});

test('24 Game: rounds are solvable and get harder (fewer ways to 24)', () => {
  for (const variant of ['9', '13']) {
    for (let index = 0; index < 8; index++) {
      for (const level of [0, 5, 9]) {
        const r = round24(variant, 77, index, level);
        assert.equal(r.tiles.length, 4);
        assert.ok(findSolution(r.tiles, r.target, false, true), `variant ${variant} index ${index} level ${level} is unsolvable`);
        assert.ok(eq(r.target, frac(24)));
        assert.ok(r.tiles.every(([n, d]) => d === 1 && n >= 1 && n <= Number(variant)));
      }
    }
  }
  const ways = (level) => Array.from({ length: 10 }, (_, k) => countSolutions(round24('13', 5, k, level).tiles, frac(24), false, 60));
  assert.ok(Math.min(...ways(0)) >= 8, 'early rounds have many solutions');
  assert.ok(Math.max(...ways(9)) <= 3, 'late rounds have only a few');
});

test('Countdown: every round can be reached, with sensible numbers and a three digit target', () => {
  for (const variant of ['6', '5']) {
    for (let index = 0; index < 12; index++) {
      const level = index % 3 * 5;
      const r = roundCD(variant, 31, index, level);
      assert.equal(r.tiles.length, Number(variant));
      const nums = r.tiles.map(([n]) => n);
      assert.ok(nums.every((n) => (n >= 1 && n <= 10) || [25, 50, 75, 100].includes(n)));
      assert.equal(nums.filter((n) => n > 10).length <= 4, true);
      const t = r.target[0];
      assert.ok(t >= 101 && t <= 999 && r.target[1] === 1);
      assert.ok(!nums.includes(t), 'the target is not already one of the numbers');
      const sol = findSolution(r.tiles, r.target, true, false);
      assert.ok(sol && Math.abs(evaluate(sol) - t) < 1e-9, `variant ${variant} index ${index}: ${sol}`);
    }
  }
});

for (const [name, eng, variant, makeRound] of [['24 Game', e24, '13', round24], ['Countdown', ecd, '6', roundCD]]) {
  test(`${name}: combining, resetting, skipping and losing`, () => {
    const s = eng.init(variant, 12);
    assert.equal(s.lives, 3);
    assert.deepEqual(eng.init(variant, 12), s, 'same seed, same game');
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    assert.equal(eng.move(s, [0, '+', 0]), null, 'a number cannot be combined with itself');
    assert.equal(eng.move(s, [0, '^', 1]), null, 'unknown operation');
    assert.equal(eng.move(s, [0, '+', 9]), null, 'no such number');
    assert.equal(eng.move(s, 'reset'), null, 'nothing to reset yet');

    const [i, op, j] = eng.actions(s).find((a) => Array.isArray(a));
    const a = eng.move(s, [i, op, j]);
    assert.equal(a.tiles.length, s.tiles.length - 1, 'two numbers become one');
    assert.deepEqual(a.start, s.start, 'the round start is kept for Reset');
    assert.deepEqual(eng.move(a, 'reset').tiles, s.start);

    // skipping costs a life and deals a new round
    const k = eng.move(s, 'skip');
    assert.equal(k.lives, 2);
    assert.ok(k.last.solution, 'a solution is shown');
    assert.equal(k.index, 1);
    assert.notDeepEqual(k.start, s.start);
    const dead = eng.move(eng.move(k, 'skip'), 'skip');
    assert.equal(dead.lives, 0);
    assert.equal(eng.isOver(dead), true);
    assert.equal(eng.move(dead, 'skip'), null, 'no moves after the game is over');
    assert.deepEqual(eng.actions(dead), []);
    assert.equal(eng.isOver(s), false);
    assert.ok(eng.actions(s).includes('skip'), 'skip is always a legal move while lives remain');
    assert.ok(makeRound);
  });
}

test('24 Game: reaching 24 with every number scores and deals a harder round', () => {
  const s = { ...e24.init('13', 3), variant: '13', tiles: f(3, 3, 8, 8), start: f(3, 3, 8, 8), target: frac(24), solved: 0 };
  // 8 ÷ (3 − 8 ÷ 3): 8 ÷ 3 first
  const a = e24.move(s, [2, '/', 0]);          // 8 ÷ 3 -> tile at position 0: [8/3, 3, 8]
  assert.deepEqual(a.tiles[0], [8, 3]);
  const b = e24.move(a, [1, '-', 0]);          // 3 − 8/3 = 1/3 -> [1/3, 8]
  assert.deepEqual(b.tiles[0], [1, 3]);
  assert.equal(b.score, 0);
  const c = e24.move(b, [1, '/', 0]);          // 8 ÷ 1/3 = 24
  assert.equal(c.last.kind, 'solved');
  assert.equal(c.solved, 1);
  assert.equal(c.score, 100);
  assert.equal(c.tiles.length, 4, 'a new round of four numbers is dealt');
  assert.equal(c.index, 1);
  assert.equal(c.lives, 3);
  // 24 reached too early (not every number used) does not count
  const early = e24.move({ ...s, tiles: f(3, 8, 5), start: f(3, 8, 5) }, [0, '*', 1]);
  assert.notEqual(early.last.kind, 'solved', '3 × 8 = 24 but the 5 is unused');
});

test('Countdown: any number may be left out, and a stuck round is reported', () => {
  const s = { ...ecd.init('6', 3), variant: '6', tiles: f(3, 8, 5), start: f(3, 8, 5), target: frac(24), solved: 2 };
  const a = ecd.move(s, [0, '*', 1]);
  assert.equal(a.last.kind, 'solved', '3 × 8 = 24 with the 5 left over');
  assert.equal(a.score, 100 + 25 * 2, 'later rounds are worth more');
  const stuck = ecd.move({ ...s, tiles: f(7, 7), start: f(7, 7), target: frac(500) }, [0, '+', 1]);
  assert.equal(stuck.last.kind, 'stuck', 'one number left that is not the target');
  assert.equal(ecd.move({ ...s, tiles: f(2, 9) }, [0, '-', 1]), null, '2 − 9 is negative');
  assert.equal(ecd.move({ ...s, tiles: f(7, 2) }, [0, '/', 1]), null, '7 ÷ 2 is a fraction');
});
