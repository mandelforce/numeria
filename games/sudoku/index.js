import { generateSudoku } from './generator.js';
import { solveGrid, countSolutions } from './solver.js';
import { SudokuScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="18" y="18" width="12" height="12" rx="2"/>
  <path class="gi-line" d="M18 8v32M30 8v32M8 18h32M8 30h32"/>
  <rect class="gi-frame" x="8" y="8" width="32" height="32" rx="3"/>
  <text class="gi-num" x="13" y="16.5">5</text>
  <text class="gi-num gi-dark" x="24" y="28.5">7</text>
  <text class="gi-num" x="35" y="40.5">3</text>
</svg>`;

export default {
  id: 'sudoku',
  name: 'Sudoku',
  icon,

  // puzzle: { level, seed, givens[81], solution[81] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    const { givens, solution } = generateSudoku(level, seed);
    if (countSolutions(givens, 2) !== 1) throw new Error('Sudoku generator produced a non-unique puzzle');
    return { level, seed, givens, solution };
  },

  solve(puzzle) {
    return solveGrid(puzzle.givens);
  },

  GameScreen: SudokuScreen,

  strings: {
    en: {
      'sudoku.name': 'Sudoku',
      'sudoku.desc': 'Fill every row, column and box with 1 to 9.',
      'sudoku.boardLabel': 'Sudoku grid, 9 by 9',
      'sudoku.rules':
        'Place the numbers 1 to 9 so that each row, each column and each 3×3 box contains every number exactly once.\n' +
        'Tap a cell, then a number. Tap the same number again to clear it.\n' +
        'Turn on Notes to pencil in candidates. Every puzzle has exactly one solution and can be solved by logic alone.',
    },
    'pt-BR': {
      'sudoku.name': 'Sudoku',
      'sudoku.desc': 'Preencha cada linha, coluna e bloco com 1 a 9.',
      'sudoku.boardLabel': 'Grade de Sudoku, 9 por 9',
      'sudoku.rules':
        'Coloque os números de 1 a 9 de modo que cada linha, cada coluna e cada bloco 3×3 tenha todos os números exatamente uma vez.\n' +
        'Toque em uma célula e depois em um número. Toque no mesmo número de novo para apagá-lo.\n' +
        'Ative Notas para anotar candidatos. Todo jogo tem exatamente uma solução e pode ser resolvido só com lógica.',
    },
  },
};
