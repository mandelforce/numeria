import { test } from 'node:test';
import assert from 'node:assert/strict';
import findnum from '../games/findnum/index.js';

const PAGES = { easy: 1, medium: 2, hard: 3, expert: 4 };

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`findnum ${level}: every number 1..N appears once, on its own page, and the solution finds each`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = findnum.generatePuzzle(level, seed * 7919);
      assert.equal(p.total, PAGES[level] * 25);
      assert.deepEqual([...p.layout].sort((a, b) => a - b), Array.from({ length: p.total }, (_, i) => i + 1));
      p.layout.forEach((num, i) => assert.equal(Math.floor((num - 1) / 25), Math.floor(i / 25), 'number on the wrong page'));
      p.solution.forEach((cell, k) => assert.equal(p.layout[cell], k + 1));
      assert.deepEqual(findnum.solve(p), p.solution);
      assert.equal(p.style.length, p.total);
    }
  });
}

test('findnum: easy has no clutter, expert does; a broken layout has no solution', () => {
  assert.ok(findnum.generatePuzzle('easy', 5).style.every((s) => s.r === 0 && s.s === 100));
  assert.ok(findnum.generatePuzzle('expert', 5).style.some((s) => s.r !== 0));
  const p = findnum.generatePuzzle('easy', 5);
  assert.equal(findnum.solve({ ...p, layout: p.layout.map(() => 1) }), null);
});
