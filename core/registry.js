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
//
// A puzzle game may also set onWin(puzzle) -> node|null (called when solved; the node is shown on the win sheet)
// and LevelsExtra() -> node (shown on its level screen). Nonogram Pictures uses both for its collection.
//
// Arcade games (endless, score-based, e.g. 2048) set kind: 'arcade' and have no generatePuzzle or solve:
// {
//   id, name, icon, strings, kind: 'arcade',
//   variants: ['4', '5', '6'],          board choices; labels come from '<id>.variant.<v>'
//   init(variant, seed) -> state        JSON-safe; the seed fixes every random spawn
//   move(state, action) -> state|null   pure; action is JSON (a direction, a cell index...); null when it changes nothing
//   actions(state) -> action[]          optional; every legal action, used by tests
//   isOver(state) -> boolean
//   score(state) -> number              extra(state) -> number (e.g. biggest tile), label '<id>.extra'
//   timeLimit(variant) -> seconds       optional; a variant with a limit ends when the clock runs out (Merge Ten timed)
//   extraLow: true                      when a smaller extra is better (Slide Puzzle moves); only finished runs count
//   overKey: i18n key for the game-over title when the game ends by being solved (default 'arcade.over')
//   GameView({ boardEl, api, act, variant }) -> { render(state), onKey(e), destroy() }
//     render gets state.last.replay = true when the state is shown again (resume, undo): no toasts then.
//   A move whose state.last.kind is 'skip' or 'failed' shows the answer, so the shell drops the undos before it.
// }
// See screens/arcade.js for the shell that runs them.
// To add a game: create /games/<name>/index.js and add one line to /games/index.js.

import { addStrings, t, has } from './i18n.js';

const games = new Map();
const REQUIRED = ['id', 'name', 'icon', 'generatePuzzle', 'solve', 'GameScreen'];
const REQUIRED_ARCADE = ['id', 'name', 'icon', 'variants', 'init', 'move', 'isOver', 'score', 'GameView'];

export function registerGame(mod) {
  const missing = (mod.kind === 'arcade' ? REQUIRED_ARCADE : REQUIRED).filter((key) => mod[key] === undefined);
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

export const isArcade = (game) => !!game && game.kind === 'arcade';

// Games with levels, hints and one solution: used for the daily puzzle, achievements and share codes.
export function listPuzzleGames() {
  return listGames().filter((g) => !isArcade(g));
}

export function listArcadeGames() {
  return listGames().filter(isArcade);
}

export function gameName(game) {
  const key = `${game.id}.name`;
  return has(key) ? t(key) : game.name;
}
