// Names the reasoning behind a Futoshiki hint. Pure function, no DOM.
// values: n*n digits from the player's correct entries (0 = empty). Returns { kind }:
//   'naked'  every other digit already appears in the cell's row or column
//   'hidden' only cell in its row (or column) that can hold the digit ({ unit })
//   'signs'  the inequality signs leave only this digit
//   'other'  needs deeper logic

import { logicSolveFutoshiki } from './solver.js';

export function explainFutoshiki(values, n, lt, i, d) {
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

  const { cand } = logicSolveFutoshiki(lt, n, values);
  if (cand[i] === 1 << d) return { kind: 'signs' };
  return { kind: 'other' };
}
