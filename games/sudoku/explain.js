// Names the technique behind a Sudoku hint. Pure function, no DOM.
// values: 81 numbers (0 = empty). Returns { kind, unit? } for placing `digit` at cell `i`:
//   'naked'  every other digit is ruled out by the cell's row, column and box
//   'hidden' this is the only cell in a row, column or box that can hold the digit (unit: 'row'|'col'|'box')
//   'other'  needs deeper logic (or the cell was wrong)

const row = (i) => Math.floor(i / 9);
const col = (i) => i % 9;
const box = (i) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);

function canHold(values, i, d) {
  if (values[i]) return false;
  const r = row(i), c = col(i), b = box(i);
  for (let j = 0; j < 81; j++) {
    if (values[j] === d && (row(j) === r || col(j) === c || box(j) === b)) return false;
  }
  return true;
}

// Bitmask of digits that can still go in cell i (bit d set = digit d possible), from row, column and box only.
export function candidateMask(values, i) {
  let mask = 0;
  for (let d = 1; d <= 9; d++) if (canHold(values, i, d)) mask |= 1 << d;
  return mask;
}

export function explainPlacement(values, i, digit) {
  if (values[i]) return { kind: 'other' };
  let count = 0;
  for (let d = 1; d <= 9; d++) if (canHold(values, i, d)) count++;
  if (count === 1 && canHold(values, i, digit)) return { kind: 'naked' };

  const units = [
    ['row', (j) => row(j) === row(i)],
    ['col', (j) => col(j) === col(i)],
    ['box', (j) => box(j) === box(i)],
  ];
  for (const [unit, inUnit] of units) {
    let holders = 0;
    for (let j = 0; j < 81; j++) if (inUnit(j) && canHold(values, j, digit)) holders++;
    if (holders === 1 && canHold(values, i, digit)) return { kind: 'hidden', unit };
  }
  return { kind: 'other' };
}
