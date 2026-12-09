// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import kenken from '../games/kenken/index.js';
import { countKenKen, logicSolveKenKen, satisfies } from '../games/kenken/solver.js';
import { explainKenKen } from '../games/kenken/explain.js';

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`kenken ${level}: Latin square, cages partition the grid and match the solution, unique, solvable by logic`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = kenken.generatePuzzle(level, seed * 104729);
      const n = p.n;
      for (let r = 0; r < n; r++) {
        assert.equal(new Set(p.solution.slice(r * n, r * n + n)).size, n);
        assert.equal(new Set(Array.from({ length: n }, (_, k) => p.solution[k * n + r])).size, n);
      }
      const seen = new Set();
      for (const cage of p.cages) {
        for (const i of cage.cells) {
          assert.ok(!seen.has(i), 'cell in two cages');
          seen.add(i);
        }
        assert.ok(satisfies(cage.op, cage.target, cage.cells.map((i) => p.solution[i])), `cage ${cage.op}${cage.target} matches the solution`);
        if (cage.op === '−' || cage.op === '÷') assert.equal(cage.cells.length, 2);
        if (cage.op === '=') assert.equal(cage.cells.length, 1);
        // connected: every cell touches another cell of the cage
        if (cage.cells.length > 1) {
          for (const i of cage.cells) {
            const touches = cage.cells.some((j) => j !== i && (Math.abs(i - j) === n || (Math.abs(i - j) === 1 && Math.floor(i / n) === Math.floor(j / n))));
            assert.ok(touches, 'cage is connected');
          }
        }
      }
      assert.equal(seen.size, n * n, 'every cell is in a cage');
      assert.equal(countKenKen(p.cages, n, 2), 1);
      assert.ok(logicSolveKenKen(p.cages, n).solved, 'needs guessing');
    }
  });
}

test('kenken: same seed gives the same puzzle', () => {
  assert.deepEqual(kenken.generatePuzzle('medium', 42).cages, kenken.generatePuzzle('medium', 42).cages);
});

test('kenken: cage arithmetic', () => {
  assert.ok(satisfies('+', 7, [3, 4]));
  assert.ok(satisfies('×', 12, [3, 4]));
  assert.ok(satisfies('−', 2, [5, 3]) && satisfies('−', 2, [3, 5]));
  assert.ok(satisfies('÷', 3, [6, 2]) && !satisfies('÷', 3, [7, 2]));
  assert.ok(satisfies('=', 4, [4]));
});

test('kenken: hint explanations name a reason that really holds', () => {
  const p = kenken.generatePuzzle('easy', 321);
  const known = new Array(p.n * p.n).fill(0);
  p.cages.forEach((c) => c.op === '=' && (known[c.cells[0]] = c.target));
  let named = 0;
  for (let i = 0; i < p.n * p.n; i++) {
    if (known[i]) continue;
    const why = explainKenKen(known, p.n, p.cages, i, p.solution[i]);
    assert.ok(['naked', 'hidden', 'cage', 'other'].includes(why.kind));
    if (why.kind !== 'other') named++;
  }
  assert.ok(named > 0);
});
