// Names the rule behind a Binairo hint. Pure function, no DOM.
// values: n*n cells from the player's correct entries (0 empty, 1 dark, 2 light). Returns { kind, ... }:
//   'pair'     two of the other color sit together next to this cell
//   'sandwich' the other color on both sides of this cell
//   'balance'  the other color already fills its n/2 places in the row or column ({ unit })
//   'other'    needs deeper logic

export function explainBinairo(values, n, i, d) {
  const r = Math.floor(i / n);
  const c = i % n;
  const other = 3 - d;
  const at = (rr, cc) => (rr >= 0 && rr < n && cc >= 0 && cc < n ? values[rr * n + cc] : -1);

  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    if (at(r - dr, c - dc) === other && at(r + dr, c + dc) === other) return { kind: 'sandwich' };
    if (at(r + dr, c + dc) === other && at(r + 2 * dr, c + 2 * dc) === other) return { kind: 'pair' };
    if (at(r - dr, c - dc) === other && at(r - 2 * dr, c - 2 * dc) === other) return { kind: 'pair' };
  }

  let rowOther = 0;
  let colOther = 0;
  for (let k = 0; k < n; k++) {
    if (values[r * n + k] === other) rowOther++;
    if (values[k * n + c] === other) colOther++;
  }
  if (rowOther === n / 2) return { kind: 'balance', unit: 'row' };
  if (colOther === n / 2) return { kind: 'balance', unit: 'col' };
  return { kind: 'other' };
}
