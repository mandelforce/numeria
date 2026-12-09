// Regression tests for bugs found in the v1.17.0 bug hunt (docs/bug-report.md).
// They FAIL on v1.17.0 on purpose and live outside tests/*.test.js so `npm test` stays green.
// Run with: node --test tests/regressions/bughunt.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store } from '../../core/storage.js';
import { isUnlocked, recordWin, recordStart } from '../../core/progress.js';

const classesIn = (file) => new Set([...readFileSync(file, 'utf8').matchAll(/['"` ]((?:ms|mq)-[a-z-]+)/g)].map((m) => m[1]));

test('B1: Magic Square does not reuse Minesweeper class names', () => {
  const mine = classesIn('games/minesweeper/screen.js');
  const magic = classesIn('games/magicsquare/screen.js');
  const shared = [...magic].filter((c) => mine.has(c));
  assert.deepEqual(shared, [], `shared classes override each other in styles/main.css: ${shared.join(', ')}`);
});

test('B5: a stored JSON null falls back to the default', () => {
  Store.set('bughunt-null', null);
  assert.deepEqual(Store.get('bughunt-null', {}), {});
});

test('B6: a level is not unlocked while the level below is still locked', () => {
  Store.set('progress', {});
  for (let i = 0; i < 2; i++) { recordStart('sudoku', 'medium'); recordWin('sudoku', 'medium', { ms: 1000, mistakes: 0, hints: 0 }); }
  assert.equal(isUnlocked('sudoku', 'medium'), false);
  assert.equal(isUnlocked('sudoku', 'hard'), false, 'hard is open while medium is locked');
});

test('B4: a malformed percent escape in the hash does not throw', () => {
  const src = readFileSync('app/router.js', 'utf8');
  // decodeURIComponent throws URIError on '%E0%A4%A'; the router must guard it.
  assert.throws(() => decodeURIComponent('%E0%A4%A'), URIError);
  assert.match(src, /try\s*{[^}]*decodeURIComponent|safeDecode/s, 'router.js calls decodeURIComponent without a guard');
});
