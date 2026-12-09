import { generateFillomino } from './generator.js';
import { solveFillomino, countFillomino } from './solver.js';
import { FillominoScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="8" y="8" width="16" height="16" rx="2"/>
  <path class="gi-frame" d="M8 24h16M24 8v32M24 32h16"/>
  <text class="gi-num" x="16" y="19">2</text>
  <text class="gi-num" x="32" y="19">3</text>
  <text class="gi-num" x="16" y="36">1</text>
  <text class="gi-num" x="32" y="36">3</text>
</svg>`;

export default {
  id: 'fillomino',
  name: 'Fillomino',
  icon,

  // puzzle: { level, seed, n, max, givens[n*n], solution[n*n] }  (each number is the size of its group)
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, max, givens, solution } = generateFillomino(level, s);
        if (countFillomino(n, max, givens, 2) !== 1) throw new Error('Fillomino generator produced a non-unique puzzle');
        return { level, seed: s, n, max, givens, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveFillomino(puzzle.n, puzzle.max, puzzle.givens);
  },

  GameScreen: FillominoScreen,

  strings: {
    en: {
      'fillomino.name': 'Fillomino',
      'fillomino.desc': 'Grow groups of numbers. Each number counts its own group.',
      'fillomino.boardLabel': 'Fillomino grid, {n} by {n}',
      'fillomino.rules':
        'Write a number in every cell.\n' +
        'Cells that touch and hold the same number form a group, and the group must have exactly that many cells. A 3 sits in a group of three 3s, a 1 stands alone.\n' +
        'Two groups with the same number never touch each other.\n' +
        'Tap a cell, then a number. Use Notes to pencil in candidates. Finished groups are tinted. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'fillomino.name': 'Fillomino',
      'fillomino.desc': 'Faça crescer grupos de números. Cada número conta o seu grupo.',
      'fillomino.boardLabel': 'Grade de Fillomino, {n} por {n}',
      'fillomino.rules':
        'Escreva um número em cada célula.\n' +
        'Células que se tocam e têm o mesmo número formam um grupo, e o grupo deve ter exatamente essa quantidade de células. Um 3 fica em um grupo de três 3, e um 1 fica sozinho.\n' +
        'Dois grupos com o mesmo número nunca se tocam.\n' +
        'Toque em uma célula e depois em um número. Use Notas para anotar candidatos. Grupos completos ficam coloridos. Todo jogo tem exatamente uma solução.',
    },
  },
};
