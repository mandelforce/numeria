// Daily puzzle, share codes, backup and generation speed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import { listPuzzleGames as listGames, getGame } from '../core/registry.js';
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

import { explainPlacement } from '../games/sudoku/explain.js';
import { computeTotals, getAchievements } from '../core/achievements.js';
import sudoku from '../games/sudoku/index.js';

test('hint explanation: every named technique really holds', () => {
  const p = sudoku.generatePuzzle('easy', 99);
  let named = 0;
  for (let i = 0; i < 81; i++) {
    if (p.givens[i]) continue;
    const why = explainPlacement(p.givens, i, p.solution[i]);
    assert.ok(['naked', 'hidden', 'other'].includes(why.kind));
    if (why.kind !== 'other') named++;
  }
  assert.ok(named > 0, 'an easy puzzle has at least one single');
  assert.deepEqual(explainPlacement(p.givens, p.givens.findIndex(Boolean), 1), { kind: 'other' }, 'filled cell');
});

test('hint explanation: finds a naked single', () => {
  const v = [0, 2, 3, 4, 5, 6, 7, 8, 9, ...Array(72).fill(0)];
  assert.deepEqual(explainPlacement(v, 0, 1), { kind: 'naked' });
});

test('achievements derive from progress and streak', () => {
  const none = getAchievements(computeTotals({}, {}, ['sudoku']));
  assert.ok(none.every((a) => !a.done));
  const progress = { sudoku: { easy: { won: 12, perfect: 10 }, expert: { won: 1 } }, kakuro: { easy: { won: 1 } } };
  const done = Object.fromEntries(getAchievements(computeTotals(progress, { best: 7 }, ['sudoku', 'kakuro'])).map((a) => [a.id, a.done]));
  assert.deepEqual(done, { first: true, ten: true, fifty: false, perfect: true, perfectTen: true, allGames: true, expert: true, streak7: true });
});

import { candidateMask } from '../games/sudoku/explain.js';

test('candidate mask: excludes digits seen in row, column and box', () => {
  const v = Array(81).fill(0);
  v[1] = 2; v[9] = 3; v[20] = 5; v[40] = 9; // row, column, box peers of cell 0; cell 40 is not a peer
  const mask = candidateMask(v, 0);
  for (const d of [2, 3, 5]) assert.equal(mask & (1 << d), 0, `digit ${d} excluded`);
  for (const d of [1, 4, 6, 7, 8, 9]) assert.ok(mask & (1 << d), `digit ${d} possible`);
});

import { getSolvedDays, monthGrid } from '../core/daily.js';

test('daily calendar: month grid lays out days under the right weekday', () => {
  // December 2026 starts on a Tuesday and has 31 days.
  const sunday = monthGrid(2026, 11, new Set(['2026-12-08']), '2026-12-09', 0);
  assert.equal(sunday[0].findIndex(Boolean), 2, 'Tuesday is the third column when weeks start on Sunday');
  const monday = monthGrid(2026, 11, new Set(), '2026-12-09', 1);
  assert.equal(monday[0].findIndex(Boolean), 1, 'Tuesday is the second column when weeks start on Monday');
  const days = sunday.flat().filter(Boolean);
  assert.equal(days.length, 31);
  assert.ok(sunday.every((w) => w.length === 7));
  assert.equal(days.find((d) => d.day === 8).solved, true);
  assert.equal(days.find((d) => d.day === 9).isToday, true);
  assert.equal(days.find((d) => d.day === 10).isFuture, true);
  // February 2028 is a leap month.
  assert.equal(monthGrid(2028, 1).flat().filter(Boolean).length, 29);
});

test('daily: wins are remembered per day, and a longer streak is flagged as a new best', () => {
  Store.remove('daily');
  assert.equal(recordDailyWin('2026-12-01', '2026-12-01').newBest, false, 'a first day is not a streak');
  assert.equal(recordDailyWin('2026-12-02', '2026-12-02').newBest, true, 'two days beats the old best of 1');
  assert.equal(recordDailyWin('2026-12-03', '2026-12-03').newBest, true);
  assert.equal(recordDailyWin('2026-12-03', '2026-12-03').newBest, false, 'the same day again changes nothing');
  assert.equal(recordDailyWin('2026-12-10', '2026-12-10').newBest, false, 'a fresh streak of 1 is not a best');
  assert.equal(recordDailyWin('2026-12-11', '2026-12-11').newBest, false, 'a streak of 2 does not beat the best of 3');
  const { total, set } = getSolvedDays();
  assert.equal(total, 5);
  assert.ok(set.has('2026-12-02') && !set.has('2026-12-05'));
  // The history travels with a backup.
  const text = JSON.stringify(createBackup());
  Store.remove('daily');
  restoreBackup(text);
  assert.equal(getSolvedDays().total, 5);
  Store.remove('daily');
});

test('daily streak survives the clock going back, and a day counts once', () => {
  Store.remove('daily');
  recordDailyWin('2026-12-09', '2026-12-09');
  recordDailyWin('2026-12-10', '2026-12-10');
  // the clock goes back a day: the streak is kept, not reset
  assert.equal(getStreak('2026-12-09').current, 2);
  // yesterday's daily was already solved: no double count
  assert.equal(recordDailyWin('2026-12-09', '2026-12-09').current, 2);
  // an earlier unsolved day solved now is marked but does not move the streak
  recordDailyWin('2026-12-05', '2026-12-05');
  assert.equal(getStreak('2026-12-10').current, 2);
  assert.equal(getStreak('2026-12-05').doneToday, true);
  // back to the right date, the next day continues the streak
  assert.equal(recordDailyWin('2026-12-11', '2026-12-11').current, 3);
});
