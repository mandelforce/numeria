// Fixes from the v1.17.0 bug hunt: bad stored data, unlock order, perfect wins, hints and redo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../core/storage.js';
import { restoreBackup } from '../core/backup.js';
import { isUnlocked, recordStart, recordWin, getLevelStats } from '../core/progress.js';
import { getArcadeBest } from '../core/arcade.js';
import { History } from '../core/history.js';

test('a stored null or wrong-shape value falls back to the default', () => {
  Store.set('t-null', null);
  assert.deepEqual(Store.get('t-null', {}), {});
  Store.set('t-arr', [1, 2]);
  assert.deepEqual(Store.get('t-arr', {}), {});
  assert.deepEqual(Store.get('t-arr', []), [1, 2]);
  Store.set('t-obj', { a: 1 });
  assert.deepEqual(Store.get('t-obj', []), []);
  assert.deepEqual(Store.get('t-obj'), { a: 1 }, 'no fallback: any value is returned');
  Store.set('t-str', 'x');
  assert.equal(Store.get('t-str', 0), 0);
});

test('a backup with null values restores without storing them', () => {
  restoreBackup(JSON.stringify({ format: 'numeria-backup', data: { progress: null, favorites: ['sudoku'] } }));
  assert.equal(Store.keys().includes('progress'), false);
  assert.deepEqual(Store.get('favorites', []), ['sudoku']);
});

test('arcade best survives a null board entry', () => {
  Store.set('arcade', { merge: { 4: null, 5: { best: 12 } } });
  assert.equal(getArcadeBest('merge'), 12);
});

test('a level only unlocks when the level below is unlocked too', () => {
  Store.set('progress', {});
  for (let i = 0; i < 2; i++) {
    recordStart('sudoku', 'medium');
    recordWin('sudoku', 'medium', { ms: 1000, mistakes: 0, hints: 0 });
  }
  assert.equal(isUnlocked('sudoku', 'medium'), false);
  assert.equal(isUnlocked('sudoku', 'hard'), false);
  for (let i = 0; i < 2; i++) recordWin('sudoku', 'easy', { ms: 1000, mistakes: 0, hints: 0 });
  assert.equal(isUnlocked('sudoku', 'medium'), true);
  assert.equal(isUnlocked('sudoku', 'hard'), true);
});

test('a win with auto-check off is never perfect', () => {
  Store.set('progress', {});
  recordWin('kenken', 'easy', { ms: 1000, mistakes: 0, hints: 0, autoCheck: false });
  assert.equal(getLevelStats('kenken', 'easy').perfect, 0);
  recordWin('kenken', 'easy', { ms: 1000, mistakes: 0, hints: 0, autoCheck: true });
  assert.equal(getLevelStats('kenken', 'easy').perfect, 1);
});

test('clearRedo drops redo moves but keeps undo', () => {
  const h = new History();
  h.push({ p: [1] });
  h.push({ p: [2] });
  h.undo();
  assert.equal(h.canRedo, true);
  h.clearRedo();
  assert.equal(h.canRedo, false);
  assert.equal(h.canUndo, true);
});

test('reset clears statistics, saved games and the picture collection, but keeps the daily streak', async () => {
  const { resetProgress } = await import('../core/progress.js');
  Store.set('progress', { sudoku: { easy: { won: 3 } } });
  Store.set('arcade', { merge: { 4: { best: 10 } } });
  Store.set('gallery', { nonopic: ['cat'] });
  Store.set('session:sudoku', { v: 1 });
  Store.set('daily', { last: '2026-12-09', current: 4, best: 6, days: { '2026-12-09': 1 } });
  resetProgress();
  for (const key of ['progress', 'arcade', 'gallery', 'session:sudoku']) assert.equal(Store.keys().includes(key), false, key);
  assert.equal(Store.get('daily', {}).current, 4);
});
