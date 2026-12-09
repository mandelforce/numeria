// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import suguru from '../games/suguru/index.js';
import { countSuguru, logicSolveSuguru, layoutOf } from '../games/suguru/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`suguru ${level}: valid solution, givens match, exactly one solution`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = suguru.generatePuzzle(level, seed * 104729);
      const { n, regions, givens, solution } = p;
      const { members, peers } = layoutOf(regions, n);
      for (const cells of members) {
        const digits = cells.map((i) => solution[i]).sort((a, b) => a - b);
        assert.deepEqual(digits, cells.map((_, k) => k + 1), 'region holds 1..k once');
      }
      for (let i = 0; i < n * n; i++) for (const j of peers[i]) assert.notEqual(solution[i], solution[j], 'touching cells match');
      givens.forEach((v, i) => v && assert.equal(v, solution[i]));
      assert.equal(countSuguru(regions, n, givens, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveSuguru(regions, n, givens).solved, 'needs guessing');
    }
  });
}

test('suguru: same seed gives the same puzzle', () => {
  assert.deepEqual(suguru.generatePuzzle('medium', 42).givens, suguru.generatePuzzle('medium', 42).givens);
});
