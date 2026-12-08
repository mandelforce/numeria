import { generateBinairo } from './generator.js';
import { solveBinairo, countBinairo } from './solver.js';
import { BinairoScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M24 8v32M8 24h32"/>
  <circle class="gi-fill" cx="16" cy="16" r="5.5"/>
  <circle class="gi-ring" cx="32" cy="16" r="4.6"/>
  <circle class="gi-ring" cx="16" cy="32" r="4.6"/>
  <circle class="gi-fill" cx="32" cy="32" r="5.5"/>
</svg>`;

export default {
  id: 'binairo',
  name: 'Binairo',
  icon,

  // puzzle: { level, seed, n, givens[n*n], solution[n*n] }  (1 = dark, 2 = light, 0 = empty)
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, givens, solution } = generateBinairo(level, s);
        if (countBinairo(givens, n, 2) !== 1) throw new Error('Binairo generator produced a non-unique puzzle');
        return { level, seed: s, n, givens, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveBinairo(puzzle.givens, puzzle.n);
  },

  GameScreen: BinairoScreen,

  strings: {
    en: {
      'binairo.name': 'Binairo',
      'binairo.desc': 'Fill the grid with dark and light discs. No three alike in a row.',
      'binairo.boardLabel': 'Binairo grid, {n} by {n}',
      'binairo.dark': 'dark',
      'binairo.light': 'light',
      'binairo.rowInfo': 'Row {k}: {dark} dark, {light} light (needs {half} each)',
      'binairo.colInfo': 'Column {k}: {dark} dark, {light} light (needs {half} each)',
      'binairo.rules':
        'Fill every cell with a dark or a light disc.\n' +
        'No more than two discs of the same kind can sit next to each other, across or down.\n' +
        'Every row and every column has the same number of dark and light discs.\n' +
        'No two rows are the same, and no two columns are the same.\n' +
        'Tap a cell to cycle: dark, light, empty.',
    },
    'pt-BR': {
      'binairo.name': 'Binairo',
      'binairo.desc': 'Preencha a grade com discos escuros e claros. Nunca três iguais seguidos.',
      'binairo.boardLabel': 'Grade de Binairo, {n} por {n}',
      'binairo.dark': 'escuro',
      'binairo.light': 'claro',
      'binairo.rowInfo': 'Linha {k}: {dark} escuros, {light} claros (precisa de {half} de cada)',
      'binairo.colInfo': 'Coluna {k}: {dark} escuros, {light} claros (precisa de {half} de cada)',
      'binairo.rules':
        'Preencha cada célula com um disco escuro ou claro.\n' +
        'No máximo dois discos do mesmo tipo podem ficar lado a lado, na horizontal ou na vertical.\n' +
        'Cada linha e cada coluna tem o mesmo número de discos escuros e claros.\n' +
        'Não pode haver duas linhas iguais, nem duas colunas iguais.\n' +
        'Toque em uma célula para alternar: escuro, claro, vazio.',
    },
  },
};
