// One saved, unfinished game per game type (auto-save and resume).

import { Store } from './storage.js';

const SESSION_VERSION = 1;
const key = (gameId) => `session:${gameId}`;

export function loadSession(gameId) {
  const s = Store.get(key(gameId));
  if (!s || s.v !== SESSION_VERSION || s.gameId !== gameId || !s.puzzle) return null;
  return s;
}

export function saveSession(session) {
  Store.set(key(session.gameId), { ...session, v: SESSION_VERSION, updated: Date.now() });
}

export function clearSession(gameId) {
  Store.remove(key(gameId));
}

export function newSession(gameId, level, puzzle) {
  return {
    v: SESSION_VERSION,
    gameId,
    level,
    puzzle,
    state: null,
    elapsed: 0,
    mistakes: 0,
    hintsUsed: 0,
    history: null,
    created: Date.now(),
  };
}
