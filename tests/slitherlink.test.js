// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import slitherlink from '../games/slitherlink/index.js';
import { countSlitherlink, logicSolveSlitherlink, layoutOf } from '../games/slitherlink/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`slitherlink ${level}: solution is one loop, clues match, and it is the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = slitherlink.generatePuzzle(level, seed * 104729);
      const { n, clues, solution } = p;
      const { cells, dots, ends, total } = layoutOf(n);
      assert.equal(solution.length, total);
      cells.forEach((list, i) => { if (clues[i] >= 0) assert.equal(list.reduce((a, x) => a + solution[x], 0), clues[i], 'clue'); });
      for (const list of dots) assert.ok([0, 2].includes(list.reduce((a, x) => a + solution[x], 0)), 'dot degree');
      const lines = solution.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      const seen = new Set([lines[0]]);
      const stack = [lines[0]];
      while (stack.length) {
        for (const d of ends[stack.pop()]) for (const x of dots[d]) if (solution[x] && !seen.has(x)) { seen.add(x); stack.push(x); }
      }
      assert.equal(seen.size, lines.length, 'more than one loop');
      assert.equal(countSlitherlink(clues, n, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveSlitherlink(clues, n).solved, 'needs guessing');
    }
  });
}

test('slitherlink: same seed gives the same puzzle', () => {
  assert.deepEqual(slitherlink.generatePuzzle('medium', 42).clues, slitherlink.generatePuzzle('medium', 42).clues);
});
