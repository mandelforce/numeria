// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import hitori from '../games/hitori/index.js';
import { countHitori, neighbors } from '../games/hitori/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`hitori ${level}: solution obeys every rule and is the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = hitori.generatePuzzle(level, seed * 104729);
      const { n, numbers, solution } = p;
      for (let i = 0; i < n * n; i++) {
        if (solution[i]) assert.ok(neighbors(i, n).every((j) => !solution[j]), 'shaded cells touch');
      }
      for (let k = 0; k < n; k++) {
        const row = new Set();
        const col = new Set();
        for (let x = 0; x < n; x++) {
          if (!solution[k * n + x]) { assert.ok(!row.has(numbers[k * n + x]), 'repeat in row'); row.add(numbers[k * n + x]); }
          if (!solution[x * n + k]) { assert.ok(!col.has(numbers[x * n + k]), 'repeat in column'); col.add(numbers[x * n + k]); }
        }
      }
      const open = solution.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      const seen = new Set([open[0]]);
      const stack = [open[0]];
      while (stack.length) for (const j of neighbors(stack.pop(), n)) if (!solution[j] && !seen.has(j)) { seen.add(j); stack.push(j); }
      assert.equal(seen.size, open.length, 'unshaded cells are split');
      assert.equal(countHitori(numbers, n, 2), 1);
    }
  });
}

test('hitori: same seed gives the same puzzle', () => {
  assert.deepEqual(hitori.generatePuzzle('medium', 42).numbers, hitori.generatePuzzle('medium', 42).numbers);
});
