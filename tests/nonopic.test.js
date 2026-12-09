// Nonogram Pictures: every drawing in the library must be a unique, line-solvable nonogram.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../games/index.js';
import nonopic from '../games/nonopic/index.js';
import { PICTURES, PALETTE } from '../games/nonopic/pictures.js';
import { cluesFor, countNonogramSolutions, lineSolve } from '../games/nonogram/solver.js';
import { pictureSvg } from '../games/nonopic/gallery.js';
import { listPuzzleGames } from '../core/registry.js';
import nonogram from '../games/nonogram/index.js';

const SIZES = { easy: 5, medium: 8, hard: 10, expert: 12 };

test('library: ids are unique, drawings are square, and every letter is in the palette', () => {
  assert.equal(new Set(PICTURES.map((p) => p.id)).size, PICTURES.length);
  for (const p of PICTURES) {
    assert.equal(p.art.length, p.size, `${p.id} height`);
    for (const row of p.art) {
      assert.equal(row.length, p.size, `${p.id} width`);
      for (const ch of row) assert.ok(ch === '.' || PALETTE[ch], `${p.id} uses unknown colour ${ch}`);
    }
  }
  for (const size of Object.values(SIZES)) assert.ok(PICTURES.filter((p) => p.size === size).length >= 3, `few pictures at ${size}`);
});

test('library: every picture, plain and mirrored, is a unique nonogram that line logic solves without guessing', () => {
  for (const p of PICTURES) {
    for (const mirror of [false, true]) {
      const rows = p.art.map((r) => (mirror ? [...r].reverse().join('') : r));
      const grid = rows.join('').split('').map((ch) => (ch === '.' ? 0 : 1));
      const clues = cluesFor(grid, p.size, p.size);
      assert.equal(countNonogramSolutions(clues, p.size, p.size, 2), 1, `${p.id} (mirror ${mirror}) is not unique`);
      assert.ok(lineSolve(clues, p.size, p.size).state.every((v) => v !== -1), `${p.id} (mirror ${mirror}) needs guessing`);
      const empty = [...Array(p.size).keys()].filter((r) => !grid.slice(r * p.size, r * p.size + p.size).includes(1)).length
        + [...Array(p.size).keys()].filter((c) => !grid.some((v, i) => v && i % p.size === c)).length;
      assert.equal(empty, 0, `${p.id} has empty rows or columns`);
    }
  }
});

test('library: every picture has a name in both languages', () => {
  const pt = nonopic.strings['pt-BR'];
  for (const p of PICTURES) {
    assert.ok(nonopic.strings.en[`nonopic.pic.${p.id}`], `${p.id} en`);
    assert.ok(pt[`nonopic.pic.${p.id}`], `${p.id} pt-BR`);
  }
});

for (const level of ['easy', 'medium', 'hard', 'expert']) {
  test(`nonopic ${level}: the puzzle matches its picture and is the only solution`, () => {
    const seen = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const p = nonopic.generatePuzzle(level, seed * 7919);
      assert.equal(p.size, SIZES[level]);
      const pic = PICTURES.find((x) => x.id === p.picture);
      assert.ok(pic, 'known picture');
      seen.add(`${p.picture}:${p.mirror}`);
      const rows = pic.art.map((r) => (p.mirror ? [...r].reverse().join('') : r));
      assert.deepEqual(p.colors, rows.join('').split('').map((ch) => (ch === '.' ? '' : ch)));
      assert.deepEqual(p.solution, p.colors.map((c) => (c ? 1 : 0)));
      assert.equal(countNonogramSolutions(p.clues, p.size, p.size, 2), 1);
      assert.deepEqual(nonopic.solve(p), p.solution);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
    }
    assert.ok(seen.size >= 3, 'seeds give a variety of pictures');
  });
}

test('nonopic: same seed gives the same picture; different seeds can mirror it', () => {
  assert.deepEqual(nonopic.generatePuzzle('medium', 99), nonopic.generatePuzzle('medium', 99));
  const mirrors = new Set(Array.from({ length: 40 }, (_, k) => nonopic.generatePuzzle('easy', k * 131 + 7).mirror));
  assert.equal(mirrors.size, 2);
});

test('nonopic: pictureSvg draws one rect per filled cell and mirroring flips it', () => {
  const svg = pictureSvg(['r.', '.g']);
  assert.equal((svg.match(/<rect/g) || []).length, 2);
  assert.ok(svg.includes('x="0" y="0"') && svg.includes('x="1" y="1"'));
  assert.ok(pictureSvg(['r.', '.g'], { mirror: true }).includes('x="1" y="0"'));
});

test('nonopic: is a normal puzzle game for the daily puzzle, and its strings exist in both languages', () => {
  assert.ok(listPuzzleGames().some((g) => g.id === 'nonopic'));
  for (const lang of ['en', 'pt-BR']) for (const key of ['name', 'desc', 'rules', 'collection', 'collected', 'locked', 'new']) assert.ok(nonopic.strings[lang][`nonopic.${key}`], `${lang} ${key}`);
  assert.ok(nonogram.strings.en['nonogram.fill'] && nonogram.strings['pt-BR']['nonogram.fill'], 'the Nonogram strings it reuses exist');
});
