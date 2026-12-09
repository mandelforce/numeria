// Achievements are derived from stored progress and the daily streak, so nothing extra is saved.

import { Store } from './storage.js';
import { listPuzzleGames } from './registry.js';
import { LEVELS } from './progress.js';

// Each rule: id (also the i18n key suffix), test(totals) -> boolean, goal/value for a progress bar (optional).
export const ACHIEVEMENTS = [
  { id: 'first', goal: 1, value: (s) => s.won },
  { id: 'ten', goal: 10, value: (s) => s.won },
  { id: 'fifty', goal: 50, value: (s) => s.won },
  { id: 'perfect', goal: 1, value: (s) => s.perfect },
  { id: 'perfectTen', goal: 10, value: (s) => s.perfect },
  { id: 'allGames', goal: (s) => s.gameCount, value: (s) => s.gamesWon },
  { id: 'expert', goal: 1, value: (s) => s.expertWon },
  { id: 'streak7', goal: 7, value: (s) => s.bestStreak },
];

export function computeTotals(progress = Store.get('progress', {}), daily = Store.get('daily', {}), gameIds = listPuzzleGames().map((g) => g.id)) {
  const totals = { gameCount: gameIds.length, won: 0, perfect: 0, gamesWon: 0, expertWon: 0, bestStreak: daily.best || 0 };
  for (const id of gameIds) {
    let gameWon = 0;
    for (const level of LEVELS) {
      const s = progress[id]?.[level];
      if (!s) continue;
      gameWon += s.won || 0;
      totals.perfect += s.perfect || 0;
      if (level === 'expert') totals.expertWon += s.won || 0;
    }
    totals.won += gameWon;
    if (gameWon > 0) totals.gamesWon += 1;
  }
  return totals;
}

export function getAchievements(totals = computeTotals()) {
  return ACHIEVEMENTS.map((a) => {
    const goal = typeof a.goal === 'function' ? a.goal(totals) : a.goal;
    const value = Math.min(goal, a.value(totals));
    return { id: a.id, goal, value, done: goal > 0 && value >= goal };
  });
}
