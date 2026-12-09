// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import hashi from '../games/hashi/index.js';
import { buildLinks, countHashi, logicSolveHashi } from '../games/hashi/solver.js';

// An independent rule check for a full assignment of bridge counts.
function valid(islands, assign) {
  const { links, cross, at } = buildLinks(islands);
  for (let i = 0; i < islands.length; i++) if (at[i].reduce((a, l) => a + assign[l], 0) !== islands[i][2]) return false;
  for (let l = 0; l < links.length; l++) if (assign[l] && cross[l].some((o) => assign[o])) return false;
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const i = stack.pop();
    for (const l of at[i]) {
      if (!assign[l]) continue;
      const j = links[l][0] === i ? links[l][1] : links[l][0];
      if (!seen.has(j)) { seen.add(j); stack.push(j); }
    }
  }
  return seen.size === islands.length;
}

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`hashi ${level}: solution obeys every rule and is the only one`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = hashi.generatePuzzle(level, seed * 104729);
      assert.ok(valid(p.islands, p.solution), 'stored solution breaks a rule');
      assert.equal(countHashi(p.islands, 2), 1);
      if (level !== 'expert') assert.ok(logicSolveHashi(p.islands).solved, 'needs guessing');
    }
  });
}

test('hashi: brute force finds exactly one solution on easy puzzles', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const p = hashi.generatePuzzle('easy', seed * 7919);
    const total = p.links.length;
    let found = 0;
    const assign = new Array(total).fill(0);
    (function rec(l) {
      if (l === total) { if (valid(p.islands, assign)) found++; return; }
      for (let v = 0; v <= 2; v++) { assign[l] = v; rec(l + 1); }
    })(0);
    assert.equal(found, 1);
  }
});

test('hashi: same seed gives the same puzzle', () => {
  assert.deepEqual(hashi.generatePuzzle('medium', 42).islands, hashi.generatePuzzle('medium', 42).islands);
});
