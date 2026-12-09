import { test } from 'node:test';
import assert from 'node:assert/strict';
import kakurasu from '../games/kakurasu/index.js';
import { countKakurasu, solveKakurasu } from '../games/kakurasu/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`kakurasu ${level}: clues match the solution, givens agree with it, and it is the only one`, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = kakurasu.generatePuzzle(level, seed * 104729);
      const { n, rowClues, colClues, givens, solution } = p;
      for (let r = 0; r < n; r++) {
        let sum = 0;
        for (let c = 0; c < n; c++) if (solution[r * n + c]) sum += c + 1;
        assert.equal(sum, rowClues[r], `row ${r}`);
      }
      for (let c = 0; c < n; c++) {
        let sum = 0;
        for (let r = 0; r < n; r++) if (solution[r * n + c]) sum += r + 1;
        assert.equal(sum, colClues[c], `column ${c}`);
      }
      givens.forEach((g, i) => g !== -1 && assert.equal(g, solution[i]));
      assert.equal(countKakurasu(n, rowClues, colClues, givens, 2), 1);
      assert.deepEqual(solveKakurasu(n, rowClues, colClues, givens), solution);
    }
  });
}

test('kakurasu: a puzzle with a second answer is detected, and a given settles it', () => {
  // every row and column asks for 3 in a 3x3: two different patterns fit
  assert.equal(countKakurasu(3, [3, 3, 3], [3, 3, 3], null, 5), 2);
  assert.equal(countKakurasu(3, [3, 3, 3], [3, 3, 3], [1, -1, -1, -1, -1, -1, -1, -1, -1], 5), 1);
  assert.equal(countKakurasu(3, [3, 3, 3], [3, 3, 4], null, 5), 0, 'clues that cannot be met have no solution');
});

test('kakurasu: same seed gives the same puzzle', () => {
  assert.deepEqual(kakurasu.generatePuzzle('medium', 42).rowClues, kakurasu.generatePuzzle('medium', 42).rowClues);
});
