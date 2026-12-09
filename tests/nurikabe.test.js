// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nurikabe from '../games/nurikabe/index.js';
import { countNurikabe, logicSolveNurikabe, layoutOf } from '../games/nurikabe/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`nurikabe ${level}: solution is valid and the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = nurikabe.generatePuzzle(level, seed * 104729);
      const { n, clues, solution } = p;
      const { side, blocks } = layoutOf(clues, n);
      for (const blk of blocks) assert.ok(!blk.every((j) => solution[j]), '2x2 sea');
      const seaCells = solution.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      const seen = new Set([seaCells[0]]);
      const stack = [seaCells[0]];
      while (stack.length) for (const j of side[stack.pop()]) if (solution[j] && !seen.has(j)) { seen.add(j); stack.push(j); }
      assert.equal(seen.size, seaCells.length, 'sea is split');
      const done = new Set();
      for (let i = 0; i < n * n; i++) {
        if (solution[i] || done.has(i)) continue;
        const cells = [i];
        done.add(i);
        for (let k = 0; k < cells.length; k++) for (const j of side[cells[k]]) if (!solution[j] && !done.has(j)) { done.add(j); cells.push(j); }
        const marked = cells.filter((j) => clues[j]);
        assert.equal(marked.length, 1, 'island needs exactly one number');
        assert.equal(clues[marked[0]], cells.length, 'island size');
      }
      assert.equal(countNurikabe(clues, n, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveNurikabe(clues, n).solved, 'needs guessing');
    }
  });
}

test('nurikabe: same seed gives the same puzzle', () => {
  assert.deepEqual(nurikabe.generatePuzzle('medium', 42).clues, nurikabe.generatePuzzle('medium', 42).clues);
});
