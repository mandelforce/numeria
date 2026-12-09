import { test } from 'node:test';
import assert from 'node:assert/strict';
import magic from '../games/magicsquare/index.js';
import { countMagic, solveMagic, magicSum } from '../games/magicsquare/solver.js';

const lines = (n) => {
  const out = [];
  for (let r = 0; r < n; r++) out.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) out.push(Array.from({ length: n }, (_, r) => r * n + c));
  out.push(Array.from({ length: n }, (_, k) => k * n + k));
  out.push(Array.from({ length: n }, (_, k) => k * n + (n - 1 - k)));
  return out;
};

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`magicsquare ${level}: every number is used once, every line adds up, givens match, and it is the only solution`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = magic.generatePuzzle(level, seed * 104729);
      const { n, givens, solution } = p;
      assert.deepEqual([...solution].sort((a, b) => a - b), Array.from({ length: n * n }, (_, i) => i + 1));
      for (const line of lines(n)) assert.equal(line.reduce((a, i) => a + solution[i], 0), magicSum(n));
      givens.forEach((g, i) => g && assert.equal(g, solution[i]));
      assert.equal(countMagic(givens, n, 2), 1);
      assert.deepEqual(solveMagic(givens, n), solution);
    }
  });
}

test('magicsquare: magic sums, symmetric solutions and a wrong given', () => {
  assert.equal(magicSum(3), 15);
  assert.equal(magicSum(4), 34);
  assert.equal(countMagic(new Array(9).fill(0), 3, 20), 8, 'a 3x3 magic square has 8 versions');
  assert.equal(countMagic([1, 0, 0, 0, 0, 0, 0, 0, 0], 3, 20), 0, 'a 1 in a corner is impossible');
});

test('magicsquare: levels use 3x3 and 4x4 grids, and the same seed gives the same puzzle', () => {
  assert.deepEqual(['easy', 'medium', 'hard', 'expert'].map((l) => magic.generatePuzzle(l, 9).n), [3, 3, 4, 4]);
  assert.deepEqual(magic.generatePuzzle('hard', 42).givens, magic.generatePuzzle('hard', 42).givens);
});
