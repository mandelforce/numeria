// Daily puzzle, streak, and shareable puzzle codes.
// The daily puzzle is seeded from the local date, so everyone gets the same one.

import { Store } from './storage.js';
import { listPuzzleGames } from './registry.js';
import { LEVELS } from './progress.js';

export const DAILY_LEVEL = 'medium';

const pad = (n) => String(n).padStart(2, '0');

// Local calendar date as YYYY-MM-DD.
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shiftKey(key, days) {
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
export function dailyGameId(key, ids = listPuzzleGames().map((g) => g.id)) {
  return ids[hash(`game:${key}`) % ids.length];
}

// ---------- streak ----------

const EMPTY = () => ({ last: null, current: 0, best: 0, days: {} });
const MAX_DAYS = 800; // about two years of history

export function getStreak(today = dateKey()) {
  const data = { ...EMPTY(), ...Store.get('daily', {}) };
  // last can be after today when the clock went back (travel west, a changed clock): keep the streak.
  const alive = !!data.last && data.last >= shiftKey(today, -1);
  return { current: alive ? data.current : 0, best: data.best, doneToday: data.last === today || !!data.days?.[today] };
}

// Returns the streak plus newBest: true when this win set a longer streak than ever before (and it is 2 or more).
export function recordDailyWin(key = dateKey(), today = dateKey()) {
  const data = { ...EMPTY(), ...Store.get('daily', {}) };
  if (data.last === key || data.days?.[key]) return { ...getStreak(today), newBest: false };
  if (data.last && key < data.last) {
    // An earlier day solved after a later one (the clock went back): mark it, the streak stays.
    data.days = { ...(data.days || {}), [key]: 1 };
    Store.set('daily', data);
    return { ...getStreak(today), newBest: false };
  }
  const oldBest = data.best;
  data.current = data.last === shiftKey(key, -1) ? data.current + 1 : 1;
  data.best = Math.max(data.best, data.current);
  data.last = key;
  data.days = { ...(data.days || {}), [key]: 1 };
  const keys = Object.keys(data.days).sort();
  if (keys.length > MAX_DAYS) for (const old of keys.slice(0, keys.length - MAX_DAYS)) delete data.days[old];
  Store.set('daily', data);
  return { ...getStreak(today), newBest: data.current > oldBest && data.current >= 2 };
}

// Days solved so far: { total, set: Set of YYYY-MM-DD }.
export function getSolvedDays() {
  const days = Store.get('daily', {}).days || {};
  const keys = Object.keys(days);
  return { total: keys.length, set: new Set(keys) };
}

// Weeks of a month for a calendar. weekStart: 0 = Sunday first, 1 = Monday first.
// Each cell is null (padding) or { day, key, solved, isToday, isFuture }.
export function monthGrid(year, month, solved = new Set(), today = dateKey(), weekStart = 0) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() - weekStart + 7) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells = Array(lead).fill(null);
  for (let day = 1; day <= count; day++) {
    const key = dateKey(new Date(year, month, day));
    cells.push({ day, key, solved: solved.has(key), isToday: key === today, isFuture: key > today });
  }
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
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
export function parseShare(text, gameIds = listPuzzleGames().map((g) => g.id)) {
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
