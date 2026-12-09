import { generateCross } from './generator.js';
import { solveCross, countCross } from './solver.js';
import { CrossSumsScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <text class="gi-num" x="14" y="19">7</text>
  <text class="gi-num" x="34" y="19">3</text>
  <text class="gi-num" x="14" y="39">4</text>
  <text class="gi-num" x="34" y="39">9</text>
  <path class="gi-frame" d="M27 25l14 14M41 25L27 39"/>
</svg>`;

export default {
  id: 'crosssums',
  name: 'Cross Sums',
  icon,

  // puzzle: { level, seed, n, digits[n*n], rowSums[n], colSums[n], givens[n*n] (-1 none, 0 stays, 1 crossed out),
  //           solution[n*n] (1 = crossed out) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateCross(level, s);
        if (countCross(p.digits, p.n, p.rowSums, p.colSums, p.givens, 2) !== 1) throw new Error('Cross Sums generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveCross(puzzle.digits, puzzle.n, puzzle.rowSums, puzzle.colSums, puzzle.givens);
  },

  GameScreen: CrossSumsScreen,

  strings: {
    en: {
      'crosssums.name': 'Cross Sums',
      'crosssums.desc': 'Cross out digits so every row and column adds up.',
      'crosssums.boardLabel': 'Cross Sums grid, {n} by {n}',
      'crosssums.crossed': 'crossed out',
      'crosssums.kept': 'stays',
      'crosssums.rules':
        'Each row and column has a target sum, shown at its start.\n' +
        'Cross out some digits so the digits that remain add up to the target in every row and column.\n' +
        'Tap a digit to cross it out, tap again to bring it back. A target turns green when its line is right.\n' +
        'Ringed digits are known to stay. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'crosssums.name': 'Soma Cruzada',
      'crosssums.desc': 'Risque dígitos até cada linha e coluna somar o alvo.',
      'crosssums.boardLabel': 'Grade de Soma Cruzada, {n} por {n}',
      'crosssums.crossed': 'riscado',
      'crosssums.kept': 'fica',
      'crosssums.rules':
        'Cada linha e coluna tem uma soma alvo, mostrada no início dela.\n' +
        'Risque alguns dígitos para que os que sobram somem o alvo em todas as linhas e colunas.\n' +
        'Toque em um dígito para riscá-lo e toque de novo para trazê-lo de volta. O alvo fica verde quando a linha está certa.\n' +
        'Dígitos com anel ficam no tabuleiro. Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
