// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import minesweeper from '../games/minesweeper/index.js';
import { logicSolveMines, numbersOf, neighborsOf } from '../games/minesweeper/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`minesweeper ${level}: logic alone clears the board, no guessing`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = minesweeper.generatePuzzle(level, seed * 104729);
      const { n, solution, start, count } = p;
      assert.equal(solution.reduce((a, v) => a + v, 0), count, 'mine count');
      const nb = neighborsOf(n);
      for (const i of start) assert.ok(!solution[i], 'mine in the opened area');
      assert.ok(numbersOf(solution, n)[start[0]] >= 0);
      assert.ok(nb[start[0]].length > 0);
      const r = logicSolveMines(solution, n, start, true);
      assert.ok(r.solved && !r.wrong, 'needs guessing');
      // The mines the logic finds are exactly the real ones.
      r.known.forEach((v, i) => { if (v === 1) assert.ok(solution[i]); });
    }
  });
}

test('minesweeper easy needs only the simple rules', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const p = minesweeper.generatePuzzle('easy', seed * 7919);
    assert.ok(logicSolveMines(p.solution, p.n, p.start, false).solved);
  }
});

test('minesweeper: same seed gives the same puzzle', () => {
  assert.deepEqual(minesweeper.generatePuzzle('medium', 42).solution, minesweeper.generatePuzzle('medium', 42).solution);
});
