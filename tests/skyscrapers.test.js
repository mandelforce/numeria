// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import skyscrapers from '../games/skyscrapers/index.js';
import { countSkyscraperSolutions, cluesFor, logicSolveSkyscrapers, visible } from '../games/skyscrapers/solver.js';

test('skyscrapers visibility', () => {
  assert.equal(visible([1, 2, 3, 4]), 4);
  assert.equal(visible([4, 3, 2, 1]), 1);
  assert.equal(visible([2, 1, 4, 3]), 2);
});

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`skyscrapers ${level}: unique, clues true, solvable by logic`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = skyscrapers.generatePuzzle(level, seed * 104729);
      const n = p.n;
      const full = cluesFor(p.solution, n);
      for (const side of ['top', 'bottom', 'left', 'right']) {
        p.clues[side].forEach((v, k) => v && assert.equal(v, full[side][k]));
      }
      for (let r = 0; r < n; r++) assert.equal(new Set(p.solution.slice(r * n, r * n + n)).size, n);
      assert.equal(countSkyscraperSolutions(p.clues, n, p.givens, 2), 1);
      assert.ok(logicSolveSkyscrapers(p.clues, n, p.givens).solved, 'needs guessing');
    }
  });
}
