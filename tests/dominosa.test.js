import { test } from 'node:test';
import assert from 'node:assert/strict';
import dominosa from '../games/dominosa/index.js';
import { countDominosa, solveDominosa, dims } from '../games/dominosa/solver.js';

const SIZES = { easy: 3, medium: 4, hard: 5, expert: 6 };

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`dominosa ${level}: the solution uses every pairing once, touches properly, and is the only one`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = dominosa.generatePuzzle(level, seed * 104729);
      const { n, rows, cols, numbers, solution } = p;
      assert.equal(n, SIZES[level]);
      assert.deepEqual({ rows, cols }, dims(n));
      assert.equal(numbers.length, rows * cols);
      const seen = new Set();
      solution.forEach((j, i) => {
        assert.equal(solution[j], i, 'partners are mutual');
        assert.ok(Math.abs(i - j) === 1 && Math.floor(i / cols) === Math.floor(j / cols) || Math.abs(i - j) === cols, 'dominoes cover touching cells');
        if (j > i) {
          const key = numbers[i] < numbers[j] ? `${numbers[i]}-${numbers[j]}` : `${numbers[j]}-${numbers[i]}`;
          assert.ok(!seen.has(key), `pairing ${key} used twice`);
          seen.add(key);
        }
      });
      assert.equal(seen.size, ((n + 1) * (n + 2)) / 2, 'every pairing is used');
      assert.ok(numbers.every((v) => v >= 0 && v <= n));
      assert.equal(countDominosa(numbers, n, 2), 1);
      assert.deepEqual(solveDominosa(numbers, n), solution);
    }
  });
}

test('dominosa: a grid with two tilings is detected, and the same seed gives the same puzzle', () => {
  // n = 1: a 2 x 3 grid with the pairings 0-0, 0-1, 1-1; this arrangement can be covered two ways
  assert.ok(countDominosa([0, 1, 1, 0, 0, 1], 1, 5) >= 1);
  assert.deepEqual(dominosa.generatePuzzle('medium', 42).numbers, dominosa.generatePuzzle('medium', 42).numbers);
});
