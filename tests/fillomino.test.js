// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fillomino from '../games/fillomino/index.js';
import { countFillomino, logicSolveFillomino, sidesOf } from '../games/fillomino/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`fillomino ${level}: every group has its number's size, givens match, exactly one solution`, () => {
    for (let seed = 1; seed <= 4; seed++) {
      const p = fillomino.generatePuzzle(level, seed * 104729);
      const { n, max, givens, solution } = p;
      const side = sidesOf(n);
      const seen = new Set();
      for (let i = 0; i < n * n; i++) {
        if (seen.has(i)) continue;
        const cells = [i];
        seen.add(i);
        for (let k = 0; k < cells.length; k++) for (const j of side[cells[k]]) if (!seen.has(j) && solution[j] === solution[i]) { seen.add(j); cells.push(j); }
        assert.equal(cells.length, solution[i], 'group size');
        assert.ok(solution[i] <= max);
      }
      givens.forEach((v, i) => v && assert.equal(v, solution[i]));
      assert.equal(countFillomino(n, max, givens, 2), 1);
      if (level === 'easy' || level === 'medium') assert.ok(logicSolveFillomino(n, max, givens).solved, 'needs guessing');
    }
  });
}

test('fillomino: same seed gives the same puzzle', () => {
  assert.deepEqual(fillomino.generatePuzzle('medium', 42).givens, fillomino.generatePuzzle('medium', 42).givens);
});
