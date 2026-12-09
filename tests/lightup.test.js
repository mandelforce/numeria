// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import lightup from '../games/lightup/index.js';
import { countLightUp, logicSolveLightUp, layoutOf, WHITE } from '../games/lightup/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`lightup ${level}: solution is valid and the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = lightup.generatePuzzle(level, seed * 104729);
      const { n, grid, solution } = p;
      const { see, adj } = layoutOf(grid, n);
      for (let i = 0; i < n * n; i++) {
        if (grid[i] === WHITE) {
          assert.ok(solution[i] || see[i].some((j) => solution[j]), 'unlit cell');
          if (solution[i]) assert.ok(see[i].every((j) => !solution[j]), 'two bulbs see each other');
        } else {
          assert.ok(!solution[i], 'bulb on a black cell');
          if (grid[i] < 5) assert.equal(adj[i].filter((j) => solution[j]).length, grid[i], 'number mismatch');
        }
      }
      assert.equal(countLightUp(grid, n, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveLightUp(grid, n).solved, 'needs guessing');
    }
  });
}

test('lightup: same seed gives the same puzzle', () => {
  assert.deepEqual(lightup.generatePuzzle('medium', 42).grid, lightup.generatePuzzle('medium', 42).grid);
});
