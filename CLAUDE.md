# Numeria

Offline logic-puzzle web app (Sudoku, Kakuro, Nonogram, Killer Sudoku, Skyscrapers, Binairo, Futoshiki, KenKen, Hitori, Light Up, Tents, Nurikabe, Slitherlink, Minesweeper, Suguru, Hashi, Fillomino) for phones.
Plain HTML, CSS and native ES modules. No framework and no runtime dependencies. Hosted on GitHub
Pages and installable to the iPhone Home Screen. Every puzzle is generated in the browser and must
have exactly one solution.

## Commands

- Run locally: `python3 -m http.server 8080` (or `npm start`), open http://localhost:8080
- Test: `npm test` (Node 18+, no install needed). Must pass before committing.
- Single-file build for sharing or a Claude artifact: `npm install` once, then `npm run build:single`
  writes `dist/numeria.html`.

## Architecture

- `app/main.js` boots the app; `app/router.js` is a hash router (`#/game/sudoku`, `#/play/sudoku/resume`).
- `screens/play.js` is the shared play shell. It owns the timer, mistakes, 3 hints, undo and redo,
  pause, auto-save and victory. The GameScreen contract is documented at the top of that file.
- `core/` holds shared systems: registry, storage (AsyncStorage-style API over localStorage),
  settings, theme, haptics, timer, history, i18n, progress (stats and unlocking), session.
- `games/<id>/` is one folder per game: `index.js` (module with id, name, icon, strings,
  generatePuzzle, solve, GameScreen), `solver.js`, `generator.js`, `screen.js`.
  Killer Sudoku reuses `createSudokuScreen` from `games/sudoku/screen.js`.
- `utils/sums.js` has the digit-set and sum helpers shared by Kakuro and Killer Sudoku.
- `styles/main.css` holds all styles. Colors are tokens on `:root`, overridden for
  `data-theme="dark"` and `data-contrast="high"`.

## Rules for changes

- Cells in game state are immutable snapshots. Change them only through `api.commit(patches)` with
  `{ i, before, after }`, so undo and redo keep working. Cells with `fixed` or `locked` never change.
- Every user-facing string goes through `t()` and needs both `en` and `pt-BR`. Shared strings live
  in `locales/`; game strings live in the game's `index.js` under `strings`.
- A puzzle object must survive `JSON.stringify` (it is saved to storage) and include `solution`.
- Generators must prove uniqueness with the game's solver; `generatePuzzle` double-checks it.
  Keep generation fast on phones (target under 1 s, worst case a few seconds).
- When adding or renaming any file the app loads, add it to `ASSETS` in `sw.js`.
  `tests/app.test.js` fails if a file is missing.
- When deploying a change, bump `CACHE_VERSION` in `sw.js`, `APP_VERSION` in `core/version.js`
  and `version` in `package.json` together.
- Target Safari on iOS 15 and later: avoid `:has()` and other very new CSS or JS features.
- Touch targets stay at least 44px; the play screen must fit a 375×667 phone at the largest text size.

## Adding a game

1. Create `games/<id>/` with `index.js`, `solver.js`, `generator.js`, `screen.js`.
2. Register it in `games/index.js`.
3. Add its files to `ASSETS` in `sw.js`.
4. Add `tests/<id>.test.js` checking uniqueness and clue consistency at all four levels, and
   update the game count in `tests/app.test.js`.
