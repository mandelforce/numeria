# Number puzzle ideas for Numeria

Research only. No game code was written. Date: 2026-12-09.

## Update: scope widened (endless and score-based games are now in)

The owner decided Numeria can include endless and score-based games such as 2048 and Threes, not only games with exactly one solution. This changes the earlier advice:

- **2048 and Threes move from "Skip" to "Build".** They are the most recognised number games on phones. Both are one-thumb swipe games.
- **Tens, Tendo / TENS!, Merge Ten, Match 4 and Close Numbers no longer need a par or move limit.** They can ship in their natural endless form: play until stuck, keep a best score.
- The "Adapt" idea (fixed board, par) stays as an optional extra: a daily "challenge" board with a fixed seed and queue is still a good fit for the daily puzzle and for sharing.
- **The shell needs an "arcade" mode.** `screens/play.js` assumes levels, a win and `isSolved()`. Score games need: a live score and best score, a game-over screen instead of victory, no mistakes counter, and stats that record best score instead of wins. Levels can map to board size or tile set. Hints become "show a good move" or are replaced by an undo allowance. This is a shell change and the main cost of the new scope, so do it once, before the first arcade game.
- `CLAUDE.md` says every puzzle has exactly one solution. That line, and the home tagline ("always one solution"), would need rewording.
- Seeded randomness keeps the daily puzzle working: the daily seed fixes the spawn sequence, so everyone plays the same game that day.

**Status: built.** The arcade shell (`screens/arcade.js`), 2048 (`games/merge/`) and Tens (`games/tens/`) are in the app. Threes, Merge Ten, Match 4, Close Numbers and Tendo can now reuse the shell; Hidato, Cross Sums and Find the Number are built too. Merge Ten and Match 4 are built on the arcade shell as well. Triples (the Threes-style slider, renamed because Threes! is a trademark) is built too. Sujiko and Kakurasu are built on the puzzle shell. Tendo (dice, with rising pressure so games end) and Close Numbers (rounds with a swap budget, each built backwards from a solved board so it is always solvable) are built on the arcade shell. Nonogram Pictures is built too (41 hand-made pixel pictures that reveal in colour, with a collection), so everything on the original shortlist is done. Number Match (Ten Pair), the most-rated number game found in a later search, is built as an arcade game too, and so are Drop the Number (drop-and-merge), the 24 Game Countdown (reach a target from a set of numbers; every round is proven solvable, and Skip shows a solution).

### Revised top 5 (replaces the order below)

1. **2048-style merge game** (with a Threes-style variant later). Biggest appeal, small game logic, and it forces the arcade-mode shell work that every later game reuses.
2. **Tens** (slide blocks, make 10 to clear). Same arcade shell, one-hand swipe.
3. **Hidato.** Best new logic puzzle, fits the shell unchanged.
4. **Find the Number (1 to 100).** Small, timed, daily-friendly.
5. **Nonogram Images.** Reuses the nonogram engine.

Cross Sums, Tendo and the rest follow. Details of each game are below and still apply.

## How this was researched

- Read `CLAUDE.md`, `games/index.js`, `core/daily.js`, `core/progress.js`, the header of `screens/play.js`, and one game module (`games/hitori/index.js`) for the pattern.
- Web searches covered "make 10" dice and slide games, merge games, and classic number logic puzzles.
- **Caveat:** searches did not find "Tendo", "Close Numbers", "Find the Number" or "Match 4" by those names. The closest hits were the TENS! dice app and the Merge/Just Get Ten family. For those four I used the rules as the owner described them. Rules for Sujiko and Kakurasu are partly from general knowledge, not a fetched source. Check them before building.

## What the shell gives us (what "fits" means)

- Levels: `easy, medium, hard, expert` (`core/progress.js`). Each unlocks after wins on the one before.
- Daily puzzle: `dailySeed(dateKey, gameId)` feeds `generatePuzzle(level, seed)`. Daily uses `medium`. Any deterministic seeded puzzle works.
- A puzzle is JSON with a `solution`. The game screen changes state only through `api.commit(patches)`, so undo/redo comes free.
- `hint()` must return patches (a correct cell, locked). Mistakes are reported through `api.commit(..., { mistake })`.
- Win = `isSolved()`.
- Shell constraint: a game must have a **finite goal** and a **provable unique solution**. Endless, score-based games do not fit as-is.

Fit rating below: **Native** = fits as is. **Adapt** = needs a goal or move limit. **Skip** = does not fit.

## Candidates

### A. Classic number logic (all Native)

**1. Hidato (Hidoku)**
- Rules: fill the grid with 1..N so each number touches the next one (8 directions; an orthogonal-only variant is easier). Some numbers are given, including 1 and N.
- Unique: yes. The solver is a simple path backtrack. The generator makes a random Hamiltonian path, then removes givens while the count stays 1.
- Phone: tap a cell, then pick a number from a keypad. A nicer one-hand mode: tap the next cell in the chain, and the app writes the next number.
- Shell: win = grid full and valid. Mistake = number that breaks the solution. Hint = reveal the next number. Undo works. Levels = grid size (5x5 up to 8x8) and fewer givens.
- Effort: **medium**.

**2. Cross Sums (Delete the numbers)**
- Rules: a grid of digits with a target sum for each row and column. Shade the digits that must go so the remaining digits add up to every target.
- Unique: yes, via backtracking, and the generator checks the count. Hitori and Kakuro are good precedents. `utils/sums.js` helps.
- Phone: tap a cell to cross it out. Very one-hand friendly.
- Shell: win = all sums match. Mistake = crossing a cell that should stay. Hint = reveal one cell. Levels = size 4x4 up to 8x8, and digit range.
- Effort: **small** (the Hitori screen is nearly the same shape).

**3. Sujiko**
- Rules: place 1..9 in a 3x3 grid. Circles at the four inner corners give the sum of the four cells around them. A few cells are given.
- Unique: yes, but the puzzle is tiny (9! = 362,880 states, so brute force is instant). Variety is limited. Fine as a quick daily.
- Phone: 3x3 board plus keypad. Large targets.
- Shell: fits all rules. Levels = how many givens and clue shapes. Larger variants (4x4 with 1..16) can add depth.
- Effort: **small**, but low replay value unless we add larger boards.

**4. Kakurasu**
- Rules: shade cells so that, in each row and column, the position numbers of shaded cells add up to the clue.
- Unique: yes, checkable. The generator keeps adding clues until the count is 1.
- Phone: tap to shade. Simple.
- Shell: fits all rules. Levels = size 5x5 up to 9x9.
- Effort: **small**. Largely similar to Cross Sums, so build one of them, not both.

### B. Casual number games

**5. Find the Number (1 to 100)**
- Rules: a grid of scattered numbers 1..N (the owner's version is up to 100). Tap them in ascending order.
- Unique: trivially, since the order is the solution. The seed fixes the layout. Difficulty comes from layout, not logic.
- Phone: the grid is dense. Tap targets at 44px limit it to roughly 7x7 = 49 numbers per screen at 375px width. For 100, use 10x10 with zoom, or split it into 1..50 plus 51..100 "pages". Mixed sizes, rotation or overlap make expert harder.
- Shell: win = reaching N. Mistake = wrong tap. Hint = highlight the next number. Undo is meaningless (tap is not reversible), so disable undo or leave it as "step back". Levels = N and clutter. Daily works: same layout, race the clock.
- Effort: **small**. A good first casual game. Weak on "logic", strong on appeal.

**6. Nonogram Images (reveal a picture)**
- Rules: solve nonograms, and the solved grid is a picture that appears. Optionally a "gallery" of unlocked images.
- Unique: needs a pixel-art library. Each image must give a unique nonogram. Fix by testing with the existing nonogram solver, and if not unique, nudge a few pixels (generator tweak).
- Phone: reuses the nonogram screen. Add a victory "reveal" animation.
- Shell: mostly a reskin of `games/nonogram/`. Levels = image size (5x5 up to 15x15). Daily = image of the day.
- Effort: **small to medium** (art library plus uniqueness fix-up). Not a new game, more a mode on the nonogram. Could also be a collection screen.

### C. Move-based "make N" games (Adapt)

**7. Match 4 (connect 4 or more of the same number)**
- Rules: move a number so that 4 or more of the same number connect.
- Adapt: as shipped it is endless. Make it a puzzle: a fixed board, a fixed move limit (par), and a goal ("connect 4 of the same in at most K moves"). A BFS/DFS solver finds the minimum K, and uniqueness is "the minimum is unique" or "only one first move works". Generator: start from a solved state and make K reverse moves. Reverse-play generation is the standard trick.
- Phone: drag a tile, or tap tile then tap destination. Fine.
- Shell: win = goal met within K moves. Mistake = none (use the move counter). Hint = first move of the optimal line. Undo native. Levels = K and board size.
- Effort: **medium**.

**8. Close Numbers (every number touches a matching tile)**
- Rules: move tiles so every number touches a tile with the same number.
- Adapt: same as Match 4. Fixed board, slides, goal state, move limit. Uniqueness of the *goal arrangement* is weak (many solved layouts exist), so define the win as "satisfied within K moves" and show par. Verify with a solver that K is minimal.
- Phone: drag or tap-tap. Compact.
- Shell: as Match 4. Share one engine with it ("tile-slide puzzle").
- Effort: **medium** (shares work with #7; build them together, or only one).

**9. Tens (slide blocks, make exactly 10 in a row or column to clear)**
- Rules: slide numbered blocks. Exactly 10 in a line clears it. Play as long as possible.
- Adapt: the score-based form does not fit. Options: (a) **"Clear the board in K moves"** with a generated board built backwards; (b) **"Clear N lines"**; (c) keep the endless mode as a separate, non-ranked "Arcade" screen with no uniqueness claim.
- Phone: swipe to slide all blocks. Best of the group for one hand.
- Shell: (a) fits win/hint/undo well. Hint = first move from the solver. Levels = board size and K.
- Effort: **medium** for puzzle mode, plus **small** for the endless mode.

**10. Tendo / TENS! (place dice so a row or column adds to 10)**
- Rules: drag dice onto the board. A row or column with pips summing to 10 clears. Endless in the original app.
- Adapt: give a fixed seed and a fixed dice queue, with the goal "clear the board" or "score S in the queue". A solver (search over placements) proves a solution exists. Uniqueness of the *line of play* is not realistic, so say "solvable, with par" in the UI rather than "unique".
- Phone: drag from a tray at the bottom with the thumb. The tray is within reach.
- Shell: win = goal. Hint = a good placement. Undo fine. Levels = board size, queue length, blockers.
- Effort: **medium to large** (drag UI, animations, search solver).

**11. Merge Ten / Just Get Ten (merge equal numbers up to 10)**
- Rules: tap a group of equal adjacent numbers and they merge into the next number. Make a 10.
- Adapt: "reach 10 within K taps" with a fixed board. BFS solver. Same engine family as #9.
- Effort: **small to medium**.

### Now in scope (was Skip)

**12. 2048 and Threes**
- Rules: swipe to slide all tiles; equal tiles merge (2048: 2+2=4; Threes: 1+2=3 then equal tiles double). A new tile spawns each move. Game over when no move is left.
- Endless and score-based, with random spawns. The seed fixes the spawn sequence, so daily and shared games work.
- Phone: swipe anywhere. The best one-hand game on the list.
- Shell: needs the arcade mode described above. Undo can stay (limited). Levels = board size (4x4, 5x5, 6x6) or target tile.
- Effort: **small** for the game, **medium** for the arcade shell.

## Which ones do not fit the "exactly one solution" rule

| Game | Why | Adaptation |
|---|---|---|
| Tens | endless, score | board built by reverse play, goal in K moves |
| Tendo / TENS! | endless, score | fixed dice queue, solver-proven, show par |
| Match 4 | endless | fixed board, K-move goal, minimum K by solver |
| Close Numbers | many goal layouts | win condition, not a layout; K-move par |
| Merge Ten | endless | reach 10 in K taps |
| Find the Number | solution is trivially unique | fine as is (order is the solution) |
| 2048 / Threes | random spawns | skip |

For all "Adapt" games: a puzzle stores `board`, `K`, and `solution` (move list), and `generatePuzzle` must prove with a solver that no shorter line exists. That keeps the CLAUDE.md rule honest ("exactly one solution" becomes "the stated par is the proven minimum"). The owner should confirm that wording is acceptable.

## Recommended top 5, in order

1. **Hidato.** The best match with what Numeria already does: unique, provable, one-hand friendly, and it is a number puzzle most players know. Medium effort, and the generator is a clean idea (random path, then remove givens).
2. **Find the Number (1 to 100).** Small effort and it was on the owner's list. It brings in casual players, and the daily seed works as is. Resolve the phone density problem first (pages or zoom).
3. **Cross Sums.** Small effort, close to Hitori and Kakuro code, provable uniqueness. Choose it over Kakurasu (same family) and Sujiko (too small to replay).
4. **Nonogram Images.** The nonogram engine exists, so most of the work is an image library and the reveal. Visible reward; good for retention.
5. **Tens as a "Clear the board" puzzle (with Merge Ten as a follow-up on the same engine).** This is the first slide/merge game, and it opens a whole family (Match 4, Close Numbers). Build it after the four above so the move-puzzle pattern (reverse-play generator, BFS solver, par) is designed once, with a prototype in hand.

Why this order: 1 to 4 need no change to the shell. 5 is the first game that stretches the "unique solution" rule, so it comes last and needs the owner's decision on par wording. Tendo is the highest effort and the most rule-bending, so it is not in the top 5.

## Open questions for the owner

- Is "proven minimum moves (par)" acceptable as the uniqueness rule for move-based puzzles?
- Should an unranked endless "Arcade" mode exist (for Tens, Tendo), outside levels and daily?
- Hidato: allow diagonals (classic) or orthogonal only (easier on phones)?

## Sources

- [TENS! (App Store)](https://apps.apple.com/us/app/tens/id1248859635) and [TENS! Switch review](https://www.thesixthaxis.com/?p=371326) for the dice "make 10" game
- [Just Get Ten Puzzle](https://apps.apple.com/us/app/-/id1552555243), [Merge the Numbers](https://apps.apple.com/py/app/merge-the-numbers-brain-puzzle/id1600668215?l=en-GB), [Threes! Freeplay](https://apps.apple.com/au/app/threes-freeplay/id976851174) for the merge family
- [Hidato (Wikipedia)](https://Www.wikipedia.org/wiki/Hidato), [Puzzle Genius Hidato](https://puzzlegenius.org/hidato/)
- [Sujiko (Wikipedia)](https://en.wikipedia.org/wiki/Sujiko), [Cross sum (Wikipedia)](https://www.wikipedia.org/wiki/Cross_sum)
- [Types of number puzzles](https://www.sudokuonline.io/tips/types-of-number-puzzles)

## Later additions

Slide Puzzle (the 15-puzzle; a scramble of the finished board, scored by moves against the minimum) and Equation Guess (a Nerdle-style hidden equation, six guesses, three lives) were suggested as the next best fits and are built as arcade games. Dominosa and Number Link followed as puzzle games with proven-unique grids. Still unbuilt: Sudoku variants (Mini, Jigsaw, Diagonal), Bulls and Cows.
