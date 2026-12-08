// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import futoshiki from '../games/futoshiki/index.js';
import { countFutoshiki, logicSolveFutoshiki } from '../games/futoshiki/solver.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`futoshiki ${level}: Latin square, signs true, unique, solvable by logic`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = futoshiki.generatePuzzle(level, seed * 104729);
      const n = p.n;
      for (let r = 0; r < n; r++) {
        assert.equal(new Set(p.solution.slice(r * n, r * n + n)).size, n);
        assert.equal(new Set(Array.from({ length: n }, (_, k) => p.solution[k * n + r])).size, n);
      }
      for (const [a, b] of p.lt) {
        assert.ok(p.solution[a] < p.solution[b], 'sign matches solution');
        assert.ok(Math.abs(a - b) === 1 || Math.abs(a - b) === n, 'signs join neighbors');
      }
      p.givens.forEach((v, i) => v && assert.equal(v, p.solution[i]));
      assert.equal(countFutoshiki(p.lt, n, p.givens, 2), 1);
      assert.ok(logicSolveFutoshiki(p.lt, n, p.givens).solved, 'needs guessing');
    }
  });
}
