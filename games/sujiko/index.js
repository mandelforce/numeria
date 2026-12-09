import { generateSujiko } from './generator.js';
import { solveSujiko, countSujiko } from './solver.js';
import { SujikoScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M24 8v32M8 24h32" style="stroke-width:2"/>
  <text class="gi-num" x="16" y="19">3</text>
  <text class="gi-num" x="32" y="19">8</text>
  <text class="gi-num" x="16" y="37">5</text>
  <text class="gi-num" x="32" y="37">1</text>
  <circle class="gi-hl" cx="24" cy="24" r="7.5"/>
  <text class="gi-num" x="24" y="27.5">17</text>
</svg>`;

export default {
  id: 'sujiko',
  name: 'Sujiko',
  icon,

  // puzzle: { level, seed, n, givens[n*n] (0 = empty), circles[(n-1)²] (sum of the four cells around each),
  //           solution[n*n] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateSujiko(level, s);
        if (countSujiko(p.givens, p.n, p.circles, 2) !== 1) throw new Error('Sujiko generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveSujiko(puzzle.givens, puzzle.n, puzzle.circles);
  },

  GameScreen: SujikoScreen,

  strings: {
    en: {
      'sujiko.name': 'Sujiko',
      'sujiko.desc': 'Place each number once. Circles give the sum around them.',
      'sujiko.boardLabel': 'Sujiko grid, {n} by {n}',
      'sujiko.circleLabel': 'Sum {sum}, circle at row {r}, column {c}',
      'sujiko.chipsLabel': 'Numbers still to place',
      'sujiko.allPlaced': 'Every number is placed',
      'sujiko.rules':
        'Fill the grid so every number from 1 up to the number of cells is used exactly once.\n' +
        'Each circle sits where four cells meet and shows the sum of those four cells.\n' +
        'Select an empty cell, then tap a number in the row under the board. A circle turns green when its sum is right.\n' +
        'Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'sujiko.name': 'Sujiko',
      'sujiko.desc': 'Use cada número uma vez. Os círculos dão a soma ao redor.',
      'sujiko.boardLabel': 'Grade de Sujiko, {n} por {n}',
      'sujiko.circleLabel': 'Soma {sum}, círculo na linha {r}, coluna {c}',
      'sujiko.chipsLabel': 'Números que faltam colocar',
      'sujiko.allPlaced': 'Todos os números foram colocados',
      'sujiko.rules':
        'Preencha a grade para que cada número de 1 até o total de células seja usado exatamente uma vez.\n' +
        'Cada círculo fica onde quatro células se encontram e mostra a soma dessas quatro células.\n' +
        'Selecione uma célula vazia e toque em um número na faixa abaixo do tabuleiro. O círculo fica verde quando a soma está certa.\n' +
        'Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
