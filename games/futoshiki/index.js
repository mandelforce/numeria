import { generateFutoshiki } from './generator.js';
import { solveFutoshiki, countFutoshiki } from './solver.js';
import { FutoshikiScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="8" y="8" width="13" height="13" rx="2"/>
  <rect class="gi-frame" x="27" y="8" width="13" height="13" rx="2"/>
  <rect class="gi-frame" x="8" y="27" width="13" height="13" rx="2"/>
  <rect class="gi-frame" x="27" y="27" width="13" height="13" rx="2"/>
  <path class="gi-x" d="M22.5 11.5l3 3-3 3M13 23.5l3 3 3-3"/>
  <text class="gi-num gi-dark" x="14.5" y="18.5">2</text>
  <text class="gi-num" x="33.5" y="37.5">4</text>
</svg>`;

export default {
  id: 'futoshiki',
  name: 'Futoshiki',
  icon,

  // puzzle: { level, seed, n, givens[n*n], lt: [[a, b], ...] (cell a < cell b), solution[n*n] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, givens, lt, solution } = generateFutoshiki(level, s);
        if (countFutoshiki(lt, n, givens, 2) !== 1) throw new Error('Futoshiki generator produced a non-unique puzzle');
        return { level, seed: s, n, givens, lt, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveFutoshiki(puzzle.lt, puzzle.n, puzzle.givens);
  },

  GameScreen: FutoshikiScreen,

  strings: {
    en: {
      'futoshiki.name': 'Futoshiki',
      'futoshiki.desc': 'Fill the grid with 1 to N and obey the inequality signs.',
      'futoshiki.boardLabel': 'Futoshiki grid, {n} by {n}',
      'futoshiki.less': 'less than',
      'futoshiki.rules':
        'Place the numbers 1 to N so that every row and every column contains each number exactly once.\n' +
        'A sign between two neighbors points to the smaller number: < means the left cell is smaller than the right one, and the same goes for signs between cells above and below.\n' +
        'Tap a cell, then a number. Use Notes to pencil in candidates. Every puzzle has exactly one solution and can be solved by logic alone.',
    },
    'pt-BR': {
      'futoshiki.name': 'Futoshiki',
      'futoshiki.desc': 'Preencha a grade com 1 a N e respeite os sinais de desigualdade.',
      'futoshiki.boardLabel': 'Grade de Futoshiki, {n} por {n}',
      'futoshiki.less': 'menor que',
      'futoshiki.rules':
        'Coloque os números de 1 a N de modo que cada linha e cada coluna tenha todos os números exatamente uma vez.\n' +
        'Um sinal entre dois vizinhos aponta para o menor número: < significa que a célula da esquerda é menor que a da direita, e o mesmo vale para sinais entre células de cima e de baixo.\n' +
        'Toque em uma célula e depois em um número. Use Notas para anotar candidatos. Todo jogo tem exatamente uma solução e pode ser resolvido só com lógica.',
    },
  },
};
