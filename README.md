# Numeria

Five logic puzzles in one offline web app: Sudoku, Kakuro, Nonogram, Killer Sudoku and Skyscrapers.
Plain HTML, CSS and ES modules. No build step and no runtime dependencies.

Version 1.0.0. All five games are complete, in English and Brazilian Portuguese.
Runs in Safari on iOS 15 or later and in current Chrome on Android.

## Run locally

Any static server works. Service workers (offline mode) need `localhost` or HTTPS.

```bash
cd numeria
python3 -m http.server 8080        # or: npm start
# open http://localhost:8080
```

Opening `index.html` directly from disk will not work, because browsers block ES modules on `file://`.

## Test

Needs Node 18 or later. No `npm install` needed for the tests.

```bash
npm test            # runs node --test tests/*.test.js
```

The tests generate puzzles at every level and check, with an exhaustive solver, that each has exactly
one solution and that every clue or cage matches the solution. `tests/app.test.js` checks every
registered game against the module contract (including both languages), that each puzzle survives
saving, and that the service worker precaches every app file, so offline play cannot silently break.
GitHub runs the same tests on every push (`.github/workflows/test.yml`).

## Move to GitHub

The project folder is already a git repository with its history.

1. On github.com, create a new empty repository named `numeria`. Do not add a README, license or
   .gitignore, so the first push has nothing to merge.
2. In a terminal, inside the `numeria` folder:

   ```bash
   git remote add origin https://github.com/<your-user>/numeria.git
   git push -u origin main
   ```

3. On GitHub: Settings → Pages → Build and deployment → Source: "Deploy from a branch" →
   Branch `main`, folder `/ (root)` → Save.
4. After a minute the game is live at `https://<your-user>.github.io/numeria/`.
   The Actions tab shows the test run for each push.

## Work on it with Claude Code

1. Install Claude Code (macOS, Linux or WSL):

   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```

   On Windows PowerShell: `irm https://claude.ai/install.ps1 | iex`. With Homebrew:
   `brew install --cask claude-code`. Check with `claude --version`.
2. Start it inside the project and sign in with your Claude account when asked:

   ```bash
   cd numeria
   claude
   ```

3. `CLAUDE.md` in this folder is read at the start of every session. It explains the architecture
   and the rules for changes (undo-safe moves, both languages, the offline file list, version bumps,
   running the tests), so you can ask for changes directly, for example
   "add a Hint counter to the stats screen" or "make Kakuro Expert 10×10".
4. Claude Code can commit and push for you ("commit these changes and push"). Each push to `main`
   updates the GitHub Pages site.

Claude Code also runs on the web at claude.ai/code, where it works directly on a GitHub repository,
and as a desktop app or in VS Code and JetBrains IDEs.

## Deploying an update

1. Make the change and run `npm test`.
2. Bump `CACHE_VERSION` in `sw.js`, `APP_VERSION` in `core/version.js` and `version` in `package.json`.
3. Commit and push. Players who have the app open see "A new version is ready" with a Reload button.

## Add to iPhone Home Screen

1. Open the GitHub Pages URL in Safari and wait for the home screen to load once.
2. Tap Share → Add to Home Screen.
3. Launch it from the icon. It runs full screen and works in airplane mode.

The Home Screen app keeps its own progress, separate from the Safari tab.

## Single-file build

`npm install` once, then `npm run build:single` writes `dist/numeria.html`: the whole app in one file,
without the service worker. This is the version published as a Claude artifact.

## Final checklist

Automated, already passing:

- [x] `npm test`: 27 tests, every game and level, uniqueness, clue consistency, contract, offline file list
- [x] Every game played to victory in a browser, with resume after reload
- [x] About 1,100 random actions across all games, then undo of everything returns each board to its
      start (hinted cells excepted), with no console errors
- [x] All five games fit a 375×667 screen at the largest text size without sideways scrolling
- [x] Pause hides the board, restart clears entries and timer, language switch mid-game resumes
      the same puzzle, reset clears progress and saved games

Manual, on your phone (these need real devices):

- [ ] iPhone Safari: open the site, play a few moves, close the tab, reopen: the game resumes
- [ ] Add to Home Screen, turn on airplane mode, launch from the icon: home screen and a new puzzle load
- [ ] Haptics: a tick on cell taps (iOS 18 or later; Android always)
- [ ] Nonogram: long-press marks ✕ and dragging does not scroll the page
- [ ] Safe areas: nothing hides under the notch or the home indicator in Home Screen mode
- [ ] Expert Killer Sudoku generates in a few seconds at most on your phone
- [ ] Dark mode and high contrast follow the setting and the system theme
- [ ] Android Chrome: install from the menu and repeat the offline check

## How puzzles are made

- Sudoku: a random full grid, then clues are removed in symmetric pairs while the puzzle keeps exactly
  one solution. Easier levels must stay solvable with simple techniques; harder ones must not be.
- Kakuro: a random symmetric pattern with capped run lengths, a random digit fill, then clues from the
  fill. A human-style solver runs on the clues; while it gets stuck, the generator changes digits in
  the cells it cannot reach (hill climbing) until every cell can be deduced. Full deduction proves the
  solution is unique, and the exhaustive solver double-checks it.
- Nonogram: random noise smoothed into blobs, then an exact line solver (each row and column solved
  on its own, repeated). While it cannot finish, the generator flips cells it cannot decide. Harder
  levels must need more passes, and Expert lines have at most 4 clue numbers so they stay readable.
- Killer Sudoku: a random full grid cut into small cages, made unique, then neighbouring cages are
  merged one pair at a time while the puzzle stays unique (like removing Sudoku clues). Uniqueness is
  checked by a propagation solver: eliminations, hidden singles, and cage sums filtered against each
  cage's possible digit sets. No given digits.
- Skyscrapers: a random Latin square with all edge clues, then clues are removed while the puzzle stays
  solvable by logic alone. The logic tries every ordering of a row or column against its clues. Expert
  7×7 puzzles usually start with 1 to 4 heights filled in.

| Level  | Sudoku clues | Kakuro grid | Nonogram grid | Killer cages (largest) | Skyscrapers grid |
|--------|--------------|-------------|---------------|------------------------|------------------|
| Easy   | 37-38        | 6×6         | 8×8           | 36 (3 cells)           | 4×4, 11 clues    |
| Medium | 31-32        | 7×7         | 10×10         | 30 (4 cells)           | 5×5, 12 clues    |
| Hard   | 26-27        | 8×8         | 12×12         | about 26 (5 cells)     | 6×6, minimal     |
| Expert | 23-26        | 9×9         | 15×15         | about 24 (6 cells)     | 7×7, minimal     |

## Controls

- Sudoku, Kakuro, Killer Sudoku and Skyscrapers: tap a cell, then a number. Notes toggles pencil
  marks. Keyboard: digits, arrows, N for notes, Backspace to erase.
- Nonogram: tap to fill, long-press to mark ✕, drag along a row or column to fill or mark a stretch
  (one undo step). The Fill / Mark switch changes what a tap does. Keyboard: arrows, Space to fill,
  X to mark.
- Everywhere: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, P or Esc to pause. The pause sheet has the rules.

## Folder structure

```
index.html              entry point, iOS and PWA meta tags
manifest.webmanifest    install metadata and icons
sw.js                   service worker, precaches every file for offline use
CLAUDE.md               project guide read by Claude Code
app/                    main.js (bootstrap), router.js (hash routes)
screens/                home, levels, play (shared game shell), victory, settings, stats
components/             ui.js (top bar, sheets, toasts, switches), keypad.js, icons.js
core/                   registry, storage, settings, theme, haptics, timer, history,
                        i18n, progress (stats and unlocking), session (auto-save)
games/                  index.js (registers games), one folder per game
locales/                en.js, pt-BR.js
utils/                  dom.js, random.js (seeded RNG), sums.js (digit sets for sum puzzles)
styles/main.css         theme tokens and all styles
icons/                  app icons
scripts/                build-single-file.mjs
tests/                  Node tests
.github/workflows/      test run on every push
```

## Adding a game

1. Create `games/<name>/index.js` exporting:

```js
export default {
  id: 'mygame',
  name: 'My Game',
  icon: '<svg viewBox="0 0 48 48">…</svg>',
  strings: { en: { 'mygame.name': '…', 'mygame.desc': '…', 'mygame.rules': '…' }, 'pt-BR': { … } },
  generatePuzzle(level, seed) { /* return a JSON puzzle with a unique solution and a `solution` field */ },
  solve(puzzle) { /* return the solution or null */ },
  GameScreen(ctx) { /* return a controller, see screens/play.js */ },
};
```

2. Add `registerGame(mygame)` in `games/index.js`.
3. Add the new files to `ASSETS` in `sw.js`.
4. Add a test file and update the game count in `tests/app.test.js`.

The shared play screen gives every game the timer, mistakes, 3 hints, undo and redo, pause,
auto-save, victory screen and stats. The full controller contract is documented at the top of
`screens/play.js`.

## Notes

- Storage: `core/storage.js` exposes the React Native AsyncStorage API (`getItem`, `setItem`,
  `removeItem`, `getAllKeys`, `multiRemove`, `clear`) on top of localStorage, plus synchronous
  JSON helpers so the game is saved even when iOS closes the page abruptly.
- Haptics: Android uses the vibration API. iPhone gets haptics only on iOS 18 or later.
- Unlocking: winning 2 puzzles on a level unlocks the next. Settings → "Unlock all levels" skips this.
- Puzzle generation runs on the main thread behind a loading screen. Expert Killer Sudoku is the
  slowest, about 0.5 s on a laptop and likely 1 to 3 s on a phone. Moving generation into a Web
  Worker would be the next step if that feels slow.
