import { test } from 'node:test';
import assert from 'node:assert/strict';
import hidato from '../games/hidato/index.js';
import { countHidato, around } from '../games/hidato/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`hidato ${level}: the solution is a chain of touching numbers, givens match, and it is the only one`, () => {
    for (let seed = 1; seed <= 5; seed++) {
      const p = hidato.generatePuzzle(level, seed * 104729);
      const { n, givens, solution } = p;
      const total = n * n;
      assert.deepEqual([...solution].sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i + 1));
      const at = new Array(total + 1);
      solution.forEach((v, i) => { at[v] = i; });
      for (let k = 1; k < total; k++) assert.ok(around(at[k], n).includes(at[k + 1]), `${k} does not touch ${k + 1}`);
      givens.forEach((g, i) => g && assert.equal(g, solution[i]));
      assert.ok(givens[at[1]] === 1 && givens[at[total]] === total, '1 and the last number are given');
      assert.equal(countHidato(givens, n, 2), 1);
      assert.deepEqual(hidato.solve(p), solution);
    }
  });
}

test('hidato: a grid with a second chain is detected as not unique', () => {
  // 2x2 with only 1 and 4 given: 2 and 3 can swap
  assert.equal(countHidato([1, 0, 0, 4], 2, 5), 2);
  assert.equal(countHidato([1, 2, 0, 4], 2, 5), 1);
});

test('hidato: same seed gives the same puzzle', () => {
  assert.deepEqual(hidato.generatePuzzle('medium', 42).givens, hidato.generatePuzzle('medium', 42).givens);
});
