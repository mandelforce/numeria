// Per-game, per-level statistics and progressive unlocking.
// Stored under 'progress': { [gameId]: { [level]: LevelStats } }

import { Store } from './storage.js';
import { getSettings } from './settings.js';

export const LEVELS = ['easy', 'medium', 'hard', 'expert'];
export const WINS_TO_UNLOCK = 2;
export const MAX_HINTS = 3;

const EMPTY = () => ({ started: 0, won: 0, bestMs: null, totalMs: 0, perfect: 0, mistakes: 0, hints: 0 });

function load() {
  return Store.get('progress', {});
}

function save(data) {
  Store.set('progress', data);
}

export function getLevelStats(gameId, level) {
  return { ...EMPTY(), ...(load()[gameId]?.[level] || {}) };
}

export function getGameStats(gameId) {
  const out = {};
  for (const level of LEVELS) out[level] = getLevelStats(gameId, level);
  return out;
}

function update(gameId, level, fn) {
  const data = load();
  data[gameId] = data[gameId] || {};
  const stats = { ...EMPTY(), ...(data[gameId][level] || {}) };
  fn(stats);
  data[gameId][level] = stats;
  save(data);
  return stats;
}

export function isUnlocked(gameId, level) {
  const idx = LEVELS.indexOf(level);
  if (idx <= 0) return idx === 0;
  if (getSettings().unlockAll) return true;
  // The level below must itself be open: wins from share codes and dailies can land on a locked level.
  return isUnlocked(gameId, LEVELS[idx - 1]) && getLevelStats(gameId, LEVELS[idx - 1]).won >= WINS_TO_UNLOCK;
}

export function recordStart(gameId, level) {
  update(gameId, level, (s) => {
    s.started += 1;
  });
}

// Returns { stats, isBest, unlocked } where unlocked is the newly opened level or null.
export function recordWin(gameId, level, { ms, mistakes, hints, autoCheck = true }) {
  const idx = LEVELS.indexOf(level);
  const next = LEVELS[idx + 1];
  const nextWasUnlocked = next ? isUnlocked(gameId, next) : true;
  let isBest = false;
  const stats = update(gameId, level, (s) => {
    s.won += 1;
    s.totalMs += ms;
    s.mistakes += mistakes;
    s.hints += hints;
    // Without auto-check mistakes are not counted, so such a win cannot be called perfect.
    if (autoCheck && mistakes === 0 && hints === 0) s.perfect += 1;
    if (s.bestMs === null || ms < s.bestMs) {
      isBest = s.won > 1 || s.bestMs !== null;
      s.bestMs = ms;
    }
  });
  const unlocked = next && !nextWasUnlocked && isUnlocked(gameId, next) ? next : null;
  return { stats, isBest, unlocked };
}

// Keeps the daily streak and its calendar on purpose; the picture collection goes with the statistics.
export function resetProgress() {
  Store.remove('progress');
  Store.remove('arcade');
  Store.remove('gallery');
  for (const key of Store.keys()) {
    if (key.startsWith('session:')) Store.remove(key);
  }
}
