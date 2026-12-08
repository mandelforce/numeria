// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import binairo from '../games/binairo/index.js';
import { countBinairo, logicSolveBinairo } from '../games/binairo/solver.js';

function lines(g, n) {
  const out = [];
  for (let r = 0; r < n; r++) out.push(g.slice(r * n, r * n + n));
  for (let c = 0; c < n; c++) out.push(Array.from({ length: n }, (_, r) => g[r * n + c]));
  return out;
}

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`binairo ${level}: valid solution, givens match, exactly one solution`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = binairo.generatePuzzle(level, seed * 104729);
      const n = p.n;
      const all = lines(p.solution, n);
      for (const line of all) {
        assert.equal(line.filter((v) => v === 1).length, n / 2, 'balanced');
        for (let k = 0; k + 2 < n; k++) assert.ok(!(line[k] === line[k + 1] && line[k] === line[k + 2]), 'no three in a row');
      }
      for (const group of [all.slice(0, n), all.slice(n)]) assert.equal(new Set(group.map((l) => l.join(''))).size, n, 'distinct lines');
      p.givens.forEach((v, i) => v && assert.equal(v, p.solution[i]));
      assert.equal(countBinairo(p.givens, n, 2), 1);
      if (level === 'easy' || level === 'medium') assert.ok(logicSolveBinairo(p.givens, n).solved, 'needs guessing');
    }
  });
}

test('binairo: same seed gives the same puzzle', () => {
  assert.deepEqual(binairo.generatePuzzle('medium', 42).givens, binairo.generatePuzzle('medium', 42).givens);
});
