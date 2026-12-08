// Digit-set helpers shared by sum puzzles (Kakuro, Killer Sudoku).
// A digit set is a bitmask: bit d set = digit d (1..9) is in the set.

export function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

export function maskSum(m) {
  let s = 0;
  for (let d = 1; d <= 9; d++) if (m & (1 << d)) s += d;
  return s;
}

export function maskDigits(m) {
  const out = [];
  for (let d = 1; d <= 9; d++) if (m & (1 << d)) out.push(d);
  return out;
}

// Lookup tables for 10-bit digit masks (bits 0..9), used in hot solver loops.
export const POP = new Uint8Array(1024);
export const SUM = new Uint8Array(1024);
for (let m = 1; m < 1024; m++) {
  POP[m] = POP[m >> 1] + (m & 1);
  SUM[m] = maskSum(m);
}

// COMBOS[len][sum] = every set of `len` distinct digits that adds up to `sum`
export const COMBOS = (() => {
  const table = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
  for (let raw = 0; raw < 512; raw++) {
    const m = raw << 1;
    table[popcount(m)][maskSum(m)].push(m);
  }
  return table;
})();

// Digits that can still go into a group of `len` distinct digits totalling
// `sum`, given the digits already placed in it (`used`).
export function runCandidates(len, sum, used) {
  const k = len - popcount(used);
  const s = sum - maskSum(used);
  if (k <= 0 || s < 0 || k > 9 || s > 45) return 0;
  let out = 0;
  for (const c of COMBOS[k][s]) if ((c & used) === 0) out |= c;
  return out;
}
