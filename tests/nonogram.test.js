// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nonogram from '../games/nonogram/index.js';
import { countNonogramSolutions, cluesFor, lineSolve, solveLine } from '../games/nonogram/solver.js';

test('nonogram line solver basics', () => {
  assert.deepEqual(solveLine([3], [-1, -1, -1, -1]), [-1, 1, 1, -1]);
  assert.deepEqual(solveLine([2, 1], [-1, -1, -1, -1]), [1, 1, 0, 1]);
  assert.deepEqual(solveLine([], [-1, -1]), [0, 0]);
  assert.equal(solveLine([4], [-1, -1, -1]), null);
});

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`nonogram ${level}: unique, clues match, solvable line by line`, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = nonogram.generatePuzzle(level, seed * 104729);
      const n = p.size;
      assert.deepEqual(cluesFor(p.solution, n, n), p.clues);
      assert.equal(countNonogramSolutions(p.clues, n, n, 2), 1);
      assert.ok(lineSolve(p.clues, n, n).solved, 'needs guessing');
      assert.deepEqual(nonogram.solve(p), p.solution);
    }
  });
}
