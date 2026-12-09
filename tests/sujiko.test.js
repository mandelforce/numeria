import { test } from 'node:test';
import assert from 'node:assert/strict';
import sujiko from '../games/sujiko/index.js';
import { countSujiko, solveSujiko } from '../games/sujiko/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`sujiko ${level}: every number is used once, circles add up, givens match, and it is the only solution`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = sujiko.generatePuzzle(level, seed * 104729);
      const { n, givens, circles, solution } = p;
      assert.deepEqual([...solution].sort((a, b) => a - b), Array.from({ length: n * n }, (_, i) => i + 1));
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const i = r * n + c;
          assert.equal(solution[i] + solution[i + 1] + solution[i + n] + solution[i + n + 1], circles[r * (n - 1) + c]);
        }
      }
      givens.forEach((g, i) => g && assert.equal(g, solution[i]));
      assert.equal(countSujiko(givens, n, circles, 2), 1);
      assert.deepEqual(solveSujiko(givens, n, circles), solution);
    }
  });
}

test('sujiko: too few givens leave several solutions, and a wrong sum leaves none', () => {
  const p = sujiko.generatePuzzle('medium', 5);
  assert.equal(countSujiko(new Array(9).fill(0), 3, p.circles, 2), 2);
  assert.equal(countSujiko(p.givens, 3, p.circles.map((c, i) => (i === 0 ? c + 1 : c)), 2), 0);
});

test('sujiko: levels use 3x3 and 4x4 grids, and the same seed gives the same puzzle', () => {
  assert.deepEqual(['easy', 'medium', 'hard', 'expert'].map((l) => sujiko.generatePuzzle(l, 9).n), [3, 3, 4, 4]);
  assert.deepEqual(sujiko.generatePuzzle('hard', 42).circles, sujiko.generatePuzzle('hard', 42).circles);
});
