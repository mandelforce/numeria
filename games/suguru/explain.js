// Names the reasoning behind a Suguru hint. Pure function, no DOM.
// values: n*n digits from the player's correct entries (0 = empty). Returns { kind }:
//   'naked'  the region and the cells around it rule out every other digit
//   'hidden' the only cell in its region that can hold the digit
//   'other'  needs deeper logic

import { initialCandidates, eliminate, layoutOf } from './solver.js';

export function explainSuguru(values, n, regions, i, d) {
  const cand = initialCandidates(regions, n, values);
  if (!eliminate(cand, regions, n)) return { kind: 'other' };
  const bit = 1 << d;
  if (cand[i] === bit) return { kind: 'naked' };
  const { members } = layoutOf(regions, n);
  if (members[regions[i]].filter((j) => cand[j] & bit).length === 1) return { kind: 'hidden' };
  return { kind: 'other' };
}
