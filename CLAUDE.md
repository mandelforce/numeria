# Numeria

Offline logic-puzzle web app (Sudoku, Kakuro, Nonogram, Killer Sudoku, Skyscrapers, Binairo, Futoshiki, KenKen, Hitori, Light Up, Tents, Nurikabe, Slitherlink, Minesweeper, Suguru, Hashi, Fillomino, Cross Sums, Find the Number, Hidato, Sujiko, Kakurasu, Nonogram Pictures, Dominosa, Number Link, Magic Square) for phones,
plus endless score-based arcade games (2048, Tens, Merge Ten, Match 4, Triples, Tendo, Close Numbers, Number Match, Drop the Number, 24 Game, Countdown, Slide Puzzle, Equation Guess, Bulls and Cows).
Plain HTML, CSS and native ES modules. No framework and no runtime dependencies. Hosted on GitHub
Pages and installable to the iPhone Home Screen. Every puzzle is generated in the browser and must
have exactly one solution. Arcade games are the exception: they are endless and score-based.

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
- Arcade games (`kind: 'arcade'` in the module, see the top of `core/registry.js`) run in `screens/arcade.js`,
  not `play.js`. A game is pure rules (`init`, `move`, `isOver`, `score` in `engine.js`) plus a `view.js`.
  The shell owns score and best, 3 undos, menu, auto-save, game over and stats (`core/arcade.js`).
  Every random spawn comes from the saved seed and move count (`utils/slide.js`), so resume and undo replay
  exactly. Arcade games are left out of the daily puzzle, achievements and share codes (`listPuzzleGames`).
  `components/tile-board.js` (swipe and tap input) and `utils/swipe.js` are shared by the arcade games that play on a square board (Number Match has its own scrolling board). The board edge is `--bs`, so a game can shrink it to make room.
  A tap-only tile board (onCell, no onDir) has a keyboard cursor: pass `onKey: board.onKey` from the view.
  An action can be a direction, a cell index or `[from, to]`; `act()` returns false for an illegal one.
  Give a module an optional `actions(state)` so the tests can play it. A game that ends by being solved (Slide Puzzle)
  sets `overKey` for its game-over title; the shell sets `--board-w` and `--board-h` for layouts taller than a square
  (Equation Guess and Bulls and Cows add `free-size` to the board slot and uses them).
- A puzzle game may add `onWin(puzzle)` (returns a node for the win sheet) and `LevelsExtra()` (a node under its
  levels). Nonogram Pictures uses them for its collection of revealed pictures. Its drawings live in
  `games/nonopic/pictures.js`; `tests/nonopic.test.js` checks that every drawing is a unique, line-solvable nonogram.
- `utils/arith.js` and `utils/arith-engine.js` are the exact-fraction arithmetic, solver and round engine shared by the
  24 Game and Countdown; `components/arith-view.js` is their screen. Each game only supplies `makeRound`.
- `utils/sums.js` has the digit-set and sum helpers shared by Kakuro and Killer Sudoku.
- `utils/settle.js` decides mistakes for tap-to-cycle cells (Binairo, Hitori, Light Up, Tents, Nurikabe, Kakurasu,
  Slitherlink): a step through a wrong state counts only if the player leaves the cell on it.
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

## Adding an arcade game

1. Create `games/<id>/` with `index.js` (`kind: 'arcade'`, `variants`, strings incl. `<id>.variant.<v>`,
   `<id>.variantDesc.<v>`, `<id>.extra`), `engine.js` and `view.js`. Keep the engine pure and JSON-safe.
2. Register it in `games/index.js`, add its files to `ASSETS` in `sw.js`.
3. Add engine tests to `tests/arcade.test.js` (rules, determinism, and "not over means a legal move exists").

## Adding a game

1. Create `games/<id>/` with `index.js`, `solver.js`, `generator.js`, `screen.js`.
2. Register it in `games/index.js`.
3. Add its files to `ASSETS` in `sw.js`.
4. Add `tests/<id>.test.js` checking uniqueness and clue consistency at all four levels, and
   update the game count in `tests/app.test.js`.
