// Daily puzzle, streak, and shareable puzzle codes.
// The daily puzzle is seeded from the local date, so everyone gets the same one.

import { Store } from './storage.js';
import { listGames } from './registry.js';
import { LEVELS } from './progress.js';

export const DAILY_LEVEL = 'medium';

const pad = (n) => String(n).padStart(2, '0');

// Local calendar date as YYYY-MM-DD.
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftKey(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + days));
}

function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function dailySeed(key, gameId) {
  return hash(`${key}:${gameId}`);
}

// One game per day, rotating through the registry in a stable order.
export function dailyGameId(key, ids = listGames().map((g) => g.id)) {
  return ids[hash(`game:${key}`) % ids.length];
}

// ---------- streak ----------

const EMPTY = () => ({ last: null, current: 0, best: 0 });

export function getStreak(today = dateKey()) {
  const data = { ...EMPTY(), ...Store.get('daily', {}) };
  const alive = data.last === today || data.last === shiftKey(today, -1);
  return { current: alive ? data.current : 0, best: data.best, doneToday: data.last === today };
}

export function recordDailyWin(key = dateKey(), today = dateKey()) {
  const data = { ...EMPTY(), ...Store.get('daily', {}) };
  if (data.last === key) return getStreak(today);
  data.current = data.last === shiftKey(key, -1) ? data.current + 1 : 1;
  data.best = Math.max(data.best, data.current);
  data.last = key;
  Store.set('daily', data);
  return getStreak(today);
}

// ---------- share codes ----------
// Seed param in a URL: base36 number, or "d-YYYY-MM-DD" for a daily puzzle.

export function seedParam({ seed, daily }) {
  return daily ? `d-${daily}` : Number(seed).toString(36);
}

export function parseSeedParam(param, gameId) {
  if (!param) return null;
  const m = /^d-(\d{4}-\d{2}-\d{2})$/.exec(param);
  if (m) return { seed: dailySeed(m[1], gameId), daily: m[1] };
  if (!/^[0-9a-z]{1,8}$/.test(param)) return null;
  const seed = parseInt(param, 36);
  return Number.isFinite(seed) && seed <= 0xffffffff ? { seed, daily: null } : null;
}

export function shareCode(gameId, level, param) {
  return `${gameId}-${level}-${param}`;
}

// Accepts a link containing "#/play/<game>/<level>/<seed>" or a code "<game>-<level>-<seed>".
// Returns { id, level, param } or null.
export function parseShare(text, gameIds = listGames().map((g) => g.id)) {
  const s = String(text || '').trim();
  let id, level, param;
  const link = /#\/play\/([^/]+)\/([^/]+)\/([^/?\s]+)/.exec(s);
  if (link) [, id, level, param] = link;
  else {
    const m = /^([a-z]+)-(easy|medium|hard|expert)-(.+)$/i.exec(s);
    if (!m) return null;
    [, id, level, param] = m;
    id = id.toLowerCase();
    level = level.toLowerCase();
  }
  if (!gameIds.includes(id) || !LEVELS.includes(level)) return null;
  return parseSeedParam(param, id) ? { id, level, param } : null;
}
