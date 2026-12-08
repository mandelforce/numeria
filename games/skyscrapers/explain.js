// Names the reasoning behind a Skyscrapers hint. Pure function, no DOM.
// values: n*n heights from the player's correct entries (0 = empty). Returns { kind }:
//   'naked'  every other height already appears in the cell's row or column
//   'hidden' this is the only cell in its row (or column) that can hold the height ({ unit })
//   'clue1'  a clue of 1 puts the tallest tower next to it
//   'clueN'  a clue of N means the towers rise in order
//   'clues'  the clues of its row and column together leave only this height
//   'other'  needs deeper logic

import { logicSolveSkyscrapers } from './solver.js';

export function explainSkyscraper(values, n, clues, i, d) {
  const r = Math.floor(i / n);
  const c = i % n;
  const canHold = (j, h) => {
    if (values[j]) return false;
    const jr = Math.floor(j / n);
    const jc = j % n;
    for (let k = 0; k < n; k++) {
      if (values[jr * n + k] === h || values[k * n + jc] === h) return false;
    }
    return true;
  };

  if (!values[i] && canHold(i, d)) {
    let count = 0;
    for (let h = 1; h <= n; h++) if (canHold(i, h)) count++;
    if (count === 1) return { kind: 'naked' };
    let rowHolders = 0;
    let colHolders = 0;
    for (let k = 0; k < n; k++) {
      if (canHold(r * n + k, d)) rowHolders++;
      if (canHold(k * n + c, d)) colHolders++;
    }
    if (rowHolders === 1) return { kind: 'hidden', unit: 'row' };
    if (colHolders === 1) return { kind: 'hidden', unit: 'col' };
  }

  const edges = [
    [clues.left[r], c],
    [clues.right[r], n - 1 - c],
    [clues.top[c], r],
    [clues.bottom[c], n - 1 - r],
  ];
  for (const [clue, k] of edges) {
    if (clue === 1 && k === 0 && d === n) return { kind: 'clue1' };
    if (clue === n && d === k + 1) return { kind: 'clueN' };
  }

  const { cand } = logicSolveSkyscrapers(clues, n, values);
  if (cand[i] === 1 << d) return { kind: 'clues' };
  return { kind: 'other' };
}
