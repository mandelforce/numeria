// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import tents from '../games/tents/index.js';
import { countTents, logicSolveTents, layoutOf } from '../games/tents/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`tents ${level}: solution is valid and the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = tents.generatePuzzle(level, seed * 104729);
      const { n, grid, solution, rowClues, colClues } = p;
      const { near, side, trees } = layoutOf(grid, n);
      const tentCells = solution.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      assert.equal(tentCells.length, trees.length, 'one tent per tree');
      for (const i of tentCells) {
        assert.equal(grid[i], 0, 'tent on a tree');
        assert.ok(near[i].every((j) => !solution[j]), 'tents touch');
        assert.ok(side[i].some((j) => grid[j] === 1), 'tent without a tree');
      }
      for (let k = 0; k < n; k++) {
        assert.equal(solution.slice(k * n, k * n + n).reduce((a, v) => a + v, 0), rowClues[k]);
        assert.equal(solution.reduce((a, v, i) => a + (i % n === k ? v : 0), 0), colClues[k]);
      }
      assert.equal(countTents(grid, n, rowClues, colClues, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveTents(grid, n, rowClues, colClues).solved, 'needs guessing');
    }
  });
}

test('tents: same seed gives the same puzzle', () => {
  assert.deepEqual(tents.generatePuzzle('medium', 42).grid, tents.generatePuzzle('medium', 42).grid);
});
