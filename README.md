# Numeria

Offline logic puzzles for your phone: Sudoku, Kakuro, Nonogram, Killer Sudoku, Skyscrapers, Binairo, Futoshiki, KenKen, Hitori, Light Up, Tents, Nurikabe, Slitherlink, a guess-free Minesweeper, Suguru, Hashi, Fillomino, Cross Sums, Find the Number, Hidato, Sujiko, Kakurasu, Nonogram Pictures (solve a nonogram to reveal a colour picture), Dominosa, Number Link and Magic Square, plus the endless 2048, Tens, Merge Ten, Match 4, Triples (a Threes-style slider), Tendo, Close Numbers, Number Match (the Ten Pair game) Drop the Number (drop and merge), the 24 Game, Countdown, Slide Puzzle (the 15-puzzle) Equation Guess (a Nerdle-style daily-feel game) and Bulls and Cows.

Every puzzle is generated on your device and has exactly one solution. Arcade games (2048, Tens, Merge Ten, Match 4, Triples, Tendo, Close Numbers, Number Match, Drop the Number, 24 Game, Countdown, Slide Puzzle, Equation Guess, Bulls and Cows) are endless and play for score. Plain HTML, CSS and ES modules,
with no framework and no runtime dependencies. It works in Safari on iOS 15 or later and in current
Chrome on Android, and it can be installed to the Home Screen.

## Features

- Eight games, four levels each (Easy to Expert), with endless generated puzzles
- Daily puzzle with a streak
- Share a puzzle by link or code
- Hints that explain their reasoning, undo and redo, notes, pause and auto-save
- Statistics, dark mode, high contrast, adjustable text size
- English and Brazilian Portuguese
- Works offline once loaded
- Backup and restore of your progress

## Run locally

Any static server works. Service workers (offline mode) need `localhost` or HTTPS.

```bash
python3 -m http.server 8080   # or: npm start
```

Then open http://localhost:8080. Opening `index.html` straight from disk will not work, because
browsers block ES modules on `file://`.

## Test

Needs Node 18 or later. No install step.

```bash
npm test
```

The tests check that every generated puzzle has exactly one solution at every level.

## Single-file build

```bash
npm install
npm run build:single
```

This writes `dist/numeria.html`, the whole app in one file (without offline support).

## Project layout

```
app/          bootstrap and router
screens/      home, levels, play, victory, settings, stats
components/   shared UI pieces
core/         storage, settings, progress, daily streak, backup, i18n and other shared systems
games/        one folder per game: generator, solver and screen
locales/      en.js, pt-BR.js
styles/       main.css
tests/        Node tests
```

See [CLAUDE.md](CLAUDE.md) for the architecture and the rules for contributing, including how to add a game.

## License

See [LICENSE](LICENSE).
