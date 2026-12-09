// utils/settle.js: a tap-cycle step through a wrong state only counts if the cell is left on it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSettle } from '../utils/settle.js';

function setup(solution, delay = 20) {
  const cells = solution.map(() => ({ v: 0 }));
  let mistakes = 0;
  const api = {
    commit(patches, { mistake = false } = {}) {
      for (const p of patches) cells[p.i] = { ...p.after };
      if (mistake) mistakes += 1;
    },
  };
  const settle = createSettle({ api, cells: () => cells, isWrong: (i) => cells[i].v !== 0 && cells[i].v !== solution[i], delay });
  // Binairo-style cycle 0 -> 1 -> 2 -> 0
  const tap = (i) => {
    const v = (cells[i].v + 1) % 3;
    api.commit([{ i, before: cells[i], after: { v } }], { mistake: settle.step(i, v !== 0 && v !== solution[i], (v + 1) % 3 === solution[i]) });
  };
  return { cells, tap, settle, mistakes: () => mistakes };
}

test('passing through a wrong state to the right one is not a mistake', () => {
  const s = setup([2, 2]);
  s.tap(0); s.tap(0); // 1 (wrong, on the way) then 2 (right)
  s.tap(1); s.tap(1);
  s.settle.flush();
  assert.equal(s.mistakes(), 0);
});

test('leaving a cell on a wrong state counts once, when another cell is tapped', () => {
  const s = setup([2, 1]);
  s.tap(0); // 1, wrong but the next tap would be right
  assert.equal(s.mistakes(), 0);
  s.tap(1); // another cell: cell 0 is left wrong
  assert.equal(s.mistakes(), 1);
  s.settle.destroy();
});

test('leaving a cell on a wrong state counts after a pause', async () => {
  const s = setup([2]);
  s.tap(0);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(s.mistakes(), 1);
});

test('stepping past the right state is a mistake at once', () => {
  const s = setup([1]);
  s.tap(0); // 1, right
  s.tap(0); // 2, wrong and the next step is empty
  assert.equal(s.mistakes(), 1);
  s.settle.destroy();
});
