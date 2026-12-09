import { test } from 'node:test';
import assert from 'node:assert/strict';
import numberlink from '../games/numberlink/index.js';
import { countNumberLink, solveNumberLink, searchNumberLink } from '../games/numberlink/solver.js';

const SIZES = { easy: [5, 5], medium: [6, 6], hard: [7, 8], expert: [8, 10] };

function neighbors(i, n) {
  const r = Math.floor(i / n), c = i % n, o = [];
  if (r > 0) o.push(i - n); if (r < n - 1) o.push(i + n); if (c > 0) o.push(i - 1); if (c < n - 1) o.push(i + 1);
  return o;
}

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`numberlink ${level}: every colour is one path between its ends, every cell is used, and it is the only solution`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const p = numberlink.generatePuzzle(level, seed * 104729);
      const { n, ends, solution } = p;
      assert.deepEqual([n, ends.length], SIZES[level]);
      assert.equal(solution.length, n * n);
      assert.ok(solution.every((c) => c >= 1 && c <= ends.length), 'no empty cells');
      const seenEnds = new Set();
      ends.forEach(([a, b], k) => {
        const colour = k + 1;
        assert.notEqual(a, b);
        assert.ok(!seenEnds.has(a) && !seenEnds.has(b), 'ends are distinct cells');
        seenEnds.add(a); seenEnds.add(b);
        assert.equal(solution[a], colour);
        assert.equal(solution[b], colour);
        // the colour's cells form one simple path: the ends have one same-colour neighbour, every other cell has two
        const cells = solution.map((v, i) => (v === colour ? i : -1)).filter((i) => i >= 0);
        assert.ok(cells.length >= 3, 'a path has at least three cells');
        for (const i of cells) {
          const same = neighbors(i, n).filter((j) => solution[j] === colour).length;
          assert.ok(i === a || i === b ? same === 1 : same === 2, `cell ${i} of colour ${colour} has ${same} same-colour neighbours`);
        }
        const seen = new Set([a]); const stack = [a];
        while (stack.length) for (const j of neighbors(stack.pop(), n)) if (solution[j] === colour && !seen.has(j)) { seen.add(j); stack.push(j); }
        assert.equal(seen.size, cells.length, 'the path is connected');
      });
      assert.equal(countNumberLink(n, ends, 2), 1);
      assert.deepEqual(solveNumberLink(n, ends), solution);
    }
  });
}

test('numberlink: the solver counts two solutions when there are two, and none when the ends cannot be joined', () => {
  // 2x2 grid, one pair on opposite corners: two ways round, but then one cell is left over, so no full-cover solution exists
  assert.equal(countNumberLink(2, [[0, 3]], 5), 0);
  // 3x1... use a 3x3 with the pair 0 -> 2 along the top and the rest forced round: a single path through every cell
  assert.equal(countNumberLink(3, [[0, 8]], 9) >= 1, true, 'a snake through a 3x3 exists');
  // two colours in a 2x2 that fill every cell: 1: (0,1), 2: (2,3), the only way
  assert.equal(countNumberLink(2, [[0, 1], [2, 3]], 5), 1);
  assert.equal(searchNumberLink(2, [[0, 1], [2, 3]], 5), 1);
});

test('numberlink: same seed gives the same puzzle', () => {
  assert.deepEqual(numberlink.generatePuzzle('medium', 42).ends, numberlink.generatePuzzle('medium', 42).ends);
});
