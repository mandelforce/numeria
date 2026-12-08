// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import killer from '../games/killer/index.js';
import { countKillerSolutions } from '../games/killer/solver.js';

const LIMITS = { easy: 6, medium: 3, hard: 1, expert: 0 }; // most lone-cell cages allowed

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`killer ${level}: unique, cages valid`, () => {
    for (let seed = 1; seed <= 4; seed++) {
      const p = killer.generatePuzzle(level, seed * 104729);
      assert.equal(countKillerSolutions(p.givens, p.cages, 2), 1);
      const seen = new Set();
      for (const cage of p.cages) {
        const digits = cage.cells.map((i) => p.solution[i]);
        assert.equal(new Set(digits).size, digits.length, 'repeat in cage');
        assert.equal(digits.reduce((a, b) => a + b, 0), cage.sum, 'wrong cage sum');
        cage.cells.forEach((i) => {
          assert.ok(!seen.has(i), 'cell in two cages');
          seen.add(i);
        });
      }
      assert.equal(seen.size, 81, 'every cell in a cage');
      const singles = p.cages.filter((c) => c.cells.length === 1).length;
      assert.ok(singles <= LIMITS[level] + 1, `too many lone cells: ${singles}`);
    }
  });
}
