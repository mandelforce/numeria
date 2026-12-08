// Names the reasoning behind a Nonogram hint. Pure function, no DOM.
// known: n*n array of -1 unknown / 0 empty / 1 filled, from the player's correct entries.
// Returns { kind, unit, clue } for a cell that must be filled:
//   'overlap' the clue fits its row (or column) so that this cell is filled however it slides
//   'line'    with what is already known in the row (or column), the clue fits only one way here
//   'other'   needs both directions together

import { solveLine } from './solver.js';

export function explainNonogram(clues, n, known, i) {
  const r = Math.floor(i / n);
  const c = i % n;
  const lines = [
    { unit: 'row', clue: clues.rows[r], cells: Array.from({ length: n }, (_, k) => known[r * n + k]), at: c },
    { unit: 'col', clue: clues.cols[c], cells: Array.from({ length: n }, (_, k) => known[k * n + c]), at: r },
  ];
  for (const { unit, clue, cells, at } of lines) {
    const blank = solveLine(clue, new Array(n).fill(-1));
    if (blank && blank[at] === 1) return { kind: 'overlap', unit, clue: clue.join(' ') };
  }
  for (const { unit, clue, cells, at } of lines) {
    const res = solveLine(clue, cells);
    if (res && res[at] === 1) return { kind: 'line', unit, clue: clue.join(' ') };
  }
  return { kind: 'other' };
}
