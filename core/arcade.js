// Score statistics for arcade games, kept apart from puzzle progress.
// Stored under 'arcade': { [gameId]: { [variant]: { started, finished, best, totalScore, bestExtra } } }

import { Store } from './storage.js';

const EMPTY = () => ({ started: 0, finished: 0, best: 0, totalScore: 0, bestExtra: 0 });

function update(gameId, variant, fn) {
  const data = Store.get('arcade', {});
  data[gameId] = data[gameId] || {};
  const stats = { ...EMPTY(), ...(data[gameId][variant] || {}) };
  const result = fn(stats);
  data[gameId][variant] = stats;
  Store.set('arcade', data);
  return result;
}

export function getArcadeStats(gameId, variant) {
  return { ...EMPTY(), ...(Store.get('arcade', {})[gameId]?.[variant] || {}) };
}

// Best score across every board of a game (for the home screen).
export function getArcadeBest(gameId) {
  return Math.max(0, ...Object.values(Store.get('arcade', {})[gameId] || {}).map((s) => s?.best || 0));
}

export function recordArcadeStart(gameId, variant) {
  update(gameId, variant, (s) => {
    s.started += 1;
  });
}

// Keeps the best score current while playing, so quitting a great run still counts.
export function noteArcadeScore(gameId, variant, score, extra = 0, extraLow = false) {
  update(gameId, variant, (s) => {
    if (score > s.best) s.best = score;
    if (!extraLow && extra > s.bestExtra) s.bestExtra = extra;
  });
}

// Returns { isBest } where isBest is true when this run beat an earlier best (not on the first run).
export function recordArcadeEnd(gameId, variant, { score, extra = 0, previousBest, extraLow = false }) {
  return update(gameId, variant, (s) => {
    s.finished += 1;
    s.totalScore += score;
    if (score > s.best) s.best = score;
    // extraLow: a smaller extra is better (Slide Puzzle moves), so keep the lowest finished run
    if (extraLow ? !s.bestExtra || extra < s.bestExtra : extra > s.bestExtra) s.bestExtra = extra;
    return { isBest: score > 0 && score > previousBest && previousBest > 0, stats: { ...s } };
  });
}
