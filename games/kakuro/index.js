import { generateKakuro } from './generator.js';
import { solveKakuro, countKakuroSolutions } from './solver.js';
import { KakuroScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-fill" x="8" y="8" width="11" height="11" rx="1.5"/>
  <rect class="gi-fill" x="8" y="19" width="11" height="10" rx="1.5"/>
  <rect class="gi-fill" x="19" y="8" width="10" height="11" rx="1.5"/>
  <rect class="gi-hl" x="29" y="19" width="11" height="10" rx="1.5"/>
  <path class="gi-diag" d="M8 19L19 30M19 8L30 19"/>
  <path class="gi-line" d="M29 19v21M19 29h21M19 19h21M19 19v21M29 8v11"/>
  <rect class="gi-frame" x="8" y="8" width="32" height="32" rx="3"/>
  <text class="gi-clue" x="15.5" y="15">12</text>
  <text class="gi-clue" x="25.5" y="16.5">7</text>
  <text class="gi-num" x="24" y="38.5">4</text>
  <text class="gi-num gi-dark" x="34.5" y="27.5">9</text>
</svg>`;

export default {
  id: 'kakuro',
  name: 'Kakuro',
  icon,

  // puzzle: { level, seed, n, blocks[n*n], solution[n*n] }
  //   blocks[i] = null for a white cell, [down, across] for a black cell (0 = no clue)
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 6; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, blocks, solution } = generateKakuro(level, s);
        // Exhaustive double-check (the generator already proved it by deduction).
        const count = countKakuroSolutions(blocks, n, 2);
        if (count !== 1) throw new Error('Kakuro generator produced a non-unique puzzle');
        return { level, seed: s, n, blocks, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveKakuro(puzzle.blocks, puzzle.n);
  },

  GameScreen: KakuroScreen,

  strings: {
    en: {
      'kakuro.name': 'Kakuro',
      'kakuro.desc': 'A crossword of sums. No digit twice in a run.',
      'kakuro.boardLabel': 'Kakuro grid, {n} by {n}',
      'kakuro.acrossClue': 'across sum {n}',
      'kakuro.downClue': 'down sum {n}',
      'kakuro.runAcross': '→ {sum} in {n}',
      'kakuro.runDown': '↓ {sum} in {n}',
      'kakuro.left': '{n} left',
      'kakuro.rules':
        'Fill every white cell with a digit from 1 to 9.\n' +
        'Each clue gives the sum of the run next to it: the number above the diagonal is for the cells to the right, the number below is for the cells underneath.\n' +
        'A digit can appear only once in each run. The bar above the keypad shows the sums for the selected cell and how much is still missing.',
    },
    'pt-BR': {
      'kakuro.name': 'Kakuro',
      'kakuro.desc': 'Palavras cruzadas de somas. Sem repetir dígitos.',
      'kakuro.boardLabel': 'Grade de Kakuro, {n} por {n}',
      'kakuro.acrossClue': 'soma horizontal {n}',
      'kakuro.downClue': 'soma vertical {n}',
      'kakuro.runAcross': '→ {sum} em {n}',
      'kakuro.runDown': '↓ {sum} em {n}',
      'kakuro.left': 'faltam {n}',
      'kakuro.rules':
        'Preencha cada célula branca com um dígito de 1 a 9.\n' +
        'Cada pista é a soma da sequência ao lado: o número acima da diagonal vale para as células à direita, o de baixo para as células abaixo.\n' +
        'Um dígito só pode aparecer uma vez em cada sequência. A barra acima do teclado mostra as somas da célula selecionada e quanto ainda falta.',
    },
  },
};
