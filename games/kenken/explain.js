// Names the reasoning behind a KenKen hint. Pure function, no DOM.
// values: n*n digits from the player's correct entries (0 = empty). Returns { kind, ... }:
//   'naked'  every other digit already appears in the cell's row or column
//   'hidden' only cell in its row (or column) that can hold the digit ({ unit })
//   'cage'   the cage's target leaves only this digit ({ cage: label such as "6×" })
//   'other'  needs deeper logic

import { logicSolveKenKen } from './solver.js';

export function cageLabel(cage) {
  return cage.op === '=' ? String(cage.target) : `${cage.target}${cage.op}`;
}

export function explainKenKen(values, n, cages, i, d) {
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

  const { cand } = logicSolveKenKen(cages, n, values);
  if (cand[i] === 1 << d) {
    const cage = cages.find((x) => x.cells.includes(i));
    return { kind: 'cage', cage: cageLabel(cage) };
  }
  return { kind: 'other' };
}
