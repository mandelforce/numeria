// Helpers for games where the whole board slides in one direction (2048, Tens).
import { createRng } from './random.js';

// Lines of cell indices, each ordered from the cell next to the wall the tiles move toward.
export function slideLines(n, dir) {
  const lines = [];
  for (let k = 0; k < n; k++) {
    const line = [];
    for (let j = 0; j < n; j++) {
      if (dir === 'left') line.push(k * n + j);
      else if (dir === 'right') line.push(k * n + (n - 1 - j));
      else if (dir === 'up') line.push(j * n + k);
      else line.push((n - 1 - j) * n + k);
    }
    lines.push(line);
  }
  return lines;
}

// One random stream per move, so a saved game resumes, and an undone move replays, exactly the same.
export function moveRng(seed, moves) {
  return createRng((seed ^ Math.imul(moves + 1, 0x9e3779b1)) >>> 0);
}
