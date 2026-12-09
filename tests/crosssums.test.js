import { test } from 'node:test';
import assert from 'node:assert/strict';
import crosssums from '../games/crosssums/index.js';
import { countCross, solveCross } from '../games/crosssums/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`crosssums ${level}: sums match the solution, givens agree with it, and it is the only one`, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = crosssums.generatePuzzle(level, seed * 104729);
      const { n, digits, rowSums, colSums, givens, solution } = p;
      for (let r = 0; r < n; r++) {
        let sum = 0;
        for (let c = 0; c < n; c++) if (!solution[r * n + c]) sum += digits[r * n + c];
        assert.equal(sum, rowSums[r], `row ${r}`);
      }
      for (let c = 0; c < n; c++) {
        let sum = 0;
        for (let r = 0; r < n; r++) if (!solution[r * n + c]) sum += digits[r * n + c];
        assert.equal(sum, colSums[c], `column ${c}`);
      }
      givens.forEach((g, i) => g !== -1 && assert.equal(g, solution[i], 'given disagrees with solution'));
      assert.ok(digits.every((d) => d >= 1 && d <= 9));
      assert.equal(countCross(digits, n, rowSums, colSums, givens, 2), 1);
      assert.deepEqual(solveCross(digits, n, rowSums, colSums, givens), solution);
    }
  });
}

test('crosssums: a puzzle with a second answer is detected', () => {
  // 2x2 of ones, every sum 1: two ways (keep the diagonal or the anti-diagonal)
  assert.equal(countCross([1, 1, 1, 1], 2, [1, 1], [1, 1], null, 5), 2);
  assert.equal(countCross([1, 1, 1, 1], 2, [1, 1], [1, 1], [0, 1, 1, -1], 5), 1);
});

test('crosssums: same seed gives the same puzzle', () => {
  assert.deepEqual(crosssums.generatePuzzle('medium', 42).digits, crosssums.generatePuzzle('medium', 42).digits);
});
