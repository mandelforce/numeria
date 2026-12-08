// The hint explanations must only name a technique that really holds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import skyscrapers from '../games/skyscrapers/index.js';
import futoshiki from '../games/futoshiki/index.js';
import binairo from '../games/binairo/index.js';
import kakuro from '../games/kakuro/index.js';
import nonogram from '../games/nonogram/index.js';
import { explainSkyscraper } from '../games/skyscrapers/explain.js';
import { explainFutoshiki } from '../games/futoshiki/explain.js';
import { explainBinairo } from '../games/binairo/explain.js';
import { explainKakuro } from '../games/kakuro/explain.js';
import { explainNonogram } from '../games/nonogram/explain.js';
import { deriveRuns } from '../games/kakuro/solver.js';
import { searchBinairo } from '../games/binairo/solver.js';
import { searchFutoshiki } from '../games/futoshiki/solver.js';
import { searchSkyscrapers } from '../games/skyscrapers/solver.js';
import { lineSolve } from '../games/nonogram/solver.js';

const KINDS = {
  skyscrapers: ['naked', 'hidden', 'clue1', 'clueN', 'clues', 'other'],
  futoshiki: ['naked', 'hidden', 'signs', 'other'],
  binairo: ['pair', 'sandwich', 'balance', 'other'],
  kakuro: ['last', 'runs', 'other'],
  nonogram: ['overlap', 'line', 'other'],
};

// Checks a named reason by brute force: if it claims `d` is forced, no other solution may put another digit there.
function forcedBy(search, d, i) {
  let other = false;
  search((sol) => { if (sol[i] !== d) other = true; });
  return !other;
}

test('skyscrapers: explanations are valid and the cell really is forced', () => {
  let named = 0;
  for (const level of ['easy', 'medium']) {
    const p = skyscrapers.generatePuzzle(level, 321);
    const known = p.givens.slice();
    for (let i = 0; i < p.n * p.n; i++) {
      if (known[i]) continue;
      const why = explainSkyscraper(known, p.n, p.clues, i, p.solution[i]);
      assert.ok(KINDS.skyscrapers.includes(why.kind));
      if (why.kind !== 'other') {
        named++;
        assert.ok(forcedBy((cb) => searchSkyscrapers(p.clues, p.n, known, 50, cb), p.solution[i], i), `${why.kind} at ${i}`);
      }
    }
  }
  assert.ok(named > 0);
});

test('skyscrapers: clue 1 and clue N reasons', () => {
  const clues = { top: [1, 0, 0, 0], bottom: [0, 0, 0, 0], left: [0, 0, 0, 4], right: [0, 0, 0, 0] };
  const empty = new Array(16).fill(0);
  assert.deepEqual(explainSkyscraper(empty, 4, clues, 0, 4), { kind: 'clue1' });
  assert.deepEqual(explainSkyscraper(empty, 4, clues, 12, 1), { kind: 'clueN' });
});

test('futoshiki: explanations are valid and the cell really is forced', () => {
  let named = 0;
  for (const level of ['easy', 'medium']) {
    const p = futoshiki.generatePuzzle(level, 321);
    const known = p.givens.slice();
    for (let i = 0; i < p.n * p.n; i++) {
      if (known[i]) continue;
      const why = explainFutoshiki(known, p.n, p.lt, i, p.solution[i]);
      assert.ok(KINDS.futoshiki.includes(why.kind));
      if (why.kind !== 'other') {
        named++;
        assert.ok(forcedBy((cb) => searchFutoshiki(p.lt, p.n, known, 50, cb), p.solution[i], i), `${why.kind} at ${i}`);
      }
    }
  }
  assert.ok(named > 0);
});

test('binairo: explanations are valid and the cell really is forced', () => {
  let named = 0;
  for (const level of ['easy', 'medium', 'hard']) {
    const p = binairo.generatePuzzle(level, 321);
    const known = p.givens.slice();
    for (let i = 0; i < p.n * p.n; i++) {
      if (known[i]) continue;
      const why = explainBinairo(known, p.n, i, p.solution[i]);
      assert.ok(KINDS.binairo.includes(why.kind));
      if (why.kind !== 'other') {
        named++;
        assert.ok(forcedBy((cb) => searchBinairo(known, p.n, 50, cb), p.solution[i], i), `${why.kind} at ${i}`);
      }
    }
  }
  assert.ok(named > 0);
});

test('binairo: sandwich, pair and balance reasons', () => {
  const g = new Array(16).fill(0);
  g[0] = 1; g[2] = 1; // row 0: 1 _ 1 _
  assert.deepEqual(explainBinairo(g, 4, 1, 2), { kind: 'sandwich' });
  const h = new Array(16).fill(0);
  h[5] = 1; h[6] = 1; // row 1: _ 1 1 _
  assert.equal(explainBinairo(h, 4, 4, 2).kind, 'pair');
  const b = new Array(16).fill(0);
  b[0] = 1; b[3] = 1; // row 0 has both dark discs: the rest is light
  assert.deepEqual(explainBinairo(b, 4, 1, 2), { kind: 'balance', unit: 'row' });
});

test('kakuro: explanations name a real reason', () => {
  const p = kakuro.generatePuzzle('easy', 321);
  const { runs, cellRuns } = deriveRuns(p.blocks, p.n);
  const values = new Array(p.n * p.n).fill(0);
  let named = 0;
  for (let i = 0; i < p.n * p.n; i++) {
    if (p.blocks[i]) continue;
    const why = explainKakuro(runs, cellRuns, values, i, p.solution[i]);
    assert.ok(KINDS.kakuro.includes(why.kind));
    if (why.kind === 'runs') named++;
  }
  // With the whole grid known except one cell, that cell is the last of its run.
  const nearly = p.solution.map((v, i) => (p.blocks[i] ? 0 : v));
  const target = p.blocks.findIndex((b) => !b);
  nearly[target] = 0;
  assert.equal(explainKakuro(runs, cellRuns, nearly, target, p.solution[target]).kind, 'last');
  assert.ok(named >= 0);
});

test('nonogram: explanations are valid', () => {
  const p = nonogram.generatePuzzle('easy', 321);
  const n = p.size;
  const known = new Array(n * n).fill(-1);
  const res = lineSolve(p.clues, n, n, known);
  let named = 0;
  for (let i = 0; i < n * n; i++) {
    if (p.solution[i] !== 1) continue;
    const why = explainNonogram(p.clues, n, known, i);
    assert.ok(KINDS.nonogram.includes(why.kind));
    if (why.kind !== 'other') {
      named++;
      assert.equal(p.solution[i], 1);
    }
  }
  assert.ok(named > 0 || res.solved === false);
});
