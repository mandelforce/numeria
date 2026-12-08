// Daily puzzle, share codes, backup and generation speed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import { listGames, getGame } from '../core/registry.js';
import {
  dateKey, dailySeed, dailyGameId, getStreak, recordDailyWin,
  parseSeedParam, seedParam, parseShare, shareCode,
} from '../core/daily.js';
import { createBackup, parseBackup, restoreBackup } from '../core/backup.js';
import { Store } from '../core/storage.js';
import en from '../locales/en.js';
import ptBR from '../locales/pt-BR.js';

const LEVELS = ['easy', 'medium', 'hard', 'expert'];

test('daily: same date gives the same game and seed, dates differ', () => {
  assert.equal(dateKey(new Date(2026, 11, 8)), '2026-12-08');
  assert.equal(dailySeed('2026-12-08', 'sudoku'), dailySeed('2026-12-08', 'sudoku'));
  assert.notEqual(dailySeed('2026-12-08', 'sudoku'), dailySeed('2026-12-09', 'sudoku'));
  const ids = listGames().map((g) => g.id);
  assert.ok(ids.includes(dailyGameId('2026-12-08')));
  assert.equal(dailyGameId('2026-12-08'), dailyGameId('2026-12-08'));
});

test('daily streak: consecutive days grow, a gap resets, same day counts once', () => {
  Store.remove('daily');
  assert.equal(recordDailyWin('2026-12-01', '2026-12-01').current, 1);
  assert.equal(recordDailyWin('2026-12-01', '2026-12-01').current, 1);
  assert.equal(recordDailyWin('2026-12-02', '2026-12-02').current, 2);
  assert.equal(getStreak('2026-12-03').current, 2, 'still alive the next day');
  assert.equal(getStreak('2026-12-04').current, 0, 'broken after a missed day');
  assert.equal(recordDailyWin('2026-12-05', '2026-12-05').current, 1);
  assert.equal(getStreak('2026-12-05').best, 2);
  Store.remove('daily');
});

test('share codes: links and codes parse, junk is rejected', () => {
  const param = seedParam({ seed: 123456789 });
  assert.deepEqual(parseSeedParam(param, 'sudoku'), { seed: 123456789, daily: null });
  const code = shareCode('kakuro', 'hard', param);
  assert.deepEqual(parseShare(code), { id: 'kakuro', level: 'hard', param });
  assert.deepEqual(parseShare(`https://x.test/numeria/#/play/nonogram/easy/${param}`), { id: 'nonogram', level: 'easy', param });
  assert.deepEqual(parseShare('sudoku-medium-d-2026-12-08'), { id: 'sudoku', level: 'medium', param: 'd-2026-12-08' });
  for (const bad of ['', 'hello', 'chess-easy-abc', 'sudoku-insane-abc', 'sudoku-easy-!!']) assert.equal(parseShare(bad), null, bad);
});

test('shared seed rebuilds the same puzzle in every game', () => {
  for (const g of listGames()) {
    const a = g.generatePuzzle('easy', 777);
    const b = g.generatePuzzle('easy', parseSeedParam(seedParam({ seed: a.seed }), g.id).seed);
    assert.deepEqual(b.solution, a.solution, g.id);
  }
});

test('daily puzzles are unique-solution at their level', () => {
  const key = '2026-12-08';
  for (const g of listGames()) {
    const p = g.generatePuzzle('medium', dailySeed(key, g.id));
    assert.deepEqual(g.solve(p), p.solution, g.id);
  }
});

test('backup: export, wipe, restore round-trips', () => {
  Store.set('progress', { sudoku: { easy: { won: 3 } } });
  Store.set('settings', { theme: 'dark' });
  const text = JSON.stringify(createBackup());
  Store.remove('progress');
  Store.remove('settings');
  assert.equal(Store.get('progress'), null);
  assert.ok(restoreBackup(text) >= 2);
  assert.equal(Store.get('progress').sudoku.easy.won, 3);
  assert.equal(Store.get('settings').theme, 'dark');
  assert.throws(() => parseBackup('nope'));
  assert.throws(() => parseBackup('{"format":"other"}'));
  Store.remove('progress');
  Store.remove('settings');
});

test('every new string exists in both languages', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ptBR).sort());
});

test('generation stays fast: each game and level under 3 s', () => {
  for (const g of listGames()) {
    for (const level of LEVELS) {
      const t0 = performance.now();
      g.generatePuzzle(level, 31337);
      const ms = performance.now() - t0;
      assert.ok(ms < 3000, `${g.id} ${level} took ${Math.round(ms)} ms`);
    }
  }
});
