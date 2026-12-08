// Game registry.
// A game module is a plain object:
// {
//   id: 'sudoku',                       unique, used in URLs and storage keys
//   name: 'Sudoku',                     fallback name (localized via '<id>.name')
//   icon: '<svg>…</svg>',               small square SVG string
//   strings: { en: {...}, 'pt-BR': {...} }   optional game texts
//   generatePuzzle(level, seed?) -> puzzle   JSON-serializable, unique solution
//   solve(puzzle) -> solution | null
//   GameScreen(ctx) -> controller        see screens/play.js for the contract
// }
// To add a game: create /games/<name>/index.js and add one line to /games/index.js.

import { addStrings, t, has } from './i18n.js';

const games = new Map();
const REQUIRED = ['id', 'name', 'icon', 'generatePuzzle', 'solve', 'GameScreen'];

export function registerGame(mod) {
  const missing = REQUIRED.filter((key) => mod[key] === undefined);
  if (missing.length) {
    throw new Error(`Game module "${mod.id || '?'}" is missing: ${missing.join(', ')}`);
  }
  if (games.has(mod.id)) throw new Error(`Game "${mod.id}" is already registered`);
  if (mod.strings) addStrings(mod.strings);
  games.set(mod.id, mod);
  return mod;
}

export function getGame(id) {
  return games.get(id) || null;
}

export function listGames() {
  return [...games.values()];
}

export function gameName(game) {
  const key = `${game.id}.name`;
  return has(key) ? t(key) : game.name;
}
