# Bug hunt report: Numeria v1.17.0 (main at e4be430)

Method: `npm test` (283/283 pass), Node scripts against every generator and engine, and Playwright Chromium against
`python3 -m http.server` at 375×667, 320×568 and 768×1024, in English and pt-BR, light, dark and high contrast.
A first sweep loaded 248 routes (every game at all four levels, every levels screen and bad routes) with **no console or page errors**.
Everything below was reproduced unless it is listed under "Suspicions". Nothing on main was changed.

Regression tests that fail on v1.17.0 are in `tests/regressions/bughunt.test.js` (run `node --test tests/regressions/bughunt.test.js`;
they sit outside `tests/*.test.js` so `npm test` stays green until the fixes land).

Severity: **S1** crash or data loss · **S2** wrong behavior · **S3** cosmetic / accessibility.

## Prioritized summary

| # | Bug | Sev |
|---|-----|-----|
| B1 | Minesweeper board scrambled by Magic Square CSS (game unplayable) | S2, critical |
| B2 | Opening a shared or `#/play/<id>/<level>` link overwrites the saved game without asking | S1 |
| B3 | Daily solved across midnight is not recorded and resets the streak | S1 |
| B4 | Malformed `%` escape in the URL crashes the app to a blank screen | S1 |
| B5 | A stored JSON `null` (e.g. from a backup) crashes home, stats, levels | S1 |
| B6 | Levels unlock out of order (Hard open while Medium locked) | S2 |
| B7 | Arcade undo after Skip / failed round restores the life and the round whose answer was revealed | S2 |
| B8 | Redo after a hint replays a stale multi-cell move partially (Dominosa, Number Link, Hashi, notes) | S2 |
| B9 | Find the Number gets stuck after undoing past a hint | S2 |
| B10 | Arcade game-over sheet appears on the next screen if you leave within 450 ms | S2 |
| B11 | Merge Ten can never end, contrary to its rules | S2 |
| B12 | Tapping through an intermediate state counts a mistake (Binairo and 6 others) | S2 |
| B13 | Equation Guess, Magic Square, Countdown, pt-BR Sudoku: content overlaps the toolbar or goes off-screen | S2 |
| B14 | With auto-check off, a win with wrong entries counts as Perfect / Flawless | S2 |
| B15 | A hint can be used up without changing anything, and the badge doesn't update | S2 |
| B16 | Dark themes: error and "done" cell states have 1.2–1.7:1 contrast | S3, high impact |
| B17 | Bulls and Cows keypad keys are 33px tall | S3 |
| B18 | "Next puzzle" after a win on a locked level silently goes to the levels screen | S2 |
| B19–B26 | Smaller issues (see below) | S2/S3 |

---

## Confirmed bugs

### B1. Minesweeper board is scrambled by Magic Square's CSS — S2 (critical)
- **Repro:** open `#/play/minesweeper/easy/39u` (any size). The 8×8 board renders with 9 columns, the last one narrow, and cell 64 wraps to a 9th row; hard renders 11 columns. Mine counts no longer line up with their cells, so the game cannot be solved.
- **Expected:** an n×n grid. **Actual:** n+1 tracks, cells misplaced; Magic Square colors (`.sel`, `.err`) and font size also leak in.
- **Cause:** `games/magicsquare/screen.js:27,32` reuses `ms-board` / `ms-cell`. Its rules at `styles/main.css:2383-2432` (with an extra `0.6fr` track for the sums) come after and override Minesweeper's at `styles/main.css:1594-1633`. Introduced in e4be430.
- **Fix:** rename Magic Square's prefix (e.g. `mq-`) in its screen and CSS. Regression test: B1 in `tests/regressions/bughunt.test.js`. Consider a test that no two games share a class prefix unless intended (`cn-` and `eq-` are shared on purpose by Slide Puzzle and Bulls and Cows).

### B2. A share link or `#/play/<id>/<level>` URL silently overwrites the unfinished game — S1 (data loss)
- **Repro:** start Sudoku easy, play a move, then open `#/play/sudoku/easy/abc` (or any level route). The saved session is replaced with no confirmation.
- **Cause:** `screens/play.js:84` always calls `saveSession(newSession(...))`. Only the Enter-code flow (`openFixed` in `screens/home.js`) asks first.
- **Fix:** when a session for this game exists, show the same confirm dialog as `openFixed` before generating.

### B3. A daily started before midnight and solved after it is lost, and the streak drops to 0 — S1
- **Repro (America/Sao_Paulo, mocked Date):** 4-day streak; open the daily at 23:58, solve at 00:02. No daily win is recorded, the streak shows 0. Same if the home screen stays open past midnight (`screens/home.js:92` computes `today` once).
- **Cause:** `screens/play.js:289` records only when `session.daily === dateKey()`.
- **Fix:** also accept the previous day (record it as that day's win without breaking the streak), and recompute `today` on home when the date changes.

### B4. A malformed `%` escape crashes the router — S1
- **Repro:** cold-load `#/game/%E0%A4%A`. `URIError: URI malformed` is thrown, the app is blank, and the service-worker registration and `requestPersistence()` later in `app/main.js` never run.
- **Cause:** `app/router.js:26` calls `decodeURIComponent` without a guard.
- **Fix:** wrap it in try/catch and fall back to the home route. Regression test B4.

### B5. A stored JSON `null` or wrong-type value crashes screens or drops data — S1
- **Repro:** set `localStorage['numeria:progress'] = 'null'` and load: home, stats, levels and resume throw. Also `arcade=null`, `arcade={"merge":{"4":null}}` (home), `daily=null` (stats), `gallery=null` (Nonogram Pictures). `progress=[]` silently loses every new win.
- **Realistic trigger:** a pasted backup containing `"progress": null` imports fine and then the home screen is blank on every launch; backups write `null` for any unparsable value (`core/backup.js:38`), so this can round-trip.
- **Cause:** `core/storage.js:66-74` returns the parsed `null` instead of the fallback.
- **Fix:** in `Store.get`, return the fallback when the parsed value is `null` or not the fallback's type; skip `null`s when restoring a backup. Regression test B5.

### B6. Levels unlock out of order — S2
- **Repro:** win two medium puzzles from share codes or dailies with no easy wins. The levels screen shows easy open, **medium locked, hard open**.
- **Cause:** `core/progress.js:41-45` checks only the wins on the level below, not that the level below is itself unlocked.
- **Fix:** `return isUnlocked(gameId, LEVELS[idx-1]) && wins >= WINS_TO_UNLOCK`. Regression test B6.

### B7. Arcade undo after a revealing move restores the life and the round — S2 (score exploit)
- **Games:** 24 Game, Countdown, Equation Guess, Bulls and Cows.
- **Repro:** in 24 Game press Skip: toast "A solution: ((6 + 4) × 2) + 4", lives 3 → 2. Undo: lives 3, same numbers and target; enter the shown answer for points. Equation Guess: after 6 wrong guesses "The answer was 4+8=12", undo restores the secret with 5 guesses used; typing it scored +100.
- **Cause:** `screens/arcade.js:204-212` undoes to any of the last three states, including states before a move that revealed the answer.
- **Fix:** let a move mark itself not undoable (e.g. `last.noUndo`) and clear `session.undo` in `act()` after such a move.

### B8. Redo after a hint replays a stale move, and only part of it applies — S2
- **Repro (Dominosa):** place a wrong domino on cells 0–1, Undo, use a hint (it locks domino 1–6), Redo. Cell 0 says it is joined to 1 and cell 1 says it is joined to 6: a half domino marked as an error, and the pair list counts the wrong pair. Also reachable in Number Link, Hashi and note clearing in Sudoku and Kakuro.
- **Cause:** `hint()` commits with `record: false` (`screens/play.js:265`), so the redo stack in `core/history.js` is never cleared; the redo skips the now-locked cell and applies the rest.
- **Fix:** clear the redo stack when a hint is applied (or record hints as non-undoable moves, which also fixes B9).

### B9. Find the Number gets stuck after undoing past a hint — S2
- **Repro:** tap 1 and 2, use a hint (finds 3), tap 4, Undo twice. The target shows 3, but 1 and 3 are found and 2 is not: tapping 2 counts a mistake, tapping 3 does nothing, and another hint points at the found 3 and uses a hint. Only Redo recovers.
- **Cause:** `games/findnum/screen.js:17-18`: the next number is "count of found cells + 1".
- **Fix:** use the smallest number not yet found.

### B10. Arcade game-over sheet appears on the next screen — S2
- **Repro:** solve the Slide Puzzle and tap Back immediately. The "Solved" sheet opens over the levels screen and cannot be dismissed (it is `dismissible: false`).
- **Cause:** `screens/arcade.js:224` opens the sheet in a 450 ms `setTimeout` that `teardownGame` (`screens/arcade.js:296`) never clears.
- **Fix:** keep the timer id and clear it in `teardownGame`, or check a destroyed flag in the callback.

### B11. Merge Ten can never end — S2
- **Repro:** 300 adversarial games of 1000 moves (always the move leaving the fewest options) never reached `isOver`. The rules say "The game ends when no two equal numbers touch", so the game-over sheet never appears and Stats' Average stays "–".
- **Cause:** `games/mergeten/engine.js:70-71` copies a neighbour's value into a refilled cell whenever no move is left.
- **Fix:** decide the intent: drop the forced pair, or reword the rules (en and pt-BR) as endless.

### B12. Tapping through an intermediate state counts a mistake — S2
- **Repro:** Binairo with auto-check on: a light disc takes two taps (empty → dark → light) and the dark step counts a mistake, so a perfect touch win is impossible. Same for Hitori circle, Light Up dot, Tents grass, Nurikabe land, Kakurasu empty mark and Slitherlink cross.
- **Cause:** `games/binairo/screen.js:59-63` (`cycle`) and the tap/set functions of the other six games' `screen.js`.
- **Fix:** count a mistake only for a wrong primary mark (disc value once settled, bulb, tent, shade, line), not for the transitional state.

### B13. Play screen content overlaps the toolbar or goes off-screen — S2
CLAUDE.md requires the play screen to fit 375×667 at the largest text size.
- **Equation Guess, 6 and 8 characters, 375×667, default text:** first guess row top at 73px, above the Score/Best row bottom at 88px; last row bottom 362px, below the keypad top 356px. At 320×568 with XL text it reaches the title (24px). Cause: `.eq-rows` at `styles/main.css:2240-2253` sizes cells only by width and centers the overflow. Fix: cap the cell size by height too.
- **Magic Square, 320×568 (any text) or 375×667 XL:** board bottom 479px, toolbar top 441px; Undo, Redo, Erase and Hint are covered. Cause: `.ms-wrap` (`styles/main.css:2381`) adds the target text above a board that already fills the slot (line 2390).
- **Countdown, 320×568:** content bottom 514px (490px default text), toolbar top 437px (449px): Reset and Skip cover Undo. 24 Game overlaps 3px at 320 XL. Cause: `.ar-wrap` (`styles/main.css:2176`) has no height limit.
- **pt-BR Sudoku and Killer, 320px, text L or XL:** the page is 372px wide (341 at L) and Dica (Hint) sits at 325–371px, off-screen. Cause: `.tool-btn { flex: 1 }` (`styles/main.css:417`) lacks `min-width: 0` and "Preencher notas" doesn't wrap.

### B14. With auto-check off, a win with wrong entries counts as Perfect — S2
- **Repro:** auto-check off, enter wrong digits, fix them, win. The win sheet correctly omits "Perfect", but stats count a perfect win and the Flawless achievement unlocks.
- **Cause:** `core/progress.js:65` treats `mistakes === 0` as perfect, but `play.js` only counts mistakes with auto-check on.
- **Fix:** pass `autoCheck` into `recordWin` and require it for Perfect.

### B15. A hint is used up without changing anything — S2
- **Repro:** in the B9 state, a hint pointing at an already-found cell decrements the stored hint count but the badge still shows the old number.
- **Cause:** `screens/play.js` `hint()` (~line 264) increments `hintsUsed` before `commit()`, which returns early at line 208 when every patch lands on a locked cell and never refreshes the toolbar.
- **Fix:** drop locked-cell patches first; if none remain, show "nothing to hint" without spending a hint; always refresh the toolbar.

### B16. Dark themes: error and "done" states are unreadable — S3 (high impact)
In dark mode `--error-soft` and `--highlight-soft` are translucent; on boards whose background is `--line-strong` (light in dark mode) they become pale pink or beige under light text.
| Theme | State | Contrast |
|---|---|---|
| dark | `.err` on Binairo, Hitori, Light Up, Tents, Nurikabe | 1.43 |
| dark | `.err` on Hidato, Sujiko, Fillomino, Magic Square | 1.52 |
| dark | Fillomino `.same`, Hidato `.chain` | 1.2 |
| dark high contrast | same states | 1.18–1.71 |
| dark high contrast | Dominosa `.placed` / `.err` | 2.54 / 1.44 |
| dark high contrast | Find the Number `.err` | 2.89 |

Rules: `styles/main.css` 1200, 1441, 1480, 1530, 1568, 1742-1747, 1932, 1969-1971, 2034, 2317, 2325, 2413. Fix: opaque soft colors in dark mode, or layer them over `--surface`.

### B17. Bulls and Cows keypad keys are 33px tall — S3
- 33px at default text on every viewport, 41.7px at XL. `.eq-key { min-height: var(--key-h) }` (`styles/main.css:2276`) but `--key-h` is only set on `.eq-wrap` (line 2232); Bulls and Cows uses `.bc-wrap` (line 2365). Fix: set `--key-h: 46px` on `.bc-wrap` or on `.eq-keypad`.

### B18. "Next puzzle" after a win on a locked level silently drops you on the levels screen — S2
- **Repro:** win a hard share-code puzzle with hard locked, press Next puzzle: you land on the levels screen with no message. `screens/play.js:309`. Fix: hide or relabel the button, or show a toast.

### B19. Smaller confirmed issues
- **Arcade toasts replay on resume and undo** (S3): e.g. Close Numbers "Solved! Here is the next board." again after Quit → Continue; Equation Guess "The answer was …" again after undo. The shell clears only `last.milestone` (`screens/arcade.js:210`); views also react to `last.newRound` (`games/closenumbers/view.js:58`), `last.kind` (`components/arith-view.js:99-100`, `games/equation/view.js:104-105`, `games/bullscows/view.js:100-101`), `last.newStage` (Number Match), `last.chain` (Drop the Number). Fix: pass a replay flag to `render`.
- **Arcade Best drops after undo** (S3): Merge Ten 4×4 shows Best 20 after a move, 0 after undo, while the stored best and the menu stay 20. `screens/arcade.js:181`. Fix: display the stored best.
- **Back does nothing once after "New puzzle" / "Next puzzle"** (S3): a duplicate `#/play/<id>/resume` history entry. `screens/play.js:309`, `:378` and the arcade equivalents. Fix: navigate with `{ replace: true }`.
- **"Reset statistics and progress" keeps the daily streak, calendar, "One week" achievement and picture collection** (S2 or intended), though the dialog says it deletes all statistics. `core/progress.js:75-81`.
- **Clock going backwards resets the streak and allows solving a day twice** (S2, edge case, node-verified). `core/daily.js:47`, `:56`.
- **Killer Sudoku hints ignore cages** (S3): all three say "This one needs deeper logic" in reading order, even for a one-cell cage (easy seed 4242, r1c1, sum 9). `games/sudoku/screen.js:196-215`.
- **Contrast:** Number Link orange endpoint with white digit 2.57:1 (`DARK_TEXT` at `games/numberlink/screen.js:9` omits color 4); Kakurasu `.kr-weight` 4.06 light, 2.74 light HC, 2.05 dark HC (`styles/main.css:2074`); Cross Sums `.cs-clue.met` 4.41; dimmed done clues 1.9–2.5 (Tents, Cross Sums, Slitherlink, stats calendar future days).
- **Sheets don't trap focus** (S3): Tab leaves the pause sheet after 2–4 presses and reaches controls behind it; background not `aria-hidden`. `components/ui.js:56-119`. (Moves are blocked while paused.) Don't rely on `inert` alone (iOS 15.5).
- **Keyboard:** Find the Number cells are buttons but react only to `pointerdown` (`games/findnum/screen.js:27`); Slitherlink, Hashi, Number Link have no keyboard input; Merge Ten, Match 4, Tendo, Close Numbers, Number Match have no key handler and non-focusable cells.
- **pt-BR title "Nonograma de Imagens" clipped** at XL text (281px of text in 247px).
- **iOS 15.0–15.3:** `.segmented input:focus-visible + label` (`styles/main.css:1056`) has no fallback, so keyboard focus on settings options is invisible there.
- **Engine contract (not reachable from the UI):** 2048, Tens and Triples treat any unknown action as "down" (`utils/slide.js:13`); Close Numbers `actions()` lists swaps when `movesLeft` is 0.

### B20. Touch targets under 44px that are new or worse than the known 38–42px
Smallest cell, XL text:
| Game | 375×667 | 320×568 |
|---|---|---|
| Sudoku (all levels) | 36.4 (38.8 default text) | 25.4 |
| Killer (all levels) | 32.9 (38.1 default) | 21.9 |
| Kakuro expert | 32.4 | 22.5 |
| Nonogram expert | 19.2 | 14.8 |
| Nonogram Pictures expert | 25.5 | 19.5 |
| Binairo hard/expert | 32.2 | 23.2 |
| Tents expert | 32.2 | 26.7 |
| Futoshiki expert | 36.8 | 23.7 |
| Light Up expert | 36.1 | 30.0 |
| Equation Guess, 10 chars | 31.0 | 25.5 |
| Number Match, 9 columns | 37.2 | 31.1 |
| Drop the Number, 6 columns | 36.6 | 29.8 |

XL text shrinks Sudoku and Killer because the keypad and toolbar grow. Suguru and Fillomino keypad keys are 41.8px wide at 320. Home, levels, settings and stats have none.

## Suspicions (not verified)
- Generation time on phones: worst desktop cases (incl. uniqueness double-check) are Slitherlink expert 2.1 s (p90 0.7–1.2 s), Fillomino expert 1.65 s, Nurikabe expert 1.4 s, Suguru expert 1.28 s, Fillomino medium 1.1 s; phones are likely 3–5× slower.
- Number Link: drawing from the second end may wipe a partial path drawn from the first (code reading).
- Hidato, Sujiko, Magic Square: a hint that fixes a wrong cell may leave a number twice on the board (code reading).
- Latent fallbacks never reached: Countdown 5-number fallback `[100,75,50,25,6]` → 952 has no solution (`games/countdown/engine.js:40`); Equation 10-char fallback `'12+34=4600'` is not a valid equation (`games/equation/engine.js:82`).
- Slide Puzzle `bestExtra` keeps the maximum move count (the worst run); not displayed yet.
- `100dvh` (`styles/main.css` 110, 137, 372) has a 100vh fallback; in Safari 15.0–15.3 (not Home Screen) the play screen bottom may sit under the toolbar. Not checked on a device.
- A bad seed in a share URL silently gives a random puzzle; upper-case seeds rejected while upper-case game/level accepted; impossible daily dates like `d-2026-99-99` accepted but never recorded.
- Reduced motion: the solve sweep keeps its staggered delay (cells still change color in sequence).

## Areas covered
- **Baseline:** `npm test`; 248 routes with no console or page errors.
- **Puzzle games:** all 26 × 4 levels × 40 seeds (150 for the slowest five): solver result equals stored solution, JSON round trip, same seed same puzzle, regenerate from stored seed, clue consistency for 24 games. In the browser all 26 at easy and hard: wrong entry and mistake counter, notes/erase/keys, 3 hints checked against the solution and text, 4th refused, pause/resume, reload resume, full solve with 12 undos and 12 redos, victory, session cleared.
- **Arcade games:** all 14 games and 38 variants, ~110k random engine moves: determinism incl. JSON round trip and undo replay, over ⇔ no legal action, score monotonic, garbage actions, invariants. Browser: real input, reload resume, 3 undos, menu, new game, game over in the 13 games that can end, best and stats, variant switching.
- **Shared systems:** favorites, daily and streaks (mocked dates, year rollover, missed day, midnight), share codes, settings and persistence, i18n key diff (en and pt-BR identical key sets, placeholders match, no undefined keys), stats, achievements, unlocking, service worker `ASSETS` (190 modules + shell, nothing missing or extra; versions all 1.17.0; offline reload works), corrupted storage, bad routes, double taps, resize.
- **Layout and a11y:** 555 route × level × viewport combinations at XL text, touch targets, contrast in 4 themes, ARIA and focus, reduced motion, iOS 15 feature scan.

## Not covered
Real iOS Safari / WebKit and VoiceOver; real touch events (mouse pointer events used); medium and expert levels through the full UI flow (covered at the generator level); landscape; the "update ready" service-worker toast; backup import from a file and export download; daylight-saving midnight (code review only); color-blind and left-handed modes; the single-file build.

## Fix status (branch `claude/fix-minesweeper-css`, version 1.17.1)

All four tests in `tests/regressions/bughunt.test.js` pass on that branch. Each fix below was checked in the browser
against the original repro script, and `npm test` passes (298 tests).

| Bug | Status |
|-----|--------|
| B1 Minesweeper board | Fixed: Magic Square uses `mq-`; new test fails on any accidental shared class prefix |
| B2 Share link overwrites saved game | Fixed: asks first (same daily resumes) |
| B3 Daily across midnight | Fixed: yesterday's daily counts; home refreshes on a new day |
| B4 Malformed `%` escape | Fixed |
| B5 Stored `null` / wrong shape | Fixed in `Store.get` and backup restore; a damaged saved puzzle is dropped |
| B6 Unlock order | Fixed |
| B7 Arcade undo after a revealed answer | Fixed: undos dropped after a skipped or failed round |
| B8 Redo after a hint | Fixed: a hint clears the redo stack |
| B9 Find the Number stuck | Fixed; Enter and Space also tap a focused cell |
| B10 Game-over sheet leak | Fixed |
| B11 Merge Ten never ends | **Open: needs a decision** (make it endable, or reword the rules as endless) |
| B12 Mistake on an in-between tap state | Fixed: counted only if the cell is left on it (`utils/settle.js`) |
| B13 Overlaps on small phones | Fixed (Equation Guess, Magic Square, Countdown, 24 Game, pt-BR toolbar). Equation Guess cells are 18–20px at 320×568 |
| B14 Perfect with auto-check off | Fixed |
| B15 Hint used with no change | Fixed |
| B16 Dark-mode contrast | Fixed: opaque soft colours; Hitori selected error kept |
| B17 Bulls and Cows key height | Fixed (46px) |
| B18 Next puzzle on a locked level | Fixed: button hidden |
| B19 smaller items | Fixed: toast replays, Best after undo, Back after New/Next puzzle, clock going back, Killer cage hints, Number Link orange and both-ends drawing, Kakurasu weights, sheet focus trap (and Escape closing two stacked sheets), iOS 15.0–15.3 focus ring, engine contracts, fallback rounds, Slide Puzzle best moves, reduced-motion stagger. **Open:** "Reset statistics" keeps the daily streak and picture collection (needs a decision); keyboard input for Slitherlink, Hashi, Number Link and five arcade games; pt-BR long title ellipsis |
| B20 Small touch targets at XL text | Open (design) |
| Suspicions | Number Link both-ends drawing confirmed and fixed. Hidato/Sujiko/Magic Square duplicate after a hint: not a bug (the other copy is a flagged wrong entry). Generation time on phones: not measured on a device |
