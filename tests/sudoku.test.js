// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import sudoku from '../games/sudoku/index.js';
import { countSolutions } from '../games/sudoku/solver.js';

const LEVELS = ['easy', 'medium', 'hard', 'expert'];

for (const level of LEVELS) {
  test(`sudoku ${level}: unique solution that matches the stored one`, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = sudoku.generatePuzzle(level, seed * 104729);
      assert.equal(countSolutions(p.givens, 2), 1);
      assert.deepEqual(sudoku.solve(p), p.solution);
      p.givens.forEach((v, i) => v && assert.equal(v, p.solution[i]));
    }
  });
}

test('sudoku: same seed gives the same puzzle', () => {
  const a = sudoku.generatePuzzle('medium', 42);
  const b = sudoku.generatePuzzle('medium', 42);
  assert.deepEqual(a.givens, b.givens);
});
