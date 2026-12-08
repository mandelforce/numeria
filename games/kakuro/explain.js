// Names the reasoning behind a Kakuro hint. Pure function, no DOM.
// runs/cellRuns come from deriveRuns; values: digits from the player's correct entries (0 = empty).
// Returns { kind, ... }:
//   'last'  the last empty cell of a run, so the digit is the sum minus the others ({ sum })
//   'runs'  its two runs together allow only this digit
//   'other' needs deeper logic

import { runCandidates, popcount } from './solver.js';

export function explainKakuro(runs, cellRuns, values, i, d) {
  let allowed = 0x3fe;
  for (const rid of cellRuns[i]) {
    const run = runs[rid];
    let used = 0;
    let othersFilled = true;
    for (const j of run.cells) {
      if (j === i) continue;
      if (values[j]) used |= 1 << values[j];
      else othersFilled = false;
    }
    if (othersFilled) return { kind: 'last', sum: run.sum };
    allowed &= runCandidates(run.cells.length, run.sum, used);
  }
  if (allowed === 1 << d && popcount(allowed) === 1) return { kind: 'runs' };
  return { kind: 'other' };
}
