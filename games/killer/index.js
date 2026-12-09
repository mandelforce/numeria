import { generateKiller } from './generator.js';
import { solveKiller, countKillerSolutions } from './solver.js';
import { createSudokuScreen } from '../sudoku/screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M18 8v32M30 8v32M8 18h32M8 30h32"/>
  <rect class="gi-frame" x="8" y="8" width="32" height="32" rx="3"/>
  <path class="gi-cage" d="M10.5 10.5h17v6h-11v11h-6z"/>
  <rect class="gi-hl" x="19" y="19" width="10" height="10" rx="2"/>
  <path class="gi-cage" d="M20.5 20.5h17v17h-6v-11h-11z"/>
  <text class="gi-clue-ink" x="14.5" y="15.5">14</text>
  <text class="gi-num gi-dark" x="24" y="27.5">6</text>
  <text class="gi-num" x="13.5" y="38.5">2</text>
</svg>`;

export default {
  id: 'killer',
  name: 'Killer Sudoku',
  icon,

  // puzzle: { level, seed, givens[81], solution[81], cages: [{ cells, sum }] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { givens, solution, cages } = generateKiller(level, s);
        if (countKillerSolutions(givens, cages, 2) !== 1) throw new Error('Killer generator produced a non-unique puzzle');
        return { level, seed: s, givens, solution, cages };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveKiller(puzzle.givens, puzzle.cages);
  },

  GameScreen: createSudokuScreen({ boardLabelKey: 'killer.boardLabel' }),

  strings: {
    en: {
      'killer.name': 'Killer Sudoku',
      'killer.desc': 'Sudoku with no given numbers, only cage sums.',
      'hint.cage': 'The cage of {sum} has one empty cell left, so row {r}, column {c} is {d}.',
      'killer.boardLabel': 'Killer Sudoku grid, 9 by 9',
      'killer.cageLabel': 'cage sum {sum} over {n} cells',
      'killer.cageInfo': 'Cage {sum} in {n}',
      'killer.left': '{n} left',
      'killer.rules':
        'Sudoku rules apply: every row, column and 3×3 box holds 1 to 9 once.\n' +
        'The dashed cages add a second rule: the digits in a cage add up to the small number in its corner, and no digit repeats inside a cage.\n' +
        'Useful fact: each row, column and box adds up to 45. The bar above the keypad shows the selected cage and how much is still missing. A cage sum turns red if it can no longer work.',
    },
    'pt-BR': {
      'killer.name': 'Killer Sudoku',
      'killer.desc': 'Sudoku sem números dados, só somas de gaiolas.',
      'hint.cage': 'A gaiola de {sum} tem só uma casa vazia, então a linha {r}, coluna {c} é {d}.',
      'killer.boardLabel': 'Grade de Killer Sudoku, 9 por 9',
      'killer.cageLabel': 'gaiola com soma {sum} em {n} células',
      'killer.cageInfo': 'Gaiola {sum} em {n}',
      'killer.left': 'faltam {n}',
      'killer.rules':
        'Valem as regras do Sudoku: cada linha, coluna e bloco 3×3 tem os números de 1 a 9 uma vez.\n' +
        'As gaiolas tracejadas trazem uma segunda regra: os dígitos de uma gaiola somam o número pequeno no canto, e nenhum dígito se repete dentro dela.\n' +
        'Dica: cada linha, coluna e bloco soma 45. A barra acima do teclado mostra a gaiola selecionada e quanto ainda falta. A soma fica vermelha quando não pode mais dar certo.',
    },
  },
};
