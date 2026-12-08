// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import kakuro from '../games/kakuro/index.js';
import { countKakuroSolutions, deriveRuns, logicSolveKakuro } from '../games/kakuro/solver.js';

const LEVELS = ['easy', 'medium', 'hard', 'expert'];

function checkRuns(p) {
  const { runs } = deriveRuns(p.blocks, p.n);
  for (const run of runs) {
    const digits = run.cells.map((i) => p.solution[i]);
    assert.ok(run.cells.length >= 2, 'run shorter than 2');
    assert.equal(new Set(digits).size, digits.length, 'repeated digit in a run');
    assert.equal(digits.reduce((a, b) => a + b, 0), run.sum, 'clue does not match solution');
  }
}

for (const level of LEVELS) {
  test(`kakuro ${level}: unique, consistent, graded`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = kakuro.generatePuzzle(level, seed * 104729);
      assert.equal(countKakuroSolutions(p.blocks, p.n, 2), 1);
      assert.deepEqual(kakuro.solve(p), p.solution);
      checkRuns(p);
      const basic = logicSolveKakuro(p.blocks, p.n, 'basic').solved;
      if (level === 'easy') assert.ok(basic, 'easy should need only basic rules');
      else assert.ok(logicSolveKakuro(p.blocks, p.n, 'combos').solved, 'should be solvable by logic');
    }
  });
}

test('kakuro: same seed gives the same puzzle', () => {
  const a = kakuro.generatePuzzle('medium', 7);
  const b = kakuro.generatePuzzle('medium', 7);
  assert.deepEqual(a.blocks, b.blocks);
});
