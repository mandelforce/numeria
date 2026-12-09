// Checks that hold for every registered game and for the offline cache.
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import '../games/index.js';
import { listPuzzleGames as listGames } from '../core/registry.js';

const LEVELS = ['easy', 'medium', 'hard', 'expert'];

test('every game follows the module contract', () => {
  const games = listGames();
  assert.equal(games.length, 26);
  for (const g of games) {
    for (const key of ['id', 'name', 'icon', 'generatePuzzle', 'solve', 'GameScreen']) assert.ok(g[key], `${g.id} lacks ${key}`);
    for (const lang of ['en', 'pt-BR']) {
      for (const key of ['name', 'desc', 'rules']) assert.ok(g.strings?.[lang]?.[`${g.id}.${key}`], `${g.id} lacks ${lang} ${key}`);
    }
  }
});

test('every game: solve(puzzle) returns the stored solution, puzzle is JSON-safe', () => {
  for (const g of listGames()) {
    for (const level of LEVELS) {
      const p = g.generatePuzzle(level, 2024);
      const copy = JSON.parse(JSON.stringify(p));
      assert.deepEqual(copy, p, `${g.id} ${level} puzzle does not survive JSON`);
      assert.deepEqual(g.solve(copy), p.solution, `${g.id} ${level}`);
    }
  }
});

test('service worker precaches every app file', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const listed = new Set([...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]));
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  const files = ['app', 'core', 'components', 'screens', 'games', 'utils', 'locales', 'styles', 'icons'].flatMap(walk);
  const missing = files.filter((f) => !listed.has(f.replace(/\\/g, '/')));
  assert.deepEqual(missing, []);
});

// styles/main.css is one global sheet, so two games using the same class prefix override each
// other's rules (Magic Square once reused Minesweeper's ms- classes and broke its grid).
// A prefix may only be shared on purpose, by the games listed here.
test('games do not share CSS class prefixes by accident', () => {
  const SHARED = {
    mono: ['bullscows', 'closenumbers', 'slidepuzzle'],
    next: ['closenumbers', 'dropnumber', 'slidepuzzle', 'triples'],
    eq: ['bullscows', 'equation'], // Bulls and Cows reuses the Equation Guess keypad
    cn: ['closenumbers', 'slidepuzzle'], // Slide Puzzle reuses the Close Numbers board
    hd: ['hidato', 'magicsquare', 'sujiko'], // number chips
    kk: ['kakuro', 'sudoku'], // keypad
  };
  const users = {};
  for (const g of readdirSync('games', { withFileTypes: true }).filter((e) => e.isDirectory())) {
    for (const f of readdirSync(join('games', g.name)).filter((f) => f.endsWith('.js'))) {
      const src = readFileSync(join('games', g.name, f), 'utf8');
      for (const m of src.matchAll(/(?:class:\s*|cls\s*=\s*)[`"']([a-z]{1,4})-[a-z]/g)) (users[m[1]] ??= new Set()).add(g.name);
    }
  }
  for (const [prefix, set] of Object.entries(users)) {
    if (set.size < 2) continue;
    assert.deepEqual([...set].sort(), SHARED[prefix] || [], `class prefix "${prefix}-" is used by ${[...set].join(', ')}`);
  }
});
